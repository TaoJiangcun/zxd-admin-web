import { request } from './request';
import type { ExportRecordListItem, ImportRecordListItem } from '@/domain/task/types';
import type { PageParams, PageResult } from '@/types/api';

export interface ImportRecordQueryParams extends Partial<PageParams> {
  pageIndex?: number | undefined;
  // 创建开始日期，格式按接口文档传 yyyy-MM-dd。
  startDate?: string;
  // 创建结束日期，格式按接口文档传 yyyy-MM-dd。
  endDate?: string;
  // 文件名模糊查询。
  fileName?: string;
  // 导入类型。
  importType?: string;
  // 导入状态编码：0待导入，1导入中，2导入完成，3导入失败。
  status?: number;
}

export interface ExportRecordQueryParams extends Partial<PageParams> {
  // 接口文档里的页码字段，和 pageNo 二选一传入即可。
  pageIndex?: number;
  // 创建开始日期，格式按接口文档传 yyyy-MM-dd。
  startDate?: string;
  // 创建结束日期，格式按接口文档传 yyyy-MM-dd。
  endDate?: string;
  // 文件名模糊查询。
  fileName?: string;
  // 导出类型。
  exportType?: string;
  // 导出状态编码：0待导出，1导出中，2导出完成，3导出失败。
  status?: number;
}

interface ImportRecordPageItem {
  // 导入记录 ID。
  id: string | number;
  // 导入文件名。
  importFileName: string;
  // 导入类型编码。
  importType: string;
  // 导入类型名称。
  importTypeName: string;
  // 导入状态编码。
  status: number;
  // 导入状态名称。
  statusName: ImportRecordListItem['status'];
  // 总条数。
  totalCount: number;
  // 成功条数。
  successCount: number;
  // 失败条数。
  failureCount: number;
  // 导入时间。
  importTime: string;
  // 任务消息。
  taskMessage?: string;
  // 失败明细是否可下载。
  failureFileAvailable?: boolean;
  // 失败明细完整下载地址。
  failureFileUrl?: string;
  // 导入人名称。
  importerName?: string;
}

interface ImportRecordPageResult {
  // 当前页记录。
  list: ImportRecordPageItem[];
  // 总条数。
  total: number;
}

interface ExportRecordPageItem {
  // 导出记录 ID。
  id: string | number;
  // 导出时间。
  exportTime: string;
  // 导出内容名称。
  exportContent: string;
  // 导出文件名。
  fileName: string;
  // 导出文件完整下载地址。
  fileUrl?: string | null;
  // 导出状态编码。
  status: number;
  // 导出状态名称。
  statusName: ExportRecordListItem['status'];
  // 导出人名称。
  exporterName?: string | null;
  // 本次成功导出的数据条数。
  exportedCount?: number;
  // 后端任务消息。
  taskMessage?: string | null;
  // 是否允许下载导出文件。
  downloadAvailable?: boolean;
}

interface ExportRecordPageResult {
  // 当前页记录。
  list: ExportRecordPageItem[];
  // 总条数。
  total: number;
}

function mapImportRecordItem(item: ImportRecordPageItem): ImportRecordListItem {
  // 导入记录页继续复用页面已有领域字段，接口返回字段差异在 API 层统一收口。
  return {
    id: String(item.id),
    fileName: item.importFileName,
    status: item.statusName,
    totalCount: item.totalCount,
    successCount: item.successCount,
    failureCount: item.failureCount,
    operatorName: item.importerName ?? '',
    importedAt: item.importTime,
    failureFileUrl: item.failureFileUrl || undefined,
    failureFileAvailable: item.failureFileAvailable,
  };
}

function mapExportRecordItem(item: ExportRecordPageItem): ExportRecordListItem {
  // 导出记录页继续复用页面已有领域字段，接口返回字段差异在 API 层统一收口。
  return {
    id: String(item.id),
    exportedAt: item.exportTime,
    exportContent: item.exportContent,
    fileName: item.fileName,
    status: item.statusName,
    operatorName: item.exporterName ?? '',
    fileUrl: item.fileUrl || undefined,
    downloadAvailable: item.downloadAvailable,
  };
}

export function getImportRecordList(params: ImportRecordQueryParams) {
  // 导入记录列表改为对接新版 /import-records，并在这里完成分页参数与返回字段映射。
  return request
    .get<unknown, ImportRecordPageResult>('/import-records', {
      params: {
        pageIndex: params.pageNo ?? params.pageIndex,
        pageSize: params.pageSize,
        startDate: params.startDate,
        endDate: params.endDate,
        fileName: params.fileName,
        importType: params.importType,
        status: params.status,
      },
    })
    .then((result): PageResult<ImportRecordListItem> => ({
      list: (result.list ?? []).map(mapImportRecordItem),
      total: result.total,
    }));
}

export function getExportRecordList(params: ExportRecordQueryParams) {
  // 导出记录列表改为对接新版 /export-records，并在这里完成分页参数与返回字段映射。
  return request
    .get<unknown, ExportRecordPageResult>('/export-records', {
      params: {
        pageIndex: params.pageNo ?? params.pageIndex,
        pageSize: params.pageSize,
        startDate: params.startDate,
        endDate: params.endDate,
        fileName: params.fileName,
        exportType: params.exportType,
        status: params.status,
      },
    })
    .then((result): PageResult<ExportRecordListItem> => ({
      list: (result.list ?? []).map(mapExportRecordItem),
      total: result.total,
    }));
}

export function downloadExportFile(id: string) {
  // 导出文件下载已接入真实接口，不再保留本地 mock 分支，避免构建时继续编译废弃 mock 数据。
  return request.get<unknown, Blob>(`/tasks/export/${id}/file`, {
    responseType: 'blob',
  });
}
