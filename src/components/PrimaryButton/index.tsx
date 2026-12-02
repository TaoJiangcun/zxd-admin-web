import { forwardRef } from 'react';
import { Button } from 'antd';
import classNames from 'classnames';
import type { ButtonProps } from 'antd';

type CommonButtonVariant = 'primary' | 'default' | 'custom' | 'link';

export interface CommonButtonProps extends Omit<ButtonProps, 'variant'> {
  variant?: CommonButtonVariant;
}

export const CommonButton = forwardRef<HTMLButtonElement, CommonButtonProps>(function CommonButton(
  { variant = 'default', className, type, ...props },
  ref,
) {
  const buttonType =
    type ?? (variant === 'primary' ? 'primary' : variant === 'link' ? 'link' : 'default');

  return (
    <Button
      {...props}
      ref={ref}
      type={buttonType}
      className={classNames('zxd-button', `zxd-button-${variant}`, className)}
    />
  );
});

export const PrimaryButton = forwardRef<HTMLButtonElement, CommonButtonProps>(function PrimaryButton(
  { variant: _variant, ...props },
  ref,
) {
  return <CommonButton {...props} ref={ref} variant="primary" />;
});

export const DefaultButton = forwardRef<HTMLButtonElement, CommonButtonProps>(function DefaultButton(
  { variant: _variant, ...props },
  ref,
) {
  return <CommonButton {...props} ref={ref} variant="default" />;
});

export const CustomButton = forwardRef<HTMLButtonElement, CommonButtonProps>(function CustomButton(
  { variant: _variant, ...props },
  ref,
) {
  return <CommonButton {...props} ref={ref} variant="custom" />;
});

export const LinkButton = forwardRef<HTMLButtonElement, CommonButtonProps>(function LinkButton(
  { variant: _variant, ...props },
  ref,
) {
  return <CommonButton {...props} ref={ref} variant="link" />;
});
