import { CloseOutlined } from '@ant-design/icons';
import { Drawer, type DrawerProps } from 'antd';
import classNames from 'classnames';
import type { ReactNode } from 'react';
import { DefaultButton, PrimaryButton } from '@/components/PrimaryButton';

export interface FormDrawerProps extends Omit<DrawerProps, 'children' | 'title' | 'footer'> {
  children: ReactNode;
  title?: ReactNode;
  header?: ReactNode;
  headerContent?: ReactNode;
  bodyClassName?: string;
  footer?: ReactNode;
  hideFooter?: boolean;
  cancelText?: string;
  confirmDisabled?: boolean;
  confirmLoading?: boolean;
  okText?: string;
  onCancel?: () => void;
  onConfirm?: () => void;
}

export function FormDrawer({
  children,
  title,
  header,
  headerContent,
  bodyClassName,
  footer,
  hideFooter = false,
  cancelText = '取消',
  confirmDisabled = false,
  confirmLoading = false,
  okText = '确定',
  className,
  onCancel,
  onConfirm,
  width = 682,
  styles,
  ...props
}: FormDrawerProps) {
  return (
    <Drawer
      {...props}
      closable={false}
      maskClosable={false}
      placement="right"
      title={null}
      width={width}
      styles={{
        mask: { backgroundColor: 'rgba(0,0,0,0.5)' },
        body: { padding: 0 },
        ...styles,
      }}
      className={classNames('zxd-form-drawer', className)}
      onClose={onCancel}
    >
      <div className="flex h-full min-h-0 flex-col bg-white">
        {header ? (
          <div className="zxd-form-drawer-header shrink-0">{header}</div>
        ) : (
          <div className="zxd-form-drawer-header shrink-0">
            <div className="px-6 pb-0 pt-6">
              <div className="flex items-center justify-between border-b border-[#eeeeee] pb-[14px]">
                <div className="text-base font-bold leading-6 text-[#141414]">{title}</div>
                <button className="zxd-form-drawer-close" type="button" onClick={onCancel}>
                  <CloseOutlined />
                </button>
              </div>
            </div>
            {headerContent ? <div className="px-8 pb-4">{headerContent}</div> : null}
          </div>
        )}

        <div className={classNames('min-h-0 flex-1 overflow-y-auto p-6', bodyClassName)}>{children}</div>

        {!hideFooter &&
          (footer ?? (
          <div className="zxd-form-drawer-footer flex shrink-0 items-center gap-3 bg-white px-8 py-4">
            <DefaultButton className="!w-fit !px-[30px]" onClick={onCancel}>
              {cancelText}
            </DefaultButton>
            <PrimaryButton
              className="!w-fit !px-[30px]"
              disabled={confirmDisabled}
              loading={confirmLoading}
              onClick={onConfirm}
            >
              {okText}
            </PrimaryButton>
          </div>
          ))}
      </div>
    </Drawer>
  );
}
