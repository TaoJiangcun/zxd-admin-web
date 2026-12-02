import dayjs from 'dayjs';
import { request } from './request';
import { getPersonStatusByCode } from '@/domain/personnel/status';
import type {
  PersonnelAdvanceRecordItem,
  PersonnelFileAttachment,
  PersonnelDetailRecord,
  PersonnelHistoryWorkHourItem,
  PersonnelListItem,
  PersonnelStatusRecordItem,
  PersonnelWarningFlag,
} from '@/domain/personnel/types';
import type { PageParams, PageResult } from '@/types/api';

export interface PersonnelListQueryParams extends Partial<PageParams> {
  // 接口文档中的页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
  // 创建开始日期，格式为 YYYY-MM-DD。
  startDate?: string;
  // 创建结束日期，格式为 YYYY-MM-DD。
  endDate?: string;
  // 入职开始日期，格式为 YYYY-MM-DD，包含当天。
  employmentStartDate?: string;
  // 入职结束日期，格式为 YYYY-MM-DD，包含当天。
  employmentEndDate?: string;
  // 离职开始日期，格式为 YYYY-MM-DD，包含当天。
  resignationStartDate?: string;
  // 离职结束日期，格式为 YYYY-MM-DD，包含当天。
  resignationEndDate?: string;
  // 状态分类，0=全部、1=已发车、2=在厂流程、3=入离职、4=放弃。
  statusCategory: number;
  // 具体人员状态编码。
  employeeStatus?: number;
  // 工厂 ID。
  factoryId?: string;
  // 人员关键字，当前用于姓名或身份证号查询。
  keyword?: string;
}

export interface BatchPolicyCountParams {
  // 所属工厂 ID。
  factoryId?: string;
  // 所属渠道 ID。
  channelId?: string;
  // 编辑对象类型，1=政策不完整，2=已发车。
  objectType: 1 | 2;
}

interface BatchPolicyCountResponse {
  // 命中人数。
  count: string | number;
}

export interface BatchUpdatePersonnelPolicyParams {
  // 所属工厂 ID，批量编辑范围必须按工厂收口。
  factoryId: string;
  // 所属渠道 ID，接口允许传入后按渠道进一步收口。
  channelId?: string;
  // 编辑对象类型，1=政策不完整，2=已发车。
  objectType: 1 | 2;
  // 政策类型，1=长线政策，2=短线政策。
  policyType: 1 | 2;
  // 人员政策明细。
  userPolicyDetail: string;
  // 渠道政策明细。
  channelPolicyDetail: string;
}

interface BatchUpdatePersonnelPolicyResponse {
  // 后端实际批量更新成功的人数。
  affectedCount?: number;
}

export function getBatchPolicyCount(params: BatchPolicyCountParams) {
  // 批量编辑政策的人数改为以后端统计结果为准，前端只透传已确认的筛选字段和对象类型编码。
  return request
    .post<BatchPolicyCountParams, BatchPolicyCountResponse | null>('/api/channel-user/policy/count', params)
    .then((result) => Number(result?.count ?? 0));
}

export function batchUpdatePersonnelPolicy(params: BatchUpdatePersonnelPolicyParams) {
  // 批量编辑政策正式提交走后端批改接口，避免前端只更新当前页造成政策状态不一致。
  return request
    .put<BatchUpdatePersonnelPolicyParams, BatchUpdatePersonnelPolicyResponse | null>(
      '/api/channel-user/policy/batch',
      params,
    )
    .then((result) => Number(result?.affectedCount ?? 0));
}

export interface CreatePersonnelParams {
  // 人员备注说明，选填；显式空字符串表示清空备注。
  remark?: string;
  // 人员姓名。
  userName: string;
  // 联系方式。
  contactPhone: string;
  // 身份证号。
  idCardNo: string;
  // 所属工厂 ID。
  factoryId: string;
  // 政策类型，1=长线政策，2=短线政策。
  policyType: 1 | 2;
  // 人员政策明细。
  userPolicyDetail: string;
  // 渠道政策明细。
  channelPolicyDetail: string;
}

export interface CreatePersonnelResult {
  // 新增成功后的人员 ID；接口文档示例存在返回 null 的情况，因此这里按可空处理。
  id?: string;
}

export interface UpdatePersonnelParams extends CreatePersonnelParams {}

export type PersonnelUpsertPayload = Omit<
  CreatePersonnelParams,
  'policyType' | 'userPolicyDetail' | 'channelPolicyDetail'
> & {
  // 人员政策类型，1=长线政策，2=短线政策；按用户最新要求改为选填。
  policyType?: 1 | 2;
  // 人员政策明细；按用户最新要求改为选填。
  userPolicyDetail?: string;
  // 渠道政策明细；按用户最新要求改为选填。
  channelPolicyDetail?: string;
};

export interface ChangePersonnelStatusParams {
  // 目标状态编码。
  targetStatus: number;
  // 放弃入职原因。
  abandonReason?: string;
  // 身份证正面图片 URL。
  idCardFrontUrl?: string;
  // 身份证背面图片 URL。
  idCardBackUrl?: string;
  // 是否确认采用本次身份证 OCR 信息；仅已发车流转已到厂时提交。
  confirmOcrIdCard?: boolean;
  // 交通方式编码，1=大巴，2=自驾。
  transportType?: number;
  // 交通费用。
  transportCost?: string;
  // 合同文件 URL 列表。
  contractFileUrls?: string[];
  // 合同签署时间。
  contractSignedTime?: string;
  // 入职日期。
  employmentDate?: string;
  // 员工编号。
  employeeNo?: string;
  // 收款方式编码，1=本人收款，2=他人代收。
  paymentMethod?: number;
  // 银行卡图片 URL。
  bankCardImageUrl?: string;
  // 收款人。
  payeeName?: string;
  // 银行卡号。
  bankCardNo?: string;
  // 所属银行。
  bankName?: string;
  // 代收人身份证号。
  proxyIdCardNo?: string;
  // 代收人手机号。
  proxyPhone?: string;
  // 离职日期。
  resignationDate?: string;
  // 是否账清，1=是，0=否。
  settled?: number;
  // 结算工资。
  settlementSalary?: string;
  // 保险支出。
  insuranceExpense?: string;
  // 绩效支出。
  performanceExpense?: string;
}

export interface RecognizeBankCardParams {
  // 银行卡图片 URL。
  imageUrl: string;
}

export interface RecognizeBankCardResult {
  // 银行卡号。
  bankCardNo?: string;
  // 开户银行名称。
  bankName?: string;
}

export interface RecognizeIdCardParams {
  // 身份证人像面图片 URL。
  frontUrl: string;
  // 身份证国徽面图片 URL。
  backUrl: string;
}

export interface RecognizeIdCardMismatchItem {
  // 不一致字段名称，例如人员姓名、身份证号。
  fieldName: string;
  // 当前人员档案中保存的字段值。
  currentValue: string;
  // OCR 从身份证图片中识别出的字段值。
  recognizedValue: string;
}

export interface RecognizeIdCardResult {
  // 人员姓名和身份证号是否均与当前档案一致。
  consistent?: boolean;
  // OCR 识别的人员姓名。
  userName?: string;
  // OCR 识别的身份证号。
  idCardNo?: string;
  // OCR 识别的民族。
  ethnicity?: string;
  // OCR 识别的性别编码。
  gender?: number;
  // 与当前人员档案不一致的字段列表。
  mismatches?: RecognizeIdCardMismatchItem[];
}

export interface SupplementEmployeeNoParams {
  // 员工编号，补录时由后端校验唯一性和合法性。
  employeeNo: string;
}

export interface SupplementPaymentCardParams {
  // 收款方式，1=本人收款，2=他人代收。
  paymentMethod: 1 | 2;
  // 银行卡图片 URL，补录收款卡时允许不上传图片，仅手动填写卡号和银行。
  bankCardImageUrl?: string;
  // 收款人。
  payeeName: string;
  // 银行卡号。
  bankCardNo: string;
  // 所属银行。
  bankName: string;
  // 代收人身份证号，仅他人代收时提交。
  proxyIdCardNo?: string;
  // 代收人联系方式，仅他人代收时提交。
  proxyPhone?: string;
}

export interface ImportPersonnelParams {
  // 统一上传接口返回的人员导入文件地址。
  fileUrl: string;
}

interface PersonnelTaskSubmitResult {
  // 异步导入导出任务记录 ID，后续可在任务中心查询处理结果。
  recordId: string;
}

interface PersonnelAdvanceExportResult {
  // 人员垫付流水导出记录 ID，后续可在导出记录中查看任务状态。
  recordId?: string;
}

export interface PersonnelDetailFormData {
  // 详情基础信息返回的人员备注说明，用于编辑回显。
  remark?: string;
  // 人员 ID。
  id: string;
  // 人员当前状态，用于控制编辑页各字段是否允许修改。
  status: PersonnelListItem['status'];
  // 人员姓名。
  userName: string;
  // 联系方式。
  contactPhone: string;
  // 身份证号。
  idCardNo: string;
  // 所属工厂 ID。
  factoryId?: string;
  // 所属工厂名称。
  factoryName?: string;
  // 政策类型，1=长线政策，2=短线政策。
  policyType?: 1 | 2;
  // 人员政策明细。
  userPolicyDetail?: string;
  // 渠道政策明细。
  channelPolicyDetail?: string;
}

interface PersonnelPageResponseItem {
  // 人员 ID。
  id: string;
  // 人员姓名。
  userName: string;
  // 人员状态编码。
  employeeStatus: number;
  // 员工编号。
  employeeNo?: string | null;
  // 入职时间，补录员工编号和补录收款卡从列表真实字段展示。
  employmentDate?: string | null;
  // 离职时间，直接对应后端人员分页返回的 leaveDate。
  leaveDate?: string | null;
  // 收款信息是否完整，1=完整。
  paymentInfoComplete?: number | null;
  // 联系方式。
  contactPhone: string;
  // 身份证号。
  idCardNo: string;
  // 工厂名称。
  factoryName: string;
  // 渠道名称。
  channelName: string;
  // 渠道 ID，添加垫付记录时取人员列表返回的真实字段透传。
  channelId?: string | null;
  // 录入时间。
  createTime: string;
  // 公司垫付金额。
  companyAdvanceAmount?: string | null;
  // 绩效分数。
  performanceScore?: string | null;
  // 工时。
  workingHours?: string | null;
  // 综合考核费。
  comprehensiveAssessmentFee?: string | null;
  // 异常标记，1=身份证重复，2=政策不完整。
  abnormalMarks?: number[] | null;
}

interface PersonnelListPageResult {
  // 当前页数据列表。
  records: PersonnelPageResponseItem[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

interface PersonnelDetailBaseInfoResponse {
  // 人员备注说明，未填写时可能为空。
  remark?: string | null;
  // 录入人姓名，后端详情字段使用下划线命名。
  add_name?: string | null;
  // 人员 ID。
  id: string;
  // 人员姓名。
  userName: string;
  // 联系方式。
  contactPhone: string;
  // 身份证号。
  idCardNo: string;
  // 所属工厂名称。
  factoryName?: string | null;
  // 所属工厂 ID。
  factoryId?: string | null;
  // 所属渠道名称。
  channelName?: string | null;
  // 人员状态编码。
  employeeStatus: number;
}

interface PersonnelDetailPolicyInfoResponse {
  // 政策类型，1=长线政策，2=短线政策。
  policyType?: 1 | 2 | null;
  // 人员政策明细。
  userPolicyDetail?: string | null;
  // 渠道政策明细。
  channelPolicyDetail?: string | null;
}

interface PersonnelDetailResponse {
  // 基础信息。
  baseInfo: PersonnelDetailBaseInfoResponse;
  // 政策信息。
  policyInfo?: PersonnelDetailPolicyInfoResponse | null;
  // 入厂信息。
  arrivalInfo?: {
    // 身份证正面图片。
    idCardFrontUrl?: string | null;
    // 身份证反面图片。
    idCardBackUrl?: string | null;
    // 到厂方式编码。
    transportType?: number | null;
    // 交通费用。
    transportCost?: string | null;
    // 公司垫付金额。
    companyAdvanceAmount?: string | null;
  } | null;
  // 合同信息。
  contractInfo?: {
    // 合同签署时间。
    contractSignedTime?: string | null;
    // 合同文件地址列表。
    contractFileUrls?: string[] | null;
  } | null;
  // 入职信息。
  employmentInfo?: {
    // 入职日期。
    employmentDate?: string | null;
    // 员工编号。
    employeeNo?: string | null;
    // 收款方式编码。
    paymentMethod?: number | null;
    // 银行卡图片。
    bankCardImageUrl?: string | null;
    // 收款人。
    payeeName?: string | null;
    // 银行卡号。
    bankCardNo?: string | null;
    // 所属银行。
    bankName?: string | null;
    // 代收人身份证号。
    proxyIdCardNo?: string | null;
    // 代收人联系方式。
    proxyPhone?: string | null;
  } | null;
  // 离职信息。
  leaveInfo?: {
    // 离职日期。
    resignationDate?: string | null;
    // 是否账清。
    settled?: number | null;
    // 结算工资。
    settlementSalary?: string | null;
    // 保险支出。
    insuranceExpense?: string | null;
    // 绩效支出。
    performanceExpense?: string | null;
    // 公司垫付金额。
    companyAdvanceAmount?: string | null;
    // 工资预支。
    wageAdvanceAmount?: string | null;
    // 实发工资。
    actualSalary?: string | null;
  } | null;
  // 放弃入职信息。
  abandonInfo?: {
    // 放弃原因。
    abandonReason?: string | null;
  } | null;
}

export interface PersonnelAdvanceRecordsQueryParams extends Partial<PageParams> {
  // 接口文档中的页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
  // 创建开始日期，格式为 YYYY-MM-DD。
  startDate?: string;
  // 创建结束日期，格式为 YYYY-MM-DD。
  endDate?: string;
  // 所属人员 ID。
  channelUserId: string;
}

interface PersonnelAdvanceRecordResponseItem {
  // 业务类型编码，内部用于翻译。
  businessType: string;
  // 业务类型中文名称。
  businessTypeName: string;
  // 费用类型编码，内部用于翻译。
  costType?: string | null;
  // 费用类型中文名称。
  costTypeName?: string | null;
  // 本次操作金额。
  amount: string | number;
  // 本次操作后的剩余总垫付金额。
  remainingAdvanceAmount: string | number;
  // 备注。
  remark?: string | null;
  // 创建人名称。
  createUserName: string;
  // 创建时间，格式为 yyyy-MM-dd HH:mm。
  createTime: string;
}

interface PersonnelAdvanceRecordsPageResult {
  // 当前页数据列表。
  records: PersonnelAdvanceRecordResponseItem[];
  // 总记录数。
  total: number;
  // 每页条数。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

export interface PersonnelWorkHoursQueryParams extends Partial<PageParams> {
  // 接口文档中的页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
}

interface PersonnelWorkHoursResponseItem {
  // 厂家账单月份，格式为 yyyy-MM。
  billMonth: string;
  // 绩效分数。
  performanceScore: string | number;
  // 工时。
  workingHours: string | number;
  // 综合考核费。
  comprehensiveAssessmentFee: string | number;
}

interface PersonnelWorkHoursPageResult {
  // 当前页数据列表。
  records: PersonnelWorkHoursResponseItem[];
  // 总记录数。
  total: number;
  // 每页条数。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

interface PersonnelStatusRecordResponseItem {
  // 开始状态编码。
  startStatus?: number | null;
  // 结束状态编码。
  endStatus?: number | null;
  // 操作人名称。
  operatorName?: string | null;
  // 状态变更时间。
  createTime?: string | null;
  // 身份证正面图片。
  idCardFrontUrl?: string | null;
  // 身份证背面图片。
  idCardBackUrl?: string | null;
  // 交通方式编码。
  transportType?: number | null;
  // 交通费用。
  transportCost?: string | null;
  // 合同签署时间。
  contractSignedTime?: string | null;
  // 合同文件 URL 列表。
  contractFileUrls?: string[] | null;
  // 放弃入职原因。
  abandonReason?: string | null;
  // 入职日期。
  employmentDate?: string | null;
  // 员工编号。
  employeeNo?: string | null;
  // 收款方式编码。
  paymentMethod?: number | null;
  // 收款人。
  payeeName?: string | null;
  // 银行卡号。
  bankCardNo?: string | null;
  // 所属银行。
  bankName?: string | null;
  // 代收人身份证号。
  proxyIdCardNo?: string | null;
  // 代收人手机号。
  proxyPhone?: string | null;
  // 离职日期。
  resignationDate?: string | null;
  // 是否账清。
  settled?: number | null;
  // 结算工资。
  settlementSalary?: string | null;
  // 保险支出。
  insuranceExpense?: string | null;
  // 绩效支出。
  performanceExpense?: string | null;
  // 公司垫付。
  companyAdvanceAmount?: string | null;
  // 工资预支。
  wageAdvanceAmount?: string | null;
  // 实发工资。
  actualSalary?: string | null;
}

function normalizeOptionalText(value?: string | number | null) {
  // 接口空值保持 undefined 交给页面展示空态；数字型真实值转成字符串展示，不再补默认金额。
  if (value === null || value === undefined) {
    return undefined;
  }

  const normalizedValue = String(value).trim();
  return normalizedValue ? normalizedValue : undefined;
}

function normalizeAmount(value?: string | number | null) {
  // 流水金额未返回时保留空态，页面展示 “-”；仅明确返回数值时才格式化。
  if (value === null || value === undefined || String(value).trim() === '') {
    return undefined;
  }

  const normalizedValue = Number(value);
  return Number.isFinite(normalizedValue) ? normalizedValue : undefined;
}

function mapAbnormalMarksToWarnFlags(abnormalMarks?: number[] | null): PersonnelWarningFlag[] {
  // 人员列表的异常点位由后端统一返回编码，这里只做前端展示枚举映射，不额外推导新规则。
  const warnFlags = new Set<PersonnelWarningFlag>();

  abnormalMarks?.forEach((mark) => {
    if (mark === 1) {
      warnFlags.add('duplicateIdCard');
    }

    if (mark === 2) {
      warnFlags.add('policyIncomplete');
    }
  });

  return Array.from(warnFlags);
}

function mapPersonnelPageItem(item: PersonnelPageResponseItem): PersonnelListItem {
  // 列表页统一把接口字段收口成页面领域结构，避免页面直接散落 employeeStatus、idCardNo 这类后端命名。
  return {
    id: item.id,
    name: item.userName,
    phone: item.contactPhone,
    idCard: item.idCardNo,
    factoryName: item.factoryName,
    channelName: item.channelName || "-",
    channelId: normalizeOptionalText(item.channelId),
    createdAt: item.createTime,
    status: getPersonStatusByCode(item.employeeStatus),
    employeeNo: normalizeOptionalText(item.employeeNo),
    employmentDate: formatApiDate(item.employmentDate),
    leaveDate: formatApiDate(item.leaveDate),
    paymentInfoComplete: item.paymentInfoComplete ?? undefined,
    advanceAmount: normalizeOptionalText(item.companyAdvanceAmount),
    performanceScore: normalizeOptionalText(item.performanceScore),
    workingHours: normalizeOptionalText(item.workingHours),
    comprehensiveAssessmentFee: normalizeOptionalText(item.comprehensiveAssessmentFee),
    warnFlags: mapAbnormalMarksToWarnFlags(item.abnormalMarks),
  };
}

function mapPersonnelDetailResponse(detail: PersonnelDetailResponse): PersonnelDetailFormData {
  // 编辑人员页面目前只需要基础信息和政策信息，这里收口成表单所需的最小结构。
  return {
    // 从已确认的 baseInfo.remark 取值，避免与放弃入职原因混用。
    remark: detail.baseInfo.remark ?? undefined,
    id: detail.baseInfo.id,
    status: getPersonStatusByCode(detail.baseInfo.employeeStatus),
    userName: detail.baseInfo.userName,
    contactPhone: detail.baseInfo.contactPhone,
    idCardNo: detail.baseInfo.idCardNo,
    factoryId: detail.baseInfo.factoryId ?? undefined,
    factoryName: detail.baseInfo.factoryName ?? undefined,
    policyType: detail.policyInfo?.policyType ?? undefined,
    userPolicyDetail: detail.policyInfo?.userPolicyDetail ?? undefined,
    channelPolicyDetail: detail.policyInfo?.channelPolicyDetail ?? undefined,
  };
}

function mapPolicyTypeLabel(policyType?: 1 | 2 | null) {
  if (policyType === 1) {
    return '长线政策';
  }

  if (policyType === 2) {
    return '短线政策';
  }

  return undefined;
}

function mapTransportMode(transportType?: number | null) {
  // 详情接口当前只返回到厂方式编码，先按现有前端表单枚举做 1/2 映射，其它值保留空态避免误展示。
  if (transportType === 1) {
    return '大巴';
  }

  if (transportType === 2) {
    return '自驾';
  }

  return undefined;
}

function mapPaymentMethod(paymentMethod?: number | null) {
  // 收款方式枚举当前与补录收款卡表单保持一致：1=本人收款，2=他人代收。
  if (paymentMethod === 1) {
    return '本人收款';
  }

  if (paymentMethod === 2) {
    return '他人代收';
  }

  return undefined;
}

function mapClearAccounts(settled?: number | null) {
  // 离职账清当前按后端返回的 0/1 映射为页面中文文案。
  if (settled === 1) {
    return '是';
  }

  if (settled === 0) {
    return '否';
  }

  return undefined;
}

function getFileTypeFromUrl(fileUrl: string): PersonnelFileAttachment['type'] {
  const normalizedUrl = fileUrl.split(/[?#]/)[0]?.toLowerCase() ?? '';

  if (normalizedUrl.endsWith('.pdf')) {
    return 'pdf';
  }

  if (normalizedUrl.endsWith('.doc') || normalizedUrl.endsWith('.docx')) {
    return 'word';
  }

  // 只有明确的图片扩展名才进入图片预览；Excel 和未知附件必须按普通文件下载，不能兜底成图片。
  if (/\.(png|jpe?g|gif|webp|bmp|svg|ico|avif|heic|heif|tiff?)$/i.test(normalizedUrl)) {
    return 'image';
  }

  return 'file';
}

function getFileNameFromUrl(fileUrl: string, index: number) {
  const normalizedUrl = fileUrl.split('?')[0] ?? '';
  const fileName = normalizedUrl.slice(normalizedUrl.lastIndexOf('/') + 1);
  const decodedFileName = fileName ? decodeURIComponent(fileName) : '';

  return decodedFileName || `合同文件${index + 1}`;
}

// 详情接口当前只返回合同文件 URL，这里从链接末尾补出文件名，保证详情页能正常展示附件列表。
function mapContractFiles(fileUrls?: string[] | null): PersonnelFileAttachment[] | undefined {
  const normalizedFileUrls = fileUrls?.filter(Boolean);

  if (!normalizedFileUrls?.length) {
    return undefined;
  }

  // 详情接口当前只返回合同文件 URL，文件名从 URL 末尾提取，保证详情抽屉至少能展示真实附件入口。
  return normalizedFileUrls.map((fileUrl, index) => ({
    id: `${index}_${fileUrl}`,
    name: getFileNameFromUrl(fileUrl, index),
    type: getFileTypeFromUrl(fileUrl),
    url: fileUrl,
  }));
}

// 人员列表和人员导出共用同一套筛选字段，统一在 API 层组装请求体，避免页面和导出链路参数漂移。
function buildPersonnelListRequest(params: PersonnelListQueryParams) {
  // 人员列表与人员导出使用同一套筛选条件，统一在 API 层收口请求体，避免页面和导出链路参数漂移。
  return {
    pageIndex: params.pageIndex ?? params.pageNo,
    pageSize: params.pageSize,
    startDate: params.startDate,
    endDate: params.endDate,
    // 三组日期分别筛选录入、入职和离职时间，列表与导出保持一致。
    employmentStartDate: params.employmentStartDate,
    employmentEndDate: params.employmentEndDate,
    resignationStartDate: params.resignationStartDate,
    resignationEndDate: params.resignationEndDate,
    statusCategory: params.statusCategory,
    employeeStatus: params.employeeStatus,
    factoryId: params.factoryId,
    keyword: params.keyword,
  };
}

function buildPersonnelAdvanceRecordsRequest(params: PersonnelAdvanceRecordsQueryParams) {
  // 人员垫付流水只透传接口文档已明确的分页、日期和人员 ID 字段。
  return {
    pageIndex: params.pageIndex ?? params.pageNo,
    pageSize: params.pageSize,
    startDate: params.startDate,
    endDate: params.endDate,
    channelUserId: params.channelUserId,
  };
}

function mapPersonnelAdvanceRecordItem(
  item: PersonnelAdvanceRecordResponseItem,
  index: number,
): PersonnelAdvanceRecordItem {
  // 后端当前未返回流水业务 ID，这里的 id 仅作为前端表格 rowKey，避免把它误认为真实业务主键。
  const rowId = `${item.businessType}_${item.costType ?? 'none'}_${item.createTime}_${index}`;

  return {
    id: rowId,
    businessType: item.businessTypeName,
    expenseType: item.costTypeName?.trim() || '-',
    actionAmount: normalizeAmount(item.amount),
    totalAdvanceAmount: normalizeAmount(item.remainingAdvanceAmount),
    remark: item.remark?.trim() || '-',
    createdBy: item.createUserName || "-",
    createdAt: item.createTime,
  };
}

function buildPersonnelWorkHoursRequest(params: PersonnelWorkHoursQueryParams) {
  // 历史工时分页接口只接收分页字段，人员 ID 放在路径参数中。
  return {
    pageIndex: params.pageIndex ?? params.pageNo,
    pageSize: params.pageSize,
  };
}

function mapPersonnelWorkHoursItem(item: PersonnelWorkHoursResponseItem, index: number): PersonnelHistoryWorkHourItem {
  // 后端历史工时返回项没有业务 ID，这里的 id 只作为表格 rowKey 使用。
  const rowId = `${item.billMonth}_${index}`;

  return {
    id: rowId,
    month: item.billMonth,
    performanceScore: normalizeOptionalText(item.performanceScore),
    workHours: normalizeOptionalText(item.workingHours),
    comprehensiveAssessmentFee: normalizeOptionalText(item.comprehensiveAssessmentFee),
  };
}

function formatApiDateTime(value?: string | null) {
  // 状态记录接口可能返回 ISO 时间或普通日期时间，这里统一收口成页面展示格式，避免组件里散落时间格式处理。
  if (!value) {
    return '--';
  }

  const parsedValue = dayjs(value);
  return parsedValue.isValid() ? parsedValue.format('YYYY-MM-DD HH:mm') : value;
}

function formatApiDate(value?: string | null) {
  // 日期字段只展示年月日；如果后端返回非标准日期字符串，则保留原值，避免前端误改业务含义。
  if (!value) {
    return undefined;
  }

  const parsedValue = dayjs(value);
  return parsedValue.isValid() ? parsedValue.format('YYYY-MM-DD') : value;
}

function mapPersonnelStatusRecordType(
  endStatus?: number | null,
): PersonnelStatusRecordItem['type'] {
  // 状态记录页面的卡片类型以结束状态为准，和人员状态机编码保持一一对应。
  const statusTypeMap: Record<number, PersonnelStatusRecordItem['type']> = {
    2: 'arrival',
    3: 'medical',
    4: 'recheck',
    5: 'interviewed',
    6: 'contracted',
    7: 'onboarded',
    8: 'resigned',
    9: 'abandoned',
  };

  return typeof endStatus === 'number' ? statusTypeMap[endStatus] ?? 'initial' : 'initial';
}

function mapPersonnelStatusRecordItem(
  item: PersonnelStatusRecordResponseItem,
  index: number,
  fallback?: Partial<PersonnelDetailRecord> | null,
): PersonnelStatusRecordItem {
  // 状态记录接口当前没有返回记录 ID，这里的 id 只作为前端时间线 key 使用，不参与任何业务提交。
  const rowId = `${item.startStatus ?? 'initial'}_${item.endStatus ?? 'unknown'}_${item.createTime ?? index}_${index}`;
  const toStatus =
    typeof item.endStatus === 'number' && item.endStatus > 0
      ? getPersonStatusByCode(item.endStatus)
      : fallback?.status ?? getPersonStatusByCode(undefined);
  const idCardImageUrls = [item.idCardFrontUrl, item.idCardBackUrl].filter((url): url is string => Boolean(url));

  return {
    id: rowId,
    type: mapPersonnelStatusRecordType(item.endStatus),
    fromStatus:
      typeof item.startStatus === 'number' && item.startStatus > 0
        ? getPersonStatusByCode(item.startStatus)
        : undefined,
    toStatus,
    changedAt: formatApiDateTime(item.createTime),
    operator: item.operatorName?.trim() || '--',
    remark: item.abandonReason ?? undefined,
    initialStatus: toStatus,
    initialChannelName: fallback?.channelName,
    idCardImageUrls: idCardImageUrls.length ? idCardImageUrls : undefined,
    transportMode: mapTransportMode(item.transportType),
    transportFee: item.transportCost ?? undefined,
    contractSignedAt: formatApiDate(item.contractSignedTime),
    contractFiles: mapContractFiles(item.contractFileUrls),
    onboardedAt: formatApiDate(item.employmentDate),
    employeeNo: item.employeeNo ?? undefined,
    paymentMethod: mapPaymentMethod(item.paymentMethod),
    payeeName: item.payeeName ?? undefined,
    bankCardNo: item.bankCardNo ?? undefined,
    bankName: item.bankName ?? undefined,
    proxyIdCardNo: item.proxyIdCardNo ?? undefined,
    proxyPhone: item.proxyPhone ?? undefined,
    idCard: fallback?.idCard,
    onboardContactPhone: fallback?.phone,
    resignedAt: formatApiDate(item.resignationDate),
    clearAccounts: mapClearAccounts(item.settled),
    settlementSalary: item.settlementSalary ?? undefined,
    insuranceFee: item.insuranceExpense ?? undefined,
    performanceFee: item.performanceExpense ?? undefined,
    advanceAmount: item.companyAdvanceAmount ?? undefined,
    wageAdvance: item.wageAdvanceAmount ?? undefined,
    actualSalary: item.actualSalary ?? undefined,
  };
}

export function mapPersonnelDetailRecord(
  detail: PersonnelDetailResponse,
  fallback?: Partial<PersonnelDetailRecord> | null,
): PersonnelDetailRecord {
  // 详情抽屉基础信息优先消费真实详情接口，独立页签数据由各自分页接口加载，fallback 仅保留兼容旧引用。
  return {
    id: detail.baseInfo.id,
    name: detail.baseInfo.userName,
    // 基础信息展示使用后端返回的录入人和备注说明，不与状态记录备注混用。
    addName: detail.baseInfo.add_name ?? undefined,
    entryRemark: detail.baseInfo.remark ?? undefined,
    phone: detail.baseInfo.contactPhone,
    idCard: detail.baseInfo.idCardNo,
    factoryName: detail.baseInfo.factoryName ?? '--',
    channelName: detail.baseInfo.channelName ?? '--',
    createdAt: fallback?.createdAt ?? '--',
    status: getPersonStatusByCode(detail.baseInfo.employeeStatus),
    warnFlags: fallback?.warnFlags ?? [],
    advanceAmount:
      detail.leaveInfo?.companyAdvanceAmount ??
      detail.arrivalInfo?.companyAdvanceAmount ??
      fallback?.advanceAmount,
    advanceRecords: fallback?.advanceRecords,
    historyWorkHours: fallback?.historyWorkHours,
    statusRecords: fallback?.statusRecords,
    employeeNo: detail.employmentInfo?.employeeNo ?? fallback?.employeeNo,
    userPolicyType: mapPolicyTypeLabel(detail.policyInfo?.policyType),
    userPolicyDetail: detail.policyInfo?.userPolicyDetail ?? undefined,
    channelPolicyDetail: detail.policyInfo?.channelPolicyDetail ?? undefined,
    idCardImageUrls: [detail.arrivalInfo?.idCardFrontUrl, detail.arrivalInfo?.idCardBackUrl].filter(
      (item): item is string => Boolean(item),
    ),
    transportMode: mapTransportMode(detail.arrivalInfo?.transportType),
    transportFee: detail.arrivalInfo?.transportCost ?? undefined,
    contractSignedAt: detail.contractInfo?.contractSignedTime ?? undefined,
    contractFiles: mapContractFiles(detail.contractInfo?.contractFileUrls),
    onboardedAt: detail.employmentInfo?.employmentDate ?? undefined,
    paymentMethod: mapPaymentMethod(detail.employmentInfo?.paymentMethod),
    bankCardImageUrl: detail.employmentInfo?.bankCardImageUrl ?? undefined,
    payeeName: detail.employmentInfo?.payeeName ?? undefined,
    bankCardNo: detail.employmentInfo?.bankCardNo ?? undefined,
    bankName: detail.employmentInfo?.bankName ?? undefined,
    proxyIdCardNo: detail.employmentInfo?.proxyIdCardNo ?? undefined,
    proxyPhone: detail.employmentInfo?.proxyPhone ?? undefined,
    onboardContactPhone: detail.baseInfo.contactPhone,
    resignedAt: detail.leaveInfo?.resignationDate ?? undefined,
    clearAccounts: mapClearAccounts(detail.leaveInfo?.settled),
    settlementSalary: detail.leaveInfo?.settlementSalary ?? undefined,
    insuranceFee: detail.leaveInfo?.insuranceExpense ?? undefined,
    performanceFee: detail.leaveInfo?.performanceExpense ?? undefined,
    wageAdvance: detail.leaveInfo?.wageAdvanceAmount ?? undefined,
    actualSalary: detail.leaveInfo?.actualSalary ?? undefined,
    resignedAdvanceAmount: detail.leaveInfo?.companyAdvanceAmount ?? undefined,
    remark: detail.abandonInfo?.abandonReason ?? undefined,
  };
}

export function getPersonnelList(params: PersonnelListQueryParams) {
  // 人员管理分页已切到真实接口，并兼容页面里沿用的 pageNo 命名。
  // 人员管理分页已经切到真实接口，保留接口文档中的 POST 入参结构，并兼容页面沿用的 pageNo 命名。
  return request
    .post<unknown, PersonnelListPageResult>('/api/channel-user/page', buildPersonnelListRequest(params))
    .then((result): PageResult<PersonnelListItem> => ({
      list: result.records.map(mapPersonnelPageItem),
      total: result.total,
    }));
}

export function exportPersonnel(params: PersonnelListQueryParams) {
  // 人员导出按接口文档走异步任务接口，并复用当前列表筛选条件提交导出任务。
  // 人员导出按接口文档走异步任务接口，并沿用列表页当前筛选条件提交导出任务。
  return request.post<ReturnType<typeof buildPersonnelListRequest>, PersonnelTaskSubmitResult>(
    '/api/channel-user/export',
    buildPersonnelListRequest(params),
  );
}

export function importPersonnel(params: ImportPersonnelParams) {
  // 人员导入接口当前只确认 fileUrl 一个业务字段，真实文件地址由统一上传接口返回。
  // 人员导入接口当前仅确认 fileUrl 一个业务字段，上传后的真实文件地址由统一上传接口提供。
  return request.post<ImportPersonnelParams, PersonnelTaskSubmitResult>('/api/channel-user/import', params);
}

/** 提交收款卡异步导入，覆盖及人员状态校验由后端处理，无附加业务参数。 */
export function importPersonnelPaymentCard(params: {
  // 统一上传返回的收款卡 Excel 文件地址。
  fileUrl: string;
}) {
  return request.post<unknown, PersonnelTaskSubmitResult>('/import-records', {
    importType: 'channel-user-payment',
    fileUrl: params.fileUrl,
  });
}

export function createPersonnel(data: PersonnelUpsertPayload) {
  // 新增人员严格按接口文档提交真实字段，页面层只负责整理表单值和枚举编码。
  // 新增人员严格按照接口文档提交真实字段，页面层只负责把表单值整理成后端需要的命名和枚举编码。
  return request.post<PersonnelUpsertPayload, CreatePersonnelResult | null>('/api/channel-user', data);
}

export function getPersonnelDetail(personnelId: string) {
  // 编辑人员改为直接使用真实详情接口回显，避免继续依赖列表裁剪后的字段。
  // 编辑人员改为直接使用真实详情接口回显，避免继续依赖本地占位数据反查。
  return request
    .get<unknown, PersonnelDetailResponse>(`/api/channel-user/${personnelId}`)
    .then(mapPersonnelDetailResponse);
}

export function updatePersonnel(personnelId: string, data: PersonnelUpsertPayload) {
  // 编辑人员严格按接口文档走 PUT /api/channel-user/{id}，请求体字段与新增接口保持一致。
  // 编辑人员严格按接口文档走 PUT /api/channel-user/{id}，请求体字段与新增接口保持一致。
  return request.put<PersonnelUpsertPayload, string | null>(`/api/channel-user/${personnelId}`, data);
}

export function changePersonnelStatus(personnelId: string, data: ChangePersonnelStatusParams) {
  // 变更人员状态统一走后端状态机接口，前端只提交当前目标状态需要的已确认字段，派生垫付和状态记录以后端结果为准。
  return request.put<ChangePersonnelStatusParams, string | null>(`/api/channel-user/${personnelId}/status`, data);
}

export function recognizePersonnelBankCard(personnelId: string, data: RecognizeBankCardParams) {
  // 银行卡 OCR 只提交统一上传返回的图片 URL，识别结果用于回填银行卡号和开户银行名称。
  return request.post<RecognizeBankCardParams, RecognizeBankCardResult | null>(
    `/api/channel-user/${personnelId}/ocr/bank-card`,
    data,
  );
}

export function recognizePersonnelIdCard(personnelId: string, data: RecognizeIdCardParams) {
  // 已发车到已到厂前先用身份证正反面 URL 调用 OCR，比对结果以后端返回的 consistent 和 mismatches 为准。
  return request.post<RecognizeIdCardParams, RecognizeIdCardResult | null>(
    `/api/channel-user/${personnelId}/ocr/id-card`,
    data,
  );
}

export function supplementPersonnelEmployeeNo(personnelId: string, data: SupplementEmployeeNoParams) {
  // 补录员工编号走独立接口，前端只提交接口文档明确的 employeeNo 字段。
  return request.put<SupplementEmployeeNoParams, string | null>(`/api/channel-user/${personnelId}/employee-no`, data);
}

export function supplementPersonnelPaymentCard(personnelId: string, data: SupplementPaymentCardParams) {
  // 补录收款卡走独立接口，前端只提交接口文档明确的收款方式、银行卡和代收人字段。
  return request.put<SupplementPaymentCardParams, string | null>(`/api/channel-user/${personnelId}/payment-card`, data);
}

export function getPersonnelDetailRecord(personnelId: string, fallback?: Partial<PersonnelDetailRecord> | null) {
  // 人员详情抽屉改为单独请求真实详情接口，不再只依赖列表页返回的裁剪字段。
  // 人员详情抽屉改为单独请求真实详情接口，不再只依赖列表页返回的裁剪字段。
  return request
    .get<unknown, PersonnelDetailResponse>(`/api/channel-user/${personnelId}`)
    .then((result) => mapPersonnelDetailRecord(result, fallback));
}

export function getPersonnelAdvanceRecords(params: PersonnelAdvanceRecordsQueryParams) {
  // 人员详情中的垫付记录改为使用真实分页接口，避免继续依赖详情兜底数据。
  return request
    .post<ReturnType<typeof buildPersonnelAdvanceRecordsRequest>, PersonnelAdvanceRecordsPageResult>(
      '/api/channel-user/advance/page',
      buildPersonnelAdvanceRecordsRequest(params),
    )
    .then((result): PageResult<PersonnelAdvanceRecordItem> => ({
      list: result.records.map(mapPersonnelAdvanceRecordItem),
      total: result.total,
    }));
}

export function getPersonnelDetailAdvanceRecords(params: PersonnelAdvanceRecordsQueryParams) {
  // 人员详情中的垫付记录改为使用真实分页接口，避免继续依赖详情兜底数据。
  return request
    .post<ReturnType<typeof buildPersonnelAdvanceRecordsRequest>, PersonnelAdvanceRecordsPageResult>(
      '/api/employee-advance/page',
      buildPersonnelAdvanceRecordsRequest(params),
    )
    .then((result): PageResult<PersonnelAdvanceRecordItem> => ({
      list: result.records.map(mapPersonnelAdvanceRecordItem),
      total: result.total,
    }));
}

export function exportPersonnelAdvanceRecords(params: PersonnelAdvanceRecordsQueryParams) {
  // 人员垫付流水导出复用分页查询字段，后端按 channelUserId 和可选日期范围生成异步导出任务。
  return request.post<ReturnType<typeof buildPersonnelAdvanceRecordsRequest>, PersonnelAdvanceExportResult | null>(
    '/api/channel-user/advance/export',
    buildPersonnelAdvanceRecordsRequest(params),
  );
}

export function getPersonnelWorkHours(personnelId: string, params: PersonnelWorkHoursQueryParams) {
  // 人员详情中的历史工时改为使用真实分页接口，避免继续展示详情兜底的静态工时记录。
  return request
    .post<ReturnType<typeof buildPersonnelWorkHoursRequest>, PersonnelWorkHoursPageResult>(
      `/api/channel-user/${personnelId}/work-hours/page`,
      buildPersonnelWorkHoursRequest(params),
    )
    .then((result): PageResult<PersonnelHistoryWorkHourItem> => ({
      list: result.records.map(mapPersonnelWorkHoursItem),
      total: result.total,
    }));
}

export function getPersonnelStatusRecords(personnelId: string, fallback?: Partial<PersonnelDetailRecord> | null) {
  // 人员状态记录使用独立 GET 接口加载；fallback 只补充接口未返回但详情头部已有的展示字段，不作为接口字段提交。
  return request
    .get<unknown, PersonnelStatusRecordResponseItem[]>(`/api/channel-user/${personnelId}/status-records`)
    .then((result) => (result ?? []).map((item, index) => mapPersonnelStatusRecordItem(item, index, fallback)));
}
