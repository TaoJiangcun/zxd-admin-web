export const ACCOUNT_STATUS = {
  pending: '待激活',
  enabled: '启用中',
  disabled: '已停用',
} as const;

export const FACTORY_STATUS = {
  active: '合作中',
  paused: '暂停合作',
} as const;

export const TASK_STATUS = {
  processing: '处理中',
  completed: '已完成',
  failed: '失败',
} as const;
