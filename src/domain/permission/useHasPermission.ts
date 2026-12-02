import { hasPermission } from './hasPermission';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';

export function useHasPermission(perm: string) {
  const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);

  /* 当前账号功能权限优先读取最新的权限 store；若页面刷新后 store 尚未回填，则临时兜底到 /accounts/current 返回的 permissions。 */
  return hasPermission(
    {
      ...permissionState,
      permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
    },
    perm,
  );
}
