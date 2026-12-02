export const validators = {
  phone: /^1\d{10}$/,
  // 联系方式/联系电话统一只允许输入数字，长度上限由各输入框 maxLength 兜底控制。
  contactPhone: /^\d+$/,
  idCard: /^\d{17}[\dXx]$/,
  chineseName: /^[\u4e00-\u9fa5]{1,5}$/,
  money: /^\d+(\.\d{1,2})?$/,
};

export function createChineseTextRule(message = '请输入中文') {
  return {
    validator: async (_: unknown, value?: string) => {
      if (value?.trim() && !/^[\u4e00-\u9fa5]+$/.test(value.trim())) {
        throw new Error(message);
      }
    },
  };
}

export function createContactPhoneRule(message = '请输入正确的联系电话') {
  return {
    validator: async (_: unknown, value?: string) => {
      if (value?.trim() && !validators.contactPhone.test(value.trim())) {
        throw new Error(message);
      }
    },
  };
}

export function normalizeContactPhoneInput(value?: string) {
  // 联系方式/联系电话字段统一只保留数字，确保新增企业、渠道、驻场、人员等入口输入规则一致。
  return value?.replace(/\D/g, '') ?? '';
}

export function normalizePasswordInput(value?: string) {
  // 密码字段统一禁止输入中文字符，其它符号、数字和英文字母仍允许由后端密码策略最终校验。
  return value?.replace(/[\u4e00-\u9fa5]/g, '') ?? '';
}

export function createPasswordNoChineseRule(message = '密码不能输入中文') {
  return {
    validator: async (_: unknown, value?: string) => {
      if (value && /[\u4e00-\u9fa5]/.test(value)) {
        throw new Error(message);
      }
    },
  };
}
