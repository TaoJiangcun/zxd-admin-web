import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { exportPersonnelAdvanceRecords, getPersonnelAdvanceRecords, getPersonnelDetailAdvanceRecords } from '@/api/personnel';
import { PermissionButton } from '@/components/PermissionButton';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { TaskNoticeModal } from '@/components/TaskNoticeModal';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import type { PersonnelAdvanceRecordItem, PersonnelDetailRecord } from '@/domain/personnel/types';
import Icons from '@/icons/Icons';

function formatAmount(value?: number) {
  if (value === undefined) {
    return '-';
  }

  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getColumns(): TableXColumnsType<PersonnelAdvanceRecordItem> {
  return [
    {
      title: '业务类型',
      dataIndex: 'businessType',
      width: 132,
    },
    {
      title: '费用类型',
      dataIndex: 'expenseType',
      width: 132,
      ellipsis: true,
    },
    {
      title: '操作金额',
      dataIndex: 'actionAmount',
      width: 132,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: '总垫付金额',
      dataIndex: 'totalAdvanceAmount',
      width: 156,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: '备注',
      dataIndex: 'remark',
      width: 132,
      ellipsis: true,
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      width: 132,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 176,
    },
  ];
}

interface PersonnelAdvanceRecordsPanelProps {
  record: PersonnelDetailRecord;
}

export function PersonnelAdvanceRecordsPanel({ record }: PersonnelAdvanceRecordsPanelProps) {
  const navigate = useNavigate();
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [advanceRecords, setAdvanceRecords] = useState<PersonnelAdvanceRecordItem[]>([]);
  const [total, setTotal] = useState(0);
  const [exportSuccessModalOpen, setExportSuccessModalOpen] = useState(false);

  const columns = useMemo(() => getColumns(), []);

  useEffect(() => {
    setPageNo(1);
  }, [record.id]);

  useEffect(() => {
    let active = true;

    // 垫付记录页签按人员 ID 独立请求分页，避免人员详情接口字段不全时仍展示旧兜底数据。
    setLoading(true);
    getPersonnelAdvanceRecords({
      pageIndex: pageNo,
      pageSize,
      channelUserId: record.id,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setAdvanceRecords(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setAdvanceRecords([]);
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
  }, [pageNo, pageSize, record.id]);

  const handleViewExportRecord = () => {
    setExportSuccessModalOpen(false);
    navigate('/tasks/export');
  };

  const handleSubmitExport = async () => {
    try {
      setExporting(true);
      // 人员垫付流水导出只提交当前人员 ID，后续有日期筛选时可继续复用同一组请求字段。
      await exportPersonnelAdvanceRecords({
        pageIndex: pageNo,
        pageSize,
        channelUserId: record.id,
      });
      setExportSuccessModalOpen(true);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        {/* 垫付记录导出使用白底黑字，图标跟随文字颜色；无权限时直接隐藏。 */}
        <PermissionButton
          className="!w-fit !text-black"
          loading={exporting}
          perm={PERMISSION_CODES.personnel.export}
          variant="default"
          onClick={handleSubmitExport}
        >
          {Icons.importIcon("currentColor")}
          导出
        </PermissionButton>
      </div>

      <TableX<PersonnelAdvanceRecordItem>
        className="mt-4"
        columns={columns}
        dataSource={advanceRecords}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        scroll={{ x: 992 }}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
      />

      <TaskNoticeModal
        actionText="查看导出记录"
        description="由于数据较多，系统已在后台进行导出，您可退出当前页面进行其他操作，也可在【导出记录】列表查看任务并下载。"
        open={exportSuccessModalOpen}
        title="导出任务创建成功"
        onAction={handleViewExportRecord}
        onCancel={() => setExportSuccessModalOpen(false)}
      />
    </>
  );
}
