import { useEffect, useState } from 'react';
import { Space, message } from 'antd';
import { getImportRecordList } from '@/api/task';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import type { ImportRecordListItem } from '@/domain/task/types';
import { triggerRemoteFileDownload } from '@/utils/download';

function getColumns(onDownload: (record: ImportRecordListItem) => void): TableXColumnsType<ImportRecordListItem> {
  return [
    {
      title: '导入文件',
      dataIndex: 'fileName',
      ellipsis: true,
    },
    {
      title: '导入状态',
      dataIndex: 'status',
      render: (value: ImportRecordListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '总数据',
      dataIndex: 'totalCount',
    },
    {
      title: '成功',
      dataIndex: 'successCount',
    },
    {
      title: '失败',
      dataIndex: 'failureCount',
      render: (value: number) => <span className={value > 0 ? 'text-[#FF6A6A]' : undefined}>{value}</span>,
    },
    {
      title: '导入者',
      dataIndex: 'operatorName',
      width: 200,
    },
    {
      title: '导入时间',
      dataIndex: 'importedAt',
      width: 220,
    },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [PERMISSION_CODES.importRecord.download],
      fixed: 'right',
      render: (_, record) => (
        <Space size={0}>
          <PermissionButton
            disabled={record.failureCount === 0 || !record.failureFileUrl}
            perm={PERMISSION_CODES.importRecord.download}
            variant="link"
            onClick={() => onDownload(record)}
          >
            下载失败明细
          </PermissionButton>
        </Space>
      ),
    },
  ];
}

export function ImportRecordPage() {
  const [list, setList] = useState<ImportRecordListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getImportRecordList({ pageNo, pageSize })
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
  }, [pageNo, pageSize]);

  const handleDownload = async (record: ImportRecordListItem) => {
    if (record.failureCount === 0 || !record.failureFileUrl) {
      return;
    }

    try {
      // 失败明细文件改为直接使用导入记录接口返回的 TOS 地址下载，不再额外请求旧的文件流接口。
      triggerRemoteFileDownload(record.failureFileUrl, `${record.fileName.replace(/\.(xlsx|xls|excel)$/i, '')}_失败明细.xlsx`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '下载失败明细失败');
    }
  };

  return (
    <PageContainer title="导入记录">
      <TableX<ImportRecordListItem>
        columns={getColumns(handleDownload)}
        dataSource={list}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 1400 }}
      />
    </PageContainer>
  );
}
