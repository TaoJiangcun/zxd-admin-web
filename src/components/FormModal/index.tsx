import { Modal, type ModalProps } from 'antd';
import classNames from 'classnames';
import type { ReactNode } from 'react';
import { DefaultButton, PrimaryButton } from '@/components/PrimaryButton';

export interface FormModalProps extends Omit<ModalProps, 'children' | 'footer' | 'onOk'> {
  children: ReactNode;
  cancelText?: string;
  confirmDisabled?: boolean;
  confirmLoading?: boolean;
  okText?: string;
  onConfirm: () => void;
}

export function FormModal({
  children,
  cancelText = '取消',
  confirmDisabled = false,
  confirmLoading = false,
  okText = '确定',
  className,
  onCancel,
  onConfirm,
  width = 440,
  ...props
}: FormModalProps) {
  return (
    <Modal
      {...props}
      centered
      width={width}
      maskClosable={false}
      styles={{ mask: { backgroundColor: 'rgba(0,0,0,0.5)' }, ...props.styles }}
      className={classNames('zxd-form-modal', className)}
      onCancel={onCancel}
      footer={
        <div className="zxd-form-modal-footer">
          <DefaultButton onClick={onCancel}>{cancelText}</DefaultButton>
          <PrimaryButton disabled={confirmDisabled} loading={confirmLoading} onClick={onConfirm}>
            {okText}
          </PrimaryButton>
        </div>
      }
    >
      {children}
    </Modal>
  );
}
