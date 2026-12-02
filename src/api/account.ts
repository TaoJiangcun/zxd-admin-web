import { request } from './request';
import type { AccountListItem, AccountStatus } from '@/domain/account/types';
import type { PageParams, PageResult } from '@/types/api';

export interface QueryParams extends Partial<PageParams> {
  // 页面只有一个查询框时，统一接收原始输入值，再映射到接口的 accountName 关键词参数。
  keyword?: string;
  // 接口文档中的页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
  // 创建开始日期，按接口文档原样透传。
  startDate?: string;
  // 创建结束日期，按接口文档原样透传。
  endDate?: string;
  // 账号或姓名的统一关键词；未显式传入时回退到 keyword。
  accountName?: string;
  // 账号状态查询参数，当前按接口文档透传，不自行扩展多状态语义。
  status?: string | number | Array<string | number>;
}

interface AccountPageResponseItem {
  // 账号 ID
  id: string;
  // 登录账号
  account: string;
  // 账号所属人员姓名
  name: string;
  // 账号状态编码
  status: number;
  // 账号状态名称
  statusName: AccountStatus;
  // 创建人姓名
  createByName: string;
  // 创建时间
  createTime: string;
}

interface AccountPageResponseData {
  // 当前页数据列表
  list: AccountPageResponseItem[];
  // 总条数
  total: number;
}

interface AccountOptionResponseItem {
  // 账号 ID，用于驻场姓名下拉提交 accountId。
  id: string;
  // 账号所属人姓名，用于驻场姓名下拉展示。
  name: string;
}

export interface AccountOptionItem {
  // 账号 ID，用于表单选择值。
  id: string;
  // 账号所属人姓名，用于表单展示文案。
  name: string;
}

function mapAccountListItem(item: AccountPageResponseItem): AccountListItem {
  // 账号列表和下拉场景当前都直接消费状态文案，因此这里统一映射成领域模型。
  return {
    id: item.id,
    account: item.account,
    name: item.name,
    status: item.statusName,
    statusName: item.statusName,
    createByName: item.createByName,
    createTime: item.createTime,
  };
}

export function getAccountList(params: QueryParams) {
  const keyword = params.keyword?.trim() ?? '';

  // /accounts 返回 data.list + data.total，这里统一整理成页面复用的分页结构。
  return request
    .get<unknown, AccountPageResponseData>('/accounts', {
      params: {
        pageIndex: params.pageIndex ?? params.pageNo,
        pageSize: params.pageSize,
        startDate: params.startDate,
        endDate: params.endDate,
        // 账号列表查询现已收口为单个 accountName 关键词，统一承接“账号或姓名”的模糊搜索。
        accountName: params.accountName ?? keyword,
        status: params.status,
      },
    })
    .then((result): PageResult<AccountListItem> => ({
      list: result.list.map(mapAccountListItem),
      total: result.total,
    }));
}

export function getAccountOptions(params: Pick<QueryParams, 'accountName' | 'keyword' | 'status'> = {}) {
  const keyword = params.keyword?.trim() ?? '';
  const searchParams = new URLSearchParams();

  searchParams.set('accountName', params.accountName ?? keyword);

  if (Array.isArray(params.status)) {
    // 账号下拉接口要求多状态用重复 query key 传参，例如 status=0&status=1，不能使用 axios 默认数组格式。
    params.status.forEach((status) => {
      searchParams.append('status', String(status));
    });
  } else if (params.status !== undefined && params.status !== '') {
    searchParams.set('status', String(params.status));
  }

  // 账号下拉使用专用筛选接口，不校验菜单功能权限；驻场姓名场景只需要当前企业账号的 id/name。
  return request
    .get<unknown, AccountOptionResponseItem[]>('/accounts/options', {
      params: searchParams,
    })
    .then((result): AccountOptionItem[] =>
      result.map((item) => ({
        id: item.id,
        name: item.name,
      })),
    );
}

export interface CreateAccountParams {
  // 登录账号
  account: string;
  // 初始密码按需求固定为 123456
  initialPassword: '123456';
  // 账号所属人员姓名
  name: string;
}

export function createAccount(params: CreateAccountParams) {
  // 新增账号已切到真实接口 /accounts，当前页面不依赖返回体具体字段。
  return request.post<unknown, unknown>('/accounts', params);
}

export interface UpdateAccountParams {
  // 账号所属人员姓名
  name: string;
}

export function updateAccount(accountId: string, params: UpdateAccountParams) {
  // 编辑账号按接口文档只允许修改姓名，请求体只传 name。
  return request.put<unknown, AccountListItem>(`/accounts/${accountId}`, params);
}

export function resetAccountPassword(accountId: string) {
  // 重置密码使用接口文档确认的 PUT /accounts/{id}/password/reset。
  return request.put<unknown, void>(`/accounts/${accountId}/password/reset`);
}

export function disableAccount(accountId: string) {
  // 停用账号使用接口文档确认的 PUT /accounts/{id}/disable。
  return request.put<unknown, void>(`/accounts/${accountId}/disable`);
}

export function enableAccount(accountId: string) {
  // 启用账号使用接口文档确认的 PUT /accounts/{id}/enable。
  return request.put<unknown, void>(`/accounts/${accountId}/enable`);
}

export function deleteAccount(accountId: string) {
  // 删除账号使用接口文档确认的 DELETE /accounts/{id}。
  return request.delete<unknown, void>(`/accounts/${accountId}`);
}
