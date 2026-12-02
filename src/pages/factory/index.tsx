import { useEffect, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { Space, message } from 'antd';
import { createFactory, getFactoryList, toggleFactoryStatus, updateFactory } from '@/api/factory';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { FACTORY_ACTIVE_STATUS, FACTORY_PAUSED_STATUS, type FactoryListItem } from '@/domain/factory/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { FactoryFormModal, type FactoryFormValues } from './FactoryFormModal';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';
import { hasPermission } from '@/domain/permission/hasPermission';

export function FactoryPage() {
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [factoryList, setFactoryList] = useState<FactoryListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingFactoryId, setEditingFactoryId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<FactoryListItem | null>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);
  const hasCurrentPermission = hasPermission(
    {
      ...permissionState,
      permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
    },
    PERMISSION_CODES.factory.create,
  );
  useEffect(() => {
    let active = true;

    setLoading(true);
    getFactoryList({ pageIndex: pageNo, pageSize })
      .then((result) => {
        if (!active) return;

        setFactoryList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) return;

        setFactoryList([]);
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
  }, [pageNo, pageSize, reloadVersion]);

  const reloadCurrentPage = () => {
    // 同页刷新时通过版本号触发重新请求，避免把用户当前分页位置重置掉。
    setReloadVersion((current) => current + 1);
  };

  const refreshFactoryListAfterCreate = () => {
    // 新增成功后统一回到第一页再拉真实列表，保证新增记录展示顺序以后端分页结果为准。
    if (pageNo === 1) {
      reloadCurrentPage();
      return;
    }

    setPageNo(1);
  };

  const handleCreateFactory = async (values: FactoryFormValues) => {
    await createFactory({
      factoryName: values.name.trim(),
      factoryLocationCode: values.locationCode,
    });
    refreshFactoryListAfterCreate();
    setFormOpen(false);
    message.success('工厂新增成功');
  };

  const handleEditFactory = async (values: FactoryFormValues) => {
    const targetId = editingFactoryId;

    if (!targetId) {
      return;
    }

    await updateFactory(targetId, {
      factoryName: values.name.trim(),
      factoryLocationCode: values.locationCode,
    });
    // 编辑成功后刷新当前分页，保证列表展示以后端真实保存结果为准。
    reloadCurrentPage();
    setFormOpen(false);
    setEditingFactoryId(null);
    message.success('工厂编辑成功');
  };

  const handleOpenCreate = () => {
    setFormMode('create');
    setEditingFactoryId(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (record: FactoryListItem) => {
    setFormMode('edit');
    setEditingFactoryId(record.id);
    setFormOpen(true);
  };

  const handleCancelForm = () => {
    setFormOpen(false);
    setEditingFactoryId(null);
  };

  const handleOpenStatusConfirm = (record: FactoryListItem) => {
    setStatusTarget(record);
  };

  const handleConfirmStatus = async () => {
    if (!statusTarget) {
      return;
    }

    try {
      setStatusSubmitting(true);
      const nextStatus = statusTarget.status === FACTORY_ACTIVE_STATUS ? FACTORY_PAUSED_STATUS : FACTORY_ACTIVE_STATUS;
      await toggleFactoryStatus(statusTarget.id);
      reloadCurrentPage();
      setStatusTarget(null);
      message.success(nextStatus === FACTORY_ACTIVE_STATUS ? '已继续合作' : '已暂停合作');
    } finally {
      setStatusSubmitting(false);
    }
  };

  const editingFactory = factoryList.find((item) => item.id === editingFactoryId);

  const columns: TableXColumnsType<FactoryListItem> = [
    { title: '工厂名称', dataIndex: 'name',  ellipsis: true },
    { title: '工厂所在地', dataIndex: 'address',  ellipsis: true },
    {
      title: '工厂状态',
      dataIndex: 'status',
      render: (value: FactoryListItem['status']) => <StatusTag value={value} />,
    },
    { title: '创建人', dataIndex: 'createdBy' },
    { title: '创建时间', dataIndex: 'createdAt' },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.factory.update,
        PERMISSION_CODES.factory.changeStatus,
        PERMISSION_CODES.factory.resumeCooperation,
      ],
      fixed: 'right',
      render: (_, record) => (
        <Space size={16}>
          <PermissionButton perm={PERMISSION_CODES.factory.update} variant="link" onClick={() => handleOpenEdit(record)}>
            编辑
          </PermissionButton>
          <PermissionButton
            perm={record.status === FACTORY_ACTIVE_STATUS ? PERMISSION_CODES.factory.changeStatus : PERMISSION_CODES.factory.resumeCooperation}
            variant="link"
            onClick={() => handleOpenStatusConfirm(record)}
          >
            {record.status === FACTORY_ACTIVE_STATUS ? '暂停合作' : '继续合作'}
          </PermissionButton>
        </Space>
      ),
    },
  ];

  return (
    <PageContainer
      title="工厂管理"
      extra={
        hasCurrentPermission && <PermissionButton perm={PERMISSION_CODES.factory.create} variant="primary" className="!w-[108px]" onClick={handleOpenCreate}>
          <PlusOutlined />
          新增工厂
        </PermissionButton>
      }
    >
      <TableX<FactoryListItem>
        columns={columns}
        dataSource={factoryList}
        loading={loading}
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 1180 }}
      />
      <FactoryFormModal
        open={formOpen}
        initialValues={
          editingFactory
            ? {
                name: editingFactory.name,
                location: editingFactory.location,
                locationCode: editingFactory.location[editingFactory.location.length - 1] ?? '',
              }
            : undefined
        }
        mode={formMode}
        onCancel={handleCancelForm}
        onSubmit={formMode === 'edit' ? handleEditFactory : handleCreateFactory}
      />
      <ConfirmModal
        confirmLoading={statusSubmitting}
        header={statusTarget?.status === FACTORY_ACTIVE_STATUS ? '确定暂停合作吗？' : '确定继续合作吗？'}
        onCancel={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatus}
        open={statusTarget !== null}
      />
    </PageContainer>
  );
}
