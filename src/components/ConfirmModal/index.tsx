import { Modal, type ModalProps } from 'antd';
import classNames from 'classnames';
import type { ReactNode } from 'react';
import { DefaultButton, PrimaryButton } from '@/components/PrimaryButton';
import Icons from '@/icons/Icons';

export interface ConfirmModalProps extends Omit<ModalProps, 'children' | 'footer' | 'title' | 'onOk'> {
  children?: ReactNode;
  header: ReactNode;
  cancelText?: ReactNode;
  confirmLoading?: boolean;
  confirmText?: ReactNode;
  icon?: ReactNode;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmModal({
  children,
  header,
  cancelText = '取消',
  confirmLoading = false,
  confirmText = '确定',
  icon = Icons.confirmWarning,
  className,
  onCancel,
  onConfirm,
  width = 400,
  ...props
}: ConfirmModalProps) {
  return (
    <Modal
      {...props}
      centered
      width={width}
      title={null}
      footer={null}
      maskClosable={false}
      styles={{ mask: { backgroundColor: 'rgba(0,0,0,0.5)' }, ...props.styles }}
      className={classNames('zxd-confirm-modal', className)}
      onCancel={onCancel}
    >
      <div className="flex items-start gap-2">
        <span aria-hidden className="flex h-[22px] w-[22px] shrink-0 items-center justify-center">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="pr-6 text-base font-normal leading-6 text-[#181e29]">{header}</div>
          {children ? (
            <div className="mt-2 text-sm font-normal leading-[22px] text-[rgba(0,0,0,0.6)]">{children}</div>
          ) : null}
          <div className={classNames('flex justify-end gap-3', children ? 'mt-5' : 'mt-8')}>
            <DefaultButton className="!h-8 !w-[60px] !p-0" onClick={onCancel}>
              {cancelText}
            </DefaultButton>
            <PrimaryButton className="!h-8 !w-[60px] !p-0" loading={confirmLoading} onClick={onConfirm}>
              {confirmText}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </Modal>
  );
}
