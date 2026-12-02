// 统一收口项目内固定模板下载地址，后续模板目录或文件名调整时只需要修改这里。
export const TEMPLATE_FILE_URLS = {
  // 收款卡导入模板使用用户确认的独立模板，不与普通人员导入混用。
  personnelPaymentImport:
    'https://zhixiaoduo-bucket.tos-cn-beijing.volces.com/upload/20261113/d34d3317178c4945b7a22af0df824e44_%E6%94%B6%E6%AC%BE%E5%8D%A1%E5%AF%BC%E5%85%A5%E6%A8%A1%E6%9D%BF.xlsx',
  // 人员导入模板使用 20261028 确认的文件，与小程序端保持一致。
  personnelImport:
    'https://zhixiaoduo-bucket.tos-cn-beijing.volces.com/upload/20261028/18bce915d1344e96a8a19fd6931d6885_5765e30c2c9b4c478642bc83dfd09d25_%E4%BA%BA%E5%91%98%E4%BF%A1%E6%81%AF(1).xlsx',
  // 垫付资金导入模板。
  advanceImport:
    'https://zhixiaoduo-bucket.tos-cn-beijing.volces.com/upload/template/advance/%E5%9E%AB%E4%BB%98%E8%B5%84%E9%87%91.xlsx',
  // 厂家账单模板。
  factoryBill:
    'https://zhixiaoduo-bucket.tos-cn-beijing.volces.com/upload/20260909/d0429788f480400796b1b3a39649a6f7_%E5%8E%82%E5%AE%B6%E8%B4%A6%E5%8D%95.xlsx',
  // 实发工资导入模板。
  salaryPayout:
    'https://zhixiaoduo-bucket.tos-cn-beijing.volces.com/upload/20260909/f4e32d2b2a404c389243bcbf5d2b5681_%E5%AE%9E%E5%8F%91%E5%B7%A5%E8%B5%84.xlsx',
} as const;
