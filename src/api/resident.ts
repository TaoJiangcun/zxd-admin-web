import { request } from './request';
import type { ResidentListItem } from '@/domain/resident/types';
import type { PageParams, PageResult } from '@/types/api';

export interface QueryParams extends Partial<PageParams> {
  /* 接口文档里的分页页码字段，从 1 开始。 */
  pageIndex?: number;
  /* 接口文档里的每页条数。 */
  pageSize?: number;
  /* 兼容当前本地 mock 查询参数；真实驻场分页接口文档暂未确认该字段，因此不会透传。 */
  keyword?: string;
}

interface ResidentPageResponse {
  createByName: string;
  /* 驻场记录 ID。 */
  id: string;
  /* 账号 ID。 */
  accountId: string;
  /* 驻场姓名。 */
  name: string;
  /* 联系方式。 */
  phone: string;
  /* 身份证号。 */
  idCard: string;
  /* 所属工厂 ID。 */
  factoryId: string;
  /* 所属工厂名称。 */
  factoryName: string;
  /* 创建人账号 ID。 */
  createBy: string;
  /* 创建人账号。 */
  createByAccount: string;
  /* 创建时间。 */
  createTime: string;
}

interface ResidentListPageResult {
  /* 当前页记录。 */
  records: ResidentPageResponse[];
  /* 总条数。 */
  total: number;
  /* 每页大小。 */
  size: number;
  /* 当前页码。 */
  current: number;
  /* 总页数。 */
  pages: number;
}

function mapResidentPageItem(item: ResidentPageResponse): ResidentListItem {
  return {
    id: item.id,
    /* 驻场分页接口现已确认返回 accountId，编辑弹窗直接复用这个值回显“驻场姓名”下拉。 */
    accountId: item.accountId,
    factoryId: item.factoryId,
    name: item.name,
    contactPhone: item.phone,
    idCard: item.idCard,
    factoryName: item.factoryName,
    /* 列表接口未返回创建人姓名，当前先使用创建账号承接列表展示，避免把内部 ID 直接透给页面。 */
    createdBy: item.createByName,
    createdAt: item.createTime,
  };
}

export function getResidentList(params: QueryParams) {
  return request
    /* 驻场分页按本次确认的真实接口走 POST /api/resident/page，请求体只透传已明确的分页字段。 */
    .post<unknown, ResidentListPageResult>('/api/resident/page', {
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
    })
    .then((result): PageResult<ResidentListItem> => ({
      list: result.records.map(mapResidentPageItem),
      total: result.total,
    }));
}

export interface CreateResidentParams {
  /* 账号 ID。 */
  accountId: string;
  /* 联系方式；页面层继续使用 contactPhone 命名，在接口层映射成后端最新需要的 phone。 */
  contactPhone: string;
  /* 身份证号。 */
  idCard: string;
  /* 所属工厂 ID。 */
  factoryId: string;
}

export interface UpdateResidentParams extends CreateResidentParams {}

interface CreateResidentRequestBody {
  /* 账号 ID。 */
  accountId: string;
  /* 联系方式。 */
  phone: string;
  /* 身份证号。 */
  idCard: string;
  /* 所属工厂 ID。 */
  factoryId: string;
}

export function createResident(params: CreateResidentParams) {
  // 新增驻场改为对接用户确认过的真实接口，并将前端表单字段 contactPhone 映射为后端最新入参 phone。
  const requestBody: CreateResidentRequestBody = {
    accountId: params.accountId,
    phone: params.contactPhone,
    idCard: params.idCard,
    factoryId: params.factoryId,
  };

  return request.post<CreateResidentRequestBody, string>('/api/resident', requestBody);
}

export function updateResident(residentId: string, params: UpdateResidentParams) {
  // 编辑驻场按用户最新确认改走 PUT /api/resident/{id}，请求体字段与新增驻场保持一致。
  const requestBody: CreateResidentRequestBody = {
    accountId: params.accountId,
    phone: params.contactPhone,
    idCard: params.idCard,
    factoryId: params.factoryId,
  };

  return request.put<CreateResidentRequestBody, string | null>(`/api/resident/${residentId}`, requestBody);
}

export function deleteResident(residentId: string) {
  /* 驻场删除按本次确认的真实接口走 DELETE /api/resident/{id}，删除链路不再保留 mock 分支。*/
  return request.delete<unknown, void>(`/api/resident/${residentId}`);
}
