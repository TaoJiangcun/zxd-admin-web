import { useEffect, useState } from 'react';
import { EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { Image, message, Space } from 'antd';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { deleteChannel, getChannelList } from '@/api/channel';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import type { ChannelListItem } from '@/domain/channel/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';
import { hasPermission } from '@/domain/permission/hasPermission';
import { parsePositiveInteger, readListState, writeListState } from '@/utils/listNavigation';

interface ChannelListState {
  pageNo?: number;
  pageSize?: number;
}

interface ChannelColumnsOptions {
  onDelete: (record: ChannelListItem) => void;
  onEdit: (record: ChannelListItem) => void;
}

function getColumns({ onDelete, onEdit }: ChannelColumnsOptions): TableXColumnsType<ChannelListItem> {
  return [
    {
      title: '渠道名称',
      dataIndex: 'name',
      width: 180,
      fixed: 'left',
      ellipsis: true,
    },
    {
      title: '负责人',
      width: 180,
      dataIndex: 'ownerName',
    },
    {
      title: '联系方式',
      dataIndex: 'contactPhone',
      width: 160,
    },
    {
      title: '营业执照',
      dataIndex: 'businessLicenseUrl',
      width: 160,
      render: (value: string, record) => (
        <Image
          src={value}
          alt={`${record.name}营业执照`}
          width={60}
          height={42}
          wrapperClassName="overflow-hidden rounded"
          preview={{
            mask: (
              <span className="flex h-full w-full items-center justify-center text-base">
                <EyeOutlined />
              </span>
            ),
          }}
        />
      ),
    },
    {
      title: '合作方式',
      dataIndex: 'cooperationModes',
      width: 180,
      render: (value: ChannelListItem['cooperationModes']) => value.join('、') || '-',
    },
    {
      title: '渠道成员',
      width: 188,
      dataIndex: 'memberNames',
      ellipsis: true,
    },
    {
      title: '结算账户名称',
      dataIndex: 'settlementAccountName',
      width: 188,
      ellipsis: true,
    },
    {
      title: '账户号',
      dataIndex: 'accountNo',
      width: 188,
      ellipsis: true,
    },
    {
      title: '开户行',
      dataIndex: 'bankName',
      width: 128,
      ellipsis: true,
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      width: 128,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 168,
    },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [PERMISSION_CODES.channel.update, PERMISSION_CODES.channel.delete],
      fixed: 'right',
      render: (_, record) => (
        <Space size={16}>
          <PermissionButton perm={PERMISSION_CODES.channel.update} variant="link" onClick={() => onEdit(record)}>
            编辑
          </PermissionButton>
          <PermissionButton perm={PERMISSION_CODES.channel.delete} variant="link" onClick={() => onDelete(record)}>
            删除
          </PermissionButton>
        </Space>
      ),
    },
  ];
}

export function ChannelPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialListState] = useState(() => readListState<ChannelListState>(searchParams));
  const [channelList, setChannelList] = useState<ChannelListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(parsePositiveInteger(initialListState.pageNo?.toString() ?? null, 1));
  const [pageSize, setPageSize] = useState(parsePositiveInteger(initialListState.pageSize?.toString() ?? null, 10));
  const [total, setTotal] = useState(0);
    const permissionState = usePermissionStore();
    const userPermissions = useUserStore((state) => state.user?.permissions);
    const hasCurrentPermission = hasPermission(
      {
        ...permissionState,
        permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
      },
      PERMISSION_CODES.channel.create,
    );
  const [deleteTarget, setDeleteTarget] = useState<ChannelListItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // 渠道列表暂时只有分页状态，也需随编辑、新增子页面一起保留。
    writeListState(setSearchParams, { pageNo, pageSize });
  }, [pageNo, pageSize, setSearchParams]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getChannelList({ pageNo, pageSize })
      .then((result) => {
        if (!active) return;
        setChannelList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) return;
        setChannelList([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pageNo, pageSize, refreshKey]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      setDeleteSubmitting(true);
      await deleteChannel(deleteTarget.id);
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
      message.success("删除渠道成功")
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const columns = getColumns({
    onDelete: (record) => setDeleteTarget(record),
    onEdit: (record) =>
      navigate(`/channel/${record.id}/edit`, {
        state: { returnTo: `${location.pathname}${location.search}` },
      }),
  });

  return (
    <PageContainer
      title="渠道管理"
      extra={
        hasCurrentPermission && <PermissionButton perm={PERMISSION_CODES.channel.create} variant="primary" className="!w-[108px]" onClick={() => navigate('/channel/create', { state: { returnTo: `${location.pathname}${location.search}` } })}>
          <PlusOutlined />
          新增渠道
        </PermissionButton>
      }
    >
      <TableX<ChannelListItem>
        columns={columns}
        dataSource={channelList}
        loading={loading}
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 1668 }}
      />
      <ConfirmModal
        confirmLoading={deleteSubmitting}
        header="确定删除此渠道吗？"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        open={deleteTarget !== null}
      />
    </PageContainer>
  );
}
