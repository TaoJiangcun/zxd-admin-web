import type { ComponentType } from 'react';
import type { RoleSidebarItem } from './components/RoleSidebar';
import {
  PermissionAccountIcon,
  PermissionAdvanceIcon,
  PermissionChannelBillIcon,
  PermissionChannelIcon,
  PermissionEnterpriseIcon,
  PermissionExportIcon,
  PermissionFactoryCheckIcon,
  PermissionFactoryIcon,
  PermissionImportIcon,
  PermissionOnboardCheckIcon,
  PermissionPermissionIcon,
  PermissionPersonnelIcon,
  PermissionResidentIcon,
  PermissionSalaryIcon,
  type PermissionMenuGlyphProps,
} from '@/icons/permission/menu';

export interface PermissionOption {
  key: string;
  label: string;
  checked?: boolean;
}

export interface FunctionPermissionGroup {
  children?: PermissionOption[];
  entry: PermissionOption;
}

export type PermissionClientKey = 'pc' | 'miniapp';

export interface PermissionClientConfig {
  dataPermissions: PermissionOption[];
  functionPermission: FunctionPermissionGroup;
}

export interface PermissionPanelItem {
  clientPermissions: Record<PermissionClientKey, PermissionClientConfig>;
  dataPermissions: PermissionOption[];
  functionPermission: FunctionPermissionGroup;
  icon: ComponentType<PermissionMenuGlyphProps>;
  key: string;
  label: string;
  miniappVisible?: boolean;
}

const allDataPermission: PermissionOption = { key: 'all', label: '全部数据', checked: true };
const ownedFactoryPermission: PermissionOption = { key: 'factory', label: '负责工厂' };
const ownedChannelPermission: PermissionOption = { key: 'channel', label: '所属渠道' };
const selfInputPermission: PermissionOption = { key: 'self-input', label: '本人录入' };
const selfCreatePermission: PermissionOption = { key: 'self-create', label: '本人创建' };
const selfImportPermission: PermissionOption = { key: 'self-import', label: '本人导入' };
const selfExportPermission: PermissionOption = { key: 'self-export', label: '本人导出' };

function createPermissionGroup(key: string, label: string, children: string[] = [], checked = true): FunctionPermissionGroup {
  return {
    entry: { key: `${key}-entry`, label, checked },
    children: children.map((child) => ({ key: `${key}-${child}`, label: child })),
  };
}

function createClientPermissions(
  key: string,
  label: string,
  dataPermissions: PermissionOption[],
  pcButtons: string[],
  miniappButtons: string[] = [],
  miniappLabel = label,
): Record<PermissionClientKey, PermissionClientConfig> {
  return {
    pc: {
      functionPermission: createPermissionGroup(`${key}-pc`, label, pcButtons),
      dataPermissions,
    },
    miniapp: {
      functionPermission: createPermissionGroup(`${key}-miniapp`, miniappLabel, miniappButtons),
      dataPermissions,
    },
  };
}

function createPanelItem({
  dataPermissions,
  icon,
  key,
  label,
  miniappDataPermissions,
  miniappButtons,
  miniappLabel,
  miniappVisible,
  pcButtons,
}: {
  dataPermissions: PermissionOption[];
  icon: ComponentType<PermissionMenuGlyphProps>;
  key: string;
  label: string;
  miniappDataPermissions?: PermissionOption[];
  miniappButtons?: string[];
  miniappLabel?: string;
  miniappVisible?: boolean;
  pcButtons: string[];
}): PermissionPanelItem {
  const clientPermissions = createClientPermissions(
    key,
    label,
    dataPermissions,
    pcButtons,
    miniappButtons,
    miniappLabel,
  );

  if (miniappDataPermissions) {
    clientPermissions.miniapp.dataPermissions = miniappDataPermissions;
  }

  return {
    key,
    label,
    icon,
    clientPermissions,
    functionPermission: clientPermissions.pc.functionPermission,
    dataPermissions: clientPermissions.pc.dataPermissions,
    miniappVisible,
  };
}

export const permissionSystemRoleOptions: RoleSidebarItem[] = [
  { key: 'super-admin', label: '超级管理员' },
  { key: 'resident-role', label: '驻场' },
  { key: 'channel-role', label: '渠道' },
];

export const permissionCustomRoleOptions: RoleSidebarItem[] = [
  { key: 'custom-data-specialist', label: '数据专员' },
  { key: 'custom-policy-entry-specialist', label: '政策录入专员' },
];

export const permissionPanelItems: PermissionPanelItem[] = [
  createPanelItem({
    key: 'personnel',
    label: '人员管理',
    icon: PermissionPersonnelIcon,
    pcButtons: ['新增人员', '导入人员', '批量编辑政策', '导出', '详情', '编辑', '更改状态', '添加垫付', '状态记录'],
    miniappButtons: ['新增人员', '查看详情', '编辑人员信息', '更改状态', '查看工时', '垫付记录', '状态记录'],
    miniappVisible: true,
    dataPermissions: [allDataPermission, ownedFactoryPermission, ownedChannelPermission, selfInputPermission],
  }),
  createPanelItem({
    key: 'advance',
    label: '垫付资金',
    icon: PermissionAdvanceIcon,
    pcButtons: ['新增垫付记录', '导入垫付记录', '导出'],
    dataPermissions: [allDataPermission, ownedChannelPermission, selfCreatePermission],
  }),
  createPanelItem({
    key: 'factory-bill',
    label: '厂家账单',
    icon: PermissionFactoryCheckIcon,
    pcButtons: ['新增账单'],
    dataPermissions: [allDataPermission, selfCreatePermission],
  }),
  createPanelItem({
    key: 'channel-bill',
    label: '渠道账单',
    icon: PermissionChannelBillIcon,
    pcButtons: ['新增账单', '编辑', '删除', '结算', '确认结算'],
    miniappButtons: ['确认结算'],
    miniappVisible: true,
    dataPermissions: [allDataPermission, ownedChannelPermission, selfInputPermission],
    miniappDataPermissions: [allDataPermission, ownedChannelPermission],
  }),
  createPanelItem({
    key: 'onboard-check',
    label: '渠道对账',
    icon: PermissionOnboardCheckIcon,
    pcButtons: ['导出'],
    dataPermissions: [allDataPermission, ownedChannelPermission],
  }),
  createPanelItem({
    key: 'salary',
    label: '员工薪资',
    icon: PermissionSalaryIcon,
    pcButtons: ['查看明细', '导出', '导入工资数据', '导入发放工资', '导出名单', '导出明细'],
    dataPermissions: [allDataPermission],
  }),
  createPanelItem({
    key: 'channel',
    label: '渠道管理',
    icon: PermissionChannelIcon,
    pcButtons: ['新增渠道', '编辑', '删除'],
    dataPermissions: [allDataPermission],
  }),
  createPanelItem({
    key: 'resident',
    label: '驻场管理',
    icon: PermissionResidentIcon,
    pcButtons: ['驻场列表', '新增驻场', '编辑驻场', '删除驻场'],
    miniappLabel: '驻场信息',
    miniappDataPermissions: [allDataPermission],
    miniappVisible: true,
    dataPermissions: [allDataPermission, selfInputPermission],
  }),
  createPanelItem({
    key: 'factory',
    label: '工厂管理',
    icon: PermissionFactoryIcon,
    pcButtons: ['新增工厂', '编辑', '暂停合作', '继续合作'],
    dataPermissions: [allDataPermission, selfInputPermission],
  }),
  createPanelItem({
    key: 'account',
    label: '账号管理',
    icon: PermissionAccountIcon,
    pcButtons: ['新增账号', '编辑', '删除', '停用', '重置密码'],
    dataPermissions: [allDataPermission, selfInputPermission],
  }),
  createPanelItem({
    key: 'permission',
    label: '权限管理',
    icon: PermissionPermissionIcon,
    pcButtons: ['添加角色', '编辑角色', '删除角色', '添加成员'],
    dataPermissions: [allDataPermission],
  }),
  createPanelItem({
    key: 'import-record',
    label: '导入记录',
    icon: PermissionImportIcon,
    pcButtons: ['下载失败明细'],
    dataPermissions: [allDataPermission, selfImportPermission],
  }),
  createPanelItem({
    key: 'export-record',
    label: '导出记录',
    icon: PermissionExportIcon,
    pcButtons: ['下载文件'],
    dataPermissions: [allDataPermission, selfExportPermission],
  }),
  createPanelItem({
    key: 'enterprise',
    label: '企业管理',
    icon: PermissionEnterpriseIcon,
    pcButtons: ['新增企业', '编辑企业'],
    dataPermissions: [allDataPermission],
  }),
];
