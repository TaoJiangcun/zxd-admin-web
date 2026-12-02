export const PERMISSIONS = {
  enterprise: 'enterprise',
  account: 'account',
  permission: 'permission',
  factory: 'factory',
  channel: 'channel',
  resident: 'resident',
  personnel: 'personnel',
  advance: 'advance',
  factoryBill: 'factoryBill',
  channelBill: 'channelBill',
  onboardCheck: 'onboardCheck',
  salary: 'salary',
  importRecord: 'importRecord',
  exportRecord: 'exportRecord',
} as const;

/* 这里只收敛后端权限树里已经明确存在的真实权限编码，页面接权限时优先使用这里的精确 code。*/
export const PERMISSION_CODES = {
  enterprise: {
    list: 'enterprise:list',
    create: 'enterprise:create',
    update: 'enterprise:update',
  },
  account: {
    list: 'account:list',
    create: 'account:create',
    update: 'account:update',
    delete: 'account:delete',
    enable: "account:enable",
    disable: 'account:disable',
    resetPassword: 'account:reset-password',
  },
  role: {
    list: 'role:list',
    create: 'role:create',
    grant: 'role:grant',
    delete: 'role:delete',
    addMember: 'role:add-member',
  },
  factory: {
    list: 'factory:list',
    create: 'factory:create',
    update: 'factory:update',
    changeStatus: 'factory:change-status',
    resumeCooperation: 'factory:resume-cooperation',
  },
  channel: {
    list: 'employee-channel:list',
    create: 'employee-channel:create',
    update: 'employee-channel:update',
    delete: 'employee-channel:delete',
  },
  resident: {
    list: 'resident:list',
    create: 'resident:create',
    update: 'resident:update',
    delete: 'resident:delete',
  },
  personnel: {
    list: 'channel-user:list',
    create: 'channel-user:create',
    import: 'channel-user:import',
    // 后端公共导入入口已定义的收款卡导入权限。
    importPayment: 'channel-user:import-payment',
    policy: 'channel-user:policy',
    export: 'channel-user:export',
    detail: 'channel-user:detail',
    update: 'channel-user:update',
    changeStatus: 'channel-user:change-status',
    addAdvance: 'channel-user:add-advance',
    // 查看人员维度垫付记录页签。
    advancePage: 'channel-user:advance-page',
    // 查看人员历史工时页签。
    workHours: 'channel-user:work-hours',
    statusRecord: 'channel-user:status-record',
  },
  advance: {
    list: 'employee-advance:list',
    create: 'employee-advance:create',
    import: 'employee-advance:import',
    export: 'employee-advance:export',
  },
  factoryBill: {
    list: 'factory-bill:list',
    /* 厂家账单后端当前用 import 编码承接“新增账单”入口，这里按真实权限树直接复用。*/
    create: 'factory-bill:import',
  },
  channelBill: {
    list: 'employee-channel-bill:list',
    create: 'employee-channel-bill:create',
    update: 'employee-channel-bill:update',
    delete: 'employee-channel-bill:delete',
    confirm: 'employee-channel-bill:confirm',
    settle: 'employee-channel-bill:settle',
  },
  onboardCheck: {
    list: 'channel-reconciliation:list',
    export: 'channel-reconciliation:export',
  },
  salary: {
    list: 'employee-salary:list',
    detail: 'employee-salary:detail',
    export: 'employee-salary:export',
    importWage: 'employee-salary:import-wage',
    importPayout: 'employee-salary:import-payout',
    exportLedger: 'employee-salary:export-ledger',
    exportDetail: 'employee-salary:export-detail',
  },
  importRecord: {
    list: 'import-record:list',
    download: 'import-record:download',
  },
  exportRecord: {
    list: 'export-record:list',
    download: 'export-record:download',
  },
} as const;
