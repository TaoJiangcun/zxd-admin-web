import { request } from './request';

export interface AreaTreeQueryParams {
  // 顶层行政区划编码；为空时从省级开始查询
  code?: string;
}

export interface AreaTreeNodeResponse {
  // 行政区划主键
  id: string;
  // 行政区划编码
  code: string;
  // 行政区划名称
  name: string;
  // 行政区划层级
  level: number;
  // 下级行政区划列表
  children: AreaTreeNodeResponse[];
}

export interface AreaCascaderOption {
  // Cascader 选中值；直接使用行政区划编码，方便和后端返回的编码路径互相回显
  value: string;
  // Cascader 展示文案
  label: string;
  // 行政区划编码，后续对接新增/编辑工厂接口时可直接复用
  code: string;
  // 行政区划层级
  level: number;
  // 下级节点
  children?: AreaCascaderOption[];
}

function mapAreaTreeNode(node: AreaTreeNodeResponse): AreaCascaderOption {
  // 前端工厂所在地固定选择到区县（第 3 级），即使云端仍返回街道节点也不继续映射。
  const children = node.level < 3
    ? node.children?.filter((child) => child.level <= 3).map(mapAreaTreeNode)
    : undefined;

  return {
    value: node.code,
    label: node.name,
    code: node.code,
    level: node.level,
    ...(children?.length ? { children } : {}),
  };
}

export function getAreaTree(params: AreaTreeQueryParams = {}) {
  // 这里保留接口文档里的 /api 路径，并继续复用项目配置的 VITE_API_BASE_URL 前缀。
  return request.get<unknown, AreaTreeNodeResponse[]>('/api/area/tree', { params }).then((result) => result.map(mapAreaTreeNode));
}
