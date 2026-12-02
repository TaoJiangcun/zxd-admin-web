export interface FactoryBillListItem {
  // 厂家账单记录 ID。
  id: string;
  // 结算月份，格式为 yyyy-MM。
  settlementMonth: string;
  // 所属工厂 ID；当前厂家账单分页接口未返回该字段，因此仅在存在时承接。
  factoryId?: string;
  // 所属工厂名称。
  factoryName: string;
  // 账单明细文件名，列表页由 fileUrl 提取后展示。
  detailFileName: string;
  // 账单明细下载地址，列表页点击文件名时直接使用该地址下载。
  detailFileUrl?: string;
  // 创建人姓名。
  createdBy: string;
  // 创建时间，格式为 yyyy-MM-dd HH:mm。
  createdAt: string;
}

export interface FactoryBillUpsertParams {
  // 结算月份，格式为 yyyy-MM。
  settlementMonth: string;
  // 所属工厂 ID。
  factoryId: string;
  // 账单明细文件名。
  detailFileName: string;
}

export type ChannelBillType = '长线账单' | '短线账单';

export type ChannelBillStatus = '待结算' | '待确认' | '已结算';

export interface ChannelBillListItem {
  // 渠道账单记录 ID。
  id: string;
  // 结算月份，格式为 yyyy-MM。
  settlementMonth: string;
  // 结算金额。
  settlementAmount?: number;
  // 所属渠道 ID。
  channelId: string;
  // 所属渠道名称。
  channelName: string;
  // 账单类型名称。
  billType: ChannelBillType;
  // 账单明细文件名。
  detailFileName: string;
  // 账单明细下载地址，对应列表接口返回的 billDetailUrl。
  billDetailUrl?: string;
  // 结算状态名称。
  status: ChannelBillStatus;
  // 备注。
  remark?: string;
  // 创建人姓名。
  createdBy: string;
  // 创建时间。
  createdAt: string;
}

export interface ChannelBillUpsertParams {
  settlementMonth: string;
  settlementAmount: number;
  channelId: string;
  billType: ChannelBillType;
  detailFileName: string;
  remark?: string;
}

export type OnboardCheckPersonStatus =
  | '已进场'
  | '已到厂'
  | '已体检'
  | '体检中'
  | '待复查'
  | '已面试'
  | '已签合同'
  | '已入职'
  | '已离职'
  | '放弃入职';

export type OnboardCheckPolicyType = '长线政策' | '短线政策';

export type OnboardCheckArrivalMethod = '大巴' | '自驾';

export type OnboardCheckSettlementStatus = '待结算' | '已结算';

export interface OnboardCheckListItem {
  // 渠道对账记录对应的人员 ID。
  id: string;
  // 人员姓名。
  personName: string;
  // 人员状态名称。
  personStatus: OnboardCheckPersonStatus;
  // 员工编号。
  employeeNo: string;
  // 录入时间。
  createdAt: string;
  // 入职时间。
  onboardAt: string;
  // 离职时间。
  leaveAt?: string;
  // 所属工厂 ID。
  factoryId: string;
  // 所属工厂名称。
  factoryName: string;
  // 所属渠道 ID。
  channelId: string;
  // 所属渠道名称。
  channelName: string;
  // 身份证号。
  idCard: string;
  // 民族。
  ethnicity: string;
  // 性别名称。
  gender: string;
  // 年龄。
  age?: number;
  // 联系电话。
  phone: string;
  // 到厂方式名称。
  arrivalMethod: OnboardCheckArrivalMethod;
  // 车费。
  fare?: number;
  // 收回车费。
  recoveredFare?: number;
  // 员工政策明细。
  employeePolicy: string;
  // 渠道政策明细。
  channelPolicy: string;
  // 政策类型名称。
  policyType: OnboardCheckPolicyType;
  // 累计工时。
  totalHours?: string;
  // 结算状态名称；后端为空时前端按未结算态空展示。
  settlementStatus?: OnboardCheckSettlementStatus;
  // 结算状态名称；后端为空时前端按未结算态空展示。

  settleStatusName?: OnboardCheckSettlementStatus;
}
