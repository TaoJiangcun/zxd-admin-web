export type AdvanceBusinessType = '公司垫付' | '员工归还' | '人走账清' | '工资扣回';

export type AdvanceExpenseType = '车费' | '体检费' | '工资预支' | '住宿费' | '其他';

export interface AdvanceListItem {
  // 垫付资金记录 ID。
  id: string;
  // 所属人员 ID，用于从垫付金额跳转到该人员详情。
  channelUserId: string;
  // 所属渠道名称。
  channelName: string;
  // 所属人员名称。
  personName: string;
  // 业务类型名称，列表页直接展示后端返回中文。
  businessType: string;
  // 费用类型名称，列表页直接展示后端返回中文。
  expenseType: string;
  // 金额，单位元。
  amount?: number;
  // 备注。
  remark: string;
  // 创建人姓名。
  createdBy: string;
  // 创建时间。
  createdAt: string;
}

export interface AdvanceUpsertParams {
  // 金额，单位元。
  amount: number;
  // 业务类型。
  businessType: AdvanceBusinessType;
  // 费用类型。
  expenseType: AdvanceExpenseType;
  // 所属渠道名称。
  channelName: string;
  // 所属人员名称。
  personName: string;
  // 备注。
  remark?: string;
}
