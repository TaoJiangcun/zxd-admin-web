import {
  CloseCircleFilled,
  CloudUploadOutlined,
  DeleteOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { Image, Upload, message, type UploadFile, type UploadProps } from 'antd';
import type { UploadChangeParam } from 'antd/es/upload/interface';
import classNames from 'classnames';
import type { MouseEvent, ReactNode } from 'react';
import { useState } from 'react';
import type { FileStorageMode } from '@/api/file';
import Icons from '@/icons/Icons';
import { createUploadCustomRequest, getUploadedFileUrl, patchUploadedFileList } from '@/utils/upload';

interface BusinessLicenseUploadProps extends Omit<UploadProps, 'children' | 'onChange' | 'onPreview'> {
  actionText?: ReactNode;
  className?: string;
  alt?: string;
  description?: ReactNode;
  // 合同上传在状态流转抽屉中使用紧凑按钮样式，默认上传区保持原有大卡片样式。
  variant?: 'default' | 'compact';
  // 多文件上传超出业务上限时展示明确提示，合同上传使用“最多上传10个文件”。
  maxCountMessage?: string;
  useServerUpload?: boolean;
  storageMode?: FileStorageMode;
  disablePreview?: boolean;
  onChange?: (info: UploadChangeParam<UploadFile>) => void;
}

async function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function getPreviewImage(file: UploadFile) {
  if (typeof file.preview === 'string') {
    return file.preview;
  }

  if (typeof file.thumbUrl === 'string' && file.thumbUrl) {
    return file.thumbUrl;
  }

  if (typeof file.url === 'string' && file.url) {
    return file.url;
  }

  if (file.originFileObj) {
    const preview = await readFileAsDataUrl(file.originFileObj as File);
    file.preview = preview;
    return preview;
  }

  return '';
}

function isImageUploadFile(file: UploadFile) {
  const fileName = file.name || file.url || '';
  const fileType = file.type || (file.originFileObj as File | undefined)?.type || '';

  return fileType.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(fileName);
}

function getCompactImageSrc(file: UploadFile) {
  const fileUrl = file.thumbUrl || file.url || getUploadedFileUrl(file);

  if (fileUrl) {
    return fileUrl;
  }

  if (typeof file.preview === 'string') {
    return file.preview;
  }

  return '';
}

function ensureLocalImagePreview(file: UploadFile) {
  // 自定义上传卡片不再使用 antd 内置 picture 列表，需要在文件刚选中时主动补本地缩略图。
  if (!isImageUploadFile(file) || file.thumbUrl || file.preview || !file.originFileObj) {
    return file;
  }

  const previewUrl = URL.createObjectURL(file.originFileObj as File);

  return {
    ...file,
    thumbUrl: previewUrl,
    preview: previewUrl,
  };
}

export function BusinessLicenseUpload({
  actionText,
  className,
  fileList,
  beforeUpload,
  accept = 'image/*',
  maxCount = 1,
  multiple = false,
  alt,
  description,
  variant = 'default',
  maxCountMessage,
  useServerUpload = false,
  storageMode,
  disablePreview = false,
  onChange,
  ...props
}: BusinessLicenseUploadProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const uploadRequest = useServerUpload ? createUploadCustomRequest({ storageMode }) : undefined;
  const isCompactVariant = variant === 'compact';
  const currentFileList = fileList ?? [];
  const shouldHideDefaultUploadTrigger = !isCompactVariant && maxCount === 1 && currentFileList.length >= 1;
  const compactImageFiles = currentFileList.filter(isImageUploadFile);
  const compactDocumentFiles = currentFileList.filter((file) => !isImageUploadFile(file));

  const handleBeforeUpload: UploadProps['beforeUpload'] = (file, selectedFiles) => {
    if (maxCount > 1) {
      const fileIndex = selectedFiles.indexOf(file);
      const remainingCount = maxCount - currentFileList.length;

      if (fileIndex >= remainingCount) {
        if (fileIndex === Math.max(remainingCount, 0)) {
          message.warning(maxCountMessage ?? `最多上传${maxCount}个文件`);
        }

        return Upload.LIST_IGNORE;
      }
    }

    const beforeUploadResult = beforeUpload?.(file, selectedFiles);

    if (beforeUploadResult !== undefined) {
      return beforeUploadResult;
    }

    // 开启统一上传时必须显式返回 true 放行 antd 上传流程；否则文件会停留在 uploading，但不会触发 customRequest。
    return useServerUpload ? true : false;
  };

  const handleChange = (info: UploadChangeParam<UploadFile>) => {
    const rawFileList = maxCount === 1 ? info.fileList.slice(-1) : info.fileList.slice(0, maxCount);
    const previewFileList = rawFileList.map(ensureLocalImagePreview);
    const nextFileList = useServerUpload ? patchUploadedFileList(previewFileList) : previewFileList;

    onChange?.({
      ...info,
      file: nextFileList[nextFileList.length - 1] ?? info.file,
      fileList: nextFileList,
    });
  };

  const handleCompactRemove = (targetFiles: UploadFile[]) => (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    const targetUidSet = new Set(targetFiles.map((file) => file.uid));
    const nextFileList = currentFileList.filter((file) => !targetUidSet.has(file.uid));

    // 合同列表采用自定义分组样式，删除时仍通过 antd onChange 回写 Form 的文件列表。
    onChange?.({
      file: targetFiles[0] ?? currentFileList[0],
      fileList: nextFileList,
    } as UploadChangeParam<UploadFile>);
  };

  const handleDefaultRemove = (targetFile: UploadFile) => (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    const nextFileList = currentFileList.filter((file) => file.uid !== targetFile.uid);

    // 通用单附件删除后回写 Form 文件列表，让外层必填校验和提交字段同步恢复为空。
    onChange?.({
      file: targetFile,
      fileList: nextFileList,
    } as UploadChangeParam<UploadFile>);
  };

  const handlePreview = async (file: UploadFile) => {
    const nextPreviewImage = await getPreviewImage(file);

    if (!nextPreviewImage) {
      return;
    }

    setPreviewImage(nextPreviewImage);
    setPreviewOpen(true);
  };

  const uploadProps = {
    ...props,
    accept,
    beforeUpload: handleBeforeUpload,
    customRequest: props.customRequest ?? uploadRequest,
    fileList,
    maxCount,
    multiple: maxCount === 1 ? false : multiple,
    onChange: handleChange,
    onPreview: disablePreview ? undefined : handlePreview,
  };

  return (
    <>
      <Upload.Dragger
        {...uploadProps}
        // 单文件选中后仅隐藏上传区，不能卸载 Upload；否则 rc-upload 会在调用 customRequest 前中止上传。
        className={classNames(
          'zxd-business-license-upload',
          className,
          useServerUpload ? '!h-auto' : '',
          shouldHideDefaultUploadTrigger ? '!hidden' : '',
        )}
        listType="picture"
        showUploadList={false}
      >
        {isCompactVariant ? (
          <div className="flex h-[30px] items-center justify-center gap-2 text-[14px] leading-[22px] text-[#424BE3]">
            <UploadOutlined className="text-[16px] leading-none text-[#424BE3]" />
            <span>{actionText ?? '上传文件'}</span>
          </div>
        ) : (
          <div className="flex !h-[160px] flex-col items-center justify-center">
            <CloudUploadOutlined className="text-[32px] leading-none text-[#A2ABBD]" />
            {description ? <div className="mt-2 text-[14px] leading-[22px] text-[#A2ABBD]">{description}</div> : null}
            <div className={classNames('text-[14px] leading-[22px] text-[#181E29]', description ? 'mt-2' : 'mt-2')}>
              {description ? (
                <span className="text-[#424BE3]">{actionText ?? '点击上传'}</span>
              ) : (
                <div className='flex flex-col'>
                  <span className='text-[rgba(0,0,0,0.6)]'>拖拽图片到这里或 </span>
                  <span className="text-[#424BE3]">{actionText ?? '点击上传'}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </Upload.Dragger>

      {!isCompactVariant && currentFileList.length ? (
        <div className="zxd-business-license-upload-list">
          {currentFileList.map((file) => {
            const imageSrc = getCompactImageSrc(file);

            return (
              <div key={file.uid} className="zxd-business-license-upload-list-card">
                <button
                  aria-disabled={disablePreview || !isImageUploadFile(file)}
                  className="zxd-business-license-upload-file-main"
                  type="button"
                  onClick={() => {
                    if (disablePreview || !isImageUploadFile(file)) {
                      return;
                    }

                    void handlePreview(file);
                  }}
                >
                  {imageSrc ? (
                    <img alt={file.name} className="zxd-business-license-upload-thumb" src={imageSrc} />
                  ) : (
                    <span className="zxd-business-license-upload-file-icon">
                      {props.iconRender?.(file, 'picture')}
                    </span>
                  )}
                  <span className="zxd-business-license-upload-file-name">{file.name}</span>
                </button>
                <div className="zxd-business-license-upload-actions">
                  <Upload {...uploadProps} showUploadList={false}>
                    <button aria-label="编辑文件" className="zxd-business-license-upload-action" type="button">
                      {Icons.uploadCardEditIcon}
                    </button>
                  </Upload>
                  <button
                    aria-label="删除文件"
                    className="zxd-business-license-upload-action"
                    onClick={handleDefaultRemove(file)}
                    type="button"
                  >
                    {Icons.uploadCardDeleteIcon}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {isCompactVariant ? (
        <div className="zxd-contract-upload-list">
          {compactImageFiles.length ? (
            <div className="zxd-contract-upload-list-card">
              <div className="zxd-contract-upload-image-list">
                {compactImageFiles.map((file) => {
                  const imageSrc = getCompactImageSrc(file);

                  return (
                    <div key={file.uid} className="zxd-contract-upload-image-item">
                      {imageSrc ? (
                        <img alt={file.name} src={imageSrc} />
                      ) : (
                        <span className="zxd-contract-upload-file-icon">
                          {props.iconRender?.(file, 'picture')}
                        </span>
                      )}
                      <button
                        aria-label="删除图片"
                        className="zxd-contract-upload-image-remove"
                        onClick={handleCompactRemove([file])}
                        type="button"
                      >
                        <CloseCircleFilled />
                      </button>
                    </div>
                  );
                })}
              </div>
              <button
                aria-label="删除图片文件"
                className="zxd-contract-upload-trash"
                onClick={handleCompactRemove(compactImageFiles)}
                type="button"
              >
                {Icons.uploadCardDeleteIcon}
              </button>
            </div>
          ) : null}

          {compactDocumentFiles.map((file) => (
            <div key={file.uid} className="zxd-contract-upload-list-card">
              <div className="zxd-contract-upload-file-info">
                <span className="zxd-contract-upload-file-icon">
                  {props.iconRender?.(file, 'picture')}
                </span>
                <span className="zxd-contract-upload-file-name">{file.name}</span>
              </div>
              <button
                aria-label="删除文件"
                className="zxd-contract-upload-trash"
                onClick={handleCompactRemove([file])}
                type="button"
              >
                {Icons.uploadCardDeleteIcon}
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <Image
        alt={alt || '营业执照预览'}
        preview={{
          visible: previewOpen,
          onVisibleChange: (visible) => setPreviewOpen(visible),
        }}
        src={previewImage}
        wrapperStyle={{ display: 'none' }}
      />
    </>
  );
}
