import classNames from 'classnames';

interface PersonSelectOptionProps {
  className?: string;
  name: string;
  secondaryText: string;
}

export function PersonSelectOption({ className, name, secondaryText }: PersonSelectOptionProps) {
  return (
    <div className={classNames('zxd-person-select-option flex min-w-0 flex-col py-1', className)}>
      <span className="zxd-person-select-option-name truncate text-[14px] leading-[22px]">{name}</span>
      <span className="zxd-person-select-option-secondary truncate text-xs leading-5">{secondaryText}</span>
    </div>
  );
}
