import { SearchOutlined } from '@ant-design/icons';
import { Input, type InputProps } from 'antd';
import classNames from 'classnames';

export interface QueryInputProps extends InputProps {
  showSearchIcon?: boolean;
}

export function QueryInput({ className, suffix, showSearchIcon = true, ...props }: QueryInputProps) {
  const maxLength = Math.min(props.maxLength ?? 100, 100);

  return (
    <Input
      {...props}
      maxLength={maxLength}
      className={classNames('zxd-query-input w-[222px]', className)}
      // 默认放大镜改为继承 suffix 容器颜色，便于聚焦态通过全局样式统一切换图标颜色。
      suffix={suffix ?? (showSearchIcon ? <SearchOutlined className="text-xs text-current" /> : undefined)}
    />
  );
}
