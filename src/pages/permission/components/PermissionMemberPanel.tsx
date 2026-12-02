import { LeftOutlined, PlusOutlined } from '@ant-design/icons';
import { message } from 'antd';
import classNames from 'classnames';
import { useEffect, useMemo, useState } from 'react';
import { addRoleAccounts, getRoleAccountPage, getRoleAvailableAccountPage, removeRoleAccount } from '@/api/permission';
import { PermissionButton } from '@/components/PermissionButton';
import { PERMISSION_CODES, PERMISSIONS } from '@/domain/permission/permissionKeys';
import { useHasPermission } from '@/domain/permission/useHasPermission';
import { SelectX } from '@/components/SelectX';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import type { PermissionRoleAccountListItem, PermissionRoleAvailableAccountItem } from '@/domain/permission/types';

interface PermissionMemberPanelProps {
  className?: string;
  onBack: () => void;
  roleId: string;
}

const columns: TableXColumnsType<PermissionRoleAccountListItem> = [
  {
    title: '账号所属人',
    dataIndex: 'name',
    width: 180,
    ellipsis: true,
  },
  {
    title: '账号',
    dataIndex: 'account',
    width: 184,
    ellipsis: true,
  },
  {
    title: '添加人',
    dataIndex: 'createByName',
    width: 160,
    ellipsis: true,
  },
  {
    title: '添加时间',
    dataIndex: 'createTime',
    width: 208,
    ellipsis: true,
  },
];

export function PermissionMemberPanel({ className, onBack, roleId }: PermissionMemberPanelProps) {
  /* 角色成员顶部选择器不属于表格操作列，当前账号没有添加成员权限时直接隐藏整个入口。 */
  const canAddRoleMember = useHasPermission(PERMISSION_CODES.role.addMember);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string>();
  const [memberList, setMemberList] = useState<PermissionRoleAccountListItem[]>([]);
  const [availableAccountList, setAvailableAccountList] = useState<PermissionRoleAvailableAccountItem[]>([]);
  const [memberLoading, setMemberLoading] = useState(false);
  const [availableAccountLoading, setAvailableAccountLoading] = useState(false);
  const [addingAccount, setAddingAccount] = useState(false);
  const [removingAccountId, setRemovingAccountId] = useState<string>();
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [memberRefreshSeed, setMemberRefreshSeed] = useState(0);
  const [availableRefreshSeed, setAvailableRefreshSeed] = useState(0);

  useEffect(() => {
    setPageNo(1);
    setSelectedAccountId(undefined);
  }, [roleId]);

  useEffect(() => {
    let active = true;

    setMemberLoading(true);
    getRoleAccountPage(roleId, {
      pageIndex: pageNo,
      pageSize,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setMemberList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setMemberList([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) {
          setMemberLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [memberRefreshSeed, pageNo, pageSize, roleId]);

  useEffect(() => {
    let active = true;

    setAvailableAccountLoading(true);
    getRoleAvailableAccountPage(roleId, {
      pageIndex: 1,
      pageSize: 9999,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        /* 右上角候选账号按你的要求一次拉到 9999，再直接通过 Select 的 option filter 做前端筛选。*/
        setAvailableAccountList(result.list);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setAvailableAccountList([]);
      })
      .finally(() => {
        if (active) {
          setAvailableAccountLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [availableRefreshSeed, roleId]);

  const accountOptions = useMemo(
    () =>
      availableAccountList.map((account) => ({
        label: `${account.name} ${account.account}`,
        value: account.accountId,
      })),
    [availableAccountList],
  );

  async function handleAccountChange(value?: string) {
    if (!value) {
      setSelectedAccountId(undefined);
      return;
    }

    setSelectedAccountId(value);
    setAddingAccount(true);

    try {
      /* 角色添加成员接口当前只确认了 accountIds，请按文档要求用数组提交，并在成功后刷新成员与候选账号列表。*/
      await addRoleAccounts(roleId, {
        accountIds: [value],
      });
      message.success('添加成员成功');
      setSelectedAccountId(undefined);
      setSelectorOpen(false);
      setPageNo(1);
      setMemberRefreshSeed((seed) => seed + 1);
      setAvailableRefreshSeed((seed) => seed + 1);
    } finally {
      setAddingAccount(false);
    }
  }

  async function handleRemoveAccount(accountId: string) {
    setRemovingAccountId(accountId);

    try {
      /* 移除成功后需要同时刷新成员列表和可选账号列表，这样右上角下拉会立刻补回刚移除的账号。*/
      await removeRoleAccount(roleId, accountId);
      message.success('移除成员成功');

      if (memberList.length === 1 && pageNo > 1) {
        setPageNo((currentPageNo) => currentPageNo - 1);
      } else {
        setMemberRefreshSeed((seed) => seed + 1);
      }

      setAvailableRefreshSeed((seed) => seed + 1);
    } finally {
      setRemovingAccountId(undefined);
    }
  }

  return (
    <div className={classNames('flex h-full min-w-0 flex-col pl-6', className)}>
      <div className="flex h-[32px] shrink-0 items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-[22px] cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[14px] font-normal leading-[22px] text-[#333333]"
        >
          <span className='font-semibold text-[18px] text-[#495366] hover:!text-[#424BE3]'>＜该角色包含的成员</span>
        </button>
        {canAddRoleMember ? (
          <div className="flex h-8 items-center gap-2">
            <SelectX
              allowClear
              showSearch
              suffixIcon={<PlusOutlined />}
              className="w-[222px]"
              disabled={availableAccountLoading || addingAccount}
              filterOption={(input, option) => String(option?.label ?? '').includes(input.trim())}
              loading={availableAccountLoading || addingAccount}
              open={selectorOpen}
              optionFilterProp="label"
              options={accountOptions}
              placeholder="请输入账号或账号所属人"
              value={selectedAccountId}
              onChange={(value?: string | undefined) => {
                void handleAccountChange(value);
              }}
              onOpenChange={setSelectorOpen}
            />
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-auto pt-4">
        <TableX<PermissionRoleAccountListItem>
          columns={[
            ...columns,
            {
              // 成员操作列的权限过滤和宽度统一由 TableX 处理。
              title: '操作',
              actionPermissions: [PERMISSIONS.permission],
              dataIndex: 'action',
              fixed: 'right',
              render: (_value, record) => (
                <PermissionButton
                  perm={PERMISSIONS.permission}
                  variant="link"
                  disabled={removingAccountId === record.accountId}
                  className="!text-[#424BE3]"
                  onClick={() => {
                    void handleRemoveAccount(record.accountId);
                  }}
                >
                  移除
                </PermissionButton>
              ),
            },
          ]}
          dataSource={memberList}
          loading={memberLoading}
          pageNo={pageNo}
          pageSize={pageSize}
          rowKey="accountId"
          scroll={{ x: 828 }}
          total={total}
          onPageChange={(nextPageNo, nextPageSize) => {
            setPageNo(nextPageNo);
            setPageSize(nextPageSize);
          }}
        />
      </div>
    </div>
  );
}
