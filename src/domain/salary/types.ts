import type { PersonStatus } from '@/domain/personnel/status';

export type SalaryStatus = '核算中' | '已完成';

// 发薪状态文案已确认：1=已发薪，2=待发薪。
export type SalaryDetailPayStatus = '已发薪' | '待发薪';

export interface SalaryListItem {
  // 薪资核算记录 ID。
  id: string;
  // 薪资月份，格式为 yyyy-MM。
  salaryMonth: string;
  // 所属工厂 ID。
  factoryId: string;
  // 所属工厂名称。
  factoryName: string;
  // 发薪人数。
  payrollCount: number;
  // 已发薪人数。
  paidCount: number;
  // 待发薪人数。
  pendingCount: number;
  // 核算状态名称。
  status: SalaryStatus;
  // 创建时间。
  createdAt: string;
}

export interface SalaryDetailSummary {
  // 薪资核算记录 ID。
  id: string;
  // 薪资月份，格式为 yyyy-MM。
  salaryMonth: string;
  // 所属工厂 ID。
  factoryId: string;
  // 所属工厂名称。
  factoryName: string;
  // 核算状态名称。
  status: SalaryStatus;
}

export interface SalaryDetailListItem {
  // 薪资明细 ID。
  id: string;
  // 单位名称；当前详情分页接口文档未明确该字段，先保留页面字段承接已有展示。
  unitName: string;
  // 员工姓名。
  personName: string;
  // 员工编号。
  employeeNo: string;
  // 身份证号。
  idCard: string;
  // 渠道名称。
  channelName: string;
  // 人员状态名称，员工薪资查看明细状态列取 employeeStatus 映射，不展示发薪状态。
  status: PersonStatus;
  // 核算状态编码，用于查看明细页按首条数据判断是否允许展示导入按钮；2=已完成。
  calculationStatus?: number;
  // 小时单价文本。
  hourlyUnitPrice: string;
  // 绩效分数。
  performanceScore?: number;
  // 服务工时。
  serviceHours?: number;
  // 费用小计。
  expenseSubtotal?: number;
  // 综合考核费；当前详情分页接口文档未明确该字段时允许为空展示。
  comprehensiveAssessmentFee?: number;
  // 应付费用合计。
  payableExpenseTotal?: number;
  // 人员政策明细。
  personnelPolicy: string;
  // 员工单价。
  employeeUnitPrice?: number;
  // 保险。
  insurance?: number;
  // 工资预支。
  salaryAdvance?: number;
  // 人走账清金额。
  finalSettlementAmount?: number;
  // 车费。
  fare?: number;
  // 体检/住宿费。
  physicalOrAccommodationFee?: number;
  // 手续费。
  serviceFee?: number;
  // 管理费。
  managementFee?: number;
  // 个税。
  individualTax?: number;
  // 小计。
  subtotal?: number;
  // 垫付总额。
  advanceTotal?: number;
  // 应发。
  shouldPay?: number;
  // 实发。
  actualPay?: number;
  // 备注。
  remark?: string;
  // 收款人。
  payeeName: string;
  // 是否代收；当前详情分页接口文档未明确收款方式枚举时暂不主动推断。
  isProxyCollection?: boolean;
  // 收款卡号。
  bankCardNo: string;
  // 所属银行。
  bankName: string;
  // 代收人身份证号。
  proxyIdCard: string;
  // 代收人手机号。
  proxyPhone: string;
  // 实际发放金额。
  actualDisbursement?: number;
  // 单位
  factoryName?: string;
}

export interface SalaryDetailItem {
  // 头部摘要信息。
  summary: SalaryDetailSummary;
  // 明细列表。
  list: SalaryDetailListItem[];
}
