import { request } from './request';
import type { AdvanceBusinessTypeCode, AdvanceCostTypeCode } from '@/domain/advance/constants';
import type { AdvanceListItem } from '@/domain/advance/types';
import type { PageParams, PageResult } from '@/types/api';

export interface QueryParams extends Partial<PageParams> {
  // 接口文档里的分页页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
  // 创建开始日期，格式为 yyyy-MM-dd。
  startDate?: string;
  // 创建结束日期，格式为 yyyy-MM-dd。
  endDate?: string;
  // 所属渠道 ID。
  channelId?: string;
  // 所属人员 ID。
  channelUserId?: string;
}

export interface CreateAdvanceParams {
  // 金额，单位元。
  amount: number;
  // 所属渠道 ID。
  channelId: string;
  // 所属人员 ID。
  channelUserId: string;
  // 业务类型编码。
  businessType: AdvanceBusinessTypeCode;
  // 费用类型编码。
  costType: AdvanceCostTypeCode;
  // 备注。
  remark?: string;
}

export interface ExportAdvanceParams {
  // 所属渠道 ID；接口文档未要求必填，不传表示导出当前企业下全部渠道。
  channelId?: string;
  // 所属人员 ID；接口文档未要求必填，不传表示导出当前企业下全部人员。
  channelUserId?: string;
}

export interface ImportAdvanceParams {
  // 已上传的垫付资金 Excel 文件地址。
  fileUrl: string;
}

export interface QueryAdvanceRemainingAmountParams {
  // 所属人员 ID，用于查询当前人员剩余垫付/工资支出金额。
  channelUserId: string;
  // 费用类型编码；已入职到已离职的工资支出按用户确认不传该字段。
  costType?: AdvanceCostTypeCode;
}

interface AdvanceExportResult {
  // 导出记录 ID，后续可在导出记录中查看任务状态。
  recordId?: string;
}

interface AdvanceImportResult {
  // 导入记录 ID，后续可在导入记录中查看任务状态。
  recordId?: number;
}

interface AdvanceRemainingAmountResult {
  // 剩余金额；接口文档暂未收录该接口，字段按金额接口常见返回兼容承接。
  remainingAmount?: string | number | null;
  // 金额；兼容后端如果直接以 amount 命名返回。
  amount?: string | number | null;
}

interface EmployeeAdvancePageItem {
  // 垫付资金记录 ID。
  id: string;
  // 所属渠道 ID。
  channelId: string;
  // 所属渠道名称。
  channelName: string;
  // 所属人员 ID。
  channelUserId: string;
  // 所属人员姓名。
  channelUserName: string;
  // 业务类型编码。
  businessType: string;
  // 业务类型中文名称。
  businessTypeName: string;
  // 费用类型编码。
  costType?: string | null;
  // 费用类型中文名称。
  costTypeName?: string | null;
  // 金额。
  amount: string | number;
  // 备注。
  remark?: string | null;
  // 创建人姓名。
  createUserName: string;
  // 创建时间。
  createTime: string;
}

interface EmployeeAdvancePageResult {
  // 当前页记录。
  records: EmployeeAdvancePageItem[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

function mapAdvanceBusinessTypeToRequestCode(businessType: AdvanceBusinessTypeCode) {
  // 新增垫付接口入参按接口文档使用大写枚举码，页面表单仍保留前端语义化枚举。
  const codeMap: Record<AdvanceBusinessTypeCode, string> = {
    companyAdvance: 'companyAdvance',
    employeeReturn: 'employeeReturn',
    accountSettled: 'accountSettled',
    salaryRecovery: 'salaryRecovery',
  };

  return codeMap[businessType];
}

function buildCreateAdvanceRequest(params: CreateAdvanceParams) {
  // 垫付新增提交前统一做字段编码转换，避免各入口各自处理公司垫付/员工归还枚举。
  return {
    ...params,
    businessType: mapAdvanceBusinessTypeToRequestCode(params.businessType),
  };
}

interface AdvancePersonOptionItem {
  // 人员 ID。
  id: string;
  // 人员姓名。
  userName: string;
  // 身份证号。
  idCardNo?: string | null;
  // 所属渠道 ID。
  channelId?: string | null;
}

export interface AdvanceFilterPersonOption {
  // 人员 ID。
  id: string;
  // 人员姓名。
  name: string;
  // 身份证号。
  idCard: string;
  // 所属渠道 ID。
  channelId?: string;
}

function normalizeAmount(value?: string | number | null) {
  // 后端未返回金额时保留空态，不在接口层补 0，避免把缺失数据展示成真实金额。
  if (value === null || value === undefined || String(value).trim() === '') {
    return undefined;
  }

  const normalizedValue = Number(value);
  return Number.isFinite(normalizedValue) ? normalizedValue : undefined;
}

function normalizeAmountText(value?: string | number | null) {
  // 剩余金额接口缺值时保持 undefined，页面展示空态；真实数字统一转字符串传给表单只读项。
  if (value === null || value === undefined || String(value).trim() === '') {
    return undefined;
  }

  return String(value).trim();
}

function mapAdvanceRemainingAmountResult(result: AdvanceRemainingAmountResult | string | number | null) {
  if (typeof result === 'string' || typeof result === 'number') {
    return normalizeAmountText(result);
  }

  return normalizeAmountText(result?.remainingAmount ?? result?.amount);
}

function mapAdvancePersonOption(item: AdvancePersonOptionItem): AdvanceFilterPersonOption {
  // 人员下拉接口和页面选项模型命名不同，这里统一映射成页面复用结构。
  return {
    id: item.id,
    name: item.userName,
    idCard: item.idCardNo?.trim() || '-',
    channelId: item.channelId?.trim() || undefined,
  };
}

function mapAdvanceListItem(item: EmployeeAdvancePageItem): AdvanceListItem {
  // 垫付资金分页返回字段和页面展示模型不同，这里统一做展示字段映射。
  return {
    id: item.id,
    channelUserId: item.channelUserId,
    channelName: item.channelName || "-",
    personName: item.channelUserName,
    businessType: item.businessTypeName,
    expenseType: item.costTypeName?.trim() || '-',
    amount: normalizeAmount(item.amount),
    remark: item.remark?.trim() || '-',
    createdBy: item.createUserName || "-",
    createdAt: item.createTime,
  };
}

function buildAdvanceQueryRequest(params: QueryParams) {
  // 列表和导出共用同一套筛选字段，统一在接口层收口，避免页面传参漂移。
  return {
    pageIndex: params.pageIndex ?? params.pageNo,
    pageSize: params.pageSize,
    startDate: params.startDate,
    endDate: params.endDate,
    channelId: params.channelId,
    channelUserId: params.channelUserId,
  };
}

export function getAdvanceList(params: QueryParams) {
  return request
    .post<unknown, EmployeeAdvancePageResult>('/api/employee-advance/page', buildAdvanceQueryRequest(params))
    .then((result): PageResult<AdvanceListItem> => ({
      list: result.records.map(mapAdvanceListItem),
      total: result.total,
    }));
}

export function getAdvancePersonOptions(channelId?: string) {
  return request
    // 垫付资金的所属人员下拉使用真实接口 GET /api/channel-user/options。
    .get<unknown, AdvancePersonOptionItem[]>('/api/channel-user/options', {
      params: channelId ? { channelId } : undefined,
    })
    .then((result) => result.map(mapAdvancePersonOption));
}

export function createAdvance(params: CreateAdvanceParams) {
  // 新增垫付记录按接口文档走 POST /api/employee-advance。
  return request.post<ReturnType<typeof buildCreateAdvanceRequest>, Record<string, unknown> | null>(
    '/api/employee-advance',
    buildCreateAdvanceRequest(params),
  );
}

export function createPersonAdvance(params: CreateAdvanceParams) {
  // 新增垫付记录按接口文档走 POST /api/employee-advance。
  return request.post<ReturnType<typeof buildCreateAdvanceRequest>, Record<string, unknown> | null>(
    '/api/channel-user/advance',
    buildCreateAdvanceRequest(params),
  );
}

export function exportAdvance(params: ExportAdvanceParams) {
  // 垫付资金导出按接口文档走异步任务接口，所属渠道和所属人员都按用户要求视为非必填。
  return request.post<ExportAdvanceParams, AdvanceExportResult | null>('/api/employee-advance/export', params);
}

export function importAdvance(params: ImportAdvanceParams) {
  // 垫付资金导入只提交统一上传后的 Excel 地址，Excel 解析和失败明细生成由后端异步任务处理。
  return request.post<ImportAdvanceParams, AdvanceImportResult | null>('/api/employee-advance/import', params);
}

export function getAdvanceRemainingAmount(params: QueryAdvanceRemainingAmountParams) {
  // 已入职到已离职的工资支出没有人员详情字段承接，按用户确认单独查询剩余金额且不传 costType。
  return request
    .post<unknown, AdvanceRemainingAmountResult | string | number | null>('/api/employee-advance/remaining-amount', {
        channelUserId: params.channelUserId,
        costType: params.costType,
      })
    .then(mapAdvanceRemainingAmountResult);
}
