import { request } from './request';
import type { FactoryListItem, FactoryStatus } from '@/domain/factory/types';
import type { PageParams, PageResult } from '@/types/api';

export interface FactoryListQueryParams extends Partial<PageParams> {
  // 接口文档里的页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
  // 每页数量。
  pageSize?: number;
  // 创建开始日期。
  startDate?: string;
  // 创建结束日期。
  endDate?: string;
}

export interface FactoryPageResponse {
  // 工厂 ID。
  id: string;
  // 工厂名称。
  factoryName: string;
  // 工厂状态编码。
  factoryStatus: number;
  // 工厂状态名称。
  factoryStatusName: FactoryStatus;
  // 工厂所在地编码路径；前端新增选择到省市区三级。
  factoryLocationCode: string[] | string;
  // 工厂所在地中文路径。
  factoryLocation: string;
  // 创建人名称。
  createUserName: string;
  // 创建时间。
  createTime: string;
}

export interface CreateFactoryParams {
  // 工厂名称。
  factoryName: string;
  // 工厂所在地末级行政区划编码。
  factoryLocationCode: string;
}

export interface UpdateFactoryParams {
  // 工厂名称。
  factoryName: string;
  // 工厂所在地末级行政区划编码。
  factoryLocationCode: string;
}

export interface FactoryOptionItem {
  // 工厂 ID。
  id: string;
  // 工厂名称。
  factoryName: string;
}

export interface FactoryOptionsQueryParams {
  // 是否返回全部工厂；未传时沿用默认的合作中工厂下拉。
  isAll?: boolean;
}

interface FactoryListPageResult {
  // 当前页记录。
  records: FactoryPageResponse[];
  // 总条数。
  total: number;
  // 每页大小。
  size: number;
  // 当前页码。
  current: number;
  // 总页数。
  pages: number;
}

function normalizeFactoryLocationCode(locationCode: FactoryPageResponse['factoryLocationCode']) {
  // 兼容后端已返回的编码数组，以及文档里残留的字符串定义，统一整理成级联组件可直接回显的数组。
  return Array.isArray(locationCode) ? locationCode : locationCode ? [locationCode] : [];
}

function mapFactoryPageItem(item: FactoryPageResponse): FactoryListItem {
  // 工厂列表接口返回的是展示字段，这里统一映射成页面已有的领域结构，避免页面散落接口字段命名。
  return {
    id: item.id,
    name: item.factoryName,
    address: item.factoryLocation,
    location: normalizeFactoryLocationCode(item.factoryLocationCode),
    status: item.factoryStatusName,
    createdBy: item.createUserName,
    createdAt: item.createTime,
  };
}

function mapFactoryOptionItem(item: FactoryOptionItem): FactoryOptionItem {
  // 工厂下拉接口已经返回页面可直接使用的字段，这里保留映射层方便后续统一调整。
  return {
    id: item.id,
    factoryName: item.factoryName,
  };
}

export function createFactory(data: CreateFactoryParams) {
  // 新增工厂按接口文档只接收名称和末级区域编码，页面层负责把级联选择结果整理成这两个字段。
  return request.post<CreateFactoryParams, string | null>('/api/factory', data);
}

export function updateFactory(id: string, data: UpdateFactoryParams) {
  // 编辑工厂和新增工厂使用同一组字段，但请求方法是 PUT，工厂 ID 放在路径参数里。
  return request.put<UpdateFactoryParams, string | null>(`/api/factory/${id}`, data);
}

export function toggleFactoryStatus(id: string) {
  // 切换合作状态接口没有额外请求体，具体切换目标状态由后端根据当前状态判定。
  return request.patch<unknown, string | null>(`/api/factory/${id}/status`);
}

export function getFactoryOptions(params: FactoryOptionsQueryParams = {}) {
  // 工厂下拉默认仍取合作中工厂；只有显式传入 isAll 时，才按用户确认过的 query 参数扩展为全部工厂。
  return request
    .get<unknown, FactoryOptionItem[]>('/api/factory/options', {
      params: {
        isAll: params.isAll,
      },
    })
    .then((result) => result.map(mapFactoryOptionItem));
}

export function getFactoryList(params: FactoryListQueryParams) {
  // 工厂分页保留接口文档中的 /api 路径，并继续复用项目的基础服务前缀。
  return request
    .post<unknown, FactoryListPageResult>('/api/factory/page', {
      pageIndex: params.pageIndex ?? params.pageNo,
      pageSize: params.pageSize,
      startDate: params.startDate,
      endDate: params.endDate,
    })
    .then((result): PageResult<FactoryListItem> => ({
      list: result.records.map(mapFactoryPageItem),
      total: result.total,
    }));
}
