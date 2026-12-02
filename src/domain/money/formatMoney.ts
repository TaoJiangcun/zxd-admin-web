export function centsToYuan(value?: number) {
  return ((value ?? 0) / 100).toFixed(2);
}

export function yuanToCents(value: string | number) {
  return Math.round(Number(value) * 100);
}
