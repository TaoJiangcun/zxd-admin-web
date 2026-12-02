import debounce from 'lodash/debounce';
import { useEffect, useRef, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { Space, message } from 'antd';
import {
  createAccount,
  deleteAccount,
  disableAccount,
  enableAccount,
  getAccountList,
  resetAccountPassword,
  updateAccount,
  type CreateAccountParams,
  type UpdateAccountParams,
} from '@/api/account';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { QueryInput } from '@/components/QueryInput';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import {
  accountActionLabels,
  getAccountActions,
  isAccountActionDisabled,
  type AccountAction,
  type AccountListItem,
} from '@/domain/account/types';
import { PERMISSION_CODES, PERMISSIONS } from '@/domain/permission/permissionKeys';
import { AccountFormModal, type AccountFormValues } from './AccountFormModal';

interface AccountColumnsOptions {
  onAction: (action: AccountAction, record: AccountListItem) => void;
}

function getAccountActionPermission(action: AccountAction) {
  const actionPermissionMap: Record<AccountAction, string> = {
    edit: PERMISSION_CODES.account.update,
    delete: PERMISSION_CODES.account.delete,
    disable: PERMISSION_CODES.account.disable,
    /* 账号启用在当前后端权限树里还没有独立 code，这里继续保留模块级兼容判断，避免主观补造权限编码。*/
    enable: PERMISSION_CODES.account.enable,
    resetPassword: PERMISSION_CODES.account.resetPassword,
  };

  return actionPermissionMap[action];
}

function getColumns({ onAction }: AccountColumnsOptions): TableXColumnsType<AccountListItem> {
  return [
    { title: '账号信息', dataIndex: 'account' },
    { title: '账号所属人姓名', dataIndex: 'name' },
    {
      title: '账号状态',
      dataIndex: 'statusName',
      render: (value: AccountListItem['statusName']) => <StatusTag value={value} />,
    },
    { title: '创建人', dataIndex: 'createByName' },
    { title: '创建时间', dataIndex: 'createTime' },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.account.update,
        PERMISSION_CODES.account.delete,
        PERMISSION_CODES.account.disable,
        PERMISSION_CODES.account.enable,
        PERMISSION_CODES.account.resetPassword,
      ],
      fixed: 'right',
      render: (_, record) => (
        <Space size={16}>
          {getAccountActions(record.statusName).map((action) => (
            <PermissionButton
              key={action}
              perm={getAccountActionPermission(action)}
              variant="link"
              // 账号管理操作按钮按状态机保持展示，不可操作项改为禁用态，避免按钮直接消失。
              disabled={isAccountActionDisabled(record.statusName, action)}
              onClick={() => onAction(action, record)}
            >
              {accountActionLabels[action]}
            </PermissionButton>
          ))}
        </Space>
      ),
    },
  ];
}

export function AccountPage() {
  const [accountList, setAccountList] = useState<AccountListItem[]>([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [accountModalMode, setAccountModalMode] = useState<'create' | 'edit'>('create');
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<AccountListItem | null>(null);
  const [resetTarget, setResetTarget] = useState<AccountListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AccountListItem | null>(null);
  const [statusActionTarget, setStatusActionTarget] = useState<{
    action: 'enable' | 'disable';
    record: AccountListItem;
  } | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const keywordDebounceRef = useRef(
    // 查询输入需要立即回显，但列表请求应延后触发，避免每次按键都请求一次账号列表接口。
    debounce((nextKeyword: string) => {
      setKeyword(nextKeyword);
      setPageNo(1);
    }, 300),
  );

  useEffect(() => {
    let active = true;

    setLoading(true);
    getAccountList({ keyword, pageNo, pageSize })
      .then((result) => {
        if (!active) return;
        setAccountList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) return;
        setAccountList([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [keyword, pageNo, pageSize, refreshKey]);

  useEffect(() => {
    return () => {
      // 页面卸载时取消未执行的防抖任务，避免离开页面后再触发一次无效查询。
      keywordDebounceRef.current.cancel();
    };
  }, []);

  const handleCreateAccount = async (values: CreateAccountParams) => {
    try {
      await createAccount(values);
      message.success('新增账号成功');
      setAccountModalOpen(false);
      setPageNo(1);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '新增账号失败');
      throw error;
    }
  };

  const handleUpdateAccount = async (accountId: string, values: UpdateAccountParams) => {
    try {
      await updateAccount(accountId, values);
      message.success('编辑账号成功');
      setEditingTarget(null);
      setAccountModalOpen(false);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '编辑账号失败');
      throw error;
    }
  };

  const handleAccountSubmit = async (values: AccountFormValues) => {
    if (accountModalMode === 'edit' && editingTarget) {
      // 编辑账号时接口文档只确认支持修改姓名，账号本身保持只读展示，不再随表单一并提交。
      await handleUpdateAccount(editingTarget.id, {
        name: values.name,
      });
      return;
    }

    await handleCreateAccount({
      account: values.account,
      initialPassword: '123456',
      name: values.name,
    });
  };

  const handleAction = (action: AccountAction, record: AccountListItem) => {
    if (action === 'edit') {
      setAccountModalMode('edit');
      setEditingTarget(record);
      setAccountModalOpen(true);
      return;
    }

    if (action === 'resetPassword') {
      setResetTarget(record);
      return;
    }

    if (action === 'delete') {
      setDeleteTarget(record);
      return;
    }

    if (action === 'disable' || action === 'enable') {
      setStatusActionTarget({ action, record });
    }
  };

  const handleOpenCreateModal = () => {
    setAccountModalMode('create');
    setEditingTarget(null);
    setAccountModalOpen(true);
  };

  const handleCloseAccountModal = () => {
    setAccountModalOpen(false);
    setEditingTarget(null);
  };

  const handleResetPassword = async () => {
    if (!resetTarget) return;

    try {
      setResetSubmitting(true);
      await resetAccountPassword(resetTarget.id);
      message.success('重置密码成功');
      setResetTarget(null);
    } catch (error) {
      // message.error(error instanceof Error ? error.message : '重置密码失败');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleConfirmStatusAction = async () => {
    if (!statusActionTarget) {
      return;
    }

    try {
      setStatusSubmitting(true);

      if (statusActionTarget.action === 'disable') {
        await disableAccount(statusActionTarget.record.id);
        message.success('停用账号成功');
      } else {
        await enableAccount(statusActionTarget.record.id);
        message.success('启用账号成功');
      }

      setStatusActionTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      setDeleteSubmitting(true);
      await deleteAccount(deleteTarget.id);
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
      message.success('删除账号成功');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const columns = getColumns({ onAction: handleAction });

  return (
    <PageContainer
      title="账号管理"
      extra={
        <>
          <PermissionButton
            perm={PERMISSION_CODES.account.create}
            variant="primary"
            className="!w-[108px]"
            onClick={handleOpenCreateModal}
          >
            <PlusOutlined />
            新增账号
          </PermissionButton>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">账号查询</span>
            <QueryInput
              placeholder="请输入账号或姓名"
              value={keywordInput}
              onChange={(event) => {
                const nextKeyword = event.target.value;

                setKeywordInput(nextKeyword);
                keywordDebounceRef.current(nextKeyword);
              }}
            />
          </div>
        </>
      }
    >
      <TableX<AccountListItem>
        columns={columns}
        dataSource={accountList}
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
      <AccountFormModal
        initialValues={editingTarget ?? undefined}
        mode={accountModalMode}
        onCancel={handleCloseAccountModal}
        onSubmit={handleAccountSubmit}
        open={accountModalOpen}
      />
      <ConfirmModal
        confirmLoading={resetSubmitting}
        header="确定重置此账号的登录密码吗？"
        onCancel={() => setResetTarget(null)}
        onConfirm={handleResetPassword}
        open={resetTarget !== null}
      >
        重置后，该账号登录密码将恢复到初始密码，
        <br />
        初始密码为：123456
      </ConfirmModal>
      <ConfirmModal
        confirmLoading={statusSubmitting}
        header={statusActionTarget?.action === 'disable' ? '确定停用此账号吗？' : '确定启用此账号吗？'}
        onCancel={() => setStatusActionTarget(null)}
        onConfirm={handleConfirmStatusAction}
        open={statusActionTarget !== null}
      >
        {statusActionTarget?.action === 'disable'
          ? '停用后，该账号将无法登录系统'
          : '启用后，该账号可正常登录系统'}
      </ConfirmModal>
      <ConfirmModal
        confirmLoading={deleteSubmitting}
        header="确定删除此账号吗？"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        open={deleteTarget !== null}
      />
    </PageContainer>
  );
}
