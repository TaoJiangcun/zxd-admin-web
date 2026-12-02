import { Dropdown, Space, Tooltip } from 'antd';
import classNames from 'classnames';
import { useState } from 'react';
import { PermissionButton } from '@/components/PermissionButton';
import { StatusTag } from '@/components/StatusTag';
import type { TableXColumnsType } from '@/components/TableX';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { useHasPermission } from '@/domain/permission/useHasPermission';
import { PERSON_STATUS, type PersonStatus } from '@/domain/personnel/status';
import { getNextPersonStatuses } from '@/domain/personnel/statusFlow';
import type { PersonnelListItem } from '@/domain/personnel/types';

type PersonnelTableContext = {
  onOpenAddAdvance: (record: PersonnelListItem) => void;
  onOpenAdvanceRecords: (record: PersonnelListItem) => void;
  onOpenChangeStatus: (record: PersonnelListItem) => void;
  onOpenDetail: (record: PersonnelListItem) => void;
  onEdit: (record: PersonnelListItem) => void;
  onOpenHistoryWorkHours: (record: PersonnelListItem) => void;
  onOpenPaymentCard: (record: PersonnelListItem) => void;
  onOpenSupplementEmployeeNo: (record: PersonnelListItem) => void;
  onOpenStatusRecords: (record: PersonnelListItem) => void;
};

function WarningDot({
  tone,
  title,
}: {
  tone: 'danger' | 'warning' | 'all';
  title: string;
}) {
  const color = tone === 'danger' ? '#F65159' : tone === 'all' ? '#0AB1FF' : '#FAAD14';

  return (
    <Tooltip placement="top" title={title}>
      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
    </Tooltip>
  );
}

function canChangeStatus(record: PersonnelListItem) {
  return getNextPersonStatuses(record.status).length > 0;
}

function needsPaymentCardSupplement(record: PersonnelListItem) {
  // 收款信息完整标识不为 1 时，名称提示和补录入口统一按未录入收款卡处理。
  return record.paymentInfoComplete !== 1;
}

function isPositiveDisplayNumber(value?: string) {
  // 列表金额和工时均来自接口展示字段，点击入口只在数值大于 0 时开放，避免 0 值误导用户进入空明细。
  return Number(String(value ?? '').replace(/,/g, '')) > 0;
}

function AdvanceAmountCell({ value, onOpenAdvanceRecords }: { value?: string; onOpenAdvanceRecords?: () => void }) {
  const canViewAdvanceRecords = useHasPermission(PERMISSION_CODES.personnel.advancePage);

  // 列表金额只展示后端真实返回值；未返回时展示空态，避免用本地占位或默认 0.00 误导业务判断。
  if (!value) {
    return <span className="text-[#141414]">-</span>;
  }

  const canOpenAdvanceRecords =
    canViewAdvanceRecords && Boolean(onOpenAdvanceRecords) && isPositiveDisplayNumber(value);

  if (!canOpenAdvanceRecords) {
    // 无垫付记录权限时保持普通黑色文本，避免用链接颜色暗示仍可点击。
    return <span className="text-[#141414]">{value}</span>;
  }

  return (
    <PermissionButton
      perm={PERMISSION_CODES.personnel.advancePage}
      variant="link"
      className={classNames('!h-auto !p-0 !text-[#424BE3]')}
      onClick={onOpenAdvanceRecords}
    >
      {value}
    </PermissionButton>
  );
}

function renderAdvanceAmount(value?: string, onOpenAdvanceRecords?: () => void) {
  return <AdvanceAmountCell value={value} onOpenAdvanceRecords={onOpenAdvanceRecords} />;
}

function renderDepartedActions(record: PersonnelListItem, context: PersonnelTableContext) {
  return (
    <Space size={16}>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.detail}
        variant="link"
        onClick={() => context.onOpenDetail(record)}
      >
        详情
      </PermissionButton>
      <PermissionButton perm={PERMISSION_CODES.personnel.update} variant="link" onClick={() => context.onEdit(record)}>
        编辑
      </PermissionButton>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.changeStatus}
        variant="link"
        onClick={() => context.onOpenChangeStatus(record)}
      >
        更改状态
      </PermissionButton>
    </Space>
  );
}

function renderAbandonedActions(record: PersonnelListItem, context: PersonnelTableContext) {
  return (
    <Space size={16}>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.detail}
        variant="link"
        onClick={() => context.onOpenDetail(record)}
      >
        详情
      </PermissionButton>
      <PermissionButton perm={PERMISSION_CODES.personnel.update} variant="link" onClick={() => context.onEdit(record)}>
        编辑
      </PermissionButton>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.statusRecord}
        variant="link"
        onClick={() => context.onOpenStatusRecords(record)}
      >
        状态记录
      </PermissionButton>
    </Space>
  );
}

function PersonnelMoreDropdown({ context, record }: { context: PersonnelTableContext; record: PersonnelListItem }) {
  const [open, setOpen] = useState(false);
  const shouldShowSupplementPaymentCard = needsPaymentCardSupplement(record);
  const canAddAdvance = useHasPermission(PERMISSION_CODES.personnel.addAdvance);
  const canViewHistoryWorkHours = useHasPermission(PERMISSION_CODES.personnel.workHours);
  const canViewStatusRecords = useHasPermission(PERMISSION_CODES.personnel.statusRecord);
  const canSupplementPaymentCard = useHasPermission('personnel');
  const moreButtonPermission = canAddAdvance
    ? PERMISSION_CODES.personnel.addAdvance
    : canViewHistoryWorkHours
      ? PERMISSION_CODES.personnel.workHours
      : canViewStatusRecords
        ? PERMISSION_CODES.personnel.statusRecord
        : shouldShowSupplementPaymentCard && canSupplementPaymentCard
          ? 'personnel'
          : null;

  const handleOpenAddAdvance = () => {
    context.onOpenAddAdvance(record);
    setOpen(false);
  };

  const handleOpenStatusRecords = () => {
    context.onOpenStatusRecords(record);
    setOpen(false);
  };

  const handleOpenHistoryWorkHours = () => {
    context.onOpenHistoryWorkHours(record);
    setOpen(false);
  };

  const handleOpenPaymentCard = () => {
    context.onOpenPaymentCard(record);
    setOpen(false);
  };

  // 当前人员没有任何可见的更多操作时，连同“更多”入口一起隐藏，避免出现空下拉菜单。
  if (!moreButtonPermission) {
    return null;
  }

  return (
    <Dropdown
      destroyPopupOnHide
      open={open}
      overlayClassName="zxd-personnel-more-dropdown-overlay"
      popupRender={() => (
        <div className="zxd-personnel-more-dropdown min-w-[124px] overflow-hidden rounded-[8px] bg-white py-2">
          <PermissionButton
            className="zxd-personnel-more-dropdown-item !flex !h-[40px] !w-full !items-center !justify-start !rounded-none !px-4 !text-[14px] !leading-[22px]"
            perm={PERMISSION_CODES.personnel.addAdvance}
            variant="custom"
            onClick={handleOpenAddAdvance}
          >
            添加垫付
          </PermissionButton>
          <PermissionButton
            className="zxd-personnel-more-dropdown-item !flex !h-[40px] !w-full !items-center !justify-start !rounded-none !px-4 !text-[14px] !leading-[22px]"
            perm={PERMISSION_CODES.personnel.workHours}
            variant="custom"
            onClick={handleOpenHistoryWorkHours}
          >
            历史工时
          </PermissionButton>
          <PermissionButton
            className="zxd-personnel-more-dropdown-item !flex !h-[40px] !w-full !items-center !justify-start !rounded-none !px-4 !text-[14px] !leading-[22px]"
            perm={PERMISSION_CODES.personnel.statusRecord}
            variant="custom"
            onClick={handleOpenStatusRecords}
          >
            状态记录
          </PermissionButton>
          {shouldShowSupplementPaymentCard ? (
            <PermissionButton
              className="zxd-personnel-more-dropdown-item !flex !h-[40px] !w-full !items-center !justify-start !rounded-none !px-4 !text-[14px] !leading-[22px]"
              perm="personnel"
              variant="custom"
              onClick={handleOpenPaymentCard}
            >
              补录收款卡
            </PermissionButton>
          ) : null}
        </div>
      )}
      trigger={['click']}
      onOpenChange={setOpen}
    >
      <PermissionButton perm={moreButtonPermission} variant="link">
        更多
      </PermissionButton>
    </Dropdown>
  );
}

function ProcessingMoreDropdown({ context, record }: { context: PersonnelTableContext; record: PersonnelListItem }) {
  const [open, setOpen] = useState(false);
  const canAddAdvance = useHasPermission(PERMISSION_CODES.personnel.addAdvance);
  const canViewStatusRecords = useHasPermission(PERMISSION_CODES.personnel.statusRecord);
  const moreButtonPermission = canAddAdvance
    ? PERMISSION_CODES.personnel.addAdvance
    : canViewStatusRecords
      ? PERMISSION_CODES.personnel.statusRecord
      : null;

  const handleOpenAddAdvance = () => {
    context.onOpenAddAdvance(record);
    setOpen(false);
  };

  const handleOpenStatusRecords = () => {
    context.onOpenStatusRecords(record);
    setOpen(false);
  };

  // 办理中人员没有任何下拉操作权限时，不渲染空的“更多”入口。
  if (!moreButtonPermission) {
    return null;
  }

  return (
    <Dropdown
      destroyPopupOnHide
      open={open}
      overlayClassName="zxd-personnel-more-dropdown-overlay"
      popupRender={() => (
        <div className="zxd-personnel-more-dropdown min-w-[124px] overflow-hidden rounded-[8px] bg-white py-2">
          <PermissionButton
            className="zxd-personnel-more-dropdown-item !flex !h-[40px] !w-full !items-center !justify-start !rounded-none !px-4 !text-[14px] !leading-[22px]"
            perm={PERMISSION_CODES.personnel.addAdvance}
            variant="custom"
            onClick={handleOpenAddAdvance}
          >
            添加垫付
          </PermissionButton>
          <PermissionButton
            className="zxd-personnel-more-dropdown-item !flex !h-[40px] !w-full !items-center !justify-start !rounded-none !px-4 !text-[14px] !leading-[22px]"
            perm={PERMISSION_CODES.personnel.statusRecord}
            variant="custom"
            onClick={handleOpenStatusRecords}
          >
            状态记录
          </PermissionButton>
        </div>
      )}
      trigger={['click']}
      onOpenChange={setOpen}
    >
      <PermissionButton perm={moreButtonPermission} variant="link">
        更多
      </PermissionButton>
    </Dropdown>
  );
}

function renderProcessingActions(record: PersonnelListItem, context: PersonnelTableContext) {
  return (
    <Space size={16}>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.detail}
        variant="link"
        onClick={() => context.onOpenDetail(record)}
      >
        详情
      </PermissionButton>
      <PermissionButton perm={PERMISSION_CODES.personnel.update} variant="link" onClick={() => context.onEdit(record)}>
        编辑
      </PermissionButton>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.changeStatus}
        variant="link"
        onClick={() => context.onOpenChangeStatus(record)}
      >
        更改状态
      </PermissionButton>
      <ProcessingMoreDropdown context={context} record={record} />
    </Space>
  );
}

function renderOnboardedActions(record: PersonnelListItem, context: PersonnelTableContext) {
  return (
    <Space size={16}>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.detail}
        variant="link"
        onClick={() => context.onOpenDetail(record)}
      >
        详情
      </PermissionButton>
      <PermissionButton perm={PERMISSION_CODES.personnel.update} variant="link" onClick={() => context.onEdit(record)}>
        编辑
      </PermissionButton>
      <PermissionButton
        disabled={!canChangeStatus(record)}
        perm={PERMISSION_CODES.personnel.changeStatus}
        variant="link"
        onClick={() => context.onOpenChangeStatus(record)}
      >
        更改状态
      </PermissionButton>
      <PersonnelMoreDropdown context={context} record={record} />
    </Space>
  );
}

function renderAllActions(record: PersonnelListItem, context: PersonnelTableContext) {
  return (
    <Space size={16}>
      <PermissionButton
        perm={PERMISSION_CODES.personnel.detail}
        variant="link"
        onClick={() => context.onOpenDetail(record)}
      >
        详情
      </PermissionButton>
      <PermissionButton perm={PERMISSION_CODES.personnel.update} variant="link" onClick={() => context.onEdit(record)}>
        编辑
      </PermissionButton>
    </Space>
  );
}

// 人员各状态表格的操作列统一声明 actionPermissions，由 TableX 根据当前可见按钮自适应宽度。

function createDepartedColumns(context: PersonnelTableContext, personList?: PersonnelListItem[]): TableXColumnsType<PersonnelListItem> {
  return [
    {
      title: '人员名称',
      dataIndex: 'name',
      width: 210,
      ellipsis: true,
      render: (_, record) => (
        <div className="flex min-w-0 items-center gap-2 py-1">
          {record.warnFlags.includes('duplicateIdCard') && record.warnFlags.includes('policyIncomplete') ? (
            <WarningDot title="身份证重复，且政策不完整" tone="all" />
          ) : record.warnFlags.includes('duplicateIdCard') ? (
            <WarningDot title="身份证号重复" tone="danger" />
          ) : record.warnFlags.includes('policyIncomplete') ? (
            <WarningDot title="政策不完整" tone="warning" />
          ) : personList?.find(item => item.warnFlags.includes("duplicateIdCard" ) || item.warnFlags.includes("policyIncomplete"))?(
            <div className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: 'transparent' }} />
          ) : null}
          <span className="truncate text-sm leading-[22px] text-[#141414]">{record.name}</span>
        </div>
      ),
    },
    {
      title: '人员状态',
      dataIndex: 'status',
      width: 180,
      render: (value: PersonnelListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '联系方式',
      dataIndex: 'phone',
      width: 180,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '录入时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.personnel.detail,
        PERMISSION_CODES.personnel.update,
        PERMISSION_CODES.personnel.changeStatus,
      ],
      fixed: 'right',
      render: (_, record) => renderDepartedActions(record, context),
    },
  ];
}

function createProcessingColumns(context: PersonnelTableContext): TableXColumnsType<PersonnelListItem> {
  return [
    {
      title: '人员名称',
      dataIndex: 'name',
      width: 210,
      ellipsis: true
    },
    {
      title: '人员状态',
      dataIndex: 'status',
      width: 180,
      render: (value: PersonnelListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '联系方式',
      dataIndex: 'phone',
      width: 180,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '垫付金额',
      dataIndex: 'id',
      width: 160,
      render: (_, record) => {
        // 人员列表的垫付金额统一作为人员维度垫付流水入口，点击后打开详情抽屉并定位到垫付记录。
        return renderAdvanceAmount(record.advanceAmount, () => context.onOpenAdvanceRecords(record));
      },
    },
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      ellipsis: true,
    },
    {
      title: '录入时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.personnel.detail,
        PERMISSION_CODES.personnel.update,
        PERMISSION_CODES.personnel.changeStatus,
        PERMISSION_CODES.personnel.addAdvance,
        PERMISSION_CODES.personnel.statusRecord,
      ],
      fixed: 'right',
      render: (_, record) => renderProcessingActions(record, context),
    },
  ];
}

function createOnboardedColumns(
  context: PersonnelTableContext,
  personList?: PersonnelListItem[],
): TableXColumnsType<PersonnelListItem> {
  // 当前页只要存在未录入收款卡的人员，其余人员也保留同尺寸透明圆点，确保姓名起始位置一致。
  const hasPaymentCardSupplementWarning = personList?.some(needsPaymentCardSupplement) ?? false;

  return [
    {
      title: '人员名称',
      dataIndex: 'name',
      width: 210,
      ellipsis: true,
      render: (_, record) => (
        <div className="flex min-w-0 items-center gap-2 py-1">
          {needsPaymentCardSupplement(record) ? (
            <WarningDot title="未录入收款卡" tone="warning" />
          ) : hasPaymentCardSupplementWarning ? (
            <div aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-transparent" />
          ) : null}
          <Tooltip title={record.name}>
            <span className="truncate text-sm leading-[22px] text-[#141414]">{record.name}</span>
          </Tooltip>
        </div>
      ),
    },
    {
      title: '人员状态',
      dataIndex: 'status',
      width: 180,
      render: (value: PersonnelListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '员工编号',
      dataIndex: 'id',
      width: 140,
      render: (_, record) => {
        // 已入职员工编号只使用分页接口真实字段，缺失时按业务入口展示补录。
        const employeeNo = record.employeeNo;

        if (!employeeNo) {
          return (
            <PermissionButton
              disableWhenNoPermission
              perm="personnel"
              variant="link"
              onClick={() => context.onOpenSupplementEmployeeNo(record)}
            >
              补录
            </PermissionButton>
          );
        }

        return <span className="text-[#141414]">{employeeNo}</span>;
      },
      ellipsis: true,
    },
    {
      title: '联系方式',
      dataIndex: 'phone',
      width: 180,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '垫付金额',
      dataIndex: 'id',
      width: 160,
      render: (_, record) => {
        // 已入职列表里的垫付金额作为人员垫付流水入口，点击后复用详情抽屉并定位到垫付记录页签。
        return renderAdvanceAmount(record.advanceAmount, () => context.onOpenAdvanceRecords(record));
      },
    },
    {
      title: '绩效分数',
      dataIndex: 'id',
      width: 140,
      render: (_, record) => record.performanceScore ?? '-',
    },
    {
      title: '工时',
      titleTooltip: '绩效分数、工时、综合考核费显示最新导入的数据',
      dataIndex: 'id',
      width: 140,
      render: (_, record) => {
        // 已入职列表的工时来自厂家账单导入，点击后进入人员详情的历史工时页签查看月度明细。
        if (!record.workingHours) {
          return '-';
        }

        if (!isPositiveDisplayNumber(record.workingHours)) {
          return <span className="text-[#141414]">{record.workingHours}</span>;
        }

        return (
          <PermissionButton
            disableWhenNoPermission
            perm={PERMISSION_CODES.personnel.detail}
            variant="link"
            className="!h-auto !p-0 !cursor-default !text-[#141414]"
            // onClick={() => context.onOpenHistoryWorkHours(record)}
          >
            {record.workingHours}
          </PermissionButton>
        );
      },
    },
    {
      title: '综合考核费',
      dataIndex: 'id',
      width: 160,
      render: (_, record) => {
        return record.comprehensiveAssessmentFee ?? '-';
      },
    },
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '录入时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.personnel.detail,
        PERMISSION_CODES.personnel.update,
        PERMISSION_CODES.personnel.changeStatus,
        PERMISSION_CODES.personnel.addAdvance,
        PERMISSION_CODES.personnel.workHours,
        PERMISSION_CODES.personnel.statusRecord,
        // 只有当前页确实存在待补录收款卡人员时，模块级权限才参与操作列显隐判断。
        ...(hasPaymentCardSupplementWarning ? ['personnel'] : []),
      ],
      fixed: 'right',
      render: (_, record) => renderOnboardedActions(record, context),
    },
  ];
}

function createAbandonedColumns(context: PersonnelTableContext): TableXColumnsType<PersonnelListItem> {
  return [
    {
      title: '人员名称',
      dataIndex: 'name',
      width: 210,
      ellipsis: true
    },
    {
      title: '人员状态',
      dataIndex: 'status',
      width: 180,
      render: (value: PersonnelListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '联系方式',
      dataIndex: 'phone',
      width: 180,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '垫付金额',
      dataIndex: 'id',
      width: 160,
      render: (_, record) => {
        // 放弃入职列表仍可能存在历史垫付，点击金额直接查看该人员的垫付记录。
        return renderAdvanceAmount(record.advanceAmount, () => context.onOpenAdvanceRecords(record));
      },
    },
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '录入时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.personnel.detail,
        PERMISSION_CODES.personnel.update,
        PERMISSION_CODES.personnel.statusRecord,
      ],
      fixed: 'right',
      render: (_, record) => renderAbandonedActions(record, context),
    },
  ];
}

function createAllColumns(context: PersonnelTableContext): TableXColumnsType<PersonnelListItem> {
  return [
    {
      title: '人员名称',
      dataIndex: 'name',
      width: 210,
      ellipsis: true
    },
    {
      title: '人员状态',
      dataIndex: 'status',
      width: 180,
      render: (value: PersonnelListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '联系方式',
      dataIndex: 'phone',
      width: 180,
    },
    {
      title: '身份证号',
      dataIndex: 'idCard',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      width: 280,
      ellipsis: true,
    },
    {
      title: '录入时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      title: '操作',
      actionPermissions: [PERMISSION_CODES.personnel.detail, PERMISSION_CODES.personnel.update],
      fixed: 'right',
      render: (_, record) => renderAllActions(record, context),
    },
  ];
}

const personnelColumnFactoryMap: Partial<
  Record<
    PersonStatus,
    (context: PersonnelTableContext, personList?: PersonnelListItem[]) => TableXColumnsType<PersonnelListItem>
  >
> = {
  [PERSON_STATUS.arrived]: createProcessingColumns,
  [PERSON_STATUS.contracted]: createProcessingColumns,
  [PERSON_STATUS.departed]: createDepartedColumns,
  [PERSON_STATUS.interviewed]: createProcessingColumns,
  [PERSON_STATUS.medical]: createProcessingColumns,
  [PERSON_STATUS.abandoned]: createAbandonedColumns,
  [PERSON_STATUS.onboarded]: createOnboardedColumns,
  [PERSON_STATUS.recheck]: createProcessingColumns,
};

// 汇总各人员页签的表格列，并统一展示分页返回的入职、离职日期。
export function getPersonnelTableColumns(
  status: PersonStatus,
  context: PersonnelTableContext,
  variant?: 'all',
  personList?: PersonnelListItem[],
): TableXColumnsType<PersonnelListItem> {
  const factory = personnelColumnFactoryMap[status] ?? createDepartedColumns;
  const columns = variant === 'all' ? createAllColumns(context) : factory(context, personList);

  // 日期沿用接口映射后的年月日和 TableX 空态，在所有页签中置于所属工厂之后、所属渠道之前。
  columns.splice(
    columns.findIndex((column) => 'dataIndex' in column && column.dataIndex === 'factoryName') + 1,
    0,
    {
      title: '入职时间',
      dataIndex: 'employmentDate',
      width: 160,
    },
    {
      title: '离职时间',
      dataIndex: 'leaveDate',
      width: 160,
    },
  );

  return columns;
}
