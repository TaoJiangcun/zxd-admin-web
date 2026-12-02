import { type ReactNode } from 'react';
import { Upload, type UploadFile, type UploadProps } from 'antd';
import type { UploadChangeParam } from 'antd/es/upload/interface';
import classNames from 'classnames';
import type { FileStorageMode } from '@/api/file';
import { FormField, type FormFieldProps } from '@/components/FormField';
import { createUploadCustomRequest, patchUploadedFileList } from '@/utils/upload';
import { DownloadTemplateIcon, UploadRecordIcon } from './icons';

export interface ImportRecordUploadProps
  extends Omit<
    UploadProps,
    'children' | 'fileList' | 'onChange' | 'beforeUpload' | 'maxCount' | 'showUploadList'
  > {
  className?: string;
  fileList?: UploadFile[];
  // 不需要了
  fileNamePlaceholder?: string;
  templateButtonText?: string;
  uploadButtonText?: string;
  warning?: ReactNode;
  warningClassNames?: string;
  fileListClassNames?: string;
  onDownloadTemplate?: () => void;
  value?: UploadFile[];
  // 允许页面按需覆盖上传前校验；未传时走组件内的默认行为。
  beforeUpload?: UploadProps['beforeUpload'];
  // 导入类上传在需要联调真实接口时显式开启统一上传。
  useServerUpload?: boolean;
  // 当前导入文件按页面需要选择存储模式，厂家账单按需求走 TOS。
  storageMode?: FileStorageMode;
  onChange?: (fileList: UploadFile[]) => void;
}

export function ImportRecordUpload({
  accept = '.xls,.xlsx',
  className,
  disabled = false,
  fileList: controlledFileList,
  fileNamePlaceholder = '#文件名称#.excel',
  templateButtonText = '下载模板',
  uploadButtonText = '上传记录',
  warning,
  onDownloadTemplate,
  onChange,
  warningClassNames,
  fileListClassNames,
  value,
  useServerUpload = false,
  storageMode,
  customRequest,
  beforeUpload,
  ...uploadProps
}: ImportRecordUploadProps) {
  const fileList = value ?? controlledFileList ?? [];
  const hasTemplateButton = Boolean(onDownloadTemplate);
  const uploadButtonDisabled = disabled;
  const templateButtonDisabled = disabled || !hasTemplateButton;
  const uploadRequest = useServerUpload ? createUploadCustomRequest({ storageMode }) : undefined;

  const handleChange = (info: UploadChangeParam<UploadFile>) => {
    const rawFileList = info.fileList.slice(-1);
    const nextFileList = useServerUpload ? patchUploadedFileList(rawFileList) : rawFileList;

    // 统一上传开启后，先把上传响应补齐回 fileList，再交给 Form 保存，页面侧就能直接读取上传状态和 response。
    onChange?.(nextFileList);
  };

  return (
    <div className={classNames('w-[295px] min-w-0', className)}>
      <div className="flex items-center">
        <Upload
          {...uploadProps}
          accept={accept}
          beforeUpload={beforeUpload ?? (useServerUpload ? undefined : (() => false))}
          customRequest={customRequest ?? uploadRequest}
          disabled={uploadButtonDisabled}
          fileList={fileList}
          maxCount={1}
          showUploadList={false}
          onChange={handleChange}
        >
          <button
            type="button"
            className={classNames(
              'flex h-8 min-w-[108px] items-center justify-center gap-1 rounded-[6px] border bg-white px-4 text-sm font-normal leading-[22px] transition-colors',
              hasTemplateButton && 'rounded-tr-none rounded-br-none',
              uploadButtonDisabled
                ? 'cursor-not-allowed border-[#dcdfe6] text-[#b7becd] '
                : 'cursor-pointer  border-[#4a55ff] text-[#4a55ff]',
            )}
          >
            <UploadRecordIcon className="shrink-0" size={16} />
            <span>{uploadButtonText}</span>
          </button>
        </Upload>
        {hasTemplateButton ? (
          <button
            type="button"
            className={classNames(
              'flex h-8 min-w-[126px] items-center justify-center gap-1 rounded-[6px] rounded-tl-none rounded-bl-none border bg-white px-4 text-sm font-normal leading-[22px] transition-colors',
              templateButtonDisabled
                ? 'cursor-not-allowed border-[#edeff4] text-[#b7becd]'
                : 'cursor-pointer border-[#edeff4] text-[#495366] hover:border-[#4a55ff] hover:text-[#4a55ff]',
            )}
            disabled={templateButtonDisabled}
            onClick={onDownloadTemplate}
          >
            <DownloadTemplateIcon className="shrink-0" size={16} />
            <span>{templateButtonText}</span>
          </button>
        ) : null}
      </div>
      {warning ? (
        <div className={classNames('mt-[6px] text-sm font-normal leading-[22px] text-[#F65159]', warningClassNames)}>
          {warning}
        </div>
      ) : null}
      <div className={classNames('mt-[6px] text-sm font-normal leading-[22px] text-[rgba(0,0,0,0.6)]', fileListClassNames)}>
        {fileList[0]?.name}
      </div>
    </div>
  );
}

export interface FormImportRecordFieldProps extends Omit<FormFieldProps, 'children'> {
  uploadProps?: ImportRecordUploadProps;
}

export function FormImportRecordField({ uploadProps, ...fieldProps }: FormImportRecordFieldProps) {
  return (
    <FormField
      {...fieldProps}
      validateTrigger={fieldProps.validateTrigger ?? 'onChange'}
      valuePropName={fieldProps.valuePropName ?? 'value'}
    >
      <ImportRecordUpload {...uploadProps} />
    </FormField>
  );
}
