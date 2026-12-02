import type { PersonStatus } from './status';

export type PersonnelWarningFlag = 'duplicateIdCard' | 'policyIncomplete';

export interface PersonnelListItem {
  // 人员 ID。
  id: string;
  // 人员姓名。
  name: string;
  // 联系方式。
  phone: string;
  // 身份证号。
  idCard: string;
  // 工厂名称。
  factoryName: string;
  // 渠道名称。
  channelName: string;
  // 渠道 ID，添加垫付记录提交时必须取人员列表返回的真实字段。
  channelId?: string;
  // 录入时间。
  createdAt: string;
  // 人员状态中文文案。
  status: PersonStatus;
  // 列表返回的异常标记。
  warnFlags: PersonnelWarningFlag[];
  // 员工编号，已入职相关列表会返回。
  employeeNo?: string;
  // 列表返回的入职时间，补录员工编号和补录收款卡只使用该真实字段展示。
  employmentDate?: string;
  // 列表返回的离职时间，来源于后端分页字段 leaveDate。
  leaveDate?: string;
  // 收款信息是否完整，1=完整；完整时不展示补录收款卡入口。
  paymentInfoComplete?: number;
  // 公司垫付金额。
  advanceAmount?: string;
  // 绩效分数。
  performanceScore?: string;
  // 工时。
  workingHours?: string;
  // 综合考核费。
  comprehensiveAssessmentFee?: string;
}

export interface PersonnelFileAttachment {
  // 文件 ID。
  id: string;
  // 文件名称。
  name: string;
  // 前端展示使用的附件类型；无法归入 Word、PDF、图片的 Excel 等文件统一作为普通文件。
  type: 'word' | 'pdf' | 'image' | 'file';
  // 合同文件下载地址，对应接口返回的 contractFileUrls 单项。
  url: string;
}

export interface PersonnelAdvanceRecordItem {
  // 记录 ID。
  id: string;
  // 业务类型文案。
  businessType: string;
  // 费用类型文案。
  expenseType?: string;
  // 本次操作金额。
  actionAmount?: number;
  // 操作后的累计垫付金额。
  totalAdvanceAmount?: number;
  // 备注。
  remark?: string;
  // 创建人。
  createdBy: string;
  // 创建时间。
  createdAt: string;
}

export interface PersonnelHistoryWorkHourItem {
  // 记录 ID。
  id: string;
  // 月份。
  month: string;
  // 绩效分数。
  performanceScore?: string;
  // 工时。
  workHours?: string;
  // 综合考核费。
  comprehensiveAssessmentFee?: string;
}

export interface PersonnelStatusRecordItem {
  // 记录 ID。
  id: string;
  // 状态流转类型。
  type:
    | 'initial'
    | 'arrival'
    | 'medical'
    | 'recheck'
    | 'interviewed'
    | 'contracted'
    | 'onboarded'
    | 'resigned'
    | 'abandoned';
  // 变更前状态。
  fromStatus?: string;
  // 变更后状态。
  toStatus: string;
  // 变更时间。
  changedAt: string;
  // 操作人。
  operator: string;
  // 备注。
  remark?: string;
  // 初始状态。
  initialStatus?: string;
  // 初始渠道名称。
  initialChannelName?: string;
  // 身份证图片列表。
  idCardImageUrls?: string[];
  // 交通方式。
  transportMode?: string;
  // 交通费用。
  transportFee?: string;
  // 合同签署时间。
  contractSignedAt?: string;
  // 合同文件列表。
  contractFiles?: PersonnelFileAttachment[];
  // 入职时间。
  onboardedAt?: string;
  // 员工编号。
  employeeNo?: string;
  // 收款方式。
  paymentMethod?: string;
  // 银行卡图片。
  bankCardImageUrl?: string;
  // 收款人。
  payeeName?: string;
  // 银行卡号。
  bankCardNo?: string;
  // 所属银行。
  bankName?: string;
  // 代收人身份证号。
  proxyIdCardNo?: string;
  // 代收人联系方式。
  proxyPhone?: string;
  // 身份证号。
  idCard?: string;
  // 入职联系方式。
  onboardContactPhone?: string;
  // 离职时间。
  resignedAt?: string;
  // 是否账清。
  clearAccounts?: string;
  // 结算工资。
  settlementSalary?: string;
  // 保险支出。
  insuranceFee?: string;
  // 绩效支出。
  performanceFee?: string;
  // 垫付金额。
  advanceAmount?: string;
  // 工资预支。
  wageAdvance?: string;
  // 实发工资。
  actualSalary?: string;
}

export interface PersonnelDetailRecord extends PersonnelListItem {
  // 录入人员姓名，来源于详情接口 baseInfo.add_name。
  addName?: string;
  // 新增人员时填写的备注说明，区别于放弃入职原因 remark。
  entryRemark?: string;
  // 垫付金额。
  advanceAmount?: string;
  // 垫付记录列表。
  advanceRecords?: PersonnelAdvanceRecordItem[];
  // 历史工时列表。
  historyWorkHours?: PersonnelHistoryWorkHourItem[];
  // 状态记录列表。
  statusRecords?: PersonnelStatusRecordItem[];
  // 员工编号。
  employeeNo?: string;
  // 人员政策类型。
  userPolicyType?: string;
  // 人员政策明细。
  userPolicyDetail?: string;
  // 渠道政策明细。
  channelPolicyDetail?: string;
  // 身份证图片列表。
  idCardImageUrls?: string[];
  // 交通方式。
  transportMode?: string;
  // 交通费用。
  transportFee?: string;
  // 合同签署时间。
  contractSignedAt?: string;
  // 合同文件列表。
  contractFiles?: PersonnelFileAttachment[];
  // 入职时间。
  onboardedAt?: string;
  // 收款方式。
  paymentMethod?: string;
  // 银行卡图片。
  bankCardImageUrl?: string;
  // 收款人。
  payeeName?: string;
  // 银行卡号。
  bankCardNo?: string;
  // 所属银行。
  bankName?: string;
  // 代收人身份证号。
  proxyIdCardNo?: string;
  // 代收人联系方式。
  proxyPhone?: string;
  // 入职联系方式。
  onboardContactPhone?: string;
  // 离职时间。
  resignedAt?: string;
  // 是否账清。
  clearAccounts?: string;
  // 结算工资。
  settlementSalary?: string;
  // 保险支出。
  insuranceFee?: string;
  // 绩效支出。
  performanceFee?: string;
  // 工资预支。
  wageAdvance?: string;
  // 实发工资。
  actualSalary?: string;
  // 离职场景下的垫付金额。
  resignedAdvanceAmount?: string;
  // 备注。
  remark?: string;
}
