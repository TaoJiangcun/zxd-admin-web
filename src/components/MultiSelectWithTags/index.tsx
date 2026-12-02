import { CloseOutlined } from '@ant-design/icons';
import { Select, type SelectProps } from 'antd';
import classNames from 'classnames';
import type { CSSProperties, MouseEvent } from 'react';
import { SelectX } from '../SelectX';

type MultiSelectValue = string | number;
type MultiSelectTagsStyle = CSSProperties & {
  '--zxd-multi-select-tags-width'?: string;
};

export interface MultiSelectWithTagsOption<ValueType extends MultiSelectValue = string> {
  label: string;
  value: ValueType;
}

interface MultiSelectWithTagsProps<
  ValueType extends MultiSelectValue = string,
  OptionType extends MultiSelectWithTagsOption<ValueType> = MultiSelectWithTagsOption<ValueType>,
> extends Omit<SelectProps<ValueType, OptionType>, 'mode' | 'value' | 'onChange' | 'options'> {
  value?: ValueType[];
  onChange?: (value: ValueType[]) => void;
  options: OptionType[];
  selectedOptions?: OptionType[];
  className?: string;
  tagListWidth?: number | string;
}

export function MultiSelectWithTags<
  ValueType extends MultiSelectValue = string,
  OptionType extends MultiSelectWithTagsOption<ValueType> = MultiSelectWithTagsOption<ValueType>,
>({
  value = [],
  onChange,
  options,
  selectedOptions: extraSelectedOptions = [],
  className,
  tagListWidth,
  placeholder = '请选择',
  ...selectProps
}: MultiSelectWithTagsProps<ValueType, OptionType>) {
  const tagsStyle: MultiSelectTagsStyle = {
    '--zxd-multi-select-tags-width': typeof tagListWidth === 'number' ? `${tagListWidth}px` : tagListWidth,
  };
  const selectedOptionMap = new Map(options.map((option) => [option.value, option]));
  // 已选标签需要允许展示不在当前下拉候选中的历史数据，例如编辑渠道时已停用但仍保留关联的成员。
  extraSelectedOptions.forEach((option) => {
    if (!selectedOptionMap.has(option.value)) {
      selectedOptionMap.set(option.value, option);
    }
  });
  const availableOptions = options.filter((option) => !value.includes(option.value));
  const selectedTagOptions = value
    .map((selectedValue) => selectedOptionMap.get(selectedValue))
    .filter((option): option is OptionType => Boolean(option));

  const handleSelect = (nextValue: ValueType) => {
    if (value.includes(nextValue)) {
      return;
    }

    onChange?.([...value, nextValue]);
  };

  const handleRemove = (targetValue: ValueType) => (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onChange?.(value.filter((item) => item !== targetValue));
  };

  return (
    <div className={classNames('zxd-multi-select-with-tags', className)}>
      <SelectX<ValueType, OptionType>
        {...selectProps}
        onChange={handleSelect}
        options={availableOptions}
        placeholder={placeholder}
        value={null}
      />

      {selectedTagOptions.length > 0 ? (
        <div className="zxd-multi-select-with-tags-list" style={tagsStyle}>
          {selectedTagOptions.map((option) => (
            <span key={String(option.value)} className="zxd-multi-select-with-tags-tag">
              <span>{option.label}</span>
              <button
                aria-label={`移除${option.label}`}
                className="zxd-multi-select-with-tags-tag-close"
                onClick={handleRemove(option.value)}
                type="button"
              >
                <CloseOutlined />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
