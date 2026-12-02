export const PERSON_STATUS = {
  departed: '已发车',
  arrived: '已到厂',
  medical: '体检中',
  recheck: '待复查',
  interviewed: '已面试',
  contracted: '已签合同',
  onboarded: '已入职',
  resigned: '已离职',
  abandoned: '放弃入职',
} as const;

export type PersonStatus = (typeof PERSON_STATUS)[keyof typeof PERSON_STATUS];

export const PERSON_STATUS_LABELS = Object.values(PERSON_STATUS);

const PERSON_STATUS_CODE_MAP: Record<keyof typeof PERSON_STATUS, number> = {
  departed: 1,
  arrived: 2,
  medical: 3,
  recheck: 4,
  interviewed: 5,
  contracted: 6,
  onboarded: 7,
  resigned: 8,
  abandoned: 9,
};

const PERSON_STATUS_VALUE_TO_CODE = new Map<PersonStatus, number>(
  Object.entries(PERSON_STATUS_CODE_MAP).map(([key, code]) => [PERSON_STATUS[key as keyof typeof PERSON_STATUS], code]),
);

const PERSON_STATUS_CODE_TO_VALUE = new Map<number, PersonStatus>(
  Object.entries(PERSON_STATUS_CODE_MAP).map(([key, code]) => [code, PERSON_STATUS[key as keyof typeof PERSON_STATUS]]),
);

export function isPersonStatus(value: string): value is PersonStatus {
  return PERSON_STATUS_LABELS.includes(value as PersonStatus);
}

export function getPersonStatusCode(status?: PersonStatus) {
  return status ? PERSON_STATUS_VALUE_TO_CODE.get(status) : undefined;
}

export function getPersonStatusByCode(code?: number, fallback?: string): PersonStatus {
  // 后端返回的是状态编码，前端列表和状态标签统一消费中文状态值，未知编码时才兜底使用已确认的状态文案。
  const mappedStatus = typeof code === 'number' ? PERSON_STATUS_CODE_TO_VALUE.get(code) : undefined;

  if (mappedStatus) {
    return mappedStatus;
  }

  if (fallback && isPersonStatus(fallback)) {
    return fallback;
  }

  return PERSON_STATUS.departed;
}
