export interface UserRoleInfo {
  // 角色 ID
  id: string;
  // 角色名称
  roleName: string;
  // 角色类型
  roleType: number;
}

export interface UserInfo {
  // 用户 ID
  id: string;
  // 用户姓名
  name: string;
  // 登录账号
  account: string;
  // 当前账号角色列表
  roles: UserRoleInfo[];
  // 当前账号功能权限编码列表
  permissions: string[];
}

export interface EnterpriseInfo {
  // 企业 ID
  id: string;
  // 企业名称
  name: string;
  // 企业简称
  shortName: string;
  // 是否允许从当前企业直接免重新登录切换到该企业，仅企业切换列表接口会返回
  directSwitch?: boolean;
}

export interface AuthSessionPayload {
  // 访问令牌
  accessToken: string;
  // 刷新令牌
  refreshToken: string;
  // 当前登录用户信息
  user: UserInfo;
  // 当前账号可访问的企业列表
  enterprises: EnterpriseInfo[];
  // 当前选中的企业 ID
  currentEnterpriseId?: string;
  // 是否需要进入首企初始化流程
  needCreateEnterprise: boolean;
}

export interface LoginResult {
  // 访问令牌
  token: string;
  // 刷新令牌
  refreshToken: string;
  // 账号 ID
  accountId: string;
  // 当前登录所属企业 ID
  enterpriseId?: string;
  // 登录账号
  account: string;
  // 账号姓名
  name: string;
  // 是否平台账号
  platformAccount: boolean;
  // 是否首次登录
  firstLogin: boolean;
  // 是否需要创建首个企业
  needCreateEnterprise: boolean;
  // 客户端类型
  clientType: 'PC' | 'MOBILE';
  // 访问令牌有效期，单位秒
  expireSeconds: number;
  // 刷新令牌有效期，单位秒
  refreshExpireSeconds: number;
}

export interface RefreshTokenResult {
  // 新的访问令牌
  token: string;
  // 新的刷新令牌
  refreshToken: string;
  // 刷新后当前所属企业 ID
  enterpriseId?: string;
  // 客户端类型
  clientType: 'PC' | 'MOBILE';
  // 访问令牌有效期，单位秒
  expireSeconds: number;
  // 刷新令牌有效期，单位秒
  refreshExpireSeconds: number;
}

export interface SwitchEnterpriseResult {
  // 是否切换成功
  switched: boolean;
  // 是否需要重新登录
  requiresRelogin: boolean;
  // 切换后的企业 ID
  enterpriseId?: string;
  // 客户端类型
  clientType?: 'PC' | 'MOBILE';
  // 切换成功后返回的新访问令牌
  token?: string | null;
  // 切换成功后返回的新刷新令牌
  refreshToken?: string | null;
  // 访问令牌有效期，单位秒
  expireSeconds: number;
  // 刷新令牌有效期，单位秒
  refreshExpireSeconds: number;
  // 切换结果说明
  message: string;
}

export interface LoginEnterpriseResponse {
  // 是否为当前已选中的企业
  current: boolean;
  // 是否允许直接切换
  directSwitch: boolean;
  // 企业 ID
  enterpriseId: string;
  // 企业名称
  enterpriseName: string;
  // 企业简称
  enterpriseShortName: string;
}

export interface CurrentAccountResult {
  // 账号 ID
  id: string;
  // 登录账号
  account: string;
  // 账号姓名
  name: string;
  // 账号状态值
  status: number;
  // 账号状态名称
  statusName: string;
  // 当前所属企业 ID
  enterpriseId?: string;
  // 当前所属企业名称
  enterpriseName?: string;
  // 当前账号角色列表
  roles: UserRoleInfo[];
  // 当前账号功能权限编码列表
  permissions: string[];
  // 创建人 ID
  createBy?: string;
  // 创建人姓名
  createByName?: string;
  // 创建时间
  createTime?: string;
  // 更新人 ID
  updateBy?: string;
  // 更新人姓名
  updateByName?: string;
  // 更新时间
  updateTime?: string;
  // 是否需要进入首企初始化流程
  needCreateEnterprise: boolean;
  // 当前接口所属端类型
  clientType: 'PC' | 'MOBILE';
}
