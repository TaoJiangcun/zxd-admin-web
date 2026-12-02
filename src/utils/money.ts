export function normalizeMoneyInput(value?: string) {
  // 金额输入统一只保留数字和一个小数点，并将小数位截断到两位，保证录入阶段就符合金额规则。
  const rawValue = (value ?? '').replace(/[^\d.]/g, '');

  if (!rawValue) {
    return '';
  }

  const [integerPart = '', ...decimalParts] = rawValue.split('.');
  const normalizedIntegerPart = integerPart.replace(/^0+(?=\d)/, '0');
  const hasDecimalPoint = rawValue.includes('.');
  const normalizedDecimalPart = decimalParts.join('').slice(0, 2);

  if (!hasDecimalPoint) {
    return normalizedIntegerPart;
  }

  if (!normalizedDecimalPart && rawValue.endsWith('.')) {
    return `${normalizedIntegerPart}.`;
  }

  return `${normalizedIntegerPart}.${normalizedDecimalPart}`;
}
