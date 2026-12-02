import { forwardRef } from 'react';
import { CommonButton, type CommonButtonProps } from '@/components/PrimaryButton';
import { hasPermission } from '@/domain/permission/hasPermission';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';

interface PermissionButtonProps extends CommonButtonProps {
  disableWhenNoPermission?: boolean;
  perm: string;
}

export const PermissionButton = forwardRef<HTMLButtonElement, PermissionButtonProps>(function PermissionButton(
  { disableWhenNoPermission = false, disabled, perm, ...buttonProps },
  ref,
) {
  const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);
  const hasCurrentPermission = hasPermission(
    {
      ...permissionState,
      permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
    },
    perm,
  );

  // 操作列不传禁用参数时无权限直接隐藏；非操作列仍可按已有交互显式选择禁用展示。
  if (!hasCurrentPermission && !disableWhenNoPermission) {
    return null;
  }

  return <CommonButton {...buttonProps} ref={ref} disabled={disabled || !hasCurrentPermission} />;
});
