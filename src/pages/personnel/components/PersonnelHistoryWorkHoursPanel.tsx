import { useEffect, useMemo, useState } from 'react';
import { message, Tooltip } from 'antd';
import { getPersonnelWorkHours } from '@/api/personnel';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import type { PersonnelDetailRecord, PersonnelHistoryWorkHourItem } from '@/domain/personnel/types';

function getColumns(): TableXColumnsType<PersonnelHistoryWorkHourItem> {
  return [
    {
      title: '月份',
      dataIndex: 'month',
      width: 160,
      render: (value: string) => value.replace(/_[ab]$/, ''),
    },
    {
      title: '绩效分数',
      dataIndex: 'performanceScore',
      width: 160,
    },
    {
      title: '工时',
      dataIndex: 'workHours',
      width: 140,
      render: (value?: string) => value ?? '-',
    },
    {
      title: '综合考核费',
      dataIndex: 'comprehensiveAssessmentFee',
      width: 100,
      render: (value?: string) => value ?? '-',
    },
  ];
}

interface PersonnelHistoryWorkHoursPanelProps {
  record: PersonnelDetailRecord;
}

function ReadonlyInfoItem({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex min-w-0">
      {/* 历史工时摘要标签固定宽度且禁止收缩，避免长姓名或渠道名称将标签挤压换行。 */}
      <div className="w-[70px] shrink-0 whitespace-nowrap text-sm leading-[22px] text-[#495366]">
        {label}：
      </div>
      <div className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[#141414]">
        <Tooltip placement="topLeft" title={value || '-'}>
          {value || '--'}
        </Tooltip>
      </div>
    </div>
  );
}

export function PersonnelHistoryWorkHoursPanel({ record }: PersonnelHistoryWorkHoursPanelProps) {
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [loading, setLoading] = useState(false);
  const [workHoursList, setWorkHoursList] = useState<PersonnelHistoryWorkHourItem[]>([]);
  const [total, setTotal] = useState(0);
  const columns = useMemo(() => getColumns(), []);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    setPageNo(1);
  }, [record.id]);

  useEffect(() => {
    let active = true;

    // 历史工时页签按人员 ID 独立请求分页，确保展示的是后端最新账单月份工时。
    setLoading(true);
    getPersonnelWorkHours(record.id, {
      pageIndex: pageNo,
      pageSize,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setWorkHoursList(result.list);
        setTotal(result.total);
      })
      .catch((err) => {
         messageApi.open({
          type: 'warning',
          content: err.msg,
          className: 'custom-class',
          style: {
            marginTop: '20vh',
            marginLeft: '60vw',
          },
        });
        if (!active) {
          return;
        }

        setWorkHoursList([]);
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

  return (
    <>
      <div className="grid grid-cols-3 gap-x-12 pb-6">
        <ReadonlyInfoItem label="人员姓名" value={record.name} />
        <ReadonlyInfoItem label="所属渠道" value={record.channelName} />
        <ReadonlyInfoItem label="人员状态" value={record.status} />
      </div>
      {contextHolder}
      <TableX<PersonnelHistoryWorkHourItem>
        columns={columns}
        dataSource={workHoursList}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        scroll={{ x: 500 }}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
      />
    </>
  );
}
