import { UploadOutlined } from '@ant-design/icons';
import { Upload, type UploadProps } from 'antd';
import type { FileStorageMode } from '@/api/file';
import { DefaultButton } from '@/components/PrimaryButton';
import { createUploadCustomRequest } from '@/utils/upload';

interface FileUploadProps extends UploadProps {
  useServerUpload?: boolean;
  storageMode?: FileStorageMode;
}

export function FileUpload({ beforeUpload, customRequest, useServerUpload = false, storageMode, ...props }: FileUploadProps) {
  const uploadRequest = useServerUpload ? createUploadCustomRequest({ storageMode }) : undefined;

  return (
    <Upload
      {...props}
      // 统一上传接口按需开启，默认继续保留本地文件模式，避免影响尚未联调的导入和附件页面。
      beforeUpload={beforeUpload ?? (useServerUpload ? undefined : () => false)}
      customRequest={customRequest ?? uploadRequest}
      maxCount={1}
    >
      <DefaultButton icon={<UploadOutlined />}>选择文件</DefaultButton>
    </Upload>
  );
}
