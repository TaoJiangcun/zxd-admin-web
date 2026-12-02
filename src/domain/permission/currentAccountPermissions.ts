const legacyPermissionPrefixMap = {
  enterprise: 'enterprise',
  account: 'account',
  permission: 'role',
  factory: 'factory',
  channel: 'employee-channel',
  resident: 'resident',
  personnel: 'channel-user',
  advance: 'employee-advance',
  factoryBill: 'factory-bill',
  channelBill: 'employee-channel-bill',
  onboardCheck: 'channel-reconciliation',
  salary: 'employee-salary',
  importRecord: 'import-record',
  exportRecord: 'export-record',
} as const;

export const pagePermissionCodeMap = {
  enterprise: 'enterprise:list',
  account: 'account:list',
  permission: 'role:list',
  factory: 'factory:list',
  channel: 'employee-channel:list',
  resident: 'resident:list',
  personnel: 'channel-user:list',
  advance: 'employee-advance:list',
  factoryBill: 'factory-bill:list',
  channelBill: 'employee-channel-bill:list',
  onboardCheck: 'channel-reconciliation:list',
  salary: 'employee-salary:list',
  importRecord: 'import-record:list',
  exportRecord: 'export-record:list',
} as const;

const firstAccessibleRouteConfig = [
  // 系统默认入口按产品要求优先进入人员管理列表；无人员权限时再按其它可访问菜单兜底。
  { path: '/personnel', permission: pagePermissionCodeMap.personnel },
  { path: '/advance', permission: pagePermissionCodeMap.advance },
  // 兜底入口顺序与侧边菜单原型保持一致，避免默认进入一个视觉上靠后的模块。
  { path: '/bill/factory', permission: pagePermissionCodeMap.factoryBill },
  { path: '/bill/channel', permission: pagePermissionCodeMap.channelBill },
  { path: '/bill/onboard-check', permission: pagePermissionCodeMap.onboardCheck },
  { path: '/salary', permission: pagePermissionCodeMap.salary },
  { path: '/channel', permission: pagePermissionCodeMap.channel },
  { path: '/resident', permission: pagePermissionCodeMap.resident },
  { path: '/factory', permission: pagePermissionCodeMap.factory },
  { path: '/account', permission: pagePermissionCodeMap.account },
  { path: '/permission', permission: pagePermissionCodeMap.permission },
  { path: '/tasks/import', permission: pagePermissionCodeMap.importRecord },
  { path: '/tasks/export', permission: pagePermissionCodeMap.exportRecord },
  { path: '/enterprise', permission: pagePermissionCodeMap.enterprise },
] as const;

function isLegacyPermissionAlias(value: string): value is keyof typeof legacyPermissionPrefixMap {
  return value in legacyPermissionPrefixMap;
}

export function hasPagePermission(permissions: string[] | undefined, permissionCode?: string) {
  if (!permissionCode) {
    return true;
  }

  // 兼容本地旧缓存里还没有 permissions 字段的场景，先不提前拦截，等待 /accounts/current 刷新最新会话信息。
  if (!permissions) {
    return true;
  }

  return permissions.includes(permissionCode);
}

export function hasAnyPagePermission(permissions: string[] | undefined, permissionCodes: string[]) {
  return permissionCodes.some((permissionCode) => hasPagePermission(permissions, permissionCode));
}

export function hasOperationPermission(permissions: string[] | undefined, permissionOrAlias: string) {
  // 当前账号详情尚未回填前先沿用旧页面展示，避免刷新首屏时因为旧缓存缺少 permissions 导致按钮瞬间全部消失。
  if (!permissions) {
    return true;
  }

  if (permissionOrAlias.includes(':')) {
    return permissions.includes(permissionOrAlias);
  }

  if (!isLegacyPermissionAlias(permissionOrAlias)) {
    return false;
  }

  const permissionPrefix = legacyPermissionPrefixMap[permissionOrAlias];

  // 旧页面里仍有一批 perm 使用模块别名，这里按真实接口前缀匹配，保证按钮判断逐步迁移期间仍基于后端返回权限生效。
  return permissions.some((item) => item === `${permissionPrefix}:list` || item.startsWith(`${permissionPrefix}:`));
}

export function getFirstAccessibleRoute(permissions: string[] | undefined) {
  if (!permissions) {
    return '/personnel';
  }

  return firstAccessibleRouteConfig.find((item) => permissions.includes(item.permission))?.path ?? '/403';
}
