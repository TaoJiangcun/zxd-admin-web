import { Tabs } from 'antd';
import classNames from 'classnames';
import { useEffect, useMemo, useState } from 'react';
import { PermissionButton } from '@/components/PermissionButton';
import { PermissionCheckbox } from '@/components/PermissionCheckbox';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { PermissionAddIcon } from '@/icons/permission/menu';
import type { FunctionPermissionGroup, PermissionClientKey, PermissionOption, PermissionPanelItem } from '../mock';
import { PermissionMemberPanel } from './PermissionMemberPanel';

interface PermissionDetailPanelProps {
  activeModule?: PermissionPanelItem;
  className?: string;
  clientKey: PermissionClientKey;
  onClientChange: (key: PermissionClientKey) => void;
  onDataPermissionChange: (key: string, checked: boolean) => void;
  onFunctionChildChange: (key: string, checked: boolean) => void;
  onFunctionEntryChange: (checked: boolean) => void;
  onSave: () => void | Promise<void>;
  onMemberViewChange?: (visible: boolean) => void;
  roleId: string;
  permissionDisabled?: boolean;
  saving?: boolean;
}

function FunctionPermissionBlock({
  checkedValues,
  disabled = false,
  group,
  onChildChange,
  onEntryChange,
}: {
  checkedValues: Record<string, boolean>;
  disabled?: boolean;
  group: FunctionPermissionGroup;
  onChildChange: (key: string, checked: boolean) => void;
  onEntryChange: (checked: boolean) => void;
}) {
  return (
    <section className="rounded-[8px] border border-[#edeff4] bg-white p-3">
      <div className="mb-4 text-[14px] font-semibold leading-[22px] text-[#616365]">功能权限</div>
      <PermissionCheckbox
        className="!ml-2"
        checked={checkedValues[group.entry.key] ?? false}
        disabled={disabled}
        onChange={onEntryChange}
      >
        {group.entry.label}
      </PermissionCheckbox>
      {group.children?.length ? (
        <div className="mt-3 grid grid-cols-4 gap-x-8 gap-y-3 pl-8">
          {group.children.map((option) => (
            <PermissionCheckbox
              key={option.key}
              checked={checkedValues[option.key] ?? false}
              disabled={disabled}
              onChange={(checked) => onChildChange(option.key, checked)}
            >
              {option.label}
            </PermissionCheckbox>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function DataPermissionBlock({
  checkedValues,
  disabled = false,
  onChange,
  options,
}: {
  checkedValues: Record<string, boolean>;
  disabled?: boolean;
  onChange: (key: string, checked: boolean) => void;
  options: PermissionOption[];
}) {
  return (
    <section className="rounded-[8px] border border-[#edeff4] bg-white p-3">
      <div className="mb-4 text-[14px] font-semibold leading-[22px] text-[#616365]">数据权限</div>
        <div className="mt-3 grid grid-cols-4 gap-x-8 gap-y-3 pl-2">
        {options.map((option) => (
          <PermissionCheckbox
            key={option.key}
            checked={checkedValues[option.key] ?? false}
            disabled={disabled}
            onChange={(checked) => onChange(option.key, checked)}
          >
            {option.label}
          </PermissionCheckbox>
        ))}
      </div>
    </section>
  );
}

function renderClientTabLabel(label: string, clientKey: string) {
  return (
    <span className={classNames("inline-flex h-[22px] items-center text-[14px] font-normal leading-[22px]", clientKey === label ? 'active-person-tab' : 'person-tab')}>
      {label}
    </span>
  );
}

export function PermissionDetailPanel({
  activeModule,
  className,
  clientKey,
  onClientChange,
  onDataPermissionChange,
  onFunctionChildChange,
  onFunctionEntryChange,
  onSave,
  onMemberViewChange,
  roleId,
  permissionDisabled = false,
  saving = false,
}: PermissionDetailPanelProps) {
  const [viewMode, setViewMode] = useState<'permission' | 'member'>('permission');

  useEffect(() => {
    /* 切换左侧角色后，右侧详情面板统一回到权限配置视图，避免沿用上一个角色的成员视图状态。*/
    setViewMode('permission');
    onMemberViewChange?.(false);
    onClientChange("pc")
  }, [onClientChange, onMemberViewChange, roleId]);

  const clientPermission = activeModule?.clientPermissions[clientKey];
  const functionGroup = useMemo<FunctionPermissionGroup>(
    () => clientPermission?.functionPermission ?? { entry: { key: 'module', label: '', checked: true } },
    [clientPermission?.functionPermission],
  );
  const dataOptions = useMemo(
    () => clientPermission?.dataPermissions ?? [{ key: 'all', label: '全部数据', checked: true }],
    [clientPermission?.dataPermissions],
  );
  const functionCheckedValues = useMemo(
    () => ({
      [functionGroup.entry.key]: Boolean(functionGroup.entry.checked),
      ...Object.fromEntries((functionGroup.children ?? []).map((option) => [option.key, Boolean(option.checked)])),
    }),
    [functionGroup],
  );
  const dataCheckedValues = useMemo(
    () => Object.fromEntries(dataOptions.map((option) => [option.key, Boolean(option.checked)])),
    [dataOptions],
  );

  if (viewMode === 'member') {
    return (
      <PermissionMemberPanel
        className={className}
        roleId={roleId}
        onBack={() => {
          // 从成员列表返回权限配置时恢复中间模块菜单，保证权限项可继续切换。
          setViewMode('permission');
          onMemberViewChange?.(false);
        }}
      />
    );
  }

  return (
    <div className={classNames('flex h-full min-w-0 flex-col pl-6', className)}>
      <div className="flex h-[36px] shrink-0 items-start justify-between border-b border-[#EDEFF4]">
        <Tabs
          activeKey={clientKey}
          className="zxd-permission-client-tabs"
          items={[
            { key: 'pc', label: renderClientTabLabel('PC端', "pc") },
            { key: 'miniapp', label: renderClientTabLabel('小程序端', "miniapp") },
          ]}
          onChange={(key) => onClientChange(key as PermissionClientKey)}
        />
        {/* 添加成员和保存都不在表格操作列中，当前账号缺少对应权限时应直接隐藏入口。 */}
        <PermissionButton
          className="!h-8 !px-3 "
          icon={<PermissionAddIcon active={false} />}
          perm={PERMISSION_CODES.role.addMember}
          variant="default"
          onClick={() => {
            // 添加人员进入角色成员列表视图后，隐藏中间权限模块菜单，让成员表格占满右侧区域。
            setViewMode('member');
            onMemberViewChange?.(true);
          }}
        >
          添加人员
        </PermissionButton>
      </div>

      <div className="min-h-0 flex-1 overflow-auto pt-4">
        <div className="space-y-6 pr-6">
          <FunctionPermissionBlock
            checkedValues={functionCheckedValues}
            disabled={permissionDisabled}
            group={functionGroup}
            onChildChange={onFunctionChildChange}
            onEntryChange={onFunctionEntryChange}
          />
          <DataPermissionBlock
            checkedValues={dataCheckedValues}
            disabled={permissionDisabled}
            options={dataOptions}
            onChange={onDataPermissionChange}
          />
        </div>
        <div className="flex shrink-0 justify-end pr-6 pt-9">
          <PermissionButton
            className="!h-8 !w-[60px] !p-0"
            disabled={permissionDisabled}
            loading={saving}
            perm={PERMISSION_CODES.role.grant}
            variant="primary"
            onClick={onSave}
          >
            保存
          </PermissionButton>
        </div>
      </div>

    </div>
  );
}
