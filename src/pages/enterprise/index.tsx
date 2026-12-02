import { useEffect, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { message } from 'antd';
import { getLoginEnterprises, normalizeLoginEnterpriseList } from '@/api/auth';
import {
  buildCreateEnterpriseParams,
  createEnterprise,
  getEnterpriseList,
  updateEnterprise,
  type EnterpriseFormValues,
} from '@/api/enterprise';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import type { EnterpriseListItem } from '@/domain/enterprise/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { useUserStore } from '@/stores/userStore';
import { EnterpriseFormModal } from './EnterpriseFormModal';
import { usePermissionStore } from '@/stores/permissionStore';
import { hasPermission } from '@/domain/permission/hasPermission';

interface EnterpriseColumnsOptions {
  onEdit: (record: EnterpriseListItem) => void;
}

function getColumns({ onEdit }: EnterpriseColumnsOptions): TableXColumnsType<EnterpriseListItem> {
  return [
    { title: '企业名称', dataIndex: 'name',  ellipsis: true },
    { title: '企业简称', dataIndex: 'shortName', ellipsis: true },
    { title: '联系人', dataIndex: 'contact',  ellipsis: true },
    { title: '联系电话', dataIndex: 'contactPhone' },
    { title: '创建人', dataIndex: 'createdBy', width: 300 },
    { title: '创建时间', dataIndex: 'createdAt', width: 180 },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [PERMISSION_CODES.enterprise.update],
      fixed: 'right',
      render: (_, record) => (
        <PermissionButton perm={PERMISSION_CODES.enterprise.update} variant="link" onClick={() => onEdit(record)}>
          编辑
        </PermissionButton>
      ),
    },
  ];
}

export function EnterprisePage() {
  const [enterpriseList, setEnterpriseList] = useState<EnterpriseListItem[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingTarget, setEditingTarget] = useState<EnterpriseListItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const setEnterprises = useUserStore((state) => state.setEnterprises);
  const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);
  const hasCurrentPermission = hasPermission(
    {
      ...permissionState,
      permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
    },
    PERMISSION_CODES.enterprise.create,
  );
  useEffect(() => {
    let active = true;

    setLoading(true);
    getEnterpriseList({
      pageIndex: pageNo,
      pageSize,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        // 企业列表接口字段名与页面展示字段名不同，这里集中映射，避免表格各列直接依赖接口原始命名。
        setEnterpriseList(
          result.list.map((item) => ({
            id: item.id,
            name: item.enterpriseName,
            shortName: item.enterpriseShortName,
            contact: item.contactName || '-',
            contactPhone: item.contactPhone || '-',
            createdBy: item.createByName || '-',
            createdAt: item.createTime || '-',
          })),
        );
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setEnterpriseList([]);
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

  const syncLoginEnterpriseOptions = async () => {
    // 企业管理新增或编辑成功后，顶部切换企业下拉也要同步刷新，数据来源统一以 /login/enterprises 为准。
    const enterpriseOptions = await getLoginEnterprises();
    setEnterprises(normalizeLoginEnterpriseList(enterpriseOptions));
  };

  const handleCreateEnterprise = async (values: EnterpriseFormValues) => {
    // 新增企业接口字段已确认与编辑接口不同，这里只在创建时转换成新增接口需要的字段名。
    await createEnterprise(buildCreateEnterpriseParams(values));
    // 创建成功后需要重拉一次企业切换列表；即使同步失败，也不反转已经成功的新增结果。
    await syncLoginEnterpriseOptions().catch(() => undefined);
    setFormOpen(false);
    setEditingTarget(null);
    setPageNo(1);
    setRefreshKey((value) => value + 1);
    message.success('新增企业成功');
  };

  const handleUpdateEnterprise = async (enterpriseId: string, values: EnterpriseFormValues) => {
    await updateEnterprise(enterpriseId, buildCreateEnterpriseParams(values));
    // 编辑成功后需要重拉一次企业切换列表；即使同步失败，也不反转已经成功的编辑结果。
    await syncLoginEnterpriseOptions().catch(() => undefined);
    setEditingTarget(null);
    setFormOpen(false);
    setRefreshKey((value) => value + 1);
    message.success('编辑企业成功');
  };

  const handleSubmit = async (values: EnterpriseFormValues) => {
    if (formMode === 'edit' && editingTarget) {
      await handleUpdateEnterprise(editingTarget.id, values);
      return;
    }

    await handleCreateEnterprise(values);
  };

  const handleOpenCreateModal = () => {
    setFormMode('create');
    setEditingTarget(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (record: EnterpriseListItem) => {
    setFormMode('edit');
    setEditingTarget(record);
    setFormOpen(true);
  };

  const handleCloseModal = () => {
    setFormOpen(false);
    setEditingTarget(null);
  };

  const columns = getColumns({ onEdit: handleOpenEditModal });

  return (
    <PageContainer
      title="企业管理"
      extra={
        hasCurrentPermission && <PermissionButton perm={PERMISSION_CODES.enterprise.create} variant="primary" className="!w-[108px]" onClick={handleOpenCreateModal}>
          <PlusOutlined />
          新增企业
        </PermissionButton>
      }
    >
      <TableX<EnterpriseListItem>
        columns={columns}
        dataSource={enterpriseList}
        loading={loading}
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 1300 }}
      />
      <EnterpriseFormModal
        initialValues={
          editingTarget
            ? {
                name: editingTarget.name,
                shortName: editingTarget.shortName,
                contact: editingTarget.contact === '-' ? '' : editingTarget.contact,
                contactPhone: editingTarget.contactPhone === '-' ? '' : editingTarget.contactPhone,
              }
            : undefined
        }
        mode={formMode}
        onCancel={handleCloseModal}
        onSubmit={handleSubmit}
        open={formOpen}
      />
    </PageContainer>
  );
}
