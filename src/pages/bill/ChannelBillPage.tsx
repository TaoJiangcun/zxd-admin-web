import { useEffect, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { Space, Tooltip, message } from 'antd';
import dayjs from 'dayjs';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  confirmChannelBill,
  deleteChannelBill,
  getChannelBillList,
  settleChannelBill,
} from '@/api/bill';
import { getChannelOptions } from '@/api/channel';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DatePickerX } from '@/components/DatePickerX';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { SelectX } from '@/components/SelectX';
import { StatusTag } from '@/components/StatusTag';
import { TableX, type TableXColumnsType } from '@/components/TableX';
import type { ChannelBillListItem } from '@/domain/bill/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { triggerRemoteFileDownload } from '@/utils/download';
import { parsePositiveInteger, readListState, writeListState } from '@/utils/listNavigation';

interface ChannelBillListState {
  pageNo?: number;
  pageSize?: number;
  selectedSettlementMonths?: string[];
  selectedChannelId?: string;
}

type ChannelBillAction = 'edit' | 'delete' | 'settle' | 'confirm';

interface ChannelBillActionTarget {
  action: Exclude<ChannelBillAction, 'edit'>;
  record: ChannelBillListItem;
}

interface ChannelBillActionConfig {
  action: ChannelBillAction;
  disabled: boolean;
}

const statusActionLabelMap: Record<Exclude<ChannelBillAction, 'edit' | 'delete'>, string> = {
  settle: '结算',
  confirm: '确认',
};

function formatAmount(value?: number) {
  if (value === undefined) {
    return '-';
  }

  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getChannelBillActions(status: ChannelBillListItem['status']): ChannelBillActionConfig[] {
  if (status === '待确认') {
    return [
      { action: 'edit', disabled: false },
      { action: 'delete', disabled: false },
      { action: 'confirm', disabled: false },
    ];
  }

  if (status === '待结算') {
    return [
      { action: 'edit', disabled: true },
      { action: 'delete', disabled: true },
      { action: 'settle', disabled: false },
    ];
  }

  return [
    { action: 'edit', disabled: true },
    { action: 'delete', disabled: true },
    { action: 'settle', disabled: true },
  ];
}

function getColumns(
  onAction: (action: ChannelBillAction, record: ChannelBillListItem) => void,
  onDownloadDetail: (record: ChannelBillListItem) => void,
): TableXColumnsType<ChannelBillListItem> {
  return [
    {
      title: '所属渠道',
      dataIndex: 'channelName',
      ellipsis: true,
    },
    {
      title: '结算月份',
      dataIndex: 'settlementMonth',
      width: 140,
    },
    {
      title: '结算金额',
      dataIndex: 'settlementAmount',
      width: 140,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: '账单类型',
      dataIndex: 'billType',
      width: 140,
    },
    {
      title: '账单明细',
      dataIndex: 'detailFileName',
      ellipsis: true,
      render: (value: string, record) =>
        record.billDetailUrl ? (
          <Tooltip title={value}>
            <button
              type="button"
              className="w-full cursor-pointer overflow-hidden border-0 bg-transparent p-0 text-left align-top text-[#4A55FF] text-ellipsis whitespace-nowrap"
              // 渠道账单明细直接复用列表接口返回的远端地址下载，避免再额外拼接文件地址。
              onClick={() => onDownloadDetail(record)}
            >
              {value}
            </button>
          </Tooltip>
        ) : (
          <span className="text-[#4A55FF]">{value}</span>
        ),
    },
    {
      title: '结算状态',
      dataIndex: 'status',
      width: 120,
      render: (value: ChannelBillListItem['status']) => <StatusTag value={value} />,
    },
    {
      title: '备注',
      dataIndex: 'remark',
      width: 260,
      ellipsis: true,
      render: (value?: string) => {
        if (!value) {
          return '-';
        }

        return (
          <Tooltip title={value} placement="topLeft">
            <span className="inline-block max-w-full overflow-hidden align-top text-ellipsis whitespace-nowrap">
              {value}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      width: 120,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 180,
    },
    {
      // 操作列权限与实际内容宽度统一交给 TableX 处理。
      title: '操作',
      actionPermissions: [
        PERMISSION_CODES.channelBill.update,
        PERMISSION_CODES.channelBill.delete,
        PERMISSION_CODES.channelBill.confirm,
        PERMISSION_CODES.channelBill.settle,
      ],
      fixed: 'right',
      render: (_, record) => (
        <Space size={16}>
          {getChannelBillActions(record.status).map(({ action, disabled }) => (
            <PermissionButton
              key={action}
              disabled={disabled}
              /* 渠道账单操作列按已确认的按钮权限分别控制，无权限入口不渲染。 */
              perm={
                action === 'edit'
                  ? PERMISSION_CODES.channelBill.update
                  : action === 'delete'
                    ? PERMISSION_CODES.channelBill.delete
                    : action === 'confirm'
                      ? PERMISSION_CODES.channelBill.confirm
                      : PERMISSION_CODES.channelBill.settle
              }
              variant="link"
              onClick={() => onAction(action, record)}
            >
              {action === 'edit' ? '编辑' : action === 'delete' ? '删除' : statusActionLabelMap[action]}
            </PermissionButton>
          ))}
        </Space>
      ),
    },
  ];
}

export function ChannelBillPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialListState] = useState(() => readListState<ChannelBillListState>(searchParams));
  const [billList, setBillList] = useState<ChannelBillListItem[]>([]);
  const [channelOptions, setChannelOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(parsePositiveInteger(initialListState.pageNo?.toString() ?? null, 1));
  const [pageSize, setPageSize] = useState(parsePositiveInteger(initialListState.pageSize?.toString() ?? null, 10));
  const [total, setTotal] = useState(0);
  const [settledTotalAmount, setSettledTotalAmount] = useState<number>();
  const [selectedSettlementMonths, setSelectedSettlementMonths] = useState(initialListState.selectedSettlementMonths ?? []);
  const [selectedChannelId, setSelectedChannelId] = useState(initialListState.selectedChannelId);
  const [actionTarget, setActionTarget] = useState<ChannelBillActionTarget | null>(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ChannelBillListItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // 渠道账单月份、渠道和分页条件离开到新增或编辑页前写入 URL。
    writeListState(setSearchParams, { pageNo, pageSize, selectedSettlementMonths, selectedChannelId });
  }, [pageNo, pageSize, selectedChannelId, selectedSettlementMonths, setSearchParams]);

  useEffect(() => {
    let active = true;

    // 渠道账单所属渠道筛选已确认有独立下拉接口，这里改为直接使用 options 接口，避免额外走分页列表。
    getChannelOptions()
      .then((result) => {
        if (!active) {
          return;
        }

        setChannelOptions(
          result.map((item) => ({
            label: item.name,
            value: item.id,
          })),
        );
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setChannelOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getChannelBillList({
      pageNo,
      pageSize,
      settlementMonths: selectedSettlementMonths,
      channelId: selectedChannelId,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setBillList(result.list);
        setTotal(result.total);
        setSettledTotalAmount(result.settledTotalAmount);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setBillList([]);
        setTotal(0);
        setSettledTotalAmount(0);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [pageNo, pageSize, reloadKey, selectedChannelId, selectedSettlementMonths]);

  const handleAction = (action: ChannelBillAction, record: ChannelBillListItem) => {
    if (action === 'edit') {
      navigate(`/bill/channel/${record.id}/edit`, {
        state: { returnTo: `${location.pathname}${location.search}` },
      });
      return;
    }

    if (action === 'delete') {
      setDeleteTarget(record);
      return;
    }

    setActionTarget({ action, record });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      setDeleteSubmitting(true);
      await deleteChannelBill(deleteTarget.id);
      setDeleteTarget(null);
      setReloadKey((value) => value + 1);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除账单失败');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const handleConfirmStatusAction = async () => {
    if (!actionTarget) {
      return;
    }

    try {
      setActionSubmitting(true);

      if (actionTarget.action === 'settle') {
        await settleChannelBill(actionTarget.record.id);
      } else {
        await confirmChannelBill(actionTarget.record.id);
      }

      setActionTarget(null);
      setReloadKey((value) => value + 1);
    } catch (error) {
      // message.error(error instanceof Error ? error.message : `${actionTarget.action === 'settle' ? '结算' : '确认'}账单失败`);
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleDownloadDetail = (record: ChannelBillListItem) => {
    if (!record.billDetailUrl) {
      return;
    }

    // 下载时沿用接口返回的文件名展示，避免浏览器把整段 URL 当成下载名。
    triggerRemoteFileDownload(record.billDetailUrl, record.detailFileName);
  };

  return (
    <PageContainer
      title="渠道账单"
      extra={
        <>
          <PermissionButton
            perm={PERMISSION_CODES.channelBill.create}
            variant="primary"
            className="!w-fit"
            onClick={() =>
              navigate('/bill/channel/create', {
                state: { returnTo: `${location.pathname}${location.search}` },
              })
            }
          >
            <PlusOutlined />
            新增账单
          </PermissionButton>
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm leading-[22px] text-[#495366]">结算月份</span>
              <div className="w-[222px]">
                <DatePickerX
                  allowClear
                  className="w-full"
                  disabledDate={(currentDate) => Boolean(currentDate?.endOf('month').isAfter(dayjs().endOf('month')))}
                  format="YYYY-MM"
                  maxTagCount="responsive"
                  multiple
                  picker="month"
                  placeholder="请选择结算月份"
                  value={selectedSettlementMonths.map((value) => dayjs(value, 'YYYY-MM'))}
                  onChange={(_, dateStrings) => {
                    const nextValues = Array.isArray(dateStrings) ? dateStrings.filter(Boolean) : [];

                    setSelectedSettlementMonths(nextValues);
                    setPageNo(1);
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm leading-[22px] text-[#495366]">所属渠道</span>
              <SelectX
                allowClear
                className="w-[222px]"
                options={channelOptions}
                optionFilterProp="label"
                placeholder="请选择所属渠道"
                showSearch
                value={selectedChannelId}
                onChange={(value) => {
                  setSelectedChannelId(value || undefined);
                  setPageNo(1);
                }}
              />
            </div>
            <div className="flex items-center gap-2 rounded-[8px] px-4 py-[5px]">
              <span className="text-sm leading-[22px] text-[#495366]">已结算总额</span>
              <span className="text-lg font-medium leading-[22px] text-[#181E29]">{formatAmount(settledTotalAmount)}</span>
            </div>
          </div>
        </>
      }
    >
      <TableX<ChannelBillListItem>
        className="mt-4"
        columns={getColumns(handleAction, handleDownloadDetail)}
        dataSource={billList}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: 1800 }}
      />

      <ConfirmModal
        confirmLoading={deleteSubmitting}
        header="确定删除该账单吗？"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        open={deleteTarget !== null}
      />

      <ConfirmModal
        confirmLoading={actionSubmitting}
        header={actionTarget?.action === 'settle' ? '确定结算该账单吗？' : '确定确认该账单吗？'}
        onCancel={() => setActionTarget(null)}
        onConfirm={handleConfirmStatusAction}
        open={actionTarget !== null}
      />
    </PageContainer>
  );
}
