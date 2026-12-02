import { request } from './request';
import type { ChannelCooperationMode, ChannelDetailItem, ChannelListItem, ChannelUpsertParams } from '@/domain/channel/types';
import type { PageParams, PageResult } from '@/types/api';

export interface QueryParams extends Partial<PageParams> {
  pageIndex?: number; // 接口文档里的页码字段，和 pageNo 二选一传入即可。
  startDate?: string; // 创建开始日期，格式按接口文档透传。
  endDate?: string; // 创建结束日期，格式按接口文档透传。
}

export type CreateChannelParams = ChannelUpsertParams;
export type UpdateChannelParams = ChannelUpsertParams;

interface ChannelMemberNameResponse {
  id: string; // 渠道成员账号 ID。
  name: string; // 渠道成员姓名。
}

interface ChannelOptionResponse {
  id: string; // 渠道 ID。
  channelName: string; // 渠道名称。
}

interface ChannelBaseResponse {
  id: string; // 渠道 ID。
  channelName: string; // 渠道名称。
  responseName: string; // 渠道负责人姓名。
  phone: string; // 联系方式。
  businessLicenseUrl: string; // 营业执照图片地址。
  cooperationModes: string[]; // 合作方式编码列表，1=长线，2=短线。
  channelMemberNames: ChannelMemberNameResponse[]; // 渠道成员列表，详情接口已确认会同时返回成员 ID 和姓名。
  settleAcctName: string; // 结算账户名称。
  settleAcctNo: string; // 结算账户号。
  settleAcctBankName: string; // 结算账户开户行。
  createUserName: string; // 创建人姓名。
  createTime: string; // 创建时间。
}

interface ChannelListPageResult {
  records: ChannelBaseResponse[]; // 当前页记录。
  total: number; // 总条数。
  size: number; // 每页大小。
  current: number; // 当前页码。
  pages: number; // 总页数。
}

type ChannelDetailResponse = ChannelBaseResponse; // 详情接口当前和列表主体字段一致，单独起别名便于后续扩字段。

interface ChannelUpsertRequest {
  channelName: string; // 渠道名称。
  responseName: string; // 负责人姓名。
  phone: string; // 联系方式。
  businessLicenseUrl: string; // 已上传的营业执照文件地址。
  cooperationModes: string[]; // 合作方式编码集合，1=长线，2=短线。
  channelMembers: string[]; // 渠道成员账号 ID 集合。
  settleAcctName?: string; // 结算账户名称。
  settleAcctNo?: string; // 结算账户号。
  settleAcctBankName?: string; // 结算账户开户行。
}

const cooperationModeMap: Record<string, ChannelCooperationMode> = {
  '1': '长线',
  '2': '短线',
};

const cooperationModeCodeMap: Record<ChannelCooperationMode, string> = {
  长线: '1',
  短线: '2',
};

function normalizeOptionalText(value?: string) {
  const normalizedValue = value?.trim();
  return normalizedValue ? normalizedValue : '-';
}

function normalizeOptionalRequestText(value?: string) {
  const normalizedValue = value?.trim();
  return normalizedValue ? normalizedValue : undefined;
}

function mapCooperationModes(modeCodes: string[]) {
  return modeCodes // 后端返回合作方式编码数组，这里统一转换成页面使用的中文枚举，并保留多选结构。
    .map((modeCode) => cooperationModeMap[modeCode])
    .filter((mode): mode is ChannelCooperationMode => Boolean(mode));
}

function getChannelMemberNamesText(members: ChannelMemberNameResponse[]) {
  return members.map((member) => member.name).join('、') || '-'; // 列表页只展示成员姓名文案，空数组时统一回退为“-”。
}

function mapChannelBaseItem(item: ChannelBaseResponse): ChannelListItem {
  return { // 渠道接口字段命名和页面领域模型不一致，这里统一做映射，避免页面直接依赖后端命名。
    id: item.id,
    name: item.channelName,
    ownerName: item.responseName,
    contactPhone: item.phone,
    businessLicenseUrl: item.businessLicenseUrl,
    cooperationModes: mapCooperationModes(item.cooperationModes),
    memberNames: getChannelMemberNamesText(item.channelMemberNames),
    settlementAccountName: normalizeOptionalText(item.settleAcctName),
    accountNo: normalizeOptionalText(item.settleAcctNo),
    bankName: normalizeOptionalText(item.settleAcctBankName),
    createdBy: normalizeOptionalText(item.createUserName),
    createdAt: item.createTime,
  };
}

function mapChannelDetailItem(item: ChannelDetailResponse): ChannelDetailItem {
  return { // 渠道详情接口已确认成员列表会返回成员 ID 和姓名，这里同时保留原始成员用于编辑页展示停用的已选成员。
    ...mapChannelBaseItem(item),
    memberIds: item.channelMemberNames.map((member) => member.id),
    members: item.channelMemberNames.map((member) => ({
      id: member.id,
      name: member.name,
    })),
  };
}

function buildChannelUpsertRequest(params: ChannelUpsertParams): ChannelUpsertRequest {
  return { // 新增、编辑渠道共用同一份接口字段映射，避免页面层混入后端命名和编码细节。
    channelName: params.name.trim(),
    responseName: params.ownerName.trim(),
    phone: params.contactPhone.trim(),
    businessLicenseUrl: params.businessLicenseUrl,
    cooperationModes: params.cooperationModes.map((mode) => cooperationModeCodeMap[mode]),
    channelMembers: params.memberIds,
    settleAcctName: normalizeOptionalRequestText(params.settlementAccountName),
    settleAcctNo: normalizeOptionalRequestText(params.accountNo),
    settleAcctBankName: normalizeOptionalRequestText(params.bankName),
  };
}

export function getChannelOptions() {
  return request // 渠道账单所属渠道下拉已确认使用 GET /api/employee-channel/options，这里只返回下拉所需的最小字段。
    .get<unknown, ChannelOptionResponse[]>('/api/employee-channel/options')
    .then((result) =>
      result.map((item) => ({
        id: item.id,
        name: item.channelName,
      })),
    );
}

export function getChannelList(params: QueryParams) {
  return request // OpenAPI 原文 path 带有异常 localhost 前缀；这里按已确认的真实路径接入分页列表。
    .post<unknown, ChannelListPageResult>('/api/employee-channel/page', {
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
      startDate: params.startDate,
      endDate: params.endDate,
    })
    .then((result): PageResult<ChannelListItem> => ({
      list: result.records.map(mapChannelBaseItem),
      total: result.total,
    }));
}

export function getChannelDetail(channelId: string) {
  return request // 渠道详情接口已确认是 GET /api/employee-channel/{id}，这里同步移除原有 mock 分支。
    .get<unknown, ChannelDetailResponse>(`/api/employee-channel/${channelId}`)
    .then(mapChannelDetailItem);
}

export function createChannel(params: CreateChannelParams) {
  return request.post<unknown, string | number>('/api/employee-channel', buildChannelUpsertRequest(params)); // 新增渠道按接口文档使用 POST /api/employee-channel。
}

export function updateChannel(channelId: string, params: UpdateChannelParams) {
  return request.put<unknown, string | number>(`/api/employee-channel/${channelId}`, buildChannelUpsertRequest(params)); // 编辑渠道按接口文档使用 PUT /api/employee-channel/{id}。
}

export function deleteChannel(channelId: string) {
  return request.delete<unknown, void>(`/api/employee-channel/${channelId}`); // 删除渠道按接口文档使用 DELETE /api/employee-channel/{id}。
}
