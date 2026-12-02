import { useEffect, useMemo, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { Form, message, type TableColumnsType, type UploadFile } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  createAdvance,
  exportAdvance,
  getAdvanceList,
  getAdvancePersonOptions,
  importAdvance,
  type AdvanceFilterPersonOption,
} from '@/api/advance';
import { getChannelOptions } from '@/api/channel';
import { getPersonnelDetailRecord } from '@/api/personnel';
import { FormModal } from '@/components/FormModal';
import { FormImportRecordField } from '@/components/ImportRecordField';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { PersonSelectOption } from '@/components/PersonSelectOption';
import { SelectX } from '@/components/SelectX';
import { TableX } from '@/components/TableX';
import { TaskNoticeModal } from '@/components/TaskNoticeModal';
import { TEMPLATE_FILE_URLS } from '@/constants/templateFiles';
import type { AdvanceListItem } from '@/domain/advance/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import type { PersonIdentityOption } from '@/domain/personnel/constants';
import type { PersonnelDetailRecord } from '@/domain/personnel/types';
import Icons from '@/icons/Icons';
import { AdvanceFormModal } from '@/pages/advance/AdvanceFormModal';
import { PersonnelDetailDrawer } from '@/pages/personnel/PersonnelDetailDrawer';
import { triggerRemoteFileDownload } from '@/utils/download';
import { getUploadedFileUrl } from '@/utils/upload';

const filterPersonOption = (inputValue: string, option?: PersonIdentityOption) => {
  const keyword = inputValue.trim().toLowerCase();

  if (!keyword) {
    return true;
  }

  if (!option) {
    return false;
  }

  return option.label.toLowerCase().includes(keyword) || option.idCard.toLowerCase().includes(keyword);
};

function getColumns(onOpenAdvanceRecords: (record: AdvanceListItem) => void): TableColumnsType<AdvanceListItem> {
  return [
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      ellipsis: true,
    },
    {
      title: '所属人员',
      dataIndex: 'personName',
    },
    {
      title: '业务类型',
      dataIndex: 'businessType',
    },
    {
      title: '费用类型',
      dataIndex: 'expenseType',
      width: 160,
    },
    {
      title: '金额',
      dataIndex: 'amount',
      width: 140,
      render: (value: AdvanceListItem['amount'], record) => {
        const amountText = value === undefined ? '-' : value.toFixed(2);

        if (!record.channelUserId || value === undefined) {
          return amountText;
        }

        return (
          <PermissionButton
            disableWhenNoPermission
            perm={PERMISSION_CODES.personnel.detail}
            variant="link"
            className="!h-auto !p-0 !text-[#141414] !cursor-default"
            // onClick={() => onOpenAdvanceRecords(record)}
          >
            {amountText}
          </PermissionButton>
        );
      },
    },
    {
      title: '备注',
      dataIndex: 'remark',
      width: 280,
      ellipsis: true,
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      width: 100,
      ellipsis: true,
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      width: 160,
    },
  ];
}

export function AdvancePage() {
  type TaskNoticeType = 'importFailure' | 'exportFailure';

  const navigate = useNavigate();
  const [importForm] = Form.useForm<{ fileList?: UploadFile[] }>();
  const [advanceList, setAdvanceList] = useState<AdvanceListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [filterChannelOptions, setFilterChannelOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [allFilterPersonOptions, setAllFilterPersonOptions] = useState<AdvanceFilterPersonOption[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string>();
  const [selectedChannelUserId, setSelectedChannelUserId] = useState<string>();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importSuccessModalOpen, setImportSuccessModalOpen] = useState(false);
  const [exportSuccessModalOpen, setExportSuccessModalOpen] = useState(false);
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [taskNoticeType, setTaskNoticeType] = useState<TaskNoticeType | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [detailRecordId, setDetailRecordId] = useState<string | null>(null);
  const [detailRecord, setDetailRecord] = useState<PersonnelDetailRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);

  const importFileList = Form.useWatch('fileList', importForm) ?? [];

  const personOptions: PersonIdentityOption[] = useMemo(
    () =>
      // 列表里的所属人员筛选按你的最新要求始终展示全量候选，不再因为已选渠道做前端过滤。
      allFilterPersonOptions.map((item) => ({
        label: item.name,
        value: item.id,
        idCard: item.idCard,
      })),
    [allFilterPersonOptions],
  );

  useEffect(() => {
    let active = true;

    Promise.all([
      // 垫付资金筛选中的所属渠道改用真实渠道下拉，避免列表已联调但筛选项仍停留在 mock 名称。
      getChannelOptions(),
      // 列表筛选的所属人员改为直接走真实下拉接口，并且按你的要求不额外传查询参数。
      getAdvancePersonOptions(),
    ])
      .then(([channelResult, personResult]) => {
        if (!active) {
          return;
        }

        setFilterChannelOptions(
          channelResult.map((item) => ({
            label: item.name,
            value: item.id,
          })),
        );
        setAllFilterPersonOptions(personResult);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setFilterChannelOptions([]);
        setAllFilterPersonOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getAdvanceList({
      pageIndex: pageNo,
      pageSize,
      channelId: selectedChannelId,
      channelUserId: selectedChannelUserId,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setAdvanceList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setAdvanceList([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [pageNo, pageSize, reloadKey, selectedChannelId, selectedChannelUserId]);

  useEffect(() => {
    if (!detailRecordId) {
      setDetailRecord(null);
      setDetailLoading(false);
      return;
    }

    let active = true;

    // 从垫付资金金额进入人员详情时，只用真实详情接口回填，避免列表缺字段时拼装非后端真实兜底。
    setDetailRecord(null);
    setDetailLoading(true);

    getPersonnelDetailRecord(detailRecordId)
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

  const columns = useMemo(
    () =>
      getColumns((record) => {
        // 垫付金额是人员维度资金入口，点击后直接定位到人员详情里的垫付记录页签。
        setDetailRecordId(record.channelUserId);
      }),
    [],
  );

  const handleCloseImportModal = () => {
    importForm.resetFields();
    setImportModalOpen(false);
  };

  const handleCloseCreateModal = () => {
    setCreateModalOpen(false);
  };

  const handleDownloadTemplate = () => {
    // 垫付资金模板地址统一从常量文件读取，后续模板目录调整时只需要修改一处。
    triggerRemoteFileDownload(TEMPLATE_FILE_URLS.advanceImport, '垫付资金.xlsx');
  };

  const handleSubmitImport = async () => {
    if (importFileList.length === 0) {
      return;
    }

    try {
      setImportSubmitting(true);
      const uploadedFile = importFileList[0];
      const fileUrl = uploadedFile ? getUploadedFileUrl(uploadedFile) : '';

      if (!fileUrl) {
        message.error('请先完成文件上传');
        return;
      }

      // 垫付资金导入按接口文档提交上传后的 fileUrl，后端异步处理导入结果。
      await importAdvance({ fileUrl });
      handleCloseImportModal();
      setImportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('importFailure');
    } finally {
      setImportSubmitting(false);
    }
  };

  const handleViewImportRecord = () => {
    setTaskNoticeType(null);
    navigate('/tasks/import');
  };

  const handleSubmitExport = async () => {
    try {
      // 垫付资金导出复用当前筛选条件，所属渠道和所属人员都允许留空后导出全部数据。
      await exportAdvance({
        channelId: selectedChannelId,
        channelUserId: selectedChannelUserId,
      });
      setExportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('exportFailure');
    }
  };

  const handleViewExportRecord = () => {
    setTaskNoticeType(null);
    navigate('/tasks/export');
  };

  const handleSubmitCreate = async (values: Parameters<typeof createAdvance>[0]) => {
    await createAdvance(values);
    message.success('新增成功');
    setCreateModalOpen(false);
    setPageNo(1);
    setReloadKey((currentValue) => currentValue + 1);
  };

  const refreshAdvanceListAndDetail = () => {
    // 从垫付资金入口进入人员详情后，如在抽屉内产生状态或 OCR 更新，同步刷新列表和当前详情。
    setReloadKey((currentValue) => currentValue + 1);
    setDetailRefreshKey((currentValue) => currentValue + 1);
  };

  return (
    <PageContainer
      title="垫付资金"
      extra={
        <div className="flex w-full justify-between flex-wrap">
          <div className="flex gap-4">
            <PermissionButton
              perm={PERMISSION_CODES.advance.create}
              variant="primary"
              className="!w-fit"
              onClick={() => setCreateModalOpen(true)}
            >
              <PlusOutlined />
              新增垫付记录
            </PermissionButton>
            <PermissionButton
              perm={PERMISSION_CODES.advance.import}
              variant="default"
              className="!w-fit"
              onClick={() => setImportModalOpen(true)}
            >
              {Icons.exportIcon("currentColor")}
              导入垫付记录
            </PermissionButton>
            {/* 导出使用白底黑字，与其他页面的同名按钮保持一致。 */}
            <PermissionButton
              perm={PERMISSION_CODES.advance.export}
              variant="default"
              className="!w-fit !text-black"
              onClick={handleSubmitExport}
            >
              {Icons.importIcon("currentColor")}
              导出
            </PermissionButton>
          </div>
          <div className="flex gap-8">
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm leading-[22px] text-[#495366]">
                所属渠道
              </span>
              <SelectX
                allowClear
                className="w-[222px]"
                options={filterChannelOptions}
                showSearch
                optionFilterProp="label"
                placeholder="请选择所属渠道"
                value={selectedChannelId}
                onChange={(value) => {
                  // 渠道筛选只更新渠道条件，所属人员筛选不再跟随渠道切换被前端联动清空。
                  setSelectedChannelId(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm leading-[22px] text-[#495366]">
                所属人员
              </span>
              <SelectX<string, PersonIdentityOption>
                allowClear
                className="w-[222px]"
                filterOption={filterPersonOption}
                options={personOptions}
                optionRender={({ data }) => <PersonSelectOption name={data.label} secondaryText={data.idCard} />}
                showSearch
                placeholder="请选择所属人员"
                value={selectedChannelUserId}
                onChange={(value) => {
                  setSelectedChannelUserId(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
        </div>
      }
    >
      <TableX<AdvanceListItem>
        columns={columns}
        dataSource={advanceList}
        loading={loading}
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 1296 }}
      />
      <FormModal
        open={importModalOpen}
        title="导入垫付记录"
        width={442}
        confirmDisabled={importFileList.length === 0}
        confirmLoading={importSubmitting}
        onCancel={handleCloseImportModal}
        onConfirm={handleSubmitImport}
      >
        <Form form={importForm} layout="horizontal">
          <FormImportRecordField
            controlWidth={295}
            label="上传记录"
            labelWidth={85}
            name="fileList"
            required
            uploadProps={{
              fileNamePlaceholder: '#文件名称#.excel',
              // 导入文件先走统一上传到 TOS，再把上传返回的文件地址提交给垫付资金导入接口。
              useServerUpload: true,
              storageMode: 'TOS',
              onDownloadTemplate: handleDownloadTemplate,
            }}
          />
        </Form>
      </FormModal>
      <AdvanceFormModal
        channelOptions={filterChannelOptions}
        onCancel={handleCloseCreateModal}
        onSubmit={handleSubmitCreate}
        open={createModalOpen}
      />
      <PersonnelDetailDrawer
        defaultTab="advanceRecords"
        recordId={detailRecordId}
        loading={detailLoading}
        open={Boolean(detailRecordId)}
        record={detailRecord}
        onStatusChangeSuccess={refreshAdvanceListAndDetail}
        onCancel={() => {
          setDetailRecordId(null);
          setDetailRecord(null);
          setDetailLoading(false);
        }}
      />
      <TaskNoticeModal
        actionText="查看导入记录"
        description="导入文件正在后台处理，您无需停留当前页面等待，可前往【导入记录】查看进度及结果。"
        onAction={handleViewImportRecord}
        onCancel={() => setImportSuccessModalOpen(false)}
        open={importSuccessModalOpen}
        title="任务已提交"
      />
      <TaskNoticeModal
        actionText="查看导出记录"
        description="由于数据较多，系统已在后台进行导出，您可退出当前页面进行其他操作，也可在【导出记录】列表查看任务并下载"
        onAction={handleViewExportRecord}
        onCancel={() => setExportSuccessModalOpen(false)}
        open={exportSuccessModalOpen}
        title="导出任务创建成功"
      />
      <TaskNoticeModal
        actionText="查看导入记录"
        description="导入失败，请前往【导入记录】查看失败原因及处理结果。"
        onAction={handleViewImportRecord}
        onCancel={() => setTaskNoticeType(null)}
        open={taskNoticeType === 'importFailure'}
        status="error"
        title="导入失败"
      />
      <TaskNoticeModal
        actionText="查看导出记录"
        description="导出失败，请前往【导出记录】查看失败原因及处理结果。"
        onAction={handleViewExportRecord}
        onCancel={() => setTaskNoticeType(null)}
        open={taskNoticeType === 'exportFailure'}
        status="error"
        title="导出失败"
      />
    </PageContainer>
  );
}
