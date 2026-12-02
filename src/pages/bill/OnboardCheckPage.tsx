import debounce from 'lodash/debounce';
import { useEffect, useRef, useState } from 'react';
import { ExportOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { exportOnboardCheckList, getOnboardCheckList } from '@/api/bill';
import { getChannelOptions } from '@/api/channel';
import { getFactoryOptions } from '@/api/factory';
import { DatePickerX } from '@/components/DatePickerX';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { QueryInput } from '@/components/QueryInput';
import { SelectX } from '@/components/SelectX';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { TaskNoticeModal } from '@/components/TaskNoticeModal';
import type { OnboardCheckListItem } from '@/domain/bill/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';
import { hasPermission } from '@/domain/permission/hasPermission';

// 渠道对账筛选当前沿用页面既有文案，value 按人员状态机中的后端编码提交。
const personStatusOptions = [
  { label: '已进场', value: 2 },
  { label: '已体检', value: 3 },
  { label: '待复查', value: 4 },
  { label: '已入职', value: 7 },
  { label: '已离职', value: 8 },
];

// 政策类型编码在接口文档中已明确：1=长线政策，2=短线政策。
const policyTypeOptions = [
  { label: '长线政策', value: 1 },
  { label: '短线政策', value: 2 },
];

function formatAmount(value?: number) {
  if (value === undefined) {
    return '-';
  }

  return value.toFixed(2);
}

function getColumns(): TableXColumnsType<OnboardCheckListItem> {
  return [
    {
      title: '人员姓名',
      dataIndex: 'personName',
      ellipsis: true,
      width: 150,
    },
    {
      title: '人员状态',
      dataIndex: 'personStatus',
      width: 110,
      render: (value: OnboardCheckListItem['personStatus']) => <StatusTag value={value} />,
    },
    {
      title: '员工编号',
      dataIndex: 'employeeNo',
      ellipsis: true,
      width: 120,
    },
    {
      title: '录入时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      title: '入职时间',
      dataIndex: 'onboardAt',
      width: 180,
    },
    {
      title: '离职时间',
      dataIndex: 'leaveAt',
      width: 180,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      width: 180,
      ellipsis: true,
    },
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      width: 150,
      ellipsis: true,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      width: 220,
    },
    {
      title: '民族',
      dataIndex: 'ethnicity',
      width: 70,
    },
    {
      title: '性别',
      dataIndex: 'gender',
      width: 70,
    },
    {
      title: '年龄',
      dataIndex: 'age',
      width: 70,
      render: (value?: number) => value ?? '-',
    },
    {
      title: '电话',
      dataIndex: 'phone',
      width: 140,
    },
    {
      title: '到厂方式',
      dataIndex: 'arrivalMethod',
      width: 100,
    },
    {
      title: '车费',
      dataIndex: 'fare',
      width: 100,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: '收回车费',
      dataIndex: 'recoveredFare',
      width: 100,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: '员工政策类型',
      dataIndex: 'policyType',
      width: 120,
      ellipsis: true,
    },
    {
      title: '员工政策',
      dataIndex: 'employeePolicy',
      width: 180,
      ellipsis: true,
    },
    {
      title: '渠道政策',
      dataIndex: 'channelPolicy',
      width: 180,
      ellipsis: true,
    },
    {
      title: '累计工时',
      dataIndex: 'totalHours',
      width: 150,
      titleTooltip: '员工截止到当前时间的工时',
      render: (value?: string) => value ?? '-',
    },
    {
      title: '结算状态',
      dataIndex: 'settlementStatus',
      width: 100,
      fixed: 'right',
      render: (value: OnboardCheckListItem['settlementStatus']) => (value ? <StatusTag value={value} /> : '-'),
    },
  ];
}

export function OnboardCheckPage() {
  const navigate = useNavigate();
  const [list, setList] = useState<OnboardCheckListItem[]>([]);
  const [channelOptions, setChannelOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [factoryOptions, setFactoryOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [entryMonth, setEntryMonth] = useState(dayjs().subtract(1, 'month').format('YYYY-MM'));
  const [selectedChannelId, setSelectedChannelId] = useState<string>();
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>();
  const [selectedPersonStatus, setSelectedPersonStatus] = useState<number>();
  const [selectedPolicyType, setSelectedPolicyType] = useState<number>();
  const [personKeywordInput, setPersonKeywordInput] = useState('');
  const [personKeyword, setPersonKeyword] = useState('');
  const [exportSuccessModalOpen, setExportSuccessModalOpen] = useState(false);
  const [taskNoticeType, setTaskNoticeType] = useState<'exportFailure' | null>(null);
 const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);
  const hasCurrentPermission = hasPermission(
    {
      ...permissionState,
      permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
    },
    PERMISSION_CODES.onboardCheck.export,
  );
  const personKeywordDebounceRef = useRef(
    // 渠道对账的人员信息查询同样改为输入即时回显、接口延后触发，避免每个按键都刷新列表。
    debounce((nextKeyword: string) => {
      setPersonKeyword(nextKeyword);
      setPageNo(1);
    }, 300),
  );

  useEffect(() => {
    let active = true;

    Promise.all([
      // 所属渠道下拉统一使用渠道 options 接口，避免用分页列表接口承载筛选选项。
      getChannelOptions(),
      // 工厂筛选需要覆盖全部工厂，因此这里显式传入 isAll=true。
      getFactoryOptions({ isAll: true }),
    ])
      .then(([channelResult, factoryResult]) => {
        if (!active) {
          return;
        }

        setChannelOptions(
          channelResult.map((item) => ({
            label: item.name,
            value: item.id,
          })),
        );
        setFactoryOptions(
          factoryResult.map((item) => ({
            label: item.factoryName,
            value: item.id,
          })),
        );
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setChannelOptions([]);
        setFactoryOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      // 页面卸载时清理未执行的防抖任务，避免离开渠道对账页后仍继续触发查询请求。
      personKeywordDebounceRef.current.cancel();
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getOnboardCheckList({
      pageNo,
      pageSize,
      entryMonth,
      channelId: selectedChannelId,
      factoryId: selectedFactoryId,
      employeeStatus: selectedPersonStatus,
      policyType: selectedPolicyType,
      personKeyword: personKeyword.trim() || undefined,
    })
      .then((result) => {
        if (!active) {
          return;
        }
        setList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setList([]);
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
  }, [entryMonth, pageNo, pageSize, personKeyword, selectedChannelId, selectedFactoryId, selectedPersonStatus, selectedPolicyType]);

  const handleSubmitExport = async () => {
    try {
      await exportOnboardCheckList({
        pageNo,
        pageSize,
        entryMonth,
        channelId: selectedChannelId,
        factoryId: selectedFactoryId,
        employeeStatus: selectedPersonStatus,
        policyType: selectedPolicyType,
        personKeyword: personKeyword.trim() || undefined,
      });
      setExportSuccessModalOpen(true);
    } catch {
      setTaskNoticeType('exportFailure');
    }
  };

  const handleViewExportRecord = () => {
    setExportSuccessModalOpen(false);
    navigate('/tasks/export');
  };

  // 渠道对账筛选区是两行表单，内容区高度需要额外扣除筛选卡高度，避免页面外层和表格容器出现双重纵向滚动条。
  const contentBodyClassName = '!h-[calc(100vh-252px)]';

  return (
    <PageContainer
      bodyClassName={contentBodyClassName}
      title="渠道对账"
      query={
        <div className="grid grid-cols-4 gap-8 gap-y-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">录入时间</span>
            <div className="min-w-0 flex-1">
              <DatePickerX
                allowClear={false}
                className="w-full"
                format="YYYY-MM"
                picker="month"
                value={dayjs(entryMonth, 'YYYY-MM')}
                onChange={(value) => {
                  const nextValue = value as Dayjs | null;

                  setEntryMonth((nextValue ?? dayjs().subtract(1, 'month')).format('YYYY-MM'));
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">所属渠道</span>
            <div className="min-w-0 flex-1">
              <SelectX
                allowClear
                className="w-full"
                options={channelOptions}
                optionFilterProp="label"
                placeholder="请选择所属渠道"
                showSearch
                value={selectedChannelId}
                onChange={(value) => {
                  setSelectedChannelId(value || undefined);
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
                value={selectedFactoryId}
                onChange={(value) => {
                  setSelectedFactoryId(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">人员状态</span>
            <div className="min-w-0 flex-1">
              <SelectX<number>
                allowClear
                className="w-full"
                options={personStatusOptions}
                placeholder="请选择人员状态"
                value={selectedPersonStatus}
                onChange={(value) => {
                  setSelectedPersonStatus(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">政策类型</span>
            <div className="min-w-0 flex-1">
              <SelectX<number>
                allowClear
                className="w-full"
                options={policyTypeOptions}
                placeholder="请选择政策类型"
                value={selectedPolicyType}
                onChange={(value) => {
                  setSelectedPolicyType(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">人员信息</span>
            <div className="min-w-0 flex-1">
              <QueryInput
                className="!w-full"
                style={{
                  width: '100%'
                }}
                placeholder="姓名/身份证尾号/员工编号"
                value={personKeywordInput}
                onChange={(event) => {
                  const nextKeyword = event.target.value;

                  setPersonKeywordInput(nextKeyword);
                  personKeywordDebounceRef.current(nextKeyword);
                }}
              />
            </div>
          </div>
        </div>
      }
      extra={
        // 对账导出沿用默认白底按钮，文字与图标统一显示为黑色。
        hasCurrentPermission && <PermissionButton perm={PERMISSION_CODES.onboardCheck.export} variant="default" className="!w-fit !text-black" onClick={handleSubmitExport}>
          <ExportOutlined />
          导出
        </PermissionButton>
      }
    >
      <TableX<OnboardCheckListItem>
        columns={getColumns()}
        dataSource={list}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 2600 }}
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
