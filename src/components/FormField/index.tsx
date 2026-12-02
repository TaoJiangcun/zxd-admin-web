import {
  Cascader,
  Form,
  Input,
  Radio,
  type FormItemProps,
  type InputProps,
  type RadioGroupProps,
  type SelectProps,
} from 'antd';
import type { BaseOptionType, DefaultOptionType } from 'antd/es/select';
import classNames from 'classnames';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { SelectX } from '@/components/SelectX';

type FormFieldStyle = CSSProperties & {
  '--zxd-form-label-content-width'?: string;
};

export interface FormFieldProps extends Omit<FormItemProps, 'label' | 'required' | 'children' | 'extra'> {
  label: ReactNode;
  required?: boolean;
  children: ReactNode;
  controlWidth?: number;
  description?: ReactNode;
  labelWidth?: number;
}

export function FormField({
  label,
  required = false,
  children,
  rules,
  className,
  controlWidth = 300,
  description,
  labelWidth = 94,
  style,
  ...props
}: FormFieldProps) {
  const fieldStyle: FormFieldStyle = {
    ...style,
    '--zxd-form-label-content-width': `${labelWidth - 12}px`,
  };

  const { validateTrigger = 'onBlur' } = props;

  return (
    <Form.Item
      {...props}
      validateTrigger={validateTrigger}
      className={classNames('zxd-form-field', className)}
      extra={description}
      style={fieldStyle}
      label={
        <span className="zxd-form-field-label">
          <span aria-hidden className={required ? 'zxd-form-field-required' : 'zxd-form-field-required-placeholder'}>
            *
          </span>
          <span>{label}</span>
        </span>
      }
      labelCol={{ flex: `${labelWidth}px` }}
      wrapperCol={{ flex: `${controlWidth}px` }}
      required={false}
      rules={rules}
    >
      {children}
    </Form.Item>
  );
}

type ControlFieldProps = Omit<FormFieldProps, 'children'>;

const DEFAULT_INPUT_MAX_LENGTH = 100;

function normalizeInputMaxLength(maxLength?: number) {
  // 普通输入框统一限制最多 100 个字符；已有更小的业务限制继续保留，避免放宽手机号、身份证号等字段。
  return Math.min(maxLength ?? DEFAULT_INPUT_MAX_LENGTH, DEFAULT_INPUT_MAX_LENGTH);
}

export interface FormInputProps extends ControlFieldProps {
  inputProps?: InputProps;
}

export function FormInput({ inputProps, ...fieldProps }: FormInputProps) {
  const isReadOnly = Boolean(inputProps?.readOnly);
  const isDisabled = Boolean(inputProps?.disabled);

  return (
    <FormField
      {...fieldProps}
      className={classNames(fieldProps.className, {
        'zxd-form-field-readonly': isReadOnly && !isDisabled,
      })}
    >
      <Input
        {...inputProps}
        maxLength={normalizeInputMaxLength(inputProps?.maxLength)}
        className={classNames(inputProps?.className, {
          'zxd-form-input-readonly': isReadOnly && !isDisabled,
        })}
      />
    </FormField>
  );
}

export interface FormTextareaProps extends ControlFieldProps {
  textareaProps?: ComponentProps<typeof Input.TextArea>;
}

function formatReadonlyText(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '--';
  }

  return String(value);
}

export function FormTextarea({ textareaProps, ...fieldProps }: FormTextareaProps) {
  const isReadOnly = Boolean(textareaProps?.readOnly);
  const isDisabled = Boolean(textareaProps?.disabled);

  if (isReadOnly && !isDisabled) {
    const staticValue = textareaProps?.value ?? textareaProps?.defaultValue;

    return (
      <FormField
        {...fieldProps}
        className={classNames(fieldProps.className, 'zxd-form-field-readonly')}
      >
        {fieldProps.name !== undefined ? (
          <Form.Item noStyle shouldUpdate>
            {({ getFieldValue }) => (
              <div className="zxd-form-textarea-readonly">
                {formatReadonlyText(getFieldValue(fieldProps.name))}
              </div>
            )}
          </Form.Item>
        ) : (
          <div className="zxd-form-textarea-readonly">{formatReadonlyText(staticValue)}</div>
        )}
      </FormField>
    );
  }

  return (
    <FormField {...fieldProps}>
      <Input.TextArea {...textareaProps} />
    </FormField>
  );
}

export interface FormPasswordInputProps extends ControlFieldProps {
  inputProps?: ComponentProps<typeof Input.Password>;
}

export function FormPasswordInput({ inputProps, ...fieldProps }: FormPasswordInputProps) {
  return (
    <FormField {...fieldProps}>
      <Input.Password
        {...inputProps}
        maxLength={normalizeInputMaxLength(inputProps?.maxLength)}
      />
    </FormField>
  );
}

export interface FormSelectProps<
  ValueType = unknown,
  OptionType extends BaseOptionType | DefaultOptionType = DefaultOptionType,
> extends ControlFieldProps {
  selectProps?: SelectProps<ValueType, OptionType>;
}

export function FormSelect<
  ValueType = unknown,
  OptionType extends BaseOptionType | DefaultOptionType = DefaultOptionType,
>({ selectProps, ...fieldProps }: FormSelectProps<ValueType, OptionType>) {
  return (
    <FormField {...fieldProps}>
      <SelectX<ValueType, OptionType> {...selectProps} />
    </FormField>
  );
}

export interface FormCascaderProps extends ControlFieldProps {
  cascaderProps?: ComponentProps<typeof Cascader>;
}

export function FormCascader({ cascaderProps, ...fieldProps }: FormCascaderProps) {
  const { className, popupClassName, dropdownClassName, ...restCascaderProps } = cascaderProps ?? {};

  return (
    <FormField {...fieldProps}>
      <Cascader
        {...restCascaderProps}
        className={classNames('zxd-cascader', className)}
        popupClassName={classNames('zxd-cascader-dropdown', popupClassName, dropdownClassName)}
      />
    </FormField>
  );
}

export interface FormRadioGroupProps extends ControlFieldProps {
  radioGroupProps?: RadioGroupProps;
}

export function FormRadioGroup({ radioGroupProps, ...fieldProps }: FormRadioGroupProps) {
  return (
    <FormField {...fieldProps}>
      <Radio.Group {...radioGroupProps} className={classNames('zxd-form-radio-group', radioGroupProps?.className)} />
    </FormField>
  );
}
