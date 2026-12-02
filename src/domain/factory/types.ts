export type FactoryStatus = '合作中' | '暂停合作';

export interface FactoryListItem {
  // 工厂 ID
  id: string;
  // 工厂名称
  name: string;
  // 工厂所在地中文路径
  address: string;
  // 级联回显值；当前直接保存后端返回的行政区划编码路径，方便编辑时原样回填
  location: string[];
  // 工厂状态名称
  status: FactoryStatus;
  // 创建人名称
  createdBy: string;
  // 创建时间
  createdAt: string;
}

// 需求文档里的合作中状态
export const FACTORY_ACTIVE_STATUS: FactoryStatus = '合作中';

// 需求文档里的暂停合作状态
export const FACTORY_PAUSED_STATUS: FactoryStatus = '暂停合作';
