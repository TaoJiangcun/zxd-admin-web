import classNames from 'classnames';
import type { ReactNode } from 'react';
import type { PermissionClientKey, PermissionPanelItem } from '../mock';
import { Tooltip } from 'antd';

interface PermissionSwitchPanelProps {
  activeItemKey: string;
  className?: string;
  clientKey?: PermissionClientKey;
  headerExtra?: ReactNode;
  hideModuleMenu?: boolean;
  moduleHeader: string;
  onItemChange: (key: string) => void;
  rightSlot?: ReactNode;
  items: PermissionPanelItem[];
}

export function PermissionSwitchPanel({
  activeItemKey,
  className,
  clientKey = 'pc',
  headerExtra,
  hideModuleMenu = false,
  moduleHeader,
  onItemChange,
  rightSlot,
  items,
}: PermissionSwitchPanelProps) {
  return (
    <section className={classNames('flex min-w-0 flex-1 flex-row bg-white', className)}>

      {hideModuleMenu ? null : (
        <div className=" p-6 flex-col h-full overflow-auto w-[190px] pr-0 pb-9">
          <div className="flex shrink-0 items-center mt-1.5 w-[148px] justify-between mb-6">
            <div className="truncate text-[16px] font-medium leading-[22px] text-[#616365]">
              <Tooltip title={moduleHeader}>
                {moduleHeader}
              </Tooltip>
            </div>
            {headerExtra ? <div className="flex shrink-0 items-center">{headerExtra}</div> : null}
          </div>
          <div className="flex shrink-0 w-[148px] flex-col overflow-hidden bg-white">
            <div className="min-h-0 flex-1 overflow-y-auto ">
              <div className="space-y-2">
                {items.map((item) => {
                  const active = item.key === activeItemKey;
                  const Icon = item.icon;
                  const label = item.clientPermissions[clientKey]?.functionPermission.entry.label ?? item.label;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onItemChange(item.key)}
                      className={classNames(
                        'flex h-8 w-full items-center gap-2 rounded-[4px] bg-transparent cursor-pointer border-0 px-2 text-left text-[14px] font-normal leading-[22px] transition-colors',
                        active
                          ? 'text-[#424be3] !bg-[rgba(66,75,227,0.08)]'
                          : 'bg-transparent text-[#333333] hover:bg-[rgba(66,75,227,0.08)] ',
                      )}
                    >
                      <Icon active={active} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className={classNames('min-w-0 flex-1 p-6 bg-white', hideModuleMenu ? '' : 'pl-0')}>{rightSlot}</div>
    </section>
  );
}
