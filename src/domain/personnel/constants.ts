export interface PersonIdentityOption {
  label: string;
  value: string;
  idCard: string;
}

export type BatchPolicyEditTarget = 'policyIncomplete' | 'departedAll';

export type PersonnelPolicyType = '长线政策' | '短线政策';
export type PersonnelPaymentMethod = '本人收款' | '他人代收';
export type PersonnelTransportMode = '大巴' | '自驾';
export type PersonnelClearAccounts = '是' | '否';

export const personnelPolicyTypeOptions: Array<{ label: PersonnelPolicyType; value: PersonnelPolicyType }> = [
  { label: '长线政策', value: '长线政策' },
  { label: '短线政策', value: '短线政策' },
];

export const personIdentityOptions: PersonIdentityOption[] = [
  { label: '张三', value: '张三', idCard: '420106199601015211' },
  { label: '李四', value: '李四', idCard: '420106199503186742' },
  { label: '王五', value: '王五', idCard: '420106199807093511' },
  { label: '黄六', value: '黄六', idCard: '420106199411227835' },
  { label: '李琦', value: '李琦', idCard: '420106199912063228' },
];

export const personIdentityMap = new Map<string, PersonIdentityOption>(
  personIdentityOptions.map((option) => [option.value, option] as const),
);

export const batchPolicyEditTargetOptions: Array<{ label: string; value: BatchPolicyEditTarget }> = [
  { label: '政策不完整人员', value: 'policyIncomplete' },
  { label: '已发车全部人员', value: 'departedAll' },
];

export const personnelPaymentMethodOptions: Array<{ label: PersonnelPaymentMethod; value: PersonnelPaymentMethod }> = [
  { label: '本人收款', value: '本人收款' },
  { label: '他人代收', value: '他人代收' },
];

export const personnelTransportModeOptions: Array<{ label: PersonnelTransportMode; value: PersonnelTransportMode }> = [
  { label: '大巴', value: '大巴' },
  { label: '自驾', value: '自驾' },
];

export const personnelClearAccountsOptions: Array<{ label: PersonnelClearAccounts; value: PersonnelClearAccounts }> = [
  { label: '是', value: '是' },
  { label: '否', value: '否' },
];
