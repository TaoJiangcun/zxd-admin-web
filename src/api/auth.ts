import type {
  CurrentAccountResult,
  EnterpriseInfo,
  LoginEnterpriseResponse,
  LoginResult,
  RefreshTokenResult,
  SwitchEnterpriseResult,
  UserInfo,
} from '@/types/auth';
import { request } from './request';

export interface LoginCaptchaResult {
  captchaId: string;
  imageBase64: string;
}

export interface LoginParams {
  account: string;
  password: string;
  captchaId?: string;
  captchaCode?: string;
  clientType?: 'PC' | 'MOBILE';
}

export interface ChangePasswordParams {
  oldPassword: string;
  newPassword: string;
}

export interface SessionProfileResult {
  user: UserInfo;
  enterprises: EnterpriseInfo[];
  currentEnterpriseId?: string;
  // 是否需要进入首企初始化流程
  needCreateEnterprise: boolean;
}

export interface SwitchEnterpriseParams {
  targetEnterpriseId: string;
}

export function normalizeLoginEnterpriseList(enterpriseOptions: LoginEnterpriseResponse[]): EnterpriseInfo[] {
  // 企业切换列表接口字段名与前端全局企业信息字段名不同，这里统一转换，避免页面各自重复映射。
  return enterpriseOptions.map((item) => ({
    id: item.enterpriseId,
    name: item.enterpriseName,
    shortName: item.enterpriseShortName,
    // 企业切换是否允许免重新登录，以企业列表接口明确返回字段为准。
    directSwitch: item.directSwitch,
  }));
}

export function getLoginCaptcha() {
  return request.get<unknown, LoginCaptchaResult>('/login/captcha');
}

export function login(params: LoginParams) {
  return request.post<unknown, LoginResult>('/login', params);
}

export function refreshLoginToken(refreshToken: string) {
  return request.post<unknown, RefreshTokenResult>('/login/refresh', { refreshToken });
}

export function getLoginEnterprises() {
  return request.get<unknown, LoginEnterpriseResponse[]>('/login/enterprises');
}

export function getCurrentAccount() {
  // 登录成功和刷新页面后的账号初始化，都要以当前登录账号详情接口为准。
  return request.get<unknown, CurrentAccountResult>('/accounts/current');
}

export async function getCurrentSessionProfile(): Promise<SessionProfileResult> {
  const [currentAccount, enterpriseOptions] = await Promise.all([getCurrentAccount(), getLoginEnterprises()]);
  const enterprises = normalizeLoginEnterpriseList(enterpriseOptions);
  const currentEnterpriseId = currentAccount.enterpriseId ?? enterpriseOptions.find((item) => item.current)?.enterpriseId;
  const permissions = Array.from(new Set((currentAccount.permissions ?? []).filter(Boolean)));

  return {
    user: {
      id: currentAccount.id,
      name: currentAccount.name,
      account: currentAccount.account,
      // 当前账号角色和权限都以 /accounts/current 为准，避免继续沿用旧登录接口里不完整的会话字段。
      roles: currentAccount.roles ?? [],
      permissions,
    },
    enterprises,
    currentEnterpriseId,
    // 首企初始化标记现在由当前登录账号详情接口明确返回，登录后和刷新页面都统一使用这一来源。
    needCreateEnterprise: currentAccount.needCreateEnterprise,
  };
}

export function switchLoginEnterprise(params: SwitchEnterpriseParams) {
  return request.post<unknown, SwitchEnterpriseResult>('/login/switch-enterprise', params);
}

export function changePassword(params: ChangePasswordParams) {
  // 修改当前登录账号密码按接口文档改走 /accounts/current/password，由后端基于当前登录态识别账号。
  return request.put<unknown, void>('/accounts/current/password', params);
}

export function logout() {
  return request.post('/login/logout');
}
