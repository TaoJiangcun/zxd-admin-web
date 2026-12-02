import { hasOperationPermission } from './currentAccountPermissions';

export interface PermissionStateLike {
  permissions?: string[];
  functions: Record<string, string[]>;
}

export function hasPermission(state: PermissionStateLike, perm: string) {
  if (state.permissions?.length) {
    return hasOperationPermission(state.permissions, perm);
  }

  if (state.permissions === undefined && Object.keys(state.functions).length === 0) {
    // 兼容旧本地缓存尚未包含 permissions 的刷新首屏，等 /accounts/current 回来后再切换到真实权限判断。
    return true;
  }

  const [moduleKey, action = 'view'] = perm.split(':');
  const actions = state.functions[moduleKey] ?? [];
  return actions.includes(action) || actions.includes('*');
}
