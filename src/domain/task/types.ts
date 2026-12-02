export type ImportRecordStatus = '待导入' | '导入中' | '导入完成' | '导入失败';

export type ExportRecordStatus = '待导出' | '导出中' | '导出完成' | '导出失败';

export interface ImportRecordListItem {
  // 导入记录 ID。
  id: string;
  // 导入文件名称。
  fileName: string;
  // 导入状态名称。
  status: ImportRecordStatus;
  // 导入总条数。
  totalCount: number;
  // 导入成功条数。
  successCount: number;
  // 导入失败条数。
  failureCount: number;
  // 导入人名称。
  operatorName: string;
  // 导入时间。
  importedAt: string;
  // 失败明细完整下载地址；后端未生成时为空。
  failureFileUrl?: string;
  // 失败明细是否已生成可下载文件。
  failureFileAvailable?: boolean;
}

export interface ExportRecordListItem {
  // 导出记录 ID。
  id: string;
  // 导出时间。
  exportedAt: string;
  // 导出内容名称。
  exportContent: string;
  // 导出文件名。
  fileName: string;
  // 导出状态名称。
  status: ExportRecordStatus;
  // 导出人名称。
  operatorName: string;
  // 导出文件完整下载地址；后端未生成可下载文件时为空。
  fileUrl?: string;
  // 是否允许下载导出文件。
  downloadAvailable?: boolean;
}
