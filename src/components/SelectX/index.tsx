import { Select, type SelectProps } from 'antd';
import type { BaseOptionType, DefaultOptionType } from 'antd/es/select';
import classNames from 'classnames';

export type SelectXProps<
  ValueType = unknown,
  OptionType extends BaseOptionType | DefaultOptionType = DefaultOptionType,
> = SelectProps<ValueType, OptionType>;

export function SelectX<
  ValueType = unknown,
  OptionType extends BaseOptionType | DefaultOptionType = DefaultOptionType,
>({
  className,
  menuItemSelectedIcon,
  popupClassName,
  ...props
}: SelectXProps<ValueType, OptionType>) {
  return (
    <Select<ValueType, OptionType>
      {...props}
      className={classNames('zxd-select', className)}
      popupClassName={classNames('zxd-select-dropdown', popupClassName)}
      menuItemSelectedIcon={menuItemSelectedIcon ?? <span aria-hidden className="zxd-select-option-check" />}
    />
  );
}
