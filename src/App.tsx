import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { getCurrentSessionProfile } from './api/auth';
import { router } from './router';
import { usePermissionStore } from './stores/permissionStore';
import { useUserStore } from './stores/userStore';

export default function App() {
  const setPermissions = usePermissionStore((state) => state.setPermissions);
  const [sessionReady, setSessionReady] = useState(() => !useUserStore.getState().token);

  useEffect(() => {
    const { token } = useUserStore.getState();

    if (!token) {
      setSessionReady(true);
      return;
    }

    void getCurrentSessionProfile()
      .then((profile) => {
        useUserStore.getState().setProfile(profile);
        setPermissions({
          // 刷新页面后重新用 /accounts/current 覆盖权限缓存，保证菜单、路由和按钮判断统一使用最新权限。
          permissions: profile.user.permissions,
          functions: {},
          dataScope: {},
        });
      })
      .catch(() => {
        // 401 刷新与失败退出由请求层统一处理，这里不再额外兜底跳转。
      })
      .finally(() => {
        // 首企初始化状态必须等账号详情回填后再挂载路由，避免旧本地状态先进入人员列表并触发无关接口。
        setSessionReady(true);
      });
  }, [setPermissions]);

  if (!sessionReady) {
    return null;
  }

  return <RouterProvider router={router} />;
}
