export type AccountStatus = '待激活' | '启用中' | '已停用';

export type AccountAction = 'edit' | 'delete' | 'disable' | 'enable' | 'resetPassword';

export interface AccountListItem {
  id: string;
  account: string;
  name: string;
  status: AccountStatus;
  statusName: AccountStatus;
  createByName: string;
  createTime: string;
}

export const accountActionLabels: Record<AccountAction, string> = {
  edit: '编辑',
  delete: '删除',
  disable: '停用',
  enable: '启用',
  resetPassword: '重置密码',
};

export function getAccountActions(status: AccountStatus): AccountAction[] {
  // 待激活账号需要把重置密码按钮透出为禁用态，避免操作入口在不同状态下完全消失。
  if (status === '待激活') return ['edit', 'delete', 'resetPassword'];
  // 已停用账号按接口文档仍允许重置密码，因此按钮需要与启用操作同时展示。
  if (status === '已停用') return ['edit', 'enable', 'resetPassword'];
  return ['edit', 'disable', 'resetPassword'];
}

export function isAccountActionDisabled(status: AccountStatus, action: AccountAction) {
  // 重置密码仅不允许待激活账号操作；启用中和已停用账号都可以重置密码。
  if (action === 'resetPassword') {
    return status === '待激活';
  }

  return false;
}
