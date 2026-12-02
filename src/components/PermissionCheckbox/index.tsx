import { Checkbox } from 'antd';
import type { CheckboxChangeEvent, CheckboxProps } from 'antd/es/checkbox';
import classNames from 'classnames';
import type { ReactNode } from 'react';

interface PermissionCheckboxProps extends Omit<CheckboxProps, 'onChange'> {
  children: ReactNode;
  onChange?: (checked: boolean, event: CheckboxChangeEvent) => void;
}

export function PermissionCheckbox({ children, className, onChange, ...props }: PermissionCheckboxProps) {
  return (
    <Checkbox
      {...props}
      className={classNames('zxd-permission-checkbox', className)}
      onChange={(event) => onChange?.(event.target.checked, event)}
    >
      {children}
    </Checkbox>
  );
}
