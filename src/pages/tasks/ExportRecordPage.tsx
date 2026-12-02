import { useEffect, useState } from 'react';
import { Space, message } from 'antd';
import { getExportRecordList } from '@/api/task';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import type { ExportRecordListItem } from '@/domain/task/types';
import { triggerRemoteFileDownload } from '@/utils/download';

function getColumns(onDownload: (record: ExportRecordListItem) => void): TableXColumnsType<ExportRecordListItem> {
  return [
    {
      title: '导出时间',
      dataIndex: 'exportedAt',
    },
    {
      title: '导出内容',
      dataIndex: 'exportContent',
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      ellipsis: true,
    },
    {
      title: '导出状态',
      dataIndex: 'status',
      render: (value: ExportRecordListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '导出者',
      dataIndex: 'operatorName',
      width: 160,
    },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [PERMISSION_CODES.exportRecord.download],
      fixed: 'right',
      render: (_, record) => (
        <Space size={0}>
          <PermissionButton
            disabled={!record.downloadAvailable || !record.fileUrl}
            perm={PERMISSION_CODES.exportRecord.download}
            variant="link"
            onClick={() => onDownload(record)}
          >
            下载文件
          </PermissionButton>
        </Space>
      ),
    },
  ];
}

export function ExportRecordPage() {
  const [list, setList] = useState<ExportRecordListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getExportRecordList({ pageNo, pageSize })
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

  const handleDownload = async (record: ExportRecordListItem) => {
    try {
      if (!record.downloadAvailable || !record.fileUrl) {
        message.error('当前导出文件暂不可下载');
        return;
      }

      // 导出记录列表接口已返回完整下载地址，页面直接复用后端提供的 fileUrl 下载即可。
      triggerRemoteFileDownload(record.fileUrl, record.fileName);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '下载导出文件失败');
    }
  };

  return (
    <PageContainer title="导出记录">
      <TableX<ExportRecordListItem>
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
        scroll={{ x: 1140 }}
      />
    </PageContainer>
  );
}
