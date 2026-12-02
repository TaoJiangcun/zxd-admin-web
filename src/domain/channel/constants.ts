export interface ChannelMemberOption {
  // 下拉中展示的账号所属人姓名。
  label: string;
  // 渠道成员账号 ID。
  value: string;
  // 登录账号，用于补充搜索匹配。
  account: string;
}

export const channelMemberOptions: ChannelMemberOption[] = [
  { label: '张三', value: 'zhangsan', account: 'zhangsan001' },
  { label: '李四', value: 'lisi', account: 'lisi001' },
  { label: '王五', value: 'wangwu', account: 'wangwu001' },
  { label: '王五', value: 'wangwu2', account: 'wangwu002' },
  { label: '王五', value: 'wangwu3', account: 'wangwu003' },
  { label: '王五', value: 'wangwu4', account: 'wangwu004' },
];

export const channelMemberLabelMap = new Map<string, string>(
  channelMemberOptions.map((option) => [option.value, option.label] as const),
);
