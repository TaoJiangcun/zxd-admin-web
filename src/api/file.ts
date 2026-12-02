import { request } from './request';

export type FileStorageMode = 'LOCAL' | 'TOS' | 'LOCAL_AND_TOS';

export interface UploadFileParams {
  // 待上传的原始文件。
  file: File;
  // 存储模式；当前联调要求默认走 TOS，页面预览由前端先使用本地缩略图兜底。
  storageMode?: FileStorageMode;
}

export interface UploadFileResponse {
  // 存储模式。
  storageMode: FileStorageMode;
  // 原始文件名。
  originalFilename: string;
  // 服务端落库后的文件名。
  storedFilename: string;
  // 相对存储路径；TOS 场景下后端当前会返回 null。
  relativePath: string | null;
  // 文件访问地址；当前用于前端回显和业务表单提交。
  fileUrl: string;
  // 文件大小，单位字节。
  size: number;
  // 文件内容类型。
  contentType: string;
  // TOS 异步上传任务 ID。
  tosTaskId: string | null;
  // TOS 上传状态编码。
  tosUploadStatus: number | null;
  // TOS 上传状态名称。
  tosUploadStatusName: string;
  // TOS 对象 Key。
  tosObjectKey: string | null;
  // TOS 文件访问地址。
  tosFileUrl: string | null;
}

export function uploadFile(params: UploadFileParams) {
  const formData = new FormData();
  const resolvedStorageMode = params.storageMode ?? 'TOS';

  // 统一上传接口要求 multipart/form-data，这里固定按接口文档把文件和存储模式塞进 FormData。
  formData.append('file', params.file);
  formData.append('storageMode', resolvedStorageMode);

  return request.post<FormData, UploadFileResponse>('/files/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}
