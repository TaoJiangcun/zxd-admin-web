import { useEffect, useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { Tooltip, type TableColumnsType } from 'antd';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { createFactoryBill, getFactoryBillList } from '@/api/bill';
import { getFactoryOptions } from '@/api/factory';
import { DatePickerX } from '@/components/DatePickerX';
import { PageContainer } from '@/components/PageContainer';
import { PermissionButton } from '@/components/PermissionButton';
import { SelectX } from '@/components/SelectX';
import { TableX } from '@/components/TableX';
import { TaskNoticeModal } from '@/components/TaskNoticeModal';
import type { FactoryBillListItem } from '@/domain/bill/types';
import { PERMISSION_CODES } from '@/domain/permission/permissionKeys';
import { TEMPLATE_FILE_URLS } from '@/constants/templateFiles';
import { triggerRemoteFileDownload } from '@/utils/download';
import { FactoryBillFormModal } from './FactoryBillFormModal';

function getColumns(onDownloadDetail: (record: FactoryBillListItem) => void): TableColumnsType<FactoryBillListItem> {
  return [
    {
      title: '结算月份',
      width: 150,
      dataIndex: 'settlementMonth',
    },
    {
      title: '所属工厂',
      dataIndex: 'factoryName',
      ellipsis: true,
      width: 400,
    },
    {
      title: '账单明细',
      width: 400,
      dataIndex: 'detailFileName',
      ellipsis: true,
      render: (value: FactoryBillListItem['detailFileName'], record) =>
        record.detailFileUrl ? (
          <Tooltip title={value}>
            <button
              type="button"
              className="w-full overflow-hidden align-top text-ellipsis whitespace-nowrap cursor-pointer border-0 bg-transparent p-0 text-left text-[#4A55FF]"
              // 厂家账单明细使用列表接口返回的远端地址直接下载，避免再次拼接或额外走一层中转接口。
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
      title: '创建人',
      dataIndex: 'createdBy',
      width: 120,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 200,
    },
  ];
}

export function FactoryBillPage() {
  const navigate = useNavigate();
  const [billList, setBillList] = useState<FactoryBillListItem[]>([]);
  const [filterFactoryOptions, setFilterFactoryOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [createFactoryOptions, setCreateFactoryOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [selectedSettlementMonths, setSelectedSettlementMonths] = useState<string[]>([]);
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [importSuccessModalOpen, setImportSuccessModalOpen] = useState(false);
  const [taskNoticeType, setTaskNoticeType] = useState<'importFailure' | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.all([
      // 厂家账单页面筛选需要覆盖全部工厂，因此这里按用户确认补上 isAll=true。
      getFactoryOptions({ isAll: true }),
      // 新增账单仍然只允许选择合作中工厂，继续走默认下拉接口行为。
      getFactoryOptions(),
    ])
      .then(([filterResult, createResult]) => {
        if (!active) {
          return;
        }

        setFilterFactoryOptions(
          filterResult.map((item) => ({
            label: item.factoryName,
            value: item.id,
          })),
        );
        setCreateFactoryOptions(
          createResult.map((item) => ({
            label: item.factoryName,
            value: item.id,
          })),
        );
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setFilterFactoryOptions([]);
        setCreateFactoryOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    getFactoryBillList({
      pageNo,
      pageSize,
      settlementMonths: selectedSettlementMonths,
      factoryId: selectedFactoryId,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setBillList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setBillList([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [pageNo, pageSize, reloadKey, selectedFactoryId, selectedSettlementMonths]);

  const handleDownloadTemplate = () => {
    // 厂家账单模板地址统一从常量文件读取，后续模板目录调整时只需要修改一处。
    triggerRemoteFileDownload(TEMPLATE_FILE_URLS.factoryBill, '厂家账单.xlsx');
  };

  const handleSubmitCreate = async (values: Parameters<typeof createFactoryBill>[0]) => {
    try {
      await createFactoryBill(values);
      setCreateModalOpen(false);
      setImportSuccessModalOpen(true);
      setPageNo(1);
      // 导入任务提交成功后仍刷新一次列表，兼容后端如果立即生成导入记录时的页面回显。
      setReloadKey((currentValue) => currentValue + 1);
    } catch (error) {
      // 新增账单本质上是导入任务提交，失败反馈统一落到“导入失败”任务弹窗。
      // setTaskNoticeType('importFailure');
      throw error;
    }
  };

  const handleViewImportRecord = () => {
    setImportSuccessModalOpen(false);
    setTaskNoticeType(null);
    navigate('/tasks/import');
  };

  const handleDownloadDetail = (record: FactoryBillListItem) => {
    if (!record.detailFileUrl) {
      return;
    }

    // 下载时沿用接口返回的文件名展示，避免浏览器把整段 URL 当成下载名。
    triggerRemoteFileDownload(record.detailFileUrl, record.detailFileName);
  };

  const columns = getColumns(handleDownloadDetail);

  return (
    <PageContainer title="厂家账单">
      <div className="flex w-full justify-between">
        <PermissionButton
          perm={PERMISSION_CODES.factoryBill.create}
          variant="primary"
          className="!w-fit"
          onClick={() => setCreateModalOpen(true)}
        >
          <PlusOutlined />
          新增账单
        </PermissionButton>
        <div className="flex gap-8">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">结算月份</span>
            <div className="w-[264px]">
              <DatePickerX
                allowClear
                className="w-full"
                disabledDate={(current) => Boolean(current?.endOf('month').isAfter(dayjs().endOf('month')))}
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
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">所属工厂</span>
            <SelectX
              allowClear
              className="w-[264px]"
              options={filterFactoryOptions}
              optionFilterProp="label"
              placeholder="请选择所属工厂"
              showSearch
              value={selectedFactoryId}
              onChange={(value) => {
                setSelectedFactoryId(value || undefined);
                setPageNo(1);
              }}
            />
          </div>
        </div>
      </div>

      <TableX<FactoryBillListItem>
        className="mt-4"
        columns={columns}
        dataSource={billList}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        total={total}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
        scroll={{ x: '100%' }}
      />

      <FactoryBillFormModal
        factoryOptions={createFactoryOptions}
        onCancel={() => setCreateModalOpen(false)}
        onDownloadTemplate={handleDownloadTemplate}
        onSubmit={handleSubmitCreate}
        open={createModalOpen}
      />

      <TaskNoticeModal
        actionText="查看导入记录"
        description="导入文件正在后台处理，您无需停留当前页面等待，可前往【导入记录】查看进度及结果。"
        onAction={handleViewImportRecord}
        onCancel={() => setImportSuccessModalOpen(false)}
        open={importSuccessModalOpen}
        title="任务已提交"
      />

      <TaskNoticeModal
        actionText="查看导入记录"
        description="导入失败，请前往【导入记录】查看失败原因及处理结果。"
        onAction={handleViewImportRecord}
        onCancel={() => setTaskNoticeType(null)}
        open={taskNoticeType === 'importFailure'}
        status="error"
        title="导入失败"
      />
    </PageContainer>
  );
}
