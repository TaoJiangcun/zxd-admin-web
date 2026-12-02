export type ChannelCooperationMode = '长线' | '短线';

export interface ChannelListItem {
  // 渠道 ID
  id: string;
  // 渠道名称
  name: string;
  // 负责人姓名
  ownerName: string;
  // 联系方式
  contactPhone: string;
  // 营业执照图片地址
  businessLicenseUrl: string;
  // 合作方式列表；当前支持同时存在长线和短线
  cooperationModes: ChannelCooperationMode[];
  // 渠道成员姓名拼接文案
  memberNames: string;
  // 结算账户名称
  settlementAccountName: string;
  // 结算账号
  accountNo: string;
  // 开户行名称
  bankName: string;
  // 创建人名称
  createdBy: string;
  // 创建时间
  createdAt: string;
}

export interface ChannelDetailMember {
  // 渠道成员账号 ID
  id: string;
  // 渠道成员姓名
  name: string;
}

export interface ChannelDetailItem extends ChannelListItem {
  // 渠道成员账号 ID 集合
  memberIds: string[];
  // 渠道详情返回的成员原始列表，用于编辑时回显已不在可选范围内的历史成员
  members: ChannelDetailMember[];
}

export interface ChannelUpsertParams {
  // 渠道名称
  name: string;
  // 负责人姓名
  ownerName: string;
  // 联系方式
  contactPhone: string;
  // 营业执照图片地址
  businessLicenseUrl: string;
  // 合作方式列表；当前支持同时选择长线和短线
  cooperationModes: ChannelCooperationMode[];
  // 渠道成员账号 ID 集合
  memberIds: string[];
  // 结算账户名称
  settlementAccountName?: string;
  // 结算账号
  accountNo?: string;
  // 开户行名称
  bankName?: string;
}
