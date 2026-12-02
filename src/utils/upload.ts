import type { UploadFile, UploadProps } from 'antd';
import { message } from 'antd';
import { uploadFile, type FileStorageMode, type UploadFileResponse } from '@/api/file';

type CustomRequestOptions = Parameters<NonNullable<UploadProps['customRequest']>>[0];

interface CreateUploadCustomRequestOptions {
  // 指定统一上传接口的存储模式；当前 Excel 等导入文件按需求走 TOS。
  storageMode?: FileStorageMode;
}

export function getUploadResultUrl(result: UploadFileResponse) {
  // 统一上传接口优先使用后端确认过的 fileUrl；如果后端后续只返回相对路径，再顺序回退到其他已知字段。
  return result.fileUrl || result.relativePath || result.tosFileUrl || '';
}

export function getUploadedFileUrl(file?: UploadFile) {
  // 上传文件为选填时允许传空，统一返回空字符串，避免各业务入口自行做 any 兜底。
  if (!file) {
    return '';
  }

  const response = file.response as UploadFileResponse | undefined;

  if (response) {
    // 业务提交时必须优先使用上传接口返回的真实地址，避免把本地 blob 预览地址误当成 fileUrl 传给后端。
    return getUploadResultUrl(response);
  }

  if (typeof file.url === 'string' && file.url) {
    return file.url;
  }

  return '';
}

function getUploadPreviewUrl(file: UploadFile, resultUrl: string) {
  // 列表预览优先复用 antd 已经生成的本地预览地址，减少刚上传完成时远端地址尚未可访问导致的破图。
  if (typeof file.preview === 'string' && file.preview) {
    return file.preview;
  }

  if (typeof file.thumbUrl === 'string' && file.thumbUrl) {
    return file.thumbUrl;
  }

  if (file.originFileObj) {
    // 某些场景下 antd 不会自动产出缩略图，这里基于本地文件补一个临时预览地址。
    return URL.createObjectURL(file.originFileObj as File);
  }

  return resultUrl;
}

function isImageUploadFile(file: UploadFile) {
  const fileType = file.type || (file.originFileObj as File | undefined)?.type || '';
  const fileName = file.name || file.url || '';

  // 只有图片类文件才补缩略图字段，避免 PDF/Word 合同被 antd picture 列表当成图片加载后显示裂图。
  return fileType.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(fileName);
}

export function patchUploadedFile(file: UploadFile): UploadFile {
  const response = file.response as UploadFileResponse | undefined;

  if (!response) {
    return file;
  }

  const nextUrl = getUploadResultUrl(response);

  if (!nextUrl) {
    return file;
  }

  const previewUrl = getUploadPreviewUrl(file, nextUrl);
  const shouldKeepLocalPreview = response.storageMode === 'TOS' && Boolean(previewUrl) && previewUrl !== nextUrl;

  if (!isImageUploadFile(file)) {
    // 非图片文件只保留真实提交地址，不写入 thumbUrl/preview，文件列表由业务侧 iconRender 展示通用文件图标。
    return {
      ...file,
      status: 'done',
      url: nextUrl,
      thumbUrl: undefined,
      preview: undefined,
    };
  }

  // TOS 刚上传完成时远端地址可能还未立即可访问，显示层先保留本地预览；真实提交地址仍然留在 response 中供业务读取。
  return {
    ...file,
    status: 'done',
    url: shouldKeepLocalPreview ? previewUrl : nextUrl,
    thumbUrl: shouldKeepLocalPreview ? previewUrl : nextUrl,
    preview: shouldKeepLocalPreview ? previewUrl : nextUrl,
  };
}

export function patchUploadedFileList(fileList: UploadFile[]) {
  // 统一把上传响应映射回 antd fileList，避免每个页面都重复处理上传结果。
  return fileList.map(patchUploadedFile);
}

export function createUploadCustomRequest(
  options: CreateUploadCustomRequestOptions = {},
): NonNullable<UploadProps['customRequest']> {
  return async (requestOptions: CustomRequestOptions) => {
    const rawFile = requestOptions.file;

    if (!(rawFile instanceof File)) {
      message.error('上传文件格式不正确');
      requestOptions.onError?.(new Error('上传文件格式不正确'));
      return;
    }

    try {
      requestOptions.onProgress?.({ percent: 0 });

      const result = await uploadFile({
        file: rawFile,
        storageMode: options.storageMode,
      });

      requestOptions.onProgress?.({ percent: 100 });
      requestOptions.onSuccess?.(result, rawFile);
    } catch (error) {
      requestOptions.onError?.(error as Error);
    }
  };
}
