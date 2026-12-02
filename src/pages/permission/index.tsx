import { message } from 'antd';
import { type ComponentType, useEffect, useMemo, useState } from 'react';
import {
  createCustomRole,
  deleteCustomRole,
  getRoleDetail,
  getRoleList,
  getRolePermissionOptions,
  saveRolePermissions,
  updateCustomRoleName,
} from '@/api/permission';
import { PageContainer } from '@/components/PageContainer';
import type {
  PermissionClientType,
  PermissionOptionTreeItem,
  PermissionRoleDetail,
  PermissionRoleListItem,
} from '@/domain/permission/types';
import {
  PermissionAccountIcon,
  PermissionSystemChannelIcon,
  PermissionSystemOnsiteIcon,
  PermissionSystemSuperIcon,
  PermissionAdvanceIcon,
  PermissionChannelBillIcon,
  PermissionChannelIcon,
  PermissionEnterpriseIcon,
  PermissionExportIcon,
  PermissionFactoryCheckIcon,
  PermissionFactoryIcon,
  PermissionImportIcon,
  PermissionOnboardCheckIcon,
  PermissionPermissionIcon,
  PermissionPersonnelIcon,
  PermissionResidentIcon,
  PermissionSalaryIcon,
  type PermissionMenuGlyphProps,
} from '@/icons/permission/menu';
import { PermissionDetailPanel } from './components/PermissionDetailPanel';
import { PermissionSwitchPanel } from './components/PermissionSwitchPanel';
import type { RoleSidebarItem } from './components/RoleSidebar';
import { RoleSidebar } from './components/RoleSidebar';
import type { PermissionClientConfig, PermissionClientKey, PermissionOption, PermissionPanelItem } from './mock';
import { RoleFormModal, type PermissionRoleFormValues } from './RoleFormModal';

const permissionPageText = {
  title: '权限管理',
  fallbackRole: '角色',
  listError: '角色列表获取失败',
  optionError: '权限配置获取失败',
  saveSuccess: '权限保存成功',
} as const;

const permissionMenuIconMap: Record<string, ComponentType<PermissionMenuGlyphProps>> = {
  人员管理: PermissionPersonnelIcon,
  垫付资金: PermissionAdvanceIcon,
  厂家账单: PermissionFactoryCheckIcon,
  渠道账单: PermissionChannelBillIcon,
  渠道对账: PermissionOnboardCheckIcon,
  员工薪资: PermissionSalaryIcon,
  渠道管理: PermissionChannelIcon,
  驻场管理: PermissionResidentIcon,
  工厂管理: PermissionFactoryIcon,
  账号管理: PermissionAccountIcon,
  权限管理: PermissionPermissionIcon,
  导入记录: PermissionImportIcon,
  导出记录: PermissionExportIcon,
  企业管理: PermissionEnterpriseIcon,
};

function mapClientKeyToClientType(clientKey: PermissionClientKey): PermissionClientType {
  return clientKey === 'pc' ? 'PC' : 'MOBILE';
}

function getPermissionMenuIcon(menuName: string) {
  /* 权限配置树接口当前未返回图标资源，前端继续复用现有菜单名称与图标的静态映射。 */
  return permissionMenuIconMap[menuName] ?? PermissionPermissionIcon;
}

function flattenPermissionActionItems(items: PermissionOptionTreeItem[]): PermissionOption[] {
  return items.flatMap((item) => [
    ...(item.menuType === 3
      ? [
          {
            key: item.id,
            label: item.menuName,
            checked: false,
          },
        ]
      : []),
    ...flattenPermissionActionItems(item.children),
  ]);
}

function getRoleDataPermissionCodeSet(roleDetail: PermissionRoleDetail, menuId: string) {
  const matchedPermission = roleDetail.dataPermissions.find((item) => item.menuId === menuId);
  return new Set(matchedPermission?.scopeCodes ?? []);
}

function normalizeSingleDataPermissionOptions(options: PermissionOption[]) {
  let hasCheckedOption = false;

  return options.map((option) => {
    if (!option.checked || hasCheckedOption) {
      return {
        ...option,
        checked: false,
      };
    }

    hasCheckedOption = true;

    return option;
  });
}

function mapPermissionClientConfig(item: PermissionOptionTreeItem, roleDetail: PermissionRoleDetail): PermissionClientConfig {
  const checkedMenuIdSet = new Set(roleDetail.menuIds);
  const checkedDataPermissionCodeSet = getRoleDataPermissionCodeSet(roleDetail, item.id);

  return {
    functionPermission: {
      entry: {
        key: item.id,
        label: item.menuName,
        checked: checkedMenuIdSet.has(item.id),
      },
      /* 右侧功能权限只渲染按钮级权限；真实接口里按钮虽然 visible=0，但仍然属于可授权项。 */
      children: flattenPermissionActionItems(item.children).map((option) => ({
        ...option,
        checked: checkedMenuIdSet.has(option.key),
      })),
    },
    /* 数据权限按当前页面规则改成单选；若历史数据里存在多选，页面先按接口顺序保留第一个已勾选项。 */
    dataPermissions: normalizeSingleDataPermissionOptions(
      item.dataScopes.map((scope) => ({
        key: scope.code,
        label: scope.name,
        checked: checkedDataPermissionCodeSet.has(scope.code),
      })),
    ),
  };
}

function extractPermissionModuleItems(items: PermissionOptionTreeItem[]): PermissionOptionTreeItem[] {
  return items.flatMap((item) => {
    const currentLevelModules =
      item.menuType === 2 && item.visible === 1
        ? [item]
        : [];

    /* 真实权限树顶层是目录节点，页面中间栏只展示可见的模块级菜单。 */
    return [...currentLevelModules, ...extractPermissionModuleItems(item.children)];
  });
}

function mapPermissionPanelItems(
  items: PermissionOptionTreeItem[],
  clientKey: PermissionClientKey,
  roleDetail: PermissionRoleDetail,
): PermissionPanelItem[] {
  return extractPermissionModuleItems(items).map((item) => {
    const currentClientConfig = mapPermissionClientConfig(item, roleDetail);
    const emptyClientConfig: PermissionClientConfig = {
      functionPermission: {
        entry: {
          key: item.id,
          label: item.menuName,
          checked: false,
        },
        children: [],
      },
      dataPermissions: [],
    };

    return {
      key: item.id,
      label: item.menuName,
      icon: getPermissionMenuIcon(item.menuName),
      functionPermission: currentClientConfig.functionPermission,
      dataPermissions: currentClientConfig.dataPermissions,
      clientPermissions: {
        pc: clientKey === 'pc' ? currentClientConfig : emptyClientConfig,
        miniapp: clientKey === 'miniapp' ? currentClientConfig : emptyClientConfig,
      },
      miniappVisible: true,
    };
  });
}

function buildPermissionTreeParentMap(items: PermissionOptionTreeItem[], parentMap = new Map<string, string>()) {
  items.forEach((item) => {
    parentMap.set(item.id, item.parentId);
    buildPermissionTreeParentMap(item.children, parentMap);
  });

  return parentMap;
}

function collectAncestorMenuIds(menuId: string, parentMap: Map<string, string>) {
  const collectedIds: string[] = [];
  let currentMenuId: string | undefined = menuId;

  while (currentMenuId && currentMenuId !== '0') {
    collectedIds.push(currentMenuId);
    currentMenuId = parentMap.get(currentMenuId);
  }

  return collectedIds;
}

function buildSaveRolePermissionPayload(
  items: PermissionPanelItem[],
  clientKey: PermissionClientKey,
  permissionTree: PermissionOptionTreeItem[],
) {
  const parentMap = buildPermissionTreeParentMap(permissionTree);
  const checkedMenuIdSet = new Set<string>();

  items.forEach((item) => {
    const clientPermission = item.clientPermissions[clientKey];
    const hasCheckedDataPermission = clientPermission.dataPermissions.some((option) => option.checked);

    if (clientPermission.functionPermission.entry.checked) {
      collectAncestorMenuIds(item.key, parentMap).forEach((menuId) => checkedMenuIdSet.add(menuId));
    }

    if (hasCheckedDataPermission) {
      /* list 不再在右侧单独展示后，只要该模块仍勾选了数据权限，就继续把模块节点一并提交给后端。 */
      collectAncestorMenuIds(item.key, parentMap).forEach((menuId) => checkedMenuIdSet.add(menuId));
    }

    clientPermission.functionPermission.children?.forEach((option) => {
      if (!option.checked) {
        return;
      }

      collectAncestorMenuIds(option.key, parentMap).forEach((menuId) => checkedMenuIdSet.add(menuId));
    });
  });

  return {
    clientType: mapClientKeyToClientType(clientKey),
    menuIds: Array.from(checkedMenuIdSet),
    dataPermissions: items
      .map((item) => {
        const checkedScopeCodes = item.clientPermissions[clientKey].dataPermissions
          .filter((option) => option.checked)
          .map((option) => option.key);

        if (!checkedScopeCodes.length) {
          return null;
        }

        return {
          menuId: item.key,
          scopeCodes: checkedScopeCodes,
        };
      })
      .filter((item): item is { menuId: string; scopeCodes: string[] } => Boolean(item)),
  };
}

function getSystemRoleIcon(roleType: PermissionRoleListItem['roleType']) {
  if (roleType === 1) {
    return PermissionSystemSuperIcon;
  }

  if (roleType === 2) {
    return PermissionSystemOnsiteIcon;
  }

  return PermissionSystemChannelIcon;
}

function mapSystemRoleSidebarItem(item: PermissionRoleListItem): RoleSidebarItem {
  return {
    key: item.id,
    label: item.roleName,
    icon: getSystemRoleIcon(item.roleType),
  };
}

function mapCustomRoleSidebarItem(item: PermissionRoleListItem): RoleSidebarItem {
  return {
    key: item.id,
    label: item.roleName,
  };
}

export function PermissionPage() {
  const [selectedRoleKey, setSelectedRoleKey] = useState('');
  const [systemRoles, setSystemRoles] = useState<PermissionRoleListItem[]>([]);
  const [customRoles, setCustomRoles] = useState<PermissionRoleListItem[]>([]);
  const [permissionClientKey, setPermissionClientKey] = useState<PermissionClientKey>('pc');
  const [permissionOptionTree, setPermissionOptionTree] = useState<PermissionOptionTreeItem[]>([]);
  const [permissionPanelItems, setPermissionPanelItems] = useState<PermissionPanelItem[]>([]);
  const [selectedPermissionModuleKey, setSelectedPermissionModuleKey] = useState('');
  const [roleModalMode, setRoleModalMode] = useState<'create' | 'edit'>('create');
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRoleKey, setEditingRoleKey] = useState<string | null>(null);
  const [permissionSaving, setPermissionSaving] = useState(false);
  const [memberViewVisible, setMemberViewVisible] = useState(false);

  const systemRoleSidebarItems = useMemo(() => systemRoles.map(mapSystemRoleSidebarItem), [systemRoles]); /* 左侧系统角色列表来自 /roles。 */
  const customRoleSidebarItems = useMemo(() => customRoles.map(mapCustomRoleSidebarItem), [customRoles]); /* 左侧自定义角色列表来自 /roles。 */
  const editingRole = useMemo(
    () => customRoles.find((item) => item.id === editingRoleKey),
    [customRoles, editingRoleKey],
  );
  const editingRoleFormValues = useMemo(
    () => (editingRole ? { name: editingRole.roleName } : undefined),
    [editingRole],
  );
  const selectedRoleLabel = useMemo(
    () =>
      [...systemRoles, ...customRoles].find((item) => item.id === selectedRoleKey)?.roleName ??
      systemRoles[0]?.roleName ??
      customRoles[0]?.roleName ??
      permissionPageText.fallbackRole,
    [customRoles, selectedRoleKey, systemRoles],
  );
  const selectedRole = useMemo(
    () => [...systemRoles, ...customRoles].find((item) => item.id === selectedRoleKey),
    [customRoles, selectedRoleKey, systemRoles],
  );
  const selectedPermissionModule = useMemo(
    () => permissionPanelItems.find((item) => item.key === selectedPermissionModuleKey),
    [permissionPanelItems, selectedPermissionModuleKey],
  );

  const updateCurrentModulePermission = (updater: (clientConfig: PermissionClientConfig) => PermissionClientConfig) => {
    setPermissionPanelItems((current) =>
      current.map((item) => {
        if (item.key !== selectedPermissionModuleKey) {
          return item;
        }

        const nextClientPermission = updater(item.clientPermissions[permissionClientKey]);

        return {
          ...item,
          functionPermission: nextClientPermission.functionPermission,
          dataPermissions: nextClientPermission.dataPermissions,
          clientPermissions: {
            ...item.clientPermissions,
            [permissionClientKey]: nextClientPermission,
          },
        };
      }),
    );
  };

  const applyRoleList = (roles: PermissionRoleListItem[], preferredRoleKey?: string) => {
    const nextSystemRoles = roles.filter((item) => item.roleType !== 4);
    const nextCustomRoles = roles.filter((item) => item.roleType === 4);
    const firstRoleKey = nextSystemRoles[0]?.id ?? nextCustomRoles[0]?.id ?? '';

    setSystemRoles(nextSystemRoles);
    setCustomRoles(nextCustomRoles);
    setSelectedRoleKey((current) => {
      const nextSelectedRoleKey = preferredRoleKey ?? current;

      /* 角色新增、删除、改名后统一按最新列表校正选中项，避免保留已经失效的角色 ID。 */
      if (nextSelectedRoleKey && roles.some((item) => item.id === nextSelectedRoleKey)) {
        return nextSelectedRoleKey;
      }

      return firstRoleKey;
    });
  };

  const loadRoleList = async (preferredRoleKey?: string) => {
    const roles = await getRoleList();
    applyRoleList(roles, preferredRoleKey);
    return roles;
  };

  useEffect(() => {
    let active = true;

    getRoleList()
      .then((roles) => {
        if (!active) {
          return;
        }

        applyRoleList(roles);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setSystemRoles([]);
        setCustomRoles([]);
        setSelectedRoleKey('');
        message.error(permissionPageText.listError);
      });

    return () => {
      active = false;
    };
  }, []); /* 角色列表首次接入真实接口后，默认选中第一个真实角色。 */

  useEffect(() => {
    if (!permissionPanelItems.some((item) => item.key === selectedPermissionModuleKey)) {
      setSelectedPermissionModuleKey(permissionPanelItems[0]?.key ?? '');
    }
  }, [permissionPanelItems, selectedPermissionModuleKey]);

  useEffect(() => {
    if (!selectedRoleKey) {
      setPermissionPanelItems([]);
      setSelectedPermissionModuleKey('');
      return;
    }

    let active = true;
    const clientType = mapClientKeyToClientType(permissionClientKey);

    Promise.all([
      getRolePermissionOptions(clientType),
      getRoleDetail(selectedRoleKey, clientType),
    ])
      .then(([items, roleDetail]) => {
        if (!active) {
          return;
        }

        /* 权限树负责提供可授权项，角色详情负责提供当前勾选结果，这里合并后再渲染右侧权限面板。 */
        setPermissionOptionTree(items);
        setPermissionPanelItems(mapPermissionPanelItems(items, permissionClientKey, roleDetail));
        setMemberViewVisible(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setPermissionPanelItems([]);
        setPermissionOptionTree([]);
        setSelectedPermissionModuleKey('');
        setMemberViewVisible(false);
        message.error(permissionPageText.optionError);
      });

    return () => {
      active = false;
    };
  }, [permissionClientKey, selectedRoleKey]);

  useEffect(() => {
    const allRoleKeys = new Set([...systemRoles, ...customRoles].map((item) => item.id));

    if (!selectedRoleKey || allRoleKeys.has(selectedRoleKey)) {
      return;
    }

    setSelectedRoleKey(systemRoles[0]?.id ?? customRoles[0]?.id ?? '');
  }, [customRoles, selectedRoleKey, systemRoles]); /* 角色列表刷新后如果当前选中项不存在，回退到最新列表的第一个角色。 */

  const handleDeleteCustomRole = async (key: string) => {
    await deleteCustomRole(key);

    if (editingRoleKey === key) {
      setEditingRoleKey(null);
      setRoleModalOpen(false);
    }

    await loadRoleList(selectedRoleKey === key ? undefined : selectedRoleKey);
  };

  const handleOpenCreateRole = () => {
    setRoleModalMode('create');
    setEditingRoleKey(null);
    setRoleModalOpen(true);
  };

  const handleOpenEditRole = (item: RoleSidebarItem) => {
    setRoleModalMode('edit');
    setEditingRoleKey(item.key);
    setRoleModalOpen(true);
  };

  const handleCloseRoleModal = () => {
    setRoleModalOpen(false);
    setEditingRoleKey(null);
  };

  const handleSubmitRole = async (values: PermissionRoleFormValues) => {
    if (roleModalMode === 'edit' && editingRoleKey) {
      await updateCustomRoleName(editingRoleKey, {
        roleName: values.name,
      });
      setRoleModalOpen(false);
      setEditingRoleKey(null);
      await loadRoleList(selectedRoleKey || editingRoleKey);
      return;
    }

    await createCustomRole({
      roleName: values.name,
    });
    setRoleModalOpen(false);
    await loadRoleList(selectedRoleKey);
  }; /* 自定义角色的新增、改名都以服务端结果为准，提交成功后统一重新拉取角色列表。 */

  const handleFunctionEntryChange = (checked: boolean) => {
    updateCurrentModulePermission((clientPermission) => ({
      ...clientPermission,
      functionPermission: {
        ...clientPermission.functionPermission,
        entry: {
          ...clientPermission.functionPermission.entry,
          checked,
        },
        children:
          checked
            ? clientPermission.functionPermission.children
            : clientPermission.functionPermission.children?.map((option) => ({
                ...option,
                checked: false,
              })),
      },
      /* list 权限与数据权限取消联动后，切换 list 勾选状态时不再改动已选中的数据权限。 */
      dataPermissions: clientPermission.dataPermissions,
    }));
  };

  const handleFunctionChildChange = (key: string, checked: boolean) => {
    updateCurrentModulePermission((clientPermission) => ({
      ...clientPermission,
      functionPermission: {
        ...clientPermission.functionPermission,
        entry: {
          ...clientPermission.functionPermission.entry,
          checked: checked ? true : clientPermission.functionPermission.entry.checked,
        },
        children: clientPermission.functionPermission.children?.map((option) =>
          option.key === key
            ? {
                ...option,
                checked,
              }
            : option,
        ),
      },
    }));
  };

  const handleDataPermissionChange = (key: string, checked: boolean) => {
    updateCurrentModulePermission((clientPermission) => ({
      ...clientPermission,
      /* 勾选数据权限时不再反向联动模块 list 权限，只保留当前模块内的数据权限单选互斥。 */
      dataPermissions: clientPermission.dataPermissions.map((option) => ({
        ...option,
        checked: option.key === key ? checked : false,
      })),
    }));
  };

  const handleSavePermissions = async () => {
    if (!selectedRoleKey || selectedRole?.permissionEditable === false) {
      return;
    }

    try {
      setPermissionSaving(true);

      await saveRolePermissions(
        selectedRoleKey,
        buildSaveRolePermissionPayload(permissionPanelItems, permissionClientKey, permissionOptionTree),
      );
      

      const clientType = mapClientKeyToClientType(permissionClientKey);
      const [items, roleDetail] = await Promise.all([
        getRolePermissionOptions(clientType),
        getRoleDetail(selectedRoleKey, clientType),
      ]);

      setPermissionOptionTree(items);
      /* 保存后重新以服务端结果回灌页面，避免前端临时状态与后端最终归并后的权限结果不一致。 */
      setPermissionPanelItems(mapPermissionPanelItems(items, permissionClientKey, roleDetail));
      message.success(permissionPageText.saveSuccess);
    } finally {
      setPermissionSaving(false);
    }
  };

  return (
    <PageContainer title={permissionPageText.title} bodyClassName="!p-0" contentProps={{ className: 'overflow-hidden' }}>
      <div className="flex h-full bg-white">
        <RoleSidebar
          value={selectedRoleKey}
          systemRoles={systemRoleSidebarItems}
          customRoles={customRoleSidebarItems}
          onAddCustomRole={handleOpenCreateRole}
          onChange={setSelectedRoleKey}
          onDeleteCustomRole={handleDeleteCustomRole}
          onEditCustomRole={handleOpenEditRole}
        />

        <PermissionSwitchPanel
          moduleHeader={selectedRoleLabel}
          clientKey={permissionClientKey}
          items={permissionPanelItems}
          hideModuleMenu={memberViewVisible}
          activeItemKey={selectedPermissionModuleKey}
          onItemChange={setSelectedPermissionModuleKey}
          rightSlot={
            <PermissionDetailPanel
              className={memberViewVisible ? '!pl-0' : ''}
              activeModule={selectedPermissionModule}
              clientKey={permissionClientKey}
              onClientChange={setPermissionClientKey}
              onDataPermissionChange={handleDataPermissionChange}
              onFunctionChildChange={handleFunctionChildChange}
              onFunctionEntryChange={handleFunctionEntryChange}
              onMemberViewChange={setMemberViewVisible}
              onSave={handleSavePermissions}
              roleId={selectedRoleKey}
              permissionDisabled={selectedRole?.permissionEditable === false}
              saving={permissionSaving}
            />
          }
        />
      </div>

      <RoleFormModal
        mode={roleModalMode}
        initialValues={editingRoleFormValues}
        open={roleModalOpen}
        onCancel={handleCloseRoleModal}
        onSubmit={handleSubmitRole}
      />
    </PageContainer>
  );
}
