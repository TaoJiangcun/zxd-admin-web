export const advanceBusinessTypeLabels = {
  companyAdvance: '公司垫付',
  employeeReturn: '员工归还',
  accountSettled: '人走账清',
  salaryRecovery: '工资扣回',
} as const;

// 垫付业务类型按接口文档使用后端真实编码。
export type AdvanceBusinessTypeCode = keyof typeof advanceBusinessTypeLabels;

export const advanceCostTypeLabels = {
  '1': '车费',
  '2': '体检费',
  '3': '工资预支',
  '4': '住宿费',
  '5': '其他',
} as const;

// 费用类型按接口文档使用数字字符串编码。
export type AdvanceCostTypeCode = keyof typeof advanceCostTypeLabels;

export const personnelAdvanceBusinessTypeOptions: Array<{
  label: (typeof advanceBusinessTypeLabels)[AdvanceBusinessTypeCode];
  value: AdvanceBusinessTypeCode;
}> = [
  // 人员详情里的手动新增垫付当前只开放公司垫付和员工归还。
  { label: advanceBusinessTypeLabels.companyAdvance, value: 'companyAdvance' },
  { label: advanceBusinessTypeLabels.employeeReturn, value: 'employeeReturn' },
];

export const advanceCostTypeOptions: Array<{
  label: (typeof advanceCostTypeLabels)[AdvanceCostTypeCode];
  value: AdvanceCostTypeCode;
}> = [
  // 新增垫付记录提交时直接使用接口要求的真实费用类型编码。
  { label: advanceCostTypeLabels['1'], value: '1' },
  { label: advanceCostTypeLabels['2'], value: '2' },
  { label: advanceCostTypeLabels['3'], value: '3' },
  { label: advanceCostTypeLabels['4'], value: '4' },
  { label: advanceCostTypeLabels['5'], value: '5' },
];
