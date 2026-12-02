import { DatePicker } from 'antd';
import classNames from 'classnames';
import type { ComponentProps } from 'react';

export type DatePickerXProps = ComponentProps<typeof DatePicker>;

export function DatePickerX({ className, popupClassName, ...props }: DatePickerXProps) {
  return <DatePicker {...props} className={classNames('zxd-date-picker', className)} popupClassName={classNames('zxd-date-picker-dropdown', popupClassName)} />;
}
