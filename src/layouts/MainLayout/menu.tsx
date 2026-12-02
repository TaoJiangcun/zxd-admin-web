import type { MenuProps } from 'antd';
import { hasAnyPagePermission, hasPagePermission, pagePermissionCodeMap } from '@/domain/permission/currentAccountPermissions';
import {
  MenuAccountIcon,
  MenuAdvanceIcon,
  MenuBillIcon,
  MenuChannelIcon,
  MenuEnterpriseIcon,
  MenuExportIcon,
  MenuFactoryIcon,
  MenuImportIcon,
  MenuPermissionIcon,
  MenuPersonnelIcon,
  MenuResidentIcon,
} from '@/icons/menu';

interface GetMenuItemsOptions {
  pathname: string;
  permissions?: string[];
}

const menuRouteKeys = [
  '/personnel',
  '/advance',
  '/bill/factory',
  '/bill/channel',
  '/bill/onboard-check',
  '/salary',
  '/channel',
  '/resident',
  '/factory',
  '/account',
  '/permission',
  '/tasks/import',
  '/tasks/export',
  '/enterprise',
] as const;

export function isMenuRouteActive(pathname: string, menuKey: string) {
  if (menuKey === '/bill') {
    return pathname.startsWith('/bill/') || pathname.startsWith('/salary');
  }

  return pathname === menuKey || pathname.startsWith(`${menuKey}/`);
}

export function getSelectedMenuKey(pathname: string) {
  return menuRouteKeys.find((menuKey) => isMenuRouteActive(pathname, menuKey));
}

export function getMenuItems({ pathname, permissions }: GetMenuItemsOptions): MenuProps['items'] {
  const billChildren = [
    { key: '/bill/factory', label: '厂家账单', permission: pagePermissionCodeMap.factoryBill },
    { key: '/bill/channel', label: '渠道账单', permission: pagePermissionCodeMap.channelBill },
    { key: '/bill/onboard-check', label: '渠道对账', permission: pagePermissionCodeMap.onboardCheck },
    { key: '/salary', label: '员工薪资', permission: pagePermissionCodeMap.salary },
  ].filter((item) => hasPagePermission(permissions, item.permission));

  const menuItems: MenuProps['items'] = [
    // 侧边菜单按原型顺序渲染；权限只控制是否展示，不改变剩余菜单的相对顺序。
    hasPagePermission(permissions, pagePermissionCodeMap.personnel)
      ? {
          key: '/personnel',
          icon: <MenuPersonnelIcon active={isMenuRouteActive(pathname, '/personnel')} />,
          label: '人员管理',
        }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.advance)
      ? { key: '/advance', icon: <MenuAdvanceIcon active={isMenuRouteActive(pathname, '/advance')} />, label: '垫付资金' }
      : null,
    hasAnyPagePermission(permissions, billChildren.map((item) => item.permission))
      ? {
          key: '/bill',
          icon: <MenuBillIcon active={isMenuRouteActive(pathname, '/bill')} />,
          label: '账单管理',
          // 账单管理父菜单是否展示，取决于四个子页面里是否至少还有一个有权访问的入口。
          children: billChildren.map(({ key, label }) => ({ key, label })),
        }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.channel)
      ? { key: '/channel', icon: <MenuChannelIcon active={isMenuRouteActive(pathname, '/channel')} />, label: '渠道管理' }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.resident)
      ? { key: '/resident', icon: <MenuResidentIcon active={isMenuRouteActive(pathname, '/resident')} />, label: '驻场管理' }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.factory)
      ? { key: '/factory', icon: <MenuFactoryIcon active={isMenuRouteActive(pathname, '/factory')} />, label: '工厂管理' }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.account)
      ? { key: '/account', icon: <MenuAccountIcon active={isMenuRouteActive(pathname, '/account')} />, label: '账号管理' }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.permission)
      ? {
          key: '/permission',
          icon: <MenuPermissionIcon active={isMenuRouteActive(pathname, '/permission')} />,
          label: '权限管理',
        }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.importRecord)
      ? {
          key: '/tasks/import',
          icon: <MenuImportIcon active={isMenuRouteActive(pathname, '/tasks/import')} />,
          label: '导入记录',
        }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.exportRecord)
      ? {
          key: '/tasks/export',
          icon: <MenuExportIcon active={isMenuRouteActive(pathname, '/tasks/export')} />,
          label: '导出记录',
        }
      : null,
    hasPagePermission(permissions, pagePermissionCodeMap.enterprise)
      ? { key: '/enterprise', icon: <MenuEnterpriseIcon active={isMenuRouteActive(pathname, '/enterprise')} />, label: '企业管理' }
      : null,
  ];

  return menuItems.filter((item): item is NonNullable<(typeof menuItems)[number]> => item !== null);
}
