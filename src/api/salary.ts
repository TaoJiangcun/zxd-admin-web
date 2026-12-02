import { request } from './request';
import type { SalaryDetailListItem, SalaryDetailPayStatus, SalaryListItem, SalaryStatus } from '@/domain/salary/types';
import { getPersonStatusByCode } from '@/domain/personnel/status';
import type { PageParams, PageResult } from '@/types/api';

export interface QueryParams extends Partial<PageParams> {
  // 兼容接口文档里的页码字段命名。
  pageIndex?: number;
  // 薪资月份，格式为 yyyy-MM。
  salaryMonth?: string;
  // 所属工厂 ID。
  factoryId?: string;
  // 核算状态中文名称，页面层仍沿用现有枚举。
  status?: SalaryStatus;
}

interface EmployeeSalaryPageItem {
  // 薪资核算记录 ID。
  recordId: string;
  // 薪资月份，格式为 yyyy-MM。
  month: string;
  // 所属工厂 ID。
  factoryId: string;
  // 所属工厂名称。
  factoryName: string;
  // 发薪人数。
  salaryCount: string | number;
  // 已发薪人数。
  paidCount: string | number;
  // 待发薪人数。
  pendingCount: string | number;
  // 核算状态编码。
  calculationStatus: number;
  // 核算状态名称。
  calculationStatusName: SalaryStatus;
  // 创建时间。
  createTime: string;
}

interface EmployeeSalaryPageResult {
  // 当前页记录。
  records: EmployeeSalaryPageItem[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

interface EmployeeSalaryDetailPageItem {
  comprehensiveAssessmentFee: string | number | null | undefined;
  factoryName: string | undefined;
  // 薪资明细 ID。
  detailId: string;
  // 薪资核算记录 ID。
  salaryRecordId: string;
  // 匹配人员 ID。
  channelUserId: string;
  // 员工编号。
  employeeCode: string;
  // 员工姓名。
  employeeName: string;
  // 身份证号。
  idCardNo: string;
  // 渠道名称。
  channelName: string;
  // 发薪状态编码。
  payStatus: number;
  // 发薪状态名称。
  payStatusName: string;
  // 人员状态编码，薪资明细“状态”列按该字段映射展示。
  employeeStatus: number;
  // 核算状态编码，查看明细页导入按钮按列表首条记录判断；2=已完成。
  calculationStatus?: number;
  // 厂家账单小时单价。
  billHourlyRate: string;
  // 绩效分数。
  performanceScore: string;
  // 服务工时。
  serviceHours: string;
  // 厂家账单费用小计。
  billExpenseSubtotal: string;
  // 厂家账单应付费用合计。
  billPayableTotal: string;
  // 人员政策明细。
  userPolicyDetail?: string | null;
  // 员工单价。
  employeeUnitPrice: string;
  // 保险金额。
  insuranceAmount: string;
  // 工资预支金额。
  wageAdvanceAmount: string;
  // 人走账清金额。
  accountSettledAmount: string;
  // 交通费用。
  transportCost: string;
  // 体检住宿费用。
  medicalAccommodationAmount: string;
  // 手续费。
  handlingFee: string;
  // 管理费。
  managementFee: string;
  // 个人所得税。
  individualIncomeTax: string;
  // 薪资小计。
  salarySubtotal: string;
  // 垫付总额。
  totalAdvanceAmount: string;
  // 薪资应发金额。
  salaryPayableAmount: string;
  // 薪资实发金额。
  salaryNetAmount: string;
  // 薪资备注。
  salaryRemark?: string | null;
  // 收款人。
  payeeName: string;
  // 银行卡号。
  bankCardNo: string;
  // 开户行。
  bankName: string;
  // 代收人身份证号。
  proxyIdCardNo?: string | null;
  // 代收人手机号。
  proxyPhone?: string | null;
  // 实际发放金额。
  actualPaidAmount: string;
}

interface EmployeeSalaryDetailPageResult {
  // 当前页记录。
  records: EmployeeSalaryDetailPageItem[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

interface EmployeeSalaryCompleteRequest {
  // 薪资核算记录 ID。
  salaryRecordId: string;
}

interface EmployeeSalaryDetailUnitPriceRequest {
  // 薪资核算记录 ID。
  salaryRecordId: string;
  // 薪资明细 ID。
  detailId: string;
  // 员工单价，按接口文档使用字符串金额提交。
  employeeUnitPrice: string;
}

interface EmployeeSalaryDetailExportRequest {
  // 页码。
  pageIndex: number;
  // 每页大小。
  pageSize: number;
  // 薪资核算记录 ID。
  salaryRecordId: string;
  // 发薪状态编码：1 已发薪，2 待发薪。
  payStatus?: number;
  // 员工关键词，模糊匹配姓名、员工编号或身份证后四位。
  employeeKeyword?: string;
}

interface EmployeeSalaryImportRequest {
  // 统一上传接口返回的文件地址。
  fileUrl: string;
  // 薪资核算记录 ID。
  salaryRecordId: string;
}

interface ExportSubmitResult {
  // 导出记录 ID，后续可用于查询导出任务。
  recordId: string;
}

export interface SalaryDetailQueryParams extends Partial<PageParams> {
  // 兼容接口文档里的页码字段命名。
  pageIndex?: number;
  // 薪资核算记录 ID。
  salaryRecordId: string;
  // 发薪状态名称。
  status?: SalaryDetailPayStatus;
  // 员工关键词，模糊匹配姓名、员工编号或身份证后四位。
  employeeKeyword?: string;
}

export interface SalaryDetailListResult extends PageResult<SalaryDetailListItem> {
  // 当前页码。
  current: number;
  // 每页大小。
  size: number;
  // 总页数。
  pages: number;
}

const SALARY_STATUS_CODE_MAP: Record<SalaryStatus, number> = {
  // OpenAPI 当前只明确了状态名称和示例值，这里按现有接口文档约定映射查询入参编码。
  核算中: 1,
  已完成: 2,
};

const SALARY_DETAIL_PAY_STATUS_CODE_MAP: Record<SalaryDetailPayStatus, number> = {
  // 用户已确认发薪状态编码：1=已发薪，2=待发薪。
  已发薪: 1,
  待发薪: 2,
};

function normalizeCount(value: string | number) {
  const normalizedValue = Number(value);
  return Number.isFinite(normalizedValue) ? normalizedValue : 0;
}

function normalizeAmount(value?: string | number | null) {
  // 金额和工时类字段未返回时保持 undefined，由页面展示空态；只有明确数值才格式化展示。
  if (value === null || value === undefined || String(value).trim() === '') {
    return undefined;
  }

  const normalizedValue = Number(value);
  return Number.isFinite(normalizedValue) ? normalizedValue : undefined;
}

function mapSalaryListItem(item: EmployeeSalaryPageItem): SalaryListItem {
  // 员工薪资分页接口返回字段命名与页面领域模型不同，这里统一映射，避免页面层散落字段转换。
  return {
    id: item.recordId,
    salaryMonth: item.month,
    factoryId: item.factoryId,
    factoryName: item.factoryName,
    payrollCount: normalizeCount(item.salaryCount),
    paidCount: normalizeCount(item.paidCount),
    pendingCount: normalizeCount(item.pendingCount),
    status: item.calculationStatus === 2 ? '已完成' : '核算中',
    createdAt: item.createTime,
  };
}

function mapSalaryDetailListItem(item: EmployeeSalaryDetailPageItem): SalaryDetailListItem {
  // 员工薪资明细分页接口先只映射文档里已经确认的字段，未明确的单位和收款方式枚举暂不主动推断。
  return {
    id: item.detailId,
    unitName: '',
    personName: item.employeeName || '-',
    employeeNo: item.employeeCode|| '-',
    idCard: item.idCardNo|| '-',
    channelName: item.channelName|| '-',
    // 查看明细表格的“状态”是人员状态，不是发薪状态；发薪筛选仍继续使用 payStatus。
    status: getPersonStatusByCode(item.employeeStatus)|| '-',
    calculationStatus: item.calculationStatus,
    factoryName: item.factoryName|| '-',
    hourlyUnitPrice: item.billHourlyRate,
    performanceScore: normalizeAmount(item.performanceScore),
    serviceHours: normalizeAmount(item.serviceHours),
    expenseSubtotal: normalizeAmount(item.billExpenseSubtotal),
    // 接口文档当前未明确综合考核费字段，这里先留空给页面按占位展示，避免前端主观推导金额。
    comprehensiveAssessmentFee: normalizeAmount(item.comprehensiveAssessmentFee),
    payableExpenseTotal: normalizeAmount(item.billPayableTotal),
    personnelPolicy: item.userPolicyDetail?.trim()?.split(/\\n|\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean)?.join("，") || '-',
    employeeUnitPrice: normalizeAmount(item.employeeUnitPrice),
    insurance: normalizeAmount(item.insuranceAmount),
    salaryAdvance: normalizeAmount(item.wageAdvanceAmount),
    finalSettlementAmount: normalizeAmount(item.accountSettledAmount),
    fare: normalizeAmount(item.transportCost),
    physicalOrAccommodationFee: normalizeAmount(item.medicalAccommodationAmount),
    serviceFee: normalizeAmount(item.handlingFee),
    managementFee: normalizeAmount(item.managementFee),
    individualTax: normalizeAmount(item.individualIncomeTax),
    subtotal: normalizeAmount(item.salarySubtotal),
    advanceTotal: normalizeAmount(item.totalAdvanceAmount),
    shouldPay: normalizeAmount(item.salaryPayableAmount),
    actualPay: normalizeAmount(item.salaryNetAmount),
    remark: item.salaryRemark?.trim() || undefined,
    payeeName: item.payeeName|| '-',
    bankCardNo: item.bankCardNo|| '-',
    bankName: item.bankName|| '-',
    proxyIdCard: item.proxyIdCardNo?.trim() || '-',
    proxyPhone: item.proxyPhone?.trim() || '-',
    actualDisbursement: normalizeAmount(item.actualPaidAmount),
  };
}

function getSalaryDetailPayStatusCode(status?: SalaryDetailPayStatus) {
  if (!status) {
    return undefined;
  }

  return SALARY_DETAIL_PAY_STATUS_CODE_MAP[status];
}

export function getSalaryList(params: QueryParams) {
  // 员工薪资分页已切到真实接口，请求体字段按接口文档使用 pageIndex/pageSize/month/factoryId/calculationStatus。
  return request
    .post<unknown, EmployeeSalaryPageResult>('/api/employee-salary/page', {
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
      month: params.salaryMonth,
      factoryId: params.factoryId,
      calculationStatus: params.status ? SALARY_STATUS_CODE_MAP[params.status] : undefined,
    })
    .then((result): PageResult<SalaryListItem> => ({
      list: result.records.map(mapSalaryListItem),
      total: result.total,
    }));
}

export function getSalaryDetail(params: SalaryDetailQueryParams) {
  // 员工薪资查看明细改走真实分页接口，发薪状态按已确认编码映射，未明确的单位字段仍不主动推断。
  return request
    .post<unknown, EmployeeSalaryDetailPageResult>('/api/employee-salary/detail/page', {
      pageIndex: params.pageIndex ?? 1,
      pageSize: params.pageSize ?? 10,
      salaryRecordId: params.salaryRecordId,
      payStatus: getSalaryDetailPayStatusCode(params.status),
      employeeKeyword: params.employeeKeyword?.trim() || undefined,
    })
    .then((result): SalaryDetailListResult => ({
      list: result.records.map(mapSalaryDetailListItem),
      total: result.total,
      current: result.current,
      size: result.size,
      pages: result.pages,
    }));
}

export function exportSalaryDetail(params: SalaryDetailQueryParams) {
  // 导出薪资明细按接口文档走异步任务接口，并透传当前已确认的发薪状态与关键词筛选条件。
  return request.post<EmployeeSalaryDetailExportRequest, ExportSubmitResult>('/api/employee-salary/detail/export', {
    pageIndex: params.pageIndex ?? 1,
    pageSize: params.pageSize ?? 10,
    salaryRecordId: params.salaryRecordId,
    payStatus: getSalaryDetailPayStatusCode(params.status),
    employeeKeyword: params.employeeKeyword?.trim() || undefined,
  });
}

export function exportSalaryRoster(params: SalaryDetailQueryParams) {
  // 导出工资名单按接口文档走异步任务接口，请求字段与薪资明细导出保持一致，仅接口路径不同。
  return request.post<EmployeeSalaryDetailExportRequest, ExportSubmitResult>('/api/employee-salary/roster/export', {
    pageIndex: params.pageIndex ?? 1,
    pageSize: params.pageSize ?? 10,
    salaryRecordId: params.salaryRecordId,
    payStatus: getSalaryDetailPayStatusCode(params.status),
    employeeKeyword: params.employeeKeyword?.trim() || undefined,
  });
}

export function updateSalaryDetailUnitPrice(params: EmployeeSalaryDetailUnitPriceRequest) {
  // 编辑员工单价按接口文档走 POST /api/employee-salary/detail/unit-price，请求体仅提交已确认的三项字段。
  return request.post<EmployeeSalaryDetailUnitPriceRequest, Record<string, never> | null>(
    '/api/employee-salary/detail/unit-price',
    params,
  );
}

export function importSalaryWage(params: EmployeeSalaryImportRequest) {
  // 导入工资数据按接口文档走 POST /api/employee-salary/wage/import，请求体仅提交已确认的 fileUrl 和 salaryRecordId。
  return request.post<EmployeeSalaryImportRequest, ExportSubmitResult>('/api/employee-salary/wage/import', params);
}

export function importSalaryPayout(params: EmployeeSalaryImportRequest) {
  // 导入实际工资发放按接口文档走 POST /api/employee-salary/payout/import，请求体仅提交已确认的 fileUrl 和 salaryRecordId。
  return request.post<EmployeeSalaryImportRequest, ExportSubmitResult>('/api/employee-salary/payout/import', params);
}

export function completeSalary(salaryId: string) {
  // 核算完成按接口文档改走 POST /api/employee-salary/complete，薪资记录 ID 通过请求体传递。
  return request.post<EmployeeSalaryCompleteRequest, Record<string, never> | null>('/api/employee-salary/complete', {
    salaryRecordId: salaryId,
  });
}
