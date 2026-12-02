import { createHashRouter } from 'react-router-dom';
import { pagePermissionCodeMap } from '@/domain/permission/currentAccountPermissions';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { AccountPage } from '@/pages/account';
import { AdvancePage } from '@/pages/advance';
import { ChannelBillPage } from '@/pages/bill/ChannelBillPage';
import { CreateChannelBillPage } from '@/pages/bill/CreateChannelBillPage';
import { FactoryBillPage } from '@/pages/bill/FactoryBillPage';
import { OnboardCheckPage } from '@/pages/bill/OnboardCheckPage';
import { ChannelPage } from '@/pages/channel';
import { CreateChannelPage } from '@/pages/channel/CreateChannelPage';
import { EnterprisePage } from '@/pages/enterprise';
import { InitializeEnterprisePage } from '@/pages/enterprise/InitializeEnterprisePage';
import { ForbiddenPage } from '@/pages/error/ForbiddenPage';
import { NotFoundPage } from '@/pages/error/NotFoundPage';
import { FactoryPage } from '@/pages/factory';
import { LoginPage } from '@/pages/login';
import { PermissionPage } from '@/pages/permission';
import { PersonnelPage } from '@/pages/personnel';
import { CreatePersonnelPage } from '@/pages/personnel/CreatePersonnelPage';
import { ResidentPage } from '@/pages/resident';
import { SalaryPage } from '@/pages/salary';
import { SalaryDetailPage } from '@/pages/salary/SalaryDetailPage';
import { ExportRecordPage } from '@/pages/tasks/ExportRecordPage';
import { ImportRecordPage } from '@/pages/tasks/ImportRecordPage';
import { AuthGuard, DefaultRouteRedirect, EnterpriseReadyGuard, FirstEnterpriseGuard, GuestGuard, RoutePermissionGuard } from './guard';

function withRoutePermission(element: JSX.Element, permission?: string) {
  return <RoutePermissionGuard permission={permission}>{element}</RoutePermissionGuard>;
}

export const router = createHashRouter([
  {
    element: <GuestGuard />,
    children: [
      {
        element: <AuthLayout />,
        children: [{ path: '/login', element: <LoginPage /> }],
      },
    ],
  },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <FirstEnterpriseGuard />,
        children: [{ path: '/initialize-enterprise', element: <InitializeEnterprisePage /> }],
      },
      {
        element: <EnterpriseReadyGuard />,
        children: [
          {
            element: <MainLayout />,
            children: [
              { path: '/', element: <DefaultRouteRedirect /> },
              { path: '/enterprise', element: withRoutePermission(<EnterprisePage />, pagePermissionCodeMap.enterprise) },
              { path: '/account', element: withRoutePermission(<AccountPage />, pagePermissionCodeMap.account) },
              { path: '/permission', element: withRoutePermission(<PermissionPage />, pagePermissionCodeMap.permission) },
              { path: '/factory', element: withRoutePermission(<FactoryPage />, pagePermissionCodeMap.factory) },
              { path: '/channel', element: withRoutePermission(<ChannelPage />, pagePermissionCodeMap.channel) },
              /* 渠道新增、编辑在后端权限树里已经拆成独立按钮权限，这里按真实 code 控制子页面准入。*/
              { path: '/channel/create', element: withRoutePermission(<CreateChannelPage />, PERMISSION_CODES.channel.create) },
              { path: '/channel/:channelId/edit', element: withRoutePermission(<CreateChannelPage />, PERMISSION_CODES.channel.update) },
              { path: '/resident', element: withRoutePermission(<ResidentPage />, pagePermissionCodeMap.resident) },
              { path: '/personnel', element: withRoutePermission(<PersonnelPage />, pagePermissionCodeMap.personnel) },
              { path: '/personnel/create', element: withRoutePermission(<CreatePersonnelPage />, PERMISSION_CODES.personnel.create) },
              { path: '/personnel/:personnelId/edit', element: withRoutePermission(<CreatePersonnelPage />, PERMISSION_CODES.personnel.update) },
              { path: '/advance', element: withRoutePermission(<AdvancePage />, pagePermissionCodeMap.advance) },
              { path: '/bill/factory', element: withRoutePermission(<FactoryBillPage />, pagePermissionCodeMap.factoryBill) },
              { path: '/bill/channel', element: withRoutePermission(<ChannelBillPage />, pagePermissionCodeMap.channelBill) },
              { path: '/bill/channel/create', element: withRoutePermission(<CreateChannelBillPage />, PERMISSION_CODES.channelBill.create) },
              { path: '/bill/channel/:channelBillId/edit', element: withRoutePermission(<CreateChannelBillPage />, PERMISSION_CODES.channelBill.update) },
              { path: '/bill/onboard-check', element: withRoutePermission(<OnboardCheckPage />, pagePermissionCodeMap.onboardCheck) },
              { path: '/salary', element: withRoutePermission(<SalaryPage />, pagePermissionCodeMap.salary) },
              { path: '/salary/:salaryId', element: withRoutePermission(<SalaryDetailPage />, PERMISSION_CODES.salary.detail) },
              { path: '/tasks/import', element: withRoutePermission(<ImportRecordPage />, pagePermissionCodeMap.importRecord) },
              { path: '/tasks/export', element: withRoutePermission(<ExportRecordPage />, pagePermissionCodeMap.exportRecord) },
              { path: '/403', element: <ForbiddenPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
