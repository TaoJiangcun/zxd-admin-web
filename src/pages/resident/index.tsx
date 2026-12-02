import { useEffect, useMemo, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { Space, message } from 'antd';
import { getAccountOptions, type AccountOptionItem } from '@/api/account';
import { getFactoryOptions, type FactoryOptionItem } from '@/api/factory';
import {
  createResident,
  deleteResident,
  getResidentList,
  updateResident,
  type CreateResidentParams,
  type UpdateResidentParams,
} from '@/api/resident';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import type { ResidentListItem } from '@/domain/resident/types';
import { ResidentFormModal, type ResidentFormValues } from './ResidentFormModal';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';
import { hasPermission } from '@/domain/permission/hasPermission';

interface ResidentColumnsOptions {
  onDelete: (record: ResidentListItem) => void;
  onEdit: (record: ResidentListItem) => void;
}

function getColumns({ onDelete, onEdit }: ResidentColumnsOptions): TableXColumnsType<ResidentListItem> {
  return [
    {
      title: '驻场名称',
      dataIndex: 'name',
      ellipsis: true,
    },
    {
      title: '联系方式',
      dataIndex: 'contactPhone',
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      ellipsis: true,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      ellipsis: true,
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
    },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [PERMISSION_CODES.resident.update, PERMISSION_CODES.resident.delete],
      fixed: 'right',
      render: (_, record) => (
        <Space size={16}>
          <PermissionButton perm={PERMISSION_CODES.resident.update} variant="link" onClick={() => onEdit(record)}>
            编辑
          </PermissionButton>
          <PermissionButton perm={PERMISSION_CODES.resident.delete} variant="link" onClick={() => onDelete(record)}>
            删除
          </PermissionButton>
        </Space>
      ),
    },
  ];
}

export function ResidentPage() {
  const [residentList, setResidentList] = useState<ResidentListItem[]>([]);
  const [accountList, setAccountList] = useState<AccountOptionItem[]>([]);
  const [factoryList, setFactoryList] = useState<FactoryOptionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<ResidentListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResidentListItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);
  const hasCurrentPermission = hasPermission(
    {
      ...permissionState,
      permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
    },
    PERMISSION_CODES.resident.create,
  );
  useEffect(() => {
    let active = true;

    setLoading(true);
    getResidentList({ pageNo, pageSize })
      .then((result) => {
        if (!active) {
          return;
        }

        setResidentList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setResidentList([]);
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
  }, [pageNo, pageSize, refreshKey]);

  useEffect(() => {
    let active = true;

    Promise.all([
      // 驻场姓名使用账号下拉专用接口；按接口要求用 status=0&status=1 获取待激活和启用中账号。
      getAccountOptions({ status: [0, 1] }),
      // 所属工厂按接口文档使用合作中工厂下拉接口，不再继续依赖本地 mock。
      getFactoryOptions(),
    ])
      .then(([accountResult, factoryResult]) => {
        if (!active) {
          return;
        }

        setAccountList(accountResult);
        setFactoryList(factoryResult);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setAccountList([]);
        setFactoryList([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const accountOptions = useMemo(
    () =>
      accountList.map((item) => ({
        label: item.name,
        value: item.id,
      })),
    [accountList],
  );

  const factoryOptions = useMemo(
    () =>
      factoryList.map((item) => ({
        label: item.factoryName,
        value: item.id,
      })),
    [factoryList],
  );

  const handleOpenCreate = () => {
    setModalMode('create');
    setEditingTarget(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (record: ResidentListItem) => {
    setModalMode('edit');
    setEditingTarget(record);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingTarget(null);
  };

  const handleSubmit = async (values: ResidentFormValues) => {
    if (modalMode === 'edit' && editingTarget) {
      await updateResident(editingTarget.id, values as UpdateResidentParams);
      message.success('编辑驻场成功');
    } else {
      await createResident(values as CreateResidentParams);
      message.success('新增驻场成功');
      setPageNo(1);
    }

    setModalOpen(false);
    setEditingTarget(null);
    setRefreshKey((value) => value + 1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      setDeleteSubmitting(true);
      await deleteResident(deleteTarget.id);
      message.success('删除驻场成功');
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const columns = getColumns({
    onDelete: (record) => setDeleteTarget(record),
    onEdit: handleOpenEdit,
  });
  return (
    <PageContainer
      title="驻场管理"
      extra={
        userPermissions && hasCurrentPermission ? <PermissionButton perm={PERMISSION_CODES.resident.create} variant="primary" className="!w-[108px]" onClick={handleOpenCreate}>
          <PlusOutlined />
          新增驻场
        </PermissionButton> : null
      }
    >
      <TableX<ResidentListItem>
        columns={columns}
        dataSource={residentList}
        loading={loading}
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 900 }}
      />
      <ResidentFormModal
        accountOptions={accountOptions}
        factoryOptions={factoryOptions}
        initialValues={editingTarget ?? undefined}
        mode={modalMode}
        onCancel={handleCloseModal}
        onSubmit={handleSubmit}
        open={modalOpen}
      />
      <ConfirmModal
        confirmLoading={deleteSubmitting}
        header="确定删除此驻场吗？"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        open={deleteTarget !== null}
      />
    </PageContainer>
  );
}
