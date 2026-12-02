export type PermissionRoleType = 1 | 2 | 3 | 4;
export type PermissionClientType = 'PC' | 'MOBILE';
export type PermissionAccountStatusName = '待激活' | '启用中' | '已停用';

export interface RoleDataPermissionItem {
  /* 菜单 ID。*/
  menuId: string;
  /* 该菜单下已分配的数据权限编码集合。*/
  scopeCodes: string[];
}

export interface PermissionRoleListItem {
  /* 角色 ID。*/
  id: string;
  /* 角色名称。*/
  roleName: string;
  /* 角色编码。*/
  roleCode: string;
  /* 角色类型，1=超级管理员，2=驻场，3=渠道，4=自定义角色。*/
  roleType: PermissionRoleType;
  /* 是否内置角色。*/
  builtIn: boolean;
  /* 是否允许修改角色名称。*/
  nameEditable: boolean;
  /* 是否允许删除。*/
  deletable: boolean;
  /* 是否允许编辑权限。*/
  permissionEditable: boolean;
}

export interface PermissionRoleDetail extends PermissionRoleListItem {
  /* 目标客户端类型。*/
  clientType: PermissionClientType;
  /* 已勾选菜单 ID 集合。*/
  menuIds: string[];
  /* 数据权限列表。*/
  dataPermissions: RoleDataPermissionItem[];
}

export interface PermissionRoleAccountListItem {
  /* 表格内部复用的行主键，由 accountId 映射生成，避免通用表格泛型约束报错。*/
  id: string;
  /* 角色成员的账号 ID。*/
  accountId: string;
  /* 登录账号。*/
  account: string;
  /* 账号所属人姓名。*/
  name: string;
  /* 添加人账号 ID。*/
  createBy?: string;
  /* 添加人姓名。*/
  createByName?: string;
  /* 添加时间。*/
  createTime: string;
}

export interface PermissionRoleAvailableAccountItem {
  /* 可添加账号的账号 ID。*/
  accountId: string;
  /* 登录账号。*/
  account: string;
  /* 账号所属人姓名。*/
  name: string;
  /* 账号状态值。*/
  status: 0 | 1 | 2;
  /* 账号状态名称。*/
  statusName: PermissionAccountStatusName;
}

export interface PermissionScopeItem {
  /* 数据权限编码。*/
  code: string;
  /* 数据权限名称。*/
  name: string;
}

export interface PermissionOptionTreeItem {
  /* 菜单或按钮 ID。*/
  id: string;
  /* 父级菜单 ID。*/
  parentId: string;
  /* 菜单编码。*/
  menuCode: string | null;
  /* 菜单或按钮名称。*/
  menuName: string;
  /* 菜单类型，接口文档当前仅声明为 1/2/3。*/
  menuType: number;
  /* 所属客户端类型。*/
  clientType: PermissionClientType;
  /* 同级排序号。*/
  sortNo: number;
  /* 是否可见，0=隐藏，1=显示。*/
  visible: 0 | 1;
  /* 当前菜单下可配置的数据权限集合。*/
  dataScopes: PermissionScopeItem[];
  /* 子级菜单或按钮树。*/
  children: PermissionOptionTreeItem[];
}
