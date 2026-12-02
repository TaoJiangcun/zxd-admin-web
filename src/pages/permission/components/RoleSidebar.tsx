import classNames from 'classnames';
import { useState, type ComponentType } from 'react';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { useHasPermission } from '@/domain/permission/useHasPermission';
import { PermissionAddIcon, type PermissionMenuGlyphProps } from '@/icons/permission/menu';

const sidebarText = {
  systemRoles: '系统角色',
  customRoles: '自定义角色',
  addRole: '新增角色',
  edit: '编辑',
  delete: '删除',
  cancel: '取消',
  confirm: '确定',
  confirmDelete: '确定删除该角色吗？',
} as const;

export interface RoleSidebarItem {
  key: string;
  label: string;
  icon?: ComponentType<PermissionMenuGlyphProps>;
}

interface RoleSidebarProps {
  className?: string;
  customRoles?: RoleSidebarItem[];
  onAddCustomRole?: () => void;
  onChange?: (key: string) => void;
  onDeleteCustomRole?: (key: string) => void | Promise<void>;
  onEditCustomRole?: (item: RoleSidebarItem) => void;
  /* 系统角色列表由 /roles 接口驱动。 */
  systemRoles?: RoleSidebarItem[];
  value: string;
}

function SidebarItem({
  active,
  item,
  onClick,
  onDelete,
  onEdit,
  showDeleteAction = false,
  showEditAction = false,
}: {
  active: boolean;
  item: RoleSidebarItem;
  onClick: () => void;
  onDelete?: (item: RoleSidebarItem) => void;
  onEdit?: (item: RoleSidebarItem) => void;
  showDeleteAction?: boolean;
  showEditAction?: boolean;
}) {
  const Icon = item.icon;
  const showActions = showEditAction || showDeleteAction;

  return (
    <button
      type="button"
      onClick={onClick}
      className={classNames(
        '!mb-2 flex h-8 w-full cursor-pointer items-center gap-[8px] rounded-[4px] border-none px-2 text-left transition-colors',
        active
          ? 'bg-[rgba(66,75,227,0.08)] text-[#333333]'
          : 'border-transparent bg-transparent text-[#333333] hover:bg-[#f7f8ff]',
      )}
    >
      {Icon ? <Icon active={active} className="shrink-0" /> : null}
      <span className="min-w-0 flex-1 truncate text-[14px] font-normal leading-[22px] text-inherit">{item.label}</span>
      {active && showActions ? (
        <span className="flex shrink-0 items-center gap-3">
          {showEditAction ? (
            <span
              role="button"
              tabIndex={0}
              className="text-[12px] font-normal leading-[22px] text-[#424BE3]"
              onClick={(event) => {
                event.stopPropagation();
                onEdit?.(item);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  onEdit?.(item);
                }
              }}
            >
              {sidebarText.edit}
            </span>
          ) : null}
          {showDeleteAction ? (
            <span
              role="button"
              tabIndex={0}
              className="text-[12px] font-normal leading-[22px] text-[#424BE3]"
              onClick={(event) => {
                event.stopPropagation();
                onDelete?.(item);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  onDelete?.(item);
                }
              }}
            >
              {sidebarText.delete}
            </span>
          ) : null}
        </span>
      ) : null}
    </button>
  );
}

export function RoleSidebar({
  className,
  customRoles = [],
  onAddCustomRole,
  onChange,
  onDeleteCustomRole,
  onEditCustomRole,
  systemRoles = [],
  value,
}: RoleSidebarProps) {
  const canCreateCustomRole = useHasPermission(PERMISSION_CODES.role.create);
  const canDeleteCustomRole = useHasPermission(PERMISSION_CODES.role.delete);
  const [deleteTarget, setDeleteTarget] = useState<RoleSidebarItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      setDeleteLoading(true);
      /* 删除确认框需要等接口成功后再关闭，避免请求失败时界面先行移除角色。 */
      await onDeleteCustomRole?.(deleteTarget.key);
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <aside
        style={{ borderRight: '1px solid #EDEFF4' }}
        className={classNames('flex h-full w-[240px] shrink-0 flex-col overflow-auto bg-white px-6 pt-6', className)}
      >
        <div>
          <div className="mb-2 text-[14px] font-normal leading-[22px] text-[#616365]">{sidebarText.systemRoles}</div>
          <div className="space-y-0">
            {systemRoles.map((item) => (
              <SidebarItem
                key={item.key}
                active={value === item.key}
                item={item}
                onClick={() => onChange?.(item.key)}
              />
            ))}
          </div>
        </div>

        <div className="mb-2 mt-[5px] h-px w-full bg-[#d8d8d8]" />

        <div className="min-h-0 flex-1">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center border-0 bg-transparent p-0 text-[#616365]">
              <span className="truncate text-[14px] font-normal leading-[22px]">{sidebarText.customRoles}</span>
            </div>

            {canCreateCustomRole ? (
              <button
                type="button"
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                onClick={onAddCustomRole}
                className="inline-flex h-4 w-4 cursor-pointer items-center justify-center !border-0 !shadow-none bg-transparent p-0"
                aria-label={sidebarText.addRole}
              >
                <PermissionAddIcon active />
              </button>
            ) : null}
          </div>

          <div className="space-y-0">
            {customRoles.map((item) => (
              <SidebarItem
                key={item.key}
                active={value === item.key}
                item={item}
                /* 自定义角色侧栏操作不在表格列内，无权限时按最新规则直接隐藏对应入口。 */
                showDeleteAction={canDeleteCustomRole}
                /* 接口文档当前未单独确认“修改角色名称”的权限 code，这里先保留原展示逻辑，避免前端自行发明权限编码。 */
                showEditAction
                onClick={() => onChange?.(item.key)}
                onDelete={setDeleteTarget}
                onEdit={onEditCustomRole}
              />
            ))}
          </div>
        </div>
      </aside>

      <ConfirmModal
        cancelText={sidebarText.cancel}
        confirmText={sidebarText.confirm}
        confirmLoading={deleteLoading}
        header={sidebarText.confirmDelete}
        onCancel={() => {
          if (!deleteLoading) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        open={deleteTarget !== null}
      />
    </>
  );
}
