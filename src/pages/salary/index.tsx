import { useEffect, useMemo, useState } from 'react';
import { Space, message } from 'antd';
import dayjs from 'dayjs';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getFactoryOptions } from '@/api/factory';
import { completeSalary, exportSalaryDetail, getSalaryList } from '@/api/salary';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DatePickerX } from '@/components/DatePickerX';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { SelectX } from '@/components/SelectX';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { TaskNoticeModal } from '@/components/TaskNoticeModal';
import { PERMISSION_CODES, PERMISSIONS } from '@/domain/permission/permissionKeys';
import type { SalaryListItem } from '@/domain/salary/types';
import { parsePositiveInteger, readListState, writeListState } from '@/utils/listNavigation';

interface SalaryListState {
  pageNo?: number;
  pageSize?: number;
  selectedSalaryMonth?: string;
  selectedFactoryId?: string;
  selectedStatus?: SalaryListItem['status'];
}

interface SalaryColumnsOptions {
  onComplete: (record: SalaryListItem) => void;
  onExportDetail: (record: SalaryListItem) => void;
  onViewDetail: (record: SalaryListItem) => void;
}

function getColumns({ onComplete, onExportDetail, onViewDetail }: SalaryColumnsOptions): TableXColumnsType<SalaryListItem> {
  return [
    {
      title: '薪资所属月份',
      dataIndex: 'salaryMonth',
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      ellipsis: true,
    },
    {
      title: '发薪人数',
      dataIndex: 'payrollCount',
      render: (value: SalaryListItem['payrollCount'],  record) => <span onClick={() => onViewDetail(record)} className="text-[#424BE3] cursor-pointer">{value}</span>,
    },
    {
      title: '已发薪人数',
      dataIndex: 'paidCount',
      width: 150,
    },
    {
      title: '待发薪人数',
      dataIndex: 'pendingCount',
      width: 150,
    },
    {
      title: '核算状态',
      dataIndex: 'status',
      width: 150,
      render: (value: SalaryListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [PERMISSION_CODES.salary.detail, PERMISSIONS.salary, PERMISSION_CODES.salary.exportDetail],
      fixed: 'right',
      render: (_, record) => (
        <Space size={16}>
          <PermissionButton perm={PERMISSION_CODES.salary.detail} variant="link" onClick={() => onViewDetail(record)}>
            查看明细
          </PermissionButton>
          {record.status === '核算中' ? (
            <PermissionButton perm={PERMISSIONS.salary} variant="link" onClick={() => onComplete(record)}>
              核算完成
            </PermissionButton>
          ) : (
            <PermissionButton
              perm={PERMISSION_CODES.salary.exportDetail}
              variant="link"
              onClick={() => onExportDetail(record)}
            >
              导出明细
            </PermissionButton>
          )}
        </Space>
      ),
    },
  ];
}

export function SalaryPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialListState] = useState(() => readListState<SalaryListState>(searchParams));
  const [salaryList, setSalaryList] = useState<SalaryListItem[]>([]);
  const [factoryOptions, setFactoryOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(parsePositiveInteger(initialListState.pageNo?.toString() ?? null, 1));
  const [pageSize, setPageSize] = useState(parsePositiveInteger(initialListState.pageSize?.toString() ?? null, 10));
  const [total, setTotal] = useState(0);
  const [selectedSalaryMonth, setSelectedSalaryMonth] = useState(initialListState.selectedSalaryMonth);
  const [selectedFactoryId, setSelectedFactoryId] = useState(initialListState.selectedFactoryId);
  const [selectedStatus, setSelectedStatus] = useState<SalaryListItem['status'] | undefined>(initialListState.selectedStatus);
  const [confirmTarget, setConfirmTarget] = useState<SalaryListItem | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [exportSuccessModalOpen, setExportSuccessModalOpen] = useState(false);
  const [exportFailureModalOpen, setExportFailureModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // 薪资列表筛选和分页写入地址，详情页返回时仍落在原查询上下文。
    writeListState(setSearchParams, { pageNo, pageSize, selectedSalaryMonth, selectedFactoryId, selectedStatus });
  }, [pageNo, pageSize, selectedFactoryId, selectedSalaryMonth, selectedStatus, setSearchParams]);

  const statusOptions = useMemo(
    () => [
      { label: '核算中', value: '核算中' },
      { label: '已完成', value: '已完成' },
    ],
    [],
  );

  useEffect(() => {
    let active = true;

    // 薪资列表的工厂筛选改为真实工厂下拉，避免薪资分页已联调但筛选项仍依赖本地 mock 数据。
    getFactoryOptions({ isAll: true })
      .then((result) => {
        if (!active) {
          return;
        }

        setFactoryOptions(
          result.map((item) => ({
            label: item.factoryName,
            value: item.id,
          })),
        );
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setFactoryOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getSalaryList({
      pageNo,
      pageSize,
      salaryMonth: selectedSalaryMonth,
      factoryId: selectedFactoryId,
      status: selectedStatus,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setSalaryList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setSalaryList([]);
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
  }, [pageNo, pageSize, refreshKey, selectedFactoryId, selectedSalaryMonth, selectedStatus]);

  const handleConfirmComplete = async () => {
    if (!confirmTarget) {
      return;
    }

    try {
      setConfirmLoading(true);
      await completeSalary(confirmTarget.id);
      message.success('核算完成');
      setConfirmTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '核算完成失败');
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleExportDetail = async (record: SalaryListItem) => {
    try {
      // 列表操作里的“导出明细”按接口文档走异步导出任务，这里只透传该月薪资记录 ID。
      await exportSalaryDetail({
        salaryRecordId: record.id,
      });
      setExportSuccessModalOpen(true);
    } catch {
      setExportFailureModalOpen(true);
    }
  };

  const handleViewExportRecord = () => {
    setExportSuccessModalOpen(false);
    setExportFailureModalOpen(false);
    navigate('/tasks/export');
  };

  const columns = getColumns({
    onComplete: setConfirmTarget,
    onExportDetail: (record) => {
      void handleExportDetail(record);
    },
    onViewDetail: (record) =>
      // 薪资明细分页接口当前不返回头部摘要，先把列表已确认的摘要字段透传给详情页承接展示。
      navigate(`/salary/${record.id}`, {
        state: { summary: record, returnTo: `${location.pathname}${location.search}` },
      }),
  });

  return (
    <PageContainer
      title="员工薪资"
      extra={
        <div className="grid grid-cols-4 items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">薪资月份</span>
            <DatePickerX
              allowClear
              className="w-[264px]"
              format="YYYY-MM"
              picker="month"
              placeholder="请选择薪资月份"
              value={selectedSalaryMonth ? dayjs(selectedSalaryMonth, 'YYYY-MM') : null}
              onChange={(_, dateString) => {
                setSelectedSalaryMonth(typeof dateString === 'string' && dateString ? dateString : undefined);
                setPageNo(1);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">所属工厂</span>
            <SelectX
              allowClear
              className="w-[264px]"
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
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">核算状态</span>
            <SelectX<SalaryListItem['status']>
              allowClear
              className="w-[264px]"
              options={statusOptions}
              optionFilterProp="label"
              placeholder="请选择核算状态"
              showSearch
              value={selectedStatus}
              onChange={(value) => {
                setSelectedStatus(value || undefined);
                setPageNo(1);
              }}
            />
          </div>
        </div>
      }
    >
      <TableX<SalaryListItem>
        columns={columns}
        dataSource={salaryList}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        total={total}
        scroll={{ x: 1500 }}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
      />

      <ConfirmModal
        confirmLoading={confirmLoading}
        header="确定将此工资记录改为【核算完成】？"
        open={confirmTarget !== null}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmComplete}
      >
        更改为核算完成后，系统则认为该月此工厂的薪资已全部发放，数据无法再进行变更，请知悉
      </ConfirmModal>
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
        onCancel={() => setExportFailureModalOpen(false)}
        open={exportFailureModalOpen}
        status="error"
        title="导出失败"
      />
    </PageContainer>
  );
}
