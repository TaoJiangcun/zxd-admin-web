import { PERSON_STATUS, type PersonStatus } from './status';

export const PERSON_STATUS_FLOW: Record<PersonStatus, PersonStatus[]> = {
  // 已发车既可按默认流程到厂，也允许在出发后直接放弃入职。
  [PERSON_STATUS.departed]: [PERSON_STATUS.arrived, PERSON_STATUS.abandoned],
  [PERSON_STATUS.arrived]: [PERSON_STATUS.medical, PERSON_STATUS.abandoned],
  [PERSON_STATUS.medical]: [PERSON_STATUS.interviewed, PERSON_STATUS.recheck, PERSON_STATUS.abandoned],
  [PERSON_STATUS.recheck]: [PERSON_STATUS.interviewed, PERSON_STATUS.abandoned],
  [PERSON_STATUS.interviewed]: [PERSON_STATUS.contracted, PERSON_STATUS.abandoned],
  [PERSON_STATUS.contracted]: [PERSON_STATUS.onboarded, PERSON_STATUS.abandoned],
  [PERSON_STATUS.onboarded]: [PERSON_STATUS.resigned],
  [PERSON_STATUS.resigned]: [],
  [PERSON_STATUS.abandoned]: [],
};

export function getNextPersonStatuses(status: PersonStatus) {
   return PERSON_STATUS_FLOW[status] ?? [];
}
