import { PlusOutlined } from '@ant-design/icons';
import debounce from 'lodash/debounce';
import { DatePicker, Form, Tabs, Tooltip, type TabsProps, message, type UploadFile } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getFactoryOptions, type FactoryOptionItem } from '@/api/factory';
import { createPersonAdvance } from '@/api/advance';
import {
  batchUpdatePersonnelPolicy,
  exportPersonnel,
  getPersonnelDetailRecord,
  getPersonnelList,
  importPersonnel,
  importPersonnelPaymentCard,
  supplementPersonnelEmployeeNo,
  supplementPersonnelPaymentCard,
} from '@/api/personnel';
import { FormModal } from '@/components/FormModal';
import { FormImportRecordField } from '@/components/ImportRecordField';
import { NoticeCard } from '@/components/NoticeCard';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { QueryInput } from '@/components/QueryInput';
import { SelectX } from '@/components/SelectX';
import { TableX } from '@/components/TableX';
import { TaskNoticeModal } from '@/components/TaskNoticeModal';
import { TEMPLATE_FILE_URLS } from '@/constants/templateFiles';
import type { AdvanceBusinessTypeCode, AdvanceCostTypeCode } from '@/domain/advance/constants';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { PERSON_STATUS, PERSON_STATUS_LABELS, getPersonStatusCode, type PersonStatus } from '@/domain/personnel/status';
import type { PersonnelDetailRecord, PersonnelListItem } from '@/domain/personnel/types';
import Icons from '@/icons/Icons';
import { useUserStore } from '@/stores/userStore';
import { getUploadedFileUrl } from '@/utils/upload';
import { triggerRemoteFileDownload } from '@/utils/download';
import { BatchEditPolicyDrawer, type BatchEditPolicyFormValues } from './BatchEditPolicyDrawer';
import { PersonnelAdvanceFormDrawer } from './PersonnelAdvanceFormDrawer';
import { PersonnelDetailDrawer, type PersonnelDetailTabKey } from './PersonnelDetailDrawer';
import { SupplementEmployeeNoModal } from './SupplementEmployeeNoModal';
import { SupplementPaymentCardModal } from './SupplementPaymentCardModal';
import { getPersonnelTableColumns } from './tableConfig';
import { readListState, writeListState } from '@/utils/listNavigation';

interface PersonnelListState {
  pageNo: number;
  pageSize: number;
  selectedStatus?: PersonStatus;
  selectedFactory?: string;
  keywordInput: string;
  keyword: string;
  createdAtRange?: [string | null, string | null];
  employmentRange?: [string | null, string | null];
  resignationRange?: [string | null, string | null];
}

/** 将 URL 中保存的日期范围恢复为 RangePicker 接受的 Dayjs 值。 */
function restoreDateRange(range?: [string | null, string | null]): [Dayjs | null, Dayjs | null] | null {
  if (!range) {
    return null;
  }

  return [range[0] ? dayjs(range[0]) : null, range[1] ? dayjs(range[1]) : null];
}

const RangePicker = DatePicker.RangePicker;

type PersonnelModuleTabKey = 'departed' | 'processing' | 'onboarded' | 'abandoned' | 'all';
type TaskNoticeType = 'importFailure' | 'exportFailure';

const defaultPersonnelModuleTab: PersonnelModuleTabKey = 'departed';

const personnelModuleTabItems: TabsProps['items'] = [
  { key: 'departed', label: '已发车' },
  { key: 'processing', label: '入职办理' },
  { key: 'onboarded', label: '已入职' },
  { key: 'abandoned', label: '放弃入职' },
  { key: 'all', label: '全部' },
];

const personnelModuleStatusCategoryMap: Record<PersonnelModuleTabKey, number> = {
  all: 0,
  departed: 1,
  processing: 2,
  onboarded: 3,
  abandoned: 4,
};

function mapBatchPolicyObjectTypeToCode(objectType: BatchEditPolicyFormValues['objectType']): 1 | 2 {
  // 批量更新政策接口使用数字对象类型，页面层保留抽屉表单里的语义化枚举。
  return objectType === 'policyIncomplete' ? 1 : 2;
}

function mapPersonnelPolicyTypeToCode(policyType: NonNullable<BatchEditPolicyFormValues['policyType']>): 1 | 2 {
  // 批量更新政策接口政策类型编码已明确：1=长线政策，2=短线政策。
  return policyType === '长线政策' ? 1 : 2;
}

function mapPersonnelPaymentMethodToCode(paymentMethod: '本人收款' | '他人代收'): 1 | 2 {
  // 补录收款卡接口使用收款方式编码，表单文案在提交前统一转换为接口字段。
  return paymentMethod === '本人收款' ? 1 : 2;
}

const personnelModulePrimaryStatusMap: Record<PersonnelModuleTabKey, typeof PERSON_STATUS[keyof typeof PERSON_STATUS]> = {
  departed: PERSON_STATUS.departed,
  processing: PERSON_STATUS.arrived,
  onboarded: PERSON_STATUS.onboarded,
  abandoned: PERSON_STATUS.abandoned,
  all: PERSON_STATUS.departed,
};

function isPersonnelModuleTabKey(value: string | null): value is PersonnelModuleTabKey {
  return value === 'departed' || value === 'processing' || value === 'onboarded' || value === 'abandoned' || value === 'all';
}

function buildFallbackPersonnelDetailRecord(record: PersonnelListItem): PersonnelDetailRecord {
  // 详情接口返回前只用后端列表里已有的真实基础字段兜底，缺失字段交给详情组件展示空态。
  return {
    ...record,
  };
}

export function PersonnelPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialListState] = useState(() => readListState<PersonnelListState>(searchParams));
  const currentEnterpriseId = useUserStore((state) => state.currentEnterpriseId);
  const enterpriseCount = useUserStore((state) => state.enterprises.length);
  const [importForm] = Form.useForm<{ fileList?: UploadFile[] }>();
  const [personnelList, setPersonnelList] = useState<PersonnelListItem[]>([]);
  const [factoryList, setFactoryList] = useState<FactoryOptionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(initialListState.pageNo ?? 1);
  const [pageSize, setPageSize] = useState(initialListState.pageSize ?? 10);
  const [total, setTotal] = useState(0);
  const [selectedStatus, setSelectedStatus] = useState<PersonStatus | undefined>(initialListState.selectedStatus);
  const [selectedFactory, setSelectedFactory] = useState<string | undefined>(initialListState.selectedFactory);
  const [keywordInput, setKeywordInput] = useState(initialListState.keywordInput ?? '');
  const [keyword, setKeyword] = useState(initialListState.keyword ?? '');
  const [createdAtRange, setCreatedAtRange] = useState<[Dayjs | null, Dayjs | null] | null>(() => restoreDateRange(initialListState.createdAtRange));
  // 入职、离职日期独立保存，避免覆盖原有录入时间筛选。
  const [employmentRange, setEmploymentRange] = useState<[Dayjs | null, Dayjs | null] | null>(() => restoreDateRange(initialListState.employmentRange));
  const [resignationRange, setResignationRange] = useState<[Dayjs | null, Dayjs | null] | null>(() => restoreDateRange(initialListState.resignationRange));
  const [importModalOpen, setImportModalOpen] = useState(false);
  // 两种导入复用上传及任务提示，业务接口和模板按入口区分。
  const [isPaymentCardImport, setIsPaymentCardImport] = useState(false);
  const [importSuccessModalOpen, setImportSuccessModalOpen] = useState(false);
  const [exportSuccessModalOpen, setExportSuccessModalOpen] = useState(false);
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [taskNoticeType, setTaskNoticeType] = useState<TaskNoticeType | null>(null);
  const [batchEditPolicyOpen, setBatchEditPolicyOpen] = useState(false);
  const [addAdvanceRecordId, setAddAdvanceRecordId] = useState<string | null>(null);
  const [detailRecordId, setDetailRecordId] = useState<string | null>(null);
  const [detailRecord, setDetailRecord] = useState<PersonnelDetailRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [listRefreshKey, setListRefreshKey] = useState(0);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [detailDefaultTab, setDetailDefaultTab] = useState<PersonnelDetailTabKey>('detail');
  const [supplementEmployeeNoRecordId, setSupplementEmployeeNoRecordId] = useState<string | null>(null);
  const [supplementEmployeeNoSubmitting, setSupplementEmployeeNoSubmitting] = useState(false);
  const [supplementPaymentCardRecordId, setSupplementPaymentCardRecordId] = useState<string | null>(null);
  const [supplementPaymentCardSubmitting, setSupplementPaymentCardSubmitting] = useState(false);
  const createdAtRangePickerRef = useRef<HTMLDivElement | null>(null);
  const keywordDebounceRef = useRef(
    // 人员信息关键字需要即时回显输入，但分页接口不应在每次按键时都触发，因此沿用项目内统一的防抖查询模式。
    debounce((nextKeyword: string) => {
      setKeyword(nextKeyword);
      setPageNo(1);
    }, 300),
  );
  const rawTab = searchParams.get('tab');
  const activeModuleTab: PersonnelModuleTabKey = isPersonnelModuleTabKey(rawTab) ? rawTab : defaultPersonnelModuleTab;
  const createdAtRangeTooltipTitle =
    createdAtRange?.[0] && createdAtRange?.[1] ? (
      <div className="text-[12px] leading-[20px]">
        <div>开始日期：{createdAtRange[0].format('YYYY-MM-DD')}</div>
        <div>结束日期：{createdAtRange[1].format('YYYY-MM-DD')}</div>
      </div>
    ) : null;

  const clearCreatedAtRangeTooltipTitle = () => {
    // Antd RangePicker 选中日期后会给内部节点写 title，悬浮时出现浏览器 tooltip；人员列表筛选只保留日期展示。
    createdAtRangePickerRef.current?.querySelectorAll('[title]').forEach((element) => {
      element.removeAttribute('title');
    });
  };

  // 未选择或清空时保持 undefined，由请求序列化省略对应日期字段。
  const employmentDateFilters = {
    employmentStartDate: employmentRange?.[0]?.format('YYYY-MM-DD'),
    employmentEndDate: employmentRange?.[1]?.format('YYYY-MM-DD'),
    resignationStartDate: resignationRange?.[0]?.format('YYYY-MM-DD'),
    resignationEndDate: resignationRange?.[1]?.format('YYYY-MM-DD'),
  };

  const refreshPersonnelListAndDetail = async () => {
    if (!currentEnterpriseId || enterpriseCount === 0) {
      // 企业列表为空或当前企业 ID 缺失时都视为尚未建立企业上下文，避免缓存中的旧 ID 误放行请求。
      setPersonnelList([]);
      setTotal(0);
      setLoading(false);
      return;
    }

    // OCR 采用识别信息或状态流转成功后，必须立即重拉当前人员列表接口，避免回到列表仍停留在旧状态。
    setDetailRefreshKey((currentKey) => currentKey + 1);
    setLoading(true);

    try {
      const result = await getPersonnelList({
        ...employmentDateFilters,
        pageNo,
        pageSize,
        statusCategory: personnelModuleStatusCategoryMap[activeModuleTab],
        employeeStatus: getPersonStatusCode(selectedStatus),
        factoryId: selectedFactory,
        keyword: keyword.trim() || undefined,
        startDate: createdAtRange?.[0]?.format('YYYY-MM-DD'),
        endDate: createdAtRange?.[1]?.format('YYYY-MM-DD'),
      });

      setPersonnelList(result.list);
      setTotal(result.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('tab') === activeModuleTab) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set('tab', activeModuleTab);
    setSearchParams(nextSearchParams, { replace: true });
  }, [activeModuleTab, searchParams, setSearchParams]);

  useEffect(() => {
    // 人员列表离开到新增、编辑路由前，将完整查询状态序列化进 URL，返回时由同一页面恢复。
    writeListState(setSearchParams, {
      pageNo,
      pageSize,
      selectedStatus,
      selectedFactory,
      keywordInput,
      keyword,
      createdAtRange: createdAtRange?.map((value) => value?.format('YYYY-MM-DD') ?? null),
      employmentRange: employmentRange?.map((value) => value?.format('YYYY-MM-DD') ?? null),
      resignationRange: resignationRange?.map((value) => value?.format('YYYY-MM-DD') ?? null),
    });
  }, [createdAtRange, employmentRange, keyword, keywordInput, pageNo, pageSize, resignationRange, selectedFactory, selectedStatus, setSearchParams]);

  useEffect(() => {
    clearCreatedAtRangeTooltipTitle();
  }, [createdAtRange]);

  const currentModulePrimaryStatus = personnelModulePrimaryStatusMap[activeModuleTab];
  const importFileList = Form.useWatch('fileList', importForm) ?? [];
  const personnelListRecordMap = useMemo(
    () => Object.fromEntries(personnelList.map((item) => [item.id, item])),
    [personnelList],
  );

  const resolveSelectedRecord = (recordId: string | null) => {
    if (!recordId) {
      return null;
    }

    const listRecord = personnelListRecordMap[recordId];

    return listRecord ? buildFallbackPersonnelDetailRecord(listRecord) : null;
  };

  const selectedAddAdvanceRecord = resolveSelectedRecord(addAdvanceRecordId);
  const selectedDetailFallbackRecord = resolveSelectedRecord(detailRecordId);
  const selectedDetailRecord = detailRecord ?? selectedDetailFallbackRecord;
  const selectedSupplementEmployeeNoRecord = resolveSelectedRecord(supplementEmployeeNoRecordId);
  const selectedSupplementPaymentCardRecord = resolveSelectedRecord(supplementPaymentCardRecordId);

  useEffect(() => {
    if (!detailRecordId) {
      setDetailRecord(null);
      setDetailLoading(false);
      return;
    }

    let active = true;
    const fallbackRecord = resolveSelectedRecord(detailRecordId);

    // 抽屉打开后先保留当前已知的基础信息，再用真实详情接口覆盖，避免界面长时间空白。
    setDetailRecord(fallbackRecord);
    setDetailLoading(true);

    getPersonnelDetailRecord(detailRecordId, fallbackRecord)
      .then((result) => {
        if (!active) {
          return;
        }

        setDetailRecord(result);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        message.error('获取人员详情失败');
      })
      .finally(() => {
        if (active) {
          setDetailLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [detailRecordId, detailRefreshKey]);

  useEffect(() => {
    if (!currentEnterpriseId || enterpriseCount === 0) {
      // 登录后路由切换到初始化页之前，企业列表可能尚未建立；此时不调用工厂选项接口。
      setFactoryList([]);
      return;
    }

    let active = true;

    getFactoryOptions({ isAll: true }).then((result) => {
      if (!active) {
        return;
      }

      setFactoryList(result);
    });

    return () => {
      active = false;
    };
  }, [currentEnterpriseId, enterpriseCount]);

  useEffect(() => {
    if (!currentEnterpriseId || enterpriseCount === 0) {
      // 企业列表为空或企业 ID 缺失时清空列表，等待完整企业上下文建立后再重新请求。
      setPersonnelList([]);
      setTotal(0);
      setLoading(false);
      return;
    }

    let active = true;

    // 人员管理分页切到真实接口后，tab、状态、工厂、时间和关键字统一在这里收口成后端请求参数。
    setLoading(true);
    getPersonnelList({
      ...employmentDateFilters,
      pageNo,
      pageSize,
      statusCategory: personnelModuleStatusCategoryMap[activeModuleTab],
      employeeStatus: getPersonStatusCode(selectedStatus),
      factoryId: selectedFactory,
      keyword: keyword.trim() || undefined,
      startDate: createdAtRange?.[0]?.format('YYYY-MM-DD'),
      endDate: createdAtRange?.[1]?.format('YYYY-MM-DD'),
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setPersonnelList(result.list);
        setTotal(result.total);
      })
      .finally(() => {
        if (!active) {
          return;
        }

        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeModuleTab, createdAtRange, employmentRange, resignationRange, currentEnterpriseId, enterpriseCount, keyword, listRefreshKey, pageNo, pageSize, selectedFactory, selectedStatus]);

  useEffect(() => {
    return () => {
      // 页面卸载时取消未执行的关键字查询，避免离开页面后又触发一次无效分页请求。
      keywordDebounceRef.current.cancel();
    };
  }, []);

  const statusOptions = useMemo(
    () =>
      PERSON_STATUS_LABELS.map((item) => ({
        label: item,
        value: item,
      })),
    [],
  );

  const factoryOptions = useMemo(
    () =>
      factoryList.map((item) => ({
        label: item.factoryName,
        value: item.id,
      })),
    [factoryList],
  );

  const columns = useMemo(
    () =>
      getPersonnelTableColumns(currentModulePrimaryStatus, {
        onOpenAddAdvance: (record) => {
          setAddAdvanceRecordId(record.id);
        },
        onOpenAdvanceRecords: (record) => {
          setDetailDefaultTab('advanceRecords');
          setDetailRecordId(record.id);
        },
        onOpenChangeStatus: (record) => {
          setDetailDefaultTab('changeStatus');
          setDetailRecordId(record.id);
        },
        onOpenDetail: (record) => {
          setDetailDefaultTab('detail');
          setDetailRecordId(record.id);
        },
        onEdit: (record) => {
          // 编辑页通过返回参数记住当前业务页签，取消或保存后仍回到用户进入编辑前的位置。
          navigate(`/personnel/${record.id}/edit`, {
            state: { returnTo: `${location.pathname}${location.search}` },
          });
        },
        onOpenHistoryWorkHours: (record) => {
          setDetailDefaultTab('historyWorkHours');
          setDetailRecordId(record.id);
        },
        onOpenPaymentCard: (record) => {
          setSupplementPaymentCardRecordId(record.id);
        },
        onOpenSupplementEmployeeNo: (record) => {
          setSupplementEmployeeNoRecordId(record.id);
        },
        onOpenStatusRecords: (record) => {
          setDetailDefaultTab('statusRecords');
          setDetailRecordId(record.id);
        },
      }, activeModuleTab === 'all' ? 'all' : undefined , personnelList),
    // 名称列的告警圆点占位依赖当前页数据，列表刷新后必须重新计算列渲染逻辑。
    [activeModuleTab, currentModulePrimaryStatus, location.pathname, location.search, navigate, personnelList],
  );

  const handleCloseImportModal = () => {
    importForm.resetFields();
    setImportModalOpen(false);
  };

  /*
  const handleDownloadTemplate = () => {
    // 导入人员模板改为直接下载后端提供的真实 Excel，避免前端继续维护临时模板内容。

    const templateLink = document.createElement('a');

    templateLink.href = TEMPLATE_FILE_URLS.personnelImport;
    templateLink.target = '_blank';
    templateLink.rel = 'noopener noreferrer';
    document.body.appendChild(templateLink);
    templateLink.click();
    document.body.removeChild(templateLink);
    return;
    const templateContent = '\uFEFF姓名\t联系方式\t身份证号\t所属工厂\n';
    const blob = new Blob([templateContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = downloadUrl;
    link.download = '导入人员模板.xls';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
  };

  const handleSubmitImport = async () => {
    if (importFileList.length === 0) {
      return;
    }

    try {
      const currentFile = importFileList[0];
      const fileUrl = currentFile ? getUploadedFileUrl(currentFile) : '';

      // 人员导入需要先完成统一上传，再把上传后的真实 fileUrl 提交给导入任务接口。
      if (!fileUrl) {
        message.warning('文件上传中，请稍后再试');
        return;
      }

      setImportSubmitting(true);
      await importPersonnel({ fileUrl });
      handleCloseImportModal();
      setImportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('importFailure');
    } finally {
      setImportSubmitting(false);
    }
  };

  const handleSubmitExport = async () => {
    try {
      // 人员导出接口与列表分页共用同一套筛选条件，这里直接沿用页面当前查询状态提交异步导出任务。
      await exportPersonnel({
        pageNo,
        pageSize,
        statusCategory: personnelModuleStatusCategoryMap[activeModuleTab],
        employeeStatus: getPersonStatusCode(selectedStatus),
        factoryId: selectedFactory,
        keyword: keyword.trim() || undefined,
        startDate: createdAtRange?.[0]?.format('YYYY-MM-DD'),
        endDate: createdAtRange?.[1]?.format('YYYY-MM-DD'),
      });
      setExportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('exportFailure');
    }
  };

  const downloadPersonnelImportTemplate = () => {
    const templateLink = document.createElement('a');

    templateLink.href = TEMPLATE_FILE_URLS.personnelImport;
    templateLink.target = '_blank';
    templateLink.rel = 'noopener noreferrer';
    document.body.appendChild(templateLink);
    templateLink.click();
    document.body.removeChild(templateLink);
  };

  const submitPersonnelImport = async () => {
    if (importFileList.length === 0) {
      return;
    }

    try {
      const currentFile = importFileList[0];
      const fileUrl = currentFile ? getUploadedFileUrl(currentFile) : '';

      // 人员导入需要先完成统一上传，再把上传后的真实 fileUrl 提交给导入任务接口。
      if (!fileUrl) {
        message.warning('文件上传中，请稍后再试');
        return;
      }

      setImportSubmitting(true);
      await importPersonnel({ fileUrl });
      handleCloseImportModal();
      setImportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('importFailure');
    } finally {
      setImportSubmitting(false);
    }
  };

  const submitPersonnelExport = async () => {
    try {
      // 人员导出接口与列表分页共用同一套筛选条件，这里直接沿用页面当前查询状态提交异步导出任务。
      await exportPersonnel({
        pageNo,
        pageSize,
        statusCategory: personnelModuleStatusCategoryMap[activeModuleTab],
        employeeStatus: getPersonStatusCode(selectedStatus),
        factoryId: selectedFactory,
        keyword: keyword.trim() || undefined,
        startDate: createdAtRange?.[0]?.format('YYYY-MM-DD'),
        endDate: createdAtRange?.[1]?.format('YYYY-MM-DD'),
      });
      setExportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('exportFailure');
    }
  };

  */

  const downloadPersonnelImportTemplate = () => {
    const templateLink = document.createElement('a');

    templateLink.href = TEMPLATE_FILE_URLS.personnelImport;
    templateLink.target = '_blank';
    templateLink.rel = 'noopener noreferrer';
    document.body.appendChild(templateLink);
    templateLink.click();
    document.body.removeChild(templateLink);
  };

  const submitPersonnelImport = async () => {
    if (importFileList.length === 0) {
      return;
    }

    try {
      const currentFile = importFileList[0];
      const fileUrl = currentFile ? getUploadedFileUrl(currentFile) : '';

      if (!fileUrl) {
        message.warning('文件上传中，请稍后再试');
        return;
      }

      setImportSubmitting(true);
      await importPersonnel({ fileUrl });
      handleCloseImportModal();
      setImportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('importFailure');
    } finally {
      setImportSubmitting(false);
    }
  };

  const submitPersonnelExport = async () => {
    try {
      await exportPersonnel({
        ...employmentDateFilters,
        pageNo,
        pageSize,
        statusCategory: personnelModuleStatusCategoryMap[activeModuleTab],
        employeeStatus: getPersonStatusCode(selectedStatus),
        factoryId: selectedFactory,
        keyword: keyword.trim() || undefined,
        startDate: createdAtRange?.[0]?.format('YYYY-MM-DD'),
        endDate: createdAtRange?.[1]?.format('YYYY-MM-DD'),
      });
      setExportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('exportFailure');
    }
  };

  // 根据入口提交人员或收款卡任务；仅传上传完成后的地址，不在前端解析 Excel。
  const handlePersonnelImportSubmit = async () => {
    if (importFileList.length === 0) {
      return;
    }

    try {
      const currentFile = importFileList[0];
      const fileUrl = currentFile ? getUploadedFileUrl(currentFile) : '';

      if (!fileUrl) {
        message.warning('文件上传中，请稍后再试');
        return;
      }

      setImportSubmitting(true);
      if (isPaymentCardImport) {
        await importPersonnelPaymentCard({ fileUrl });
      } else {
        await importPersonnel({ fileUrl });
      }
      handleCloseImportModal();
      setImportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('importFailure');
    } finally {
      setImportSubmitting(false);
    }
  };

  // 人员导出严格复用当前列表筛选条件，提交后由异步任务中心统一处理导出结果。
  const handlePersonnelExportSubmit = async () => {
    try {
      await exportPersonnel({
        ...employmentDateFilters,
        pageNo,
        pageSize,
        statusCategory: personnelModuleStatusCategoryMap[activeModuleTab],
        employeeStatus: getPersonStatusCode(selectedStatus),
        factoryId: selectedFactory,
        keyword: keyword.trim() || undefined,
        startDate: createdAtRange?.[0]?.format('YYYY-MM-DD'),
        endDate: createdAtRange?.[1]?.format('YYYY-MM-DD'),
      });
      setExportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('exportFailure');
    }
  };

  // 导入模板由后端约定的固定地址提供，前端只负责触发浏览器下载。
  const handlePersonnelImportTemplateDownload = () => {
    // 收款卡使用独立模板，普通人员模板下载流程保持原有行为。
    if (isPaymentCardImport) {
      triggerRemoteFileDownload(TEMPLATE_FILE_URLS.personnelPaymentImport);
      return;
    }
    const templateLink = document.createElement('a');

    templateLink.href = TEMPLATE_FILE_URLS.personnelImport;
    templateLink.target = '_blank';
    templateLink.rel = 'noopener noreferrer';
    document.body.appendChild(templateLink);
    templateLink.click();
    document.body.removeChild(templateLink);
  };

  const handleViewImportRecord = () => {
    setTaskNoticeType(null);
    navigate('/tasks/import');
  };

  const handleViewExportRecord = () => {
    setTaskNoticeType(null);
    navigate('/tasks/export');
  };

  const handleSubmitBatchEditPolicy = async (values: BatchEditPolicyFormValues) => {
    if (!values.factoryId || !values.policyType) {
      return;
    }

    await batchUpdatePersonnelPolicy({
      factoryId: values.factoryId,
      channelId: values.channelId,
      objectType: mapBatchPolicyObjectTypeToCode(values.objectType),
      policyType: mapPersonnelPolicyTypeToCode(values.policyType),
      userPolicyDetail: values.userPolicyDetail,
      channelPolicyDetail: values.channelPolicyDetail,
    });

    // 批量政策更新成功后刷新列表，让政策不完整标记和政策展示以服务端最新结果为准。
    message.success('批量编辑政策成功');
    setBatchEditPolicyOpen(false);
    setListRefreshKey((currentKey) => currentKey + 1);
  };

  const handleSubmitSupplementEmployeeNo = async (values: { employeeNo: string }) => {
    if (!selectedSupplementEmployeeNoRecord) {
      return;
    }

    try {
      setSupplementEmployeeNoSubmitting(true);
      const employeeNo = values.employeeNo.trim();

      // 补录员工编号改为先提交真实接口，由后端执行系统唯一性等业务校验，成功后再同步本地展示。
      await supplementPersonnelEmployeeNo(selectedSupplementEmployeeNoRecord.id, { employeeNo });
      selectedSupplementEmployeeNoRecord.employeeNo = employeeNo;
      setPersonnelList((currentList) =>
        currentList.map((item) =>
          item.id === selectedSupplementEmployeeNoRecord.id
            ? {
                ...item,
                employeeNo,
              }
            : item,
        ),
      );

      const onboardedStatusRecord = selectedSupplementEmployeeNoRecord.statusRecords?.find(
        (item) => item.type === 'onboarded',
      );

      if (onboardedStatusRecord) {
        onboardedStatusRecord.employeeNo = employeeNo;
      }

      message.success('补录成功');
      setSupplementEmployeeNoRecordId(null);
      setListRefreshKey((currentKey) => currentKey + 1);
    } finally {
      setSupplementEmployeeNoSubmitting(false);
    }
  };

  const handleSubmitPersonnelAdvance = async (values: {
    businessType: AdvanceBusinessTypeCode;
    costType: AdvanceCostTypeCode;
    amount: number;
    remark?: string;
  }) => {
    if (!selectedAddAdvanceRecord) {
      return;
    }

    if (!selectedAddAdvanceRecord.channelId) {
      message.error('人员列表缺少渠道ID，无法添加垫付记录');
      return;
    }

    await createPersonAdvance({
      amount: values.amount,
      // 添加垫付记录的渠道 ID 必须取人员列表新增的 channelId，禁止使用空值或其它来源兜底。
      channelId: selectedAddAdvanceRecord.channelId,
      channelUserId: selectedAddAdvanceRecord.id,
      businessType: values.businessType,
      costType: values.costType,
      remark: values.remark,
    });

    message.success('新增成功');
    setAddAdvanceRecordId(null);
    setListRefreshKey((currentKey) => currentKey + 1);
  };

  const handleSubmitSupplementPaymentCard = async (values: {
    bankCardFileList?: UploadFile[];
    bankCardNo: string;
    bankName: string;
    payeeName: string;
    paymentMethod: '本人收款' | '他人代收';
    proxyIdCardNo?: string;
    proxyPhone?: string;
  }) => {
    if (!selectedSupplementPaymentCardRecord) {
      return;
    }

    try {
      setSupplementPaymentCardSubmitting(true);
      const bankCardImageUrl =
        getUploadedFileUrl(values.bankCardFileList?.[0]) ||
        selectedSupplementPaymentCardRecord.bankCardImageUrl ||
        undefined;
      // 补录收款卡的收款人只取用户填写值，不再用人员姓名自动兜底。
      const payeeName = values.payeeName.trim();
      const proxyIdCardNo = values.paymentMethod === '他人代收' ? values.proxyIdCardNo?.trim() : undefined;
      const proxyPhone = values.paymentMethod === '他人代收' ? values.proxyPhone?.trim() : undefined;

      // 补录收款卡先提交真实接口，由后端校验收款方式、银行卡图片和代收人信息后再同步页面展示。
      await supplementPersonnelPaymentCard(selectedSupplementPaymentCardRecord.id, {
        paymentMethod: mapPersonnelPaymentMethodToCode(values.paymentMethod),
        // 补录收款卡允许不上传图片，后端只接收用户实际提供或历史已有的收款卡 URL。
        bankCardImageUrl,
        payeeName,
        bankCardNo: values.bankCardNo.trim(),
        bankName: values.bankName.trim(),
        proxyIdCardNo,
        proxyPhone,
      });

      selectedSupplementPaymentCardRecord.paymentMethod = values.paymentMethod;
      selectedSupplementPaymentCardRecord.bankCardImageUrl = bankCardImageUrl;
      selectedSupplementPaymentCardRecord.payeeName = payeeName;
      selectedSupplementPaymentCardRecord.bankCardNo = values.bankCardNo.trim();
      selectedSupplementPaymentCardRecord.bankName = values.bankName.trim();
      selectedSupplementPaymentCardRecord.proxyIdCardNo = proxyIdCardNo;
      selectedSupplementPaymentCardRecord.proxyPhone = proxyPhone;
      selectedSupplementPaymentCardRecord.onboardContactPhone =
        values.paymentMethod === '他人代收' ? proxyPhone : selectedSupplementPaymentCardRecord.phone;

      const onboardedStatusRecord = selectedSupplementPaymentCardRecord.statusRecords?.find(
        (item) => item.type === 'onboarded',
      );

      if (onboardedStatusRecord) {
        onboardedStatusRecord.paymentMethod = selectedSupplementPaymentCardRecord.paymentMethod;
        onboardedStatusRecord.bankCardImageUrl = selectedSupplementPaymentCardRecord.bankCardImageUrl;
        onboardedStatusRecord.payeeName = selectedSupplementPaymentCardRecord.payeeName;
        onboardedStatusRecord.bankCardNo = selectedSupplementPaymentCardRecord.bankCardNo;
        onboardedStatusRecord.bankName = selectedSupplementPaymentCardRecord.bankName;
        onboardedStatusRecord.proxyIdCardNo = selectedSupplementPaymentCardRecord.proxyIdCardNo;
        onboardedStatusRecord.proxyPhone = selectedSupplementPaymentCardRecord.proxyPhone;
        onboardedStatusRecord.onboardContactPhone = selectedSupplementPaymentCardRecord.onboardContactPhone;
      }

      message.success('补录成功');
      setSupplementPaymentCardRecordId(null);
      setListRefreshKey((currentKey) => currentKey + 1);
    } finally {
      setSupplementPaymentCardSubmitting(false);
    }
  };

  return (
    <PageContainer
      title="人员管理"
      bodyClassName=' h-[calc(100vh-220px)]'
      query={
        <div className="grid grid-cols-4 gap-8 gap-y-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">人员状态</span>
            <div className="min-w-0 flex-1">
              <SelectX
                allowClear
                className="w-full"
                options={statusOptions}
                placeholder="请选择人员状态"
                value={selectedStatus}
                onChange={(value) => {
                  setSelectedStatus((value as PersonStatus | undefined) || undefined);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">所属工厂</span>
            <div className="min-w-0 flex-1">
              <SelectX
                allowClear
                className="w-full"
                options={factoryOptions}
                optionFilterProp="label"
                placeholder="请选择所属工厂"
                showSearch
                value={selectedFactory}
                onChange={(value) => {
                  setSelectedFactory(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">录入时间</span>
            <Tooltip title={createdAtRangeTooltipTitle}>
              <div
                ref={createdAtRangePickerRef}
                className="min-w-0 flex-1"
                onFocusCapture={clearCreatedAtRangeTooltipTitle}
                onMouseEnter={clearCreatedAtRangeTooltipTitle}
              >
                <RangePicker
                  allowClear
                  className="zxd-date-picker w-full"
                  popupClassName="zxd-date-picker-dropdown"
                  value={createdAtRange}
                  onChange={(value) => {
                    setCreatedAtRange(value);
                    setPageNo(1);
                  }}
                />
              </div>
            </Tooltip>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">人员信息</span>
            <div className="min-w-0 flex-1">
              <QueryInput
                className="!w-full"
                placeholder="请输入人员姓名/身份证号"
                style={{ width: '100%' }}
                value={keywordInput}
                onChange={(event) => {
                  const nextKeyword = event.target.value;

                  setKeywordInput(nextKeyword);
                  keywordDebounceRef.current(nextKeyword);
                }}
              />
            </div>
          </div>
          {/* 两组日期沿用录入时间控件样式，变更及清空均从第一页重新查询。 */}
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">入职时间</span>
            <div className="min-w-0 flex-1">
              <RangePicker
                allowClear
                format="YYYY-MM-DD"
                className="zxd-date-picker w-full"
                popupClassName="zxd-date-picker-dropdown"
                value={employmentRange}
                onChange={(value) => {
                  // 入职日期变化后重置分页，防止保留旧页码造成空列表。
                  setEmploymentRange(value);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">离职时间</span>
            <div className="min-w-0 flex-1">
              <RangePicker
                allowClear
                format="YYYY-MM-DD"
                className="zxd-date-picker w-full"
                popupClassName="zxd-date-picker-dropdown"
                value={resignationRange}
                onChange={(value) => {
                  // 离职日期独立生效，清空时仅移除离职日期约束。
                  setResignationRange(value);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
        </div>
      }
      extra={
        <div className="w-full">
          <Tabs
            activeKey={activeModuleTab}
            className="zxd-personnel-detail-tabs zxd-personnel-detail-lists-tabs"
            items={personnelModuleTabItems}
            onChange={(key) => {
              const nextSearchParams = new URLSearchParams(searchParams);
              nextSearchParams.set('tab', key);
              setSearchParams(nextSearchParams);
              setPageNo(1);
            }}
          />

          <div className="mt-4 flex w-full items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-4">
              {/* 仅已入职页展示收款卡导入；按确认使用蓝底白字主色按钮，图标跟随文字颜色。 */}
              {activeModuleTab === 'onboarded' ? (
                <PermissionButton
                  className="!w-fit"
                  perm={PERMISSION_CODES.personnel.importPayment}
                  variant="primary"
                  onClick={() => {
                    setIsPaymentCardImport(true);
                    setImportModalOpen(true);
                  }}
                >
                  {Icons.exportIcon("currentColor")}
                  导入收款卡
                </PermissionButton>
              ) : null}
              {/* 各页签的导出统一使用白底黑字，图标跟随文字颜色。 */}
              {activeModuleTab === 'processing' ||
              activeModuleTab === 'onboarded' ||
              activeModuleTab === 'abandoned' ||
              activeModuleTab === 'all' ? (
                <PermissionButton
                  className="!w-fit !text-black"
                  perm={PERMISSION_CODES.personnel.export}
                  variant="default"
                  onClick={handlePersonnelExportSubmit}
                >
                  {Icons.importIcon("currentColor")}
                  导出
                </PermissionButton>
              ) : (
                <>
                  <PermissionButton
                    className="!w-fit"
                    perm={PERMISSION_CODES.personnel.create}
                    variant="primary"
                    // 新增完成或取消返回列表时，恢复入口处完整的筛选和分页状态。
                    onClick={() =>
                      navigate('/personnel/create', {
                        state: { returnTo: `${location.pathname}${location.search}` },
                      })
                    }
                  >
                    <PlusOutlined />
                    新增人员
                  </PermissionButton>
                  <PermissionButton
                    className="!w-fit"
                    perm={PERMISSION_CODES.personnel.import}
                    variant="default"
                    onClick={() => {
                      // 切回普通人员导入时重置入口类型，避免复用收款卡接口与模板。
                      setIsPaymentCardImport(false);
                      setImportModalOpen(true);
                    }}
                  >
                    {Icons.exportIcon("currentColor")}
                    导入人员
                  </PermissionButton>
                  <PermissionButton
                    className="!w-fit"
                    perm={PERMISSION_CODES.personnel.policy}
                    variant="default"
                    onClick={() => setBatchEditPolicyOpen(true)}
                  >
                    {Icons.personnelBatchEditIcon}
                    批量编辑政策
                  </PermissionButton>
                  <PermissionButton
                    className="!w-fit !text-black"
                    perm={PERMISSION_CODES.personnel.export}
                    variant="default"
                    onClick={handlePersonnelExportSubmit}
                  >
                    {Icons.importIcon("currentColor")}
                    导出
                  </PermissionButton>
                </>
              )}
            </div>
            {/* <span className="shrink-0 text-sm text-[rgba(129,137,153,0.9)]">共：{total}人</span> */}
          </div>
        </div>
      }
    >
      <TableX<PersonnelListItem>
        columns={columns}
        dataSource={personnelList}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        scroll={{ x: 1410 }}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
      />

      <SupplementEmployeeNoModal
        open={Boolean(selectedSupplementEmployeeNoRecord)}
        record={selectedSupplementEmployeeNoRecord}
        submitting={supplementEmployeeNoSubmitting}
        onCancel={() => setSupplementEmployeeNoRecordId(null)}
        onSubmit={handleSubmitSupplementEmployeeNo}
      />

      <SupplementPaymentCardModal
        open={Boolean(selectedSupplementPaymentCardRecord)}
        record={selectedSupplementPaymentCardRecord}
        submitting={supplementPaymentCardSubmitting}
        onCancel={() => setSupplementPaymentCardRecordId(null)}
        onSubmit={handleSubmitSupplementPaymentCard}
      />

      <FormModal
        confirmDisabled={importFileList.length === 0}
        confirmLoading={importSubmitting}
        open={importModalOpen}
        title={isPaymentCardImport ? '导入收款卡' : '导入人员'}
        width={442}
        onCancel={handleCloseImportModal}
        onConfirm={handlePersonnelImportSubmit}
      >
        {isPaymentCardImport ? (
          <NoticeCard items={[
            '如果导入前人员已录入收款卡信息，导入后将覆盖原有收款卡信息',
            '员工只有在【已入职 / 已离职】状态下才可录入收款卡信息，如果导入人员不在此状态下，将导入失败',
          ]} />
        ) : null}
        <Form form={importForm} layout="horizontal">
          <FormImportRecordField
            controlWidth={295}
            label={isPaymentCardImport ? '导入收款卡' : '人员名单'}
            labelWidth={85}
            name="fileList"
            required
            uploadProps={{
              fileNamePlaceholder: '#文件名称#.excel',
              onDownloadTemplate: handlePersonnelImportTemplateDownload,
              storageMode: 'TOS',
              useServerUpload: true,
              uploadButtonText: isPaymentCardImport ? '上传数据' : '上传名单',
            }}
          />
        </Form>
      </FormModal>

      <TaskNoticeModal
        actionText="查看导入记录"
        description="导入文件正在后台处理，您无需停留当前页面等待，可前往【导入记录】查看进度及结果。"
        open={importSuccessModalOpen}
        title="任务已提交"
        onAction={handleViewImportRecord}
        onCancel={() => setImportSuccessModalOpen(false)}
      />
      <TaskNoticeModal
        actionText="查看导出记录"
        description="由于数据较多，系统已在后台进行导出，您可退出当前页面进行其他操作，也可在【导出记录】列表查看任务并下载。"
        open={exportSuccessModalOpen}
        title="导出任务创建成功"
        onAction={handleViewExportRecord}
        onCancel={() => setExportSuccessModalOpen(false)}
      />
      <TaskNoticeModal
        actionText="查看导入记录"
        description="导入失败，请前往【导入记录】查看失败原因及处理结果。"
        open={taskNoticeType === 'importFailure'}
        status="error"
        title="导入失败"
        onAction={handleViewImportRecord}
        onCancel={() => setTaskNoticeType(null)}
      />
      <TaskNoticeModal
        actionText="查看导出记录"
        description="导出失败，请前往【导出记录】查看失败原因及处理结果。"
        open={taskNoticeType === 'exportFailure'}
        status="error"
        title="导出失败"
        onAction={handleViewExportRecord}
        onCancel={() => setTaskNoticeType(null)}
      />
      <BatchEditPolicyDrawer
        open={batchEditPolicyOpen}
        onCancel={() => setBatchEditPolicyOpen(false)}
        onSubmit={handleSubmitBatchEditPolicy}
      />
      <PersonnelAdvanceFormDrawer
        open={Boolean(selectedAddAdvanceRecord)}
        record={selectedAddAdvanceRecord}
        onCancel={() => setAddAdvanceRecordId(null)}
        onSubmit={handleSubmitPersonnelAdvance}
      />
      {/* 状态变更成功后由后端重新计算列表状态和派生数据，前端只触发重查不再本地模拟。 */}
      <PersonnelDetailDrawer
        defaultTab={detailDefaultTab}
        recordId={detailRecordId}
        loading={detailLoading}
        open={Boolean(detailRecordId)}
        record={selectedDetailRecord}
        onStatusChangeSuccess={refreshPersonnelListAndDetail}
        onCancel={() => {
          setDetailRecordId(null);
          setDetailRecord(null);
          setDetailLoading(false);
          setDetailDefaultTab('detail');
        }}
      />
    </PageContainer>
  );
}
