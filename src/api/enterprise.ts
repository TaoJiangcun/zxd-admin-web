import { request } from './request';
import type { PageParams, PageResult } from '@/types/api';
import type { EnterpriseInfo } from '@/types/auth';

export interface EnterpriseListQueryParams extends Partial<PageParams> {
  // 页码，从 1 开始
  pageIndex?: number;
  // 每页数量
  pageSize?: number;
  // 创建开始日期
  startDate?: string;
  // 创建结束日期
  endDate?: string;
  // 企业名称，模糊查询
  enterpriseName?: string;
  // 企业简称，模糊查询
  enterpriseShortName?: string;
}

export interface EnterpriseListResponse {
  // 企业 ID
  id: string;
  // 企业名称
  enterpriseName: string;
  // 企业简称
  enterpriseShortName: string;
  // 联系人
  contactName?: string | null;
  // 联系电话
  contactPhone?: string | null;
  // 创建人 ID
  createBy?: string | null;
  // 创建人姓名
  createByName?: string | null;
  // 创建时间
  createTime?: string | null;
}

export interface EnterpriseListPageResult extends PageResult<EnterpriseListResponse> {
  // 当前页码
  pageNum?: number;
  // 当前页大小
  pageSize?: number;
}

export function getEnterpriseList(params: EnterpriseListQueryParams) {
  return request.get<unknown, EnterpriseListPageResult>('/enterprises', { params });
}

export interface EnterpriseFormValues {
  // 企业名称
  name: string;
  // 企业简称
  shortName: string;
  // 联系人
  contact: string;
  // 联系电话
  contactPhone: string;
}

export interface CreateEnterpriseParams {
  // 企业名称
  enterpriseName: string;
  // 企业简称
  enterpriseShortName: string;
  // 联系人
  contactName: string;
  // 联系电话
  contactPhone: string;
}

export type CreateEnterpriseResult = string | number;


export function buildCreateEnterpriseParams(values: EnterpriseFormValues): CreateEnterpriseParams {
  // 新增企业接口字段已按接口文档确认，页面表单字段需要在接口层统一映射，避免各页面重复拼装。
  return {
    enterpriseName: values.name?.trim(),
    enterpriseShortName: values.shortName?.trim(),
    contactName: values.contact?.trim(),
    contactPhone: values.contactPhone?.trim(),
  };
}

export function createEnterprise(params: CreateEnterpriseParams) {
  return request.post<unknown, EnterpriseInfo>('/enterprises', params);
}

export function createInitializeEnterprise(params: CreateEnterpriseParams) {
  // 初始化新增企业成功后只返回企业 ID，因此这里按真实返回值类型接收，避免前端误当成完整企业对象。
  return request.post<unknown, CreateEnterpriseResult>('/enterprises', params);
}

export function updateEnterprise(enterpriseId: string, params: CreateEnterpriseParams) {
  return request.put<unknown, EnterpriseInfo>(`/enterprises/${enterpriseId}`, params);
}
