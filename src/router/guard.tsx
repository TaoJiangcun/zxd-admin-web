import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getFirstAccessibleRoute, hasPagePermission } from '@/domain/permission/currentAccountPermissions';
import { useUserStore } from '@/stores/userStore';

export function AuthGuard() {
  const token = useUserStore((state) => state.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

export function GuestGuard() {
  const token = useUserStore((state) => state.token);
  const needCreateEnterprise = useUserStore((state) => state.needCreateEnterprise);
  const enterpriseCount = useUserStore((state) => state.enterprises.length);
  const permissions = useUserStore((state) => state.user?.permissions);
  const requiresInitialization = needCreateEnterprise && enterpriseCount === 0;

  if (token) {
    // 已登录用户再次访问登录页时直接回到当前会话应进入的页面，首企未创建时仍优先进入初始化页。
    return <Navigate to={requiresInitialization ? '/initialize-enterprise' : getFirstAccessibleRoute(permissions)} replace />;
  }

  return <Outlet />;
}

export function FirstEnterpriseGuard() {
  const needCreateEnterprise = useUserStore((state) => state.needCreateEnterprise);
  const enterpriseCount = useUserStore((state) => state.enterprises.length);
  const permissions = useUserStore((state) => state.user?.permissions);
  // 首企初始化是否生效，以当前登录账号详情接口明确返回的标记为准，保证登录后和刷新页面判断一致。
  const requiresInitialization = needCreateEnterprise && enterpriseCount === 0;

  return requiresInitialization ? <Outlet /> : <Navigate to={getFirstAccessibleRoute(permissions)} replace />;
}

export function EnterpriseReadyGuard() {
  const needCreateEnterprise = useUserStore((state) => state.needCreateEnterprise);
  const enterpriseCount = useUserStore((state) => state.enterprises.length);
  // 首企初始化是否生效，以当前登录账号详情接口明确返回的标记为准，保证登录后和刷新页面判断一致。
  const requiresInitialization = needCreateEnterprise && enterpriseCount === 0;

  return requiresInitialization ? <Navigate to="/initialize-enterprise" replace /> : <Outlet />;
}

export function DefaultRouteRedirect() {
  const permissions = useUserStore((state) => state.user?.permissions);

  // 进入系统根路径时统一落到默认菜单，当前产品要求优先进入人员管理列表。
  return <Navigate to={getFirstAccessibleRoute(permissions)} replace />;
}

interface RoutePermissionGuardProps {
  children: ReactNode;
  permission?: string;
}

export function RoutePermissionGuard({ children, permission }: RoutePermissionGuardProps) {
  const location = useLocation();
  const permissions = useUserStore((state) => state.user?.permissions);

  // 页面准入只认 /accounts/current 明确返回的 permissions，避免菜单和路由各自使用不同口径导致结果不一致。
  if (!hasPagePermission(permissions, permission)) {
    return <Navigate to="/403" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
