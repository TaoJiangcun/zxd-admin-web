import { PERSON_STATUS, type PersonStatus } from './status';

export type StatusFormField =
  | 'idCardImages'
  | 'trafficType'
  | 'trafficFee'
  | 'contractFiles'
  | 'onboardDate'
  | 'employeeNo'
  | 'bankCard'
  | 'resignDate'
  | 'resignSettlement'
  | 'remark';

export interface StatusFormSchema {
  defaultNext?: PersonStatus;
  fields: StatusFormField[];
}

export const PERSON_STATUS_FORM_SCHEMA: Record<PersonStatus, StatusFormSchema> = {
  [PERSON_STATUS.departed]: {
    defaultNext: PERSON_STATUS.arrived,
    fields: ['idCardImages', 'trafficType', 'trafficFee'],
  },
  [PERSON_STATUS.arrived]: {
    defaultNext: PERSON_STATUS.medical,
    fields: [],
  },
  [PERSON_STATUS.medical]: {
    defaultNext: PERSON_STATUS.interviewed,
    fields: [],
  },
  [PERSON_STATUS.recheck]: {
    defaultNext: PERSON_STATUS.interviewed,
    fields: [],
  },
  [PERSON_STATUS.interviewed]: {
    defaultNext: PERSON_STATUS.contracted,
    fields: ['contractFiles'],
  },
  [PERSON_STATUS.contracted]: {
    defaultNext: PERSON_STATUS.onboarded,
    fields: ['onboardDate', 'employeeNo', 'bankCard'],
  },
  [PERSON_STATUS.onboarded]: {
    defaultNext: PERSON_STATUS.resigned,
    fields: ['resignDate', 'resignSettlement'],
  },
  [PERSON_STATUS.resigned]: { fields: [] },
  [PERSON_STATUS.abandoned]: { fields: ['remark'] },
};
