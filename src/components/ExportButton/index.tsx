import { DownloadOutlined } from '@ant-design/icons';
import { message } from 'antd';
import { DefaultButton } from '@/components/PrimaryButton';

// 通用导出按钮使用默认白底和黑字，下载图标继承文字颜色。
export function ExportButton({ onExport }: { onExport?: () => Promise<void> | void }) {
  return (
    <DefaultButton
      className="!text-black"
      icon={<DownloadOutlined />}
      onClick={async () => {
        await onExport?.();
        message.success('导出任务已提交，可前往导出记录查看');
      }}
    >
      导出
    </DefaultButton>
  );
}
