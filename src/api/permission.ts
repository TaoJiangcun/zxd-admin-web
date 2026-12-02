import { request } from './request';
import type {
  PermissionAccountStatusName,
  PermissionClientType,
  PermissionOptionTreeItem,
  PermissionRoleAccountListItem,
  PermissionRoleAvailableAccountItem,
  PermissionRoleDetail,
  PermissionRoleListItem,
  PermissionRoleType,
} from '@/domain/permission/types';
import type { PageParams, PageResult } from '@/types/api';

export interface QueryParams extends Partial<PageParams> {
  /* 权限管理旧接口保留的关键字参数，当前真实角色列表接口未使用。*/
  keyword?: string;
}

export interface RoleAccountPageParams {
  /* 页码，从 1 开始。*/
  pageIndex?: number;
  /* 每页大小。*/
  pageSize?: number;
  /* 账号或姓名关键字。*/
  accountName?: string;
}

export interface AddRoleAccountsParams {
  /* 需要加入当前角色的账号 ID 集合。*/
  accountIds: string[];
}

interface RoleListItemResponse {
  /* 角色 ID。*/
  id: string;
  /* 角色编码。*/
  roleCode: string;
  /* 角色名称。*/
  roleName: string;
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

export interface CreateCustomRoleParams {
  /* 自定义角色名称。*/
  roleName: string;
}

export interface UpdateCustomRoleNameParams {
  /* 自定义角色名称。*/
  roleName: string;
}

export interface SaveRolePermissionParams {
  /* 目标客户端类型。*/
  clientType: PermissionClientType;
  /* 当前客户端下勾选的菜单和按钮 ID 集合。*/
  menuIds: string[];
  /* 当前客户端下各模块勾选的数据权限集合。*/
  dataPermissions: Array<{
    /* 模块菜单 ID。*/
    menuId: string;
    /* 已勾选的数据权限编码集合。*/
    scopeCodes: string[];
  }>;
}

interface PermissionScopeResponse {
  /* 数据权限编码。*/
  code: string;
  /* 数据权限名称。*/
  name: string;
}

interface PermissionOptionTreeResponse {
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
  dataScopes: PermissionScopeResponse[];
  /* 子级菜单或按钮树。*/
  children: PermissionOptionTreeResponse[];
}

interface RoleDataPermissionResponse {
  /* 菜单 ID。*/
  menuId: string;
  /* 已勾选的数据权限编码集合。*/
  scopeCodes: string[];
}

interface RoleDetailResponse extends RoleListItemResponse {
  /* 目标客户端类型。*/
  clientType: PermissionClientType;
  /* 已勾选菜单 ID 集合。*/
  menuIds: string[];
  /* 已勾选的数据权限列表。*/
  dataPermissions: RoleDataPermissionResponse[];
}

interface RoleAccountListResponse {
  /* 角色成员账号 ID。*/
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

interface RoleAvailableAccountResponse {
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

interface RoleAccountPageResponseData {
  /* 当前页角色成员列表。*/
  list: RoleAccountListResponse[];
  /* 总条数。*/
  total: number;
  /* 当前页码。*/
  pageNum: number;
  /* 当前页大小。*/
  pageSize: number;
}

interface RoleAvailableAccountPageResponseData {
  /* 当前页可添加账号列表。*/
  list: RoleAvailableAccountResponse[];
  /* 总条数。*/
  total: number;
  /* 当前页码。*/
  pageNum: number;
  /* 当前页大小。*/
  pageSize: number;
}

function mapRoleListItem(item: RoleListItemResponse): PermissionRoleListItem {
  return {
    id: item.id,
    roleName: item.roleName,
    roleCode: item.roleCode,
    roleType: item.roleType,
    builtIn: item.builtIn,
    nameEditable: item.nameEditable,
    deletable: item.deletable,
    permissionEditable: item.permissionEditable,
  };
}

function mapPermissionOptionTreeItem(item: PermissionOptionTreeResponse): PermissionOptionTreeItem {
  return {
    id: item.id,
    parentId: item.parentId,
    menuCode: item.menuCode,
    menuName: item.menuName,
    menuType: item.menuType,
    clientType: item.clientType,
    sortNo: item.sortNo,
    visible: item.visible,
    dataScopes: item.dataScopes.map((scope) => ({
      code: scope.code,
      name: scope.name,
    })),
    /* 权限配置树是递归结构，这里统一做深层映射，避免页面直接消费接口原始字段。*/
    children: item.children.map(mapPermissionOptionTreeItem),
  };
}

function mapRoleDetail(item: RoleDetailResponse): PermissionRoleDetail {
  return {
    ...mapRoleListItem(item),
    clientType: item.clientType,
    menuIds: item.menuIds,
    dataPermissions: item.dataPermissions.map((permission) => ({
      menuId: permission.menuId,
      scopeCodes: permission.scopeCodes,
    })),
  };
}

function mapRoleAccountListItem(item: RoleAccountListResponse): PermissionRoleAccountListItem {
  return {
    /* 角色成员列表接口没有单独返回 id，这里直接复用 accountId 作为表格行主键。*/
    id: item.accountId,
    accountId: item.accountId,
    account: item.account,
    name: item.name,
    createBy: item.createBy,
    createByName: item.createByName,
    createTime: item.createTime,
  };
}

function mapRoleAvailableAccountItem(item: RoleAvailableAccountResponse): PermissionRoleAvailableAccountItem {
  return {
    accountId: item.accountId,
    account: item.account,
    name: item.name,
    status: item.status,
    statusName: item.statusName,
  };
}

export function getPermissionList<T = unknown>(params: QueryParams) {
  return request.get<unknown, PageResult<T>>('/permission/list', { params });
}

export function getRoleList() {
  /* 角色列表接口返回数组，这里统一映射成权限页直接消费的领域结构。*/
  return request.get<unknown, RoleListItemResponse[]>('/roles').then((result) => result.map(mapRoleListItem));
}

export function createCustomRole(params: CreateCustomRoleParams) {
  /* 新增自定义角色按接口文档使用 POST /roles，请求体当前只传 roleName。*/
  return request.post<unknown, unknown>('/roles', params);
}

export function deleteCustomRole(roleId: string) {
  /* 删除自定义角色按接口文档使用 DELETE /roles/{id}，不额外拼接请求体字段。*/
  return request.delete<unknown, unknown>(`/roles/${roleId}`);
}

export function updateCustomRoleName(roleId: string, params: UpdateCustomRoleNameParams) {
  /* 修改自定义角色名称按接口文档使用 PUT /roles/{id}/name，请求体当前只传 roleName。*/
  return request.put<unknown, unknown>(`/roles/${roleId}/name`, params);
}

export function getRolePermissionOptions(clientType: PermissionClientType) {
  /* 权限配置树按接口文档使用 GET /roles/permission-options，并通过 clientType 区分 PC 与移动端。*/
  return request
    .get<unknown, PermissionOptionTreeResponse[]>('/roles/permission-options', {
      params: { clientType },
    })
    .then((result) => result.map(mapPermissionOptionTreeItem));
}

export function getRoleDetail(roleId: string, clientType: PermissionClientType) {
  /* 角色详情按接口文档使用 GET /roles/{id}，并通过 clientType 拉取对应端的勾选状态。*/
  return request
    .get<unknown, RoleDetailResponse>(`/roles/${roleId}`, {
      params: { clientType },
    })
    .then(mapRoleDetail);
}

export function saveRolePermissions(roleId: string, params: SaveRolePermissionParams) {
  /* 分端保存角色权限按接口文档使用 PUT /roles/{id}/permissions，请求体提交当前端的菜单与数据权限。*/
  return request.put<unknown, unknown>(`/roles/${roleId}/permissions`, params);
}

export function getRoleAccountPage(roleId: string, params: RoleAccountPageParams) {
  /* 角色成员分页按接口文档使用 GET /roles/{id}/accounts，当前只透传文档已确认的分页和 accountName 参数。*/
  return request
    .get<unknown, RoleAccountPageResponseData>(`/roles/${roleId}/accounts`, {
      params,
    })
    .then((result): PageResult<PermissionRoleAccountListItem> => ({
      list: result.list.map(mapRoleAccountListItem),
      total: result.total,
    }));
}

export function getRoleAvailableAccountPage(roleId: string, params: RoleAccountPageParams) {
  /* 可添加账号列表按接口文档使用 GET /roles/{id}/available-accounts，右上角候选账号将基于这份结果做前端过滤。*/
  return request
    .get<unknown, RoleAvailableAccountPageResponseData>(`/roles/${roleId}/available-accounts`, {
      params,
    })
    .then((result): PageResult<PermissionRoleAvailableAccountItem> => ({
      list: result.list.map(mapRoleAvailableAccountItem),
      total: result.total,
    }));
}

export function addRoleAccounts(roleId: string, params: AddRoleAccountsParams) {
  /* 角色添加成员按接口文档使用 POST /roles/{id}/accounts，请求体当前只提交已确认的 accountIds 字段。*/
  return request.post<unknown, unknown>(`/roles/${roleId}/accounts`, params);
}

export function removeRoleAccount(roleId: string, accountId: string) {
  /* 角色移除成员按接口文档使用 DELETE /roles/{id}/accounts/{accountId}，路径参数分别对应角色 ID 和账号 ID。*/
  return request.delete<unknown, unknown>(`/roles/${roleId}/accounts/${accountId}`);
}
