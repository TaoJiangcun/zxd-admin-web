import { request } from './request';
import type { PageParams, PageResult } from '@/types/api';
import type {
  ChannelBillListItem,
  FactoryBillListItem,
  OnboardCheckListItem,
  OnboardCheckArrivalMethod,
  OnboardCheckPolicyType,
  OnboardCheckSettlementStatus,
} from '@/domain/bill/types';

export interface QueryParams extends Partial<PageParams> {
  // 兼容接口文档里的页码字段命名。
  pageIndex?: number;
  // 创建开始日期，格式按接口文档透传。
  startDate?: string;
  // 创建结束日期，格式按接口文档透传。
  endDate?: string;
  // 兼容旧页面里仍在使用的通用关键词字段。
  keyword?: string;
  // 厂家账单列表按接口文档使用 months 作为月份数组入参，页面层暂时沿用旧命名传入。
  settlementMonths?: string[];
  settlementMonth?: string;
  // 厂家账单、薪资等模块筛选所属工厂时复用工厂 ID。
  factoryId?: string;
  channelId?: string;
  entryMonth?: string;
  // 渠道对账按接口文档使用人员状态编码筛选。
  employeeStatus?: number;
  // 渠道对账按接口文档使用政策类型编码筛选。
  policyType?: number;
  personKeyword?: string;
}

interface ExportSubmitResult {
  // 导出记录 ID。
  recordId: number;
}

interface FactoryBillPageResponse {
  // 厂家账单记录 ID。
  id: string;
  // 账单月份，格式为 yyyy-MM。
  month: string;
  // 工厂名称。
  factoryName: string;
  // 后端返回的原始文件地址，用于下载和提取展示名称。
  fileUrl: string;
  // 创建人姓名。
  createUserName: string;
  // 创建时间，格式为 yyyy-MM-dd HH:mm。
  createTime: string;
}

interface FactoryBillPageResult {
  // 当前页数据。
  records: FactoryBillPageResponse[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

interface FactoryBillImportResult {
  // 导入记录 ID，后续可用于查询公共导入记录。
  recordId: string;
}

interface ChannelReconciliationPageItem {
  // 人员 ID。
  channelUserId: string;
  // 人员姓名。
  userName: string;
  // 人员状态编码。
  employeeStatus: number;
  // 人员状态名称。
  employeeStatusName: OnboardCheckListItem['personStatus'];
  // 员工编号。
  employeeNo?: string | null;
  // 录入时间。
  createTime: string;
  // 入职时间。
  employmentDate?: string | null;
  // 离职时间。
  resignationDate?: string | null;
  // 所属工厂 ID。
  factoryId: string;
  // 所属工厂名称。
  factoryName: string;
  // 所属渠道 ID。
  channelId: string;
  // 所属渠道名称。
  channelName: string;
  // 身份证号。
  idCardNo: string;
  // 民族。
  ethnicity?: string | null;
  // 性别名称。
  genderName?: string | null;
  // 年龄。
  age?: number | null;
  // 联系电话。
  contactPhone?: string | null;
  // 到厂方式编码。
  transportType?: number | null;
  // 车费。
  transportCost?: string | number | null;
  // 收回车费。
  recoveredTransportCost?: string | number | null;
  // 政策类型编码。
  policyType: number;
  // 政策类型名称。
  policyTypeName: OnboardCheckPolicyType;
  // 员工政策明细。
  userPolicyDetail?: string | null;
  // 渠道政策明细。
  channelPolicyDetail?: string | null;
  // 累计工时。
  accumulatedWorkHours?: string | number | null;
  // 结算状态名称。
  settleStatusName?: OnboardCheckSettlementStatus | '' | null;
}

interface ChannelReconciliationPageResult {
  // 当前页记录。
  records: ChannelReconciliationPageItem[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

interface EmployeeChannelBillPageItem {
  // 渠道账单记录 ID。
  id: string;
  // 所属渠道 ID。
  channelId: string;
  // 所属渠道名称。
  channelName: string;
  // 结算月份。
  settleMonth: string;
  // 结算金额。
  settleAmount: string | number;
  // 账单类型编码。
  billType: string;
  // 账单类型名称。
  billTypeName: ChannelBillListItem['billType'];
  // 账单明细文件地址。
  billDetailUrl?: string | null;
  // 账单明细文件名。
  billDetailFileName: string;
  // 结算状态编码。
  settleStatus: string;
  // 结算状态名称。
  settleStatusName: ChannelBillListItem['status'];
  // 备注。
  remark?: string | null;
  // 创建人姓名。
  createUserName: string;
  // 创建时间。
  createTime: string;
}

interface EmployeeChannelBillPageResult {
  // 分页结果。
  page: {
    // 当前页记录。
    records: EmployeeChannelBillPageItem[];
    // 总条数。
    total: number;
    // 每页大小。
    size: number;
    // 当前页码。
    current: number;
    // 总页数。
    pages: number;
  };
  // 相同筛选条件下所有已结算账单的总金额。
  settledTotalAmount: string | number;
}

interface EmployeeChannelBillDetailResponse {
  // 渠道账单记录 ID。
  id: string | number;
  // 所属渠道 ID。
  channelId: string | number;
  // 所属渠道名称。
  channelName: string;
  // 结算月份。
  settleMonth: string;
  // 结算金额。
  settleAmount: string | number;
  // 账单类型编码。
  billType: string;
  // 账单类型名称。
  billTypeName: ChannelBillListItem['billType'];
  // 账单明细下载地址。
  billDetailUrl?: string | null;
  // 账单明细文件名。
  billDetailFileName: string;
  // 结算状态编码。
  settleStatus: string;
  // 结算状态名称。
  settleStatusName: ChannelBillListItem['status'];
  // 备注。
  remark?: string | null;
  // 创建人姓名。
  createUserName: string;
  // 创建时间。
  createTime: string;
}

export interface ChannelBillListResult extends PageResult<ChannelBillListItem> {
  // 相同筛选条件下所有已结算账单的总金额。
  settledTotalAmount?: number;
}

export interface CreateFactoryBillParams {
  // 账单月份，格式为 yyyy-MM。
  month: string;
  // 所属工厂 ID。
  factoryId: string;
  // 统一上传接口返回的真实文件地址。
  fileUrl: string;
}

export interface CreateChannelBillParams {
  // 结算月份，格式为 yyyy-MM。
  settlementMonth: string;
  // 结算金额。
  settlementAmount: number;
  // 所属渠道 ID。
  channelId: string;
  // 账单类型名称，提交前需要转换成后端要求的编码。
  billType: ChannelBillListItem['billType'];
  // 账单明细文件名。
  detailFileName: string;
  // 统一上传接口返回的账单明细真实文件地址。
  detailFileUrl: string;
  // 账单明细上传到 TOS 后的访问地址。
  billDetailTosUrl: string;
  // 备注。
  remark?: string;
}

function getFactoryBillFileName(fileUrl: string) {
  // 厂家账单列表接口只返回 fileUrl，这里统一从地址尾段提取文件名，避免页面散落这层兼容逻辑。
  const fileName = fileUrl.split('/').pop() ?? '';

  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
}

function mapFactoryBillListItem(item: FactoryBillPageResponse): FactoryBillListItem {
  // 接口字段命名和页面领域模型不一致，这里统一映射成页面已有结构，尽量减少页面侧改动。
  return {
    id: item.id,
    settlementMonth: item.month,
    factoryName: item.factoryName,
    detailFileName: getFactoryBillFileName(item.fileUrl),
    // 列表接口已经返回原始文件地址，保留下来给表格里的“账单明细”点击下载使用。
    detailFileUrl: item.fileUrl,
    createdBy: item.createUserName,
    createdAt: item.createTime,
  };
}

function normalizeOptionalText(value?: string | null) {
  return value?.trim() ? value : '-';
}

function normalizeOptionalNumberText(value?: string | number | null) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return undefined;
  }

  const normalizedNumber = Number(value);
  return Number.isFinite(normalizedNumber) ? normalizedNumber : undefined;
}

function mapArrivalMethod(transportType?: number | null): OnboardCheckArrivalMethod {
  // 渠道对账接口当前按编码返回到厂方式，这里统一映射成页面展示使用的中文文案。
  return transportType === 2 ? '自驾' : '大巴';
}

function mapOnboardCheckListItem(item: ChannelReconciliationPageItem): OnboardCheckListItem {
  // 渠道对账分页接口字段和页面领域模型不一致，这里统一映射，避免页面侧散落编码转换和兜底逻辑。
  return {
    id: item.channelUserId,
    personName: item.userName,
    personStatus: item.employeeStatusName,
    employeeNo: normalizeOptionalText(item.employeeNo),
    createdAt: item.createTime,
    onboardAt: normalizeOptionalText(item.employmentDate),
    leaveAt: normalizeOptionalText(item.resignationDate),
    factoryId: item.factoryId,
    factoryName: item.factoryName,
    channelId: item.channelId,
    channelName: item.channelName || "-",
    idCard: item.idCardNo,
    ethnicity: normalizeOptionalText(item.ethnicity),
    gender: normalizeOptionalText(item.genderName),
    age: item.age ?? undefined,
    phone: normalizeOptionalText(item.contactPhone),
    arrivalMethod: mapArrivalMethod(item.transportType),
    fare: normalizeOptionalNumberText(item.transportCost),
    recoveredFare: normalizeOptionalNumberText(item.recoveredTransportCost),
    employeePolicy: normalizeOptionalText(item.userPolicyDetail)?.split(/\\n|\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean)?.join("，"),
    channelPolicy: normalizeOptionalText(item.channelPolicyDetail)?.split(/\\n|\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean)?.join("，"),
    policyType: item.policyTypeName,
    totalHours: item.accumulatedWorkHours === null || item.accumulatedWorkHours === undefined ? undefined : `${item.accumulatedWorkHours}`,
    settlementStatus: item.settleStatusName || undefined,
  };
}

function mapChannelBillListItem(item: EmployeeChannelBillPageItem): ChannelBillListItem {
  // 渠道账单分页接口使用后端命名和字符串金额，这里统一映射成页面列表使用的领域结构。
  return {
    id: item.id,
    settlementMonth: item.settleMonth,
    settlementAmount: normalizeOptionalNumberText(item.settleAmount),
    channelId: item.channelId,
    channelName: item.channelName,
    billType: item.billTypeName,
    detailFileName: item.billDetailFileName,
    // 列表项下载地址直接沿用后端字段 billDetailUrl，避免页面和接口文档出现两套命名。
    billDetailUrl: item.billDetailUrl || undefined,
    status: item.settleStatusName,
    remark: item.remark?.trim() || undefined,
    createdBy: item.createUserName,
    createdAt: item.createTime,
  };
}

function mapChannelBillDetailItem(item: EmployeeChannelBillDetailResponse): ChannelBillListItem {
  // 渠道账单详情接口与分页接口字段基本一致，但主键和渠道 ID 实际返回可能是数字，这里统一转成页面使用的字符串。
  return {
    id: String(item.id),
    settlementMonth: item.settleMonth,
    settlementAmount: normalizeOptionalNumberText(item.settleAmount),
    channelId: String(item.channelId),
    channelName: item.channelName,
    billType: item.billTypeName,
    detailFileName: item.billDetailFileName,
    // 编辑回显和列表下载都复用后端返回的 billDetailUrl，避免页面继续兼容旧字段名。
    billDetailUrl: item.billDetailUrl || undefined,
    status: item.settleStatusName,
    remark: item.remark?.trim() || undefined,
    createdBy: item.createUserName,
    createdAt: item.createTime,
  };
}

export function getBillList<T = unknown>(params: QueryParams) {
  return request.get<unknown, PageResult<T>>('/bill/list', { params });
}

export function getFactoryBillList(params: QueryParams) {
  // 厂家账单分页已切到真实接口，请求体字段按接口文档使用 pageIndex/pageSize/months/factoryId。
  return request
    .post<unknown, FactoryBillPageResult>('/api/factory-bill/page', {
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
      months: params.settlementMonths,
      factoryId: params.factoryId,
    })
    .then((result): PageResult<FactoryBillListItem> => ({
      list: result.records.map(mapFactoryBillListItem),
      total: result.total,
    }));
}

export function createFactoryBill(params: CreateFactoryBillParams) {
  // 厂家账单新增实际是异步导入任务提交，按接口示例提交 fileUrl、factoryId、month 这三个已确认字段。
  return request.post<CreateFactoryBillParams, FactoryBillImportResult>('/api/factory-bill/import', params);
}

export type UpdateChannelBillParams = CreateChannelBillParams;

interface CreateChannelBillRequest {
  // 所属渠道 ID。
  channelId: string;
  // 结算月份，格式为 yyyy-MM。
  settleMonth: string;
  // 结算金额。
  settleAmount: number;
  // 账单类型编码：1 长线账单，2 短线账单。
  billType: '1' | '2';
  // 账单明细文件名。
  billDetailFileName: string;
  // 账单明细文件地址。
  billDetailUrl: string;
  // 账单明细 TOS 文件地址。
  billDetailTosUrl: string;
  // 备注。
  remark?: string;
}

const channelBillTypeCodeMap: Record<CreateChannelBillParams['billType'], CreateChannelBillRequest['billType']> = {
  // 新增渠道账单接口按文档要求接收编码值，这里统一从页面中文枚举转换成后端编码。
  长线账单: '1',
  短线账单: '2',
};

function buildCreateChannelBillRequest(params: CreateChannelBillParams): CreateChannelBillRequest {
  return {
    channelId: params.channelId,
    settleMonth: params.settlementMonth,
    settleAmount: params.settlementAmount,
    billType: channelBillTypeCodeMap[params.billType],
    billDetailFileName: params.detailFileName,
    billDetailUrl: params.detailFileUrl,
    billDetailTosUrl: params.billDetailTosUrl,
    remark: params.remark,
  };
}

export function getChannelBillList(params: QueryParams) {
  // 渠道账单分页现已支持多月份筛选，这里优先透传月份数组；旧的单月调用方会兼容包成数组后再提交。
  return request
    .post<unknown, EmployeeChannelBillPageResult>('/api/employee-channel-bill/page', {
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
      startDate: params.startDate,
      endDate: params.endDate,
      settleMonths:
        params.settlementMonths && params.settlementMonths.length > 0
          ? params.settlementMonths
          : params.settlementMonth
            ? [params.settlementMonth]
            : undefined,
      channelId: params.channelId,
    })
    .then((result): ChannelBillListResult => ({
      list: result.page.records.map(mapChannelBillListItem),
      total: result.page.total,
      settledTotalAmount: normalizeOptionalNumberText(result.settledTotalAmount),
    }));
}

export function getChannelBillDetail(channelBillId: string) {
  // 渠道账单编辑详情按接口文档改走 GET /api/employee-channel-bill/{id}，并在这里统一完成字段映射。
  return request
    .get<unknown, EmployeeChannelBillDetailResponse>(`/api/employee-channel-bill/${channelBillId}`)
    .then(mapChannelBillDetailItem);
}

export function createChannelBill(params: CreateChannelBillParams) {
  // 新增渠道账单已切到真实接口，提交前在 API 层统一完成字段重命名和账单类型编码转换。
  return request.post<CreateChannelBillRequest, string | number>('/api/employee-channel-bill', buildCreateChannelBillRequest(params));
}

export function updateChannelBill(channelBillId: string, params: UpdateChannelBillParams) {
  // 编辑渠道账单按接口文档使用 PUT /api/employee-channel-bill/{id}，请求体字段与新增渠道账单保持一致。
  return request.put<CreateChannelBillRequest, string | null>(
    `/api/employee-channel-bill/${channelBillId}`,
    buildCreateChannelBillRequest(params),
  );
}

export function deleteChannelBill(channelBillId: string) {
  // 删除渠道账单已切到真实接口，请求方法按接口文档使用 DELETE，账单 ID 放在路径参数里。
  return request.delete<unknown, string | null>(`/api/employee-channel-bill/${channelBillId}`);
}

export function settleChannelBill(channelBillId: string) {
  // 结算渠道账单已切到真实接口，请求方法按接口文档使用 PATCH，账单 ID 放在路径参数里。
  return request.patch<unknown, string | null>(`/api/employee-channel-bill/${channelBillId}/settle`);
}

export function confirmChannelBill(channelBillId: string) {
  // 确认渠道账单已切到真实接口，请求方法按接口文档使用 PATCH，账单 ID 放在路径参数里。
  return request.patch<unknown, string | null>(`/api/employee-channel-bill/${channelBillId}/confirm`);
}

export function getOnboardCheckList(params: QueryParams) {
  // 渠道对账分页改为对接真实接口，并在 API 层完成状态编码和响应字段映射。
  return request
    .post<unknown, ChannelReconciliationPageResult>('/api/channel-reconciliation/page', {
      entryMonth: params.entryMonth,
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
      factoryId: params.factoryId,
      policyType: params.policyType,
      keyword: params.personKeyword ?? params.keyword,
      employeeStatus: params.employeeStatus,
      channelId: params.channelId,
    })
    .then((result): PageResult<OnboardCheckListItem> => ({
      list: result.records.map(mapOnboardCheckListItem),
      total: result.total,
    }));
}

export function exportOnboardCheckList(params: QueryParams) {
  // 渠道对账导出走异步任务接口，沿用列表页同一套筛选条件提交导出任务。
  return request.post<unknown, ExportSubmitResult>('/api/channel-reconciliation/export', {
    entryMonth: params.entryMonth,
    pageIndex: params.pageIndex ?? params.pageNo,
    pageSize: params.pageSize,
    factoryId: params.factoryId,
    policyType: params.policyType,
    keyword: params.personKeyword ?? params.keyword,
    employeeStatus: params.employeeStatus,
    channelId: params.channelId,
  });
}
