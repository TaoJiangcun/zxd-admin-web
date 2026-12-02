import { Form, Input, Space, Tooltip, message, type UploadFile } from "antd";
import dayjs from "dayjs";
import debounce from "lodash/debounce";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { FormModal } from "@/components/FormModal";
import { FormImportRecordField } from "@/components/ImportRecordField";
import { NoticeCard } from "@/components/NoticeCard";
import {
  exportSalaryDetail,
  exportSalaryRoster,
  getSalaryDetail,
  importSalaryPayout,
  importSalaryWage,
  updateSalaryDetailUnitPrice,
} from "@/api/salary";
import { PageFormLayout } from "@/components/PageFormLayout";
import { PermissionButton } from "@/components/PermissionButton";
import { QueryInput } from "@/components/QueryInput";
import { SelectX } from "@/components/SelectX";
import { StatusTag } from "@/components/StatusTag";
import { TableX, type TableXColumnsType } from "@/components/TableX";
import { TaskNoticeModal } from "@/components/TaskNoticeModal";
import { TEMPLATE_FILE_URLS } from "@/constants/templateFiles";
import { resolveListReturnPath } from "@/utils/listNavigation";
import { PERMISSION_CODES } from "@/domain/permission/permissionKeys";
import type {
  SalaryDetailListItem,
  SalaryDetailPayStatus,
  SalaryDetailSummary,
  SalaryListItem,
} from "@/domain/salary/types";
import Icons from "@/icons/Icons";
import { getUploadedFileUrl } from "@/utils/upload";
import { validators } from "@/utils/validators";

type SalaryImportType = "salaryData" | "salaryDisbursement";

interface SalaryImportFormValues {
  fileList?: UploadFile[];
}

interface SalaryDetailLocationState {
  summary?: SalaryListItem;
  returnTo?: string;
}

const salaryDetailStatusOptions: Array<{ label: SalaryDetailPayStatus; value: SalaryDetailPayStatus }> = [
  // 用户已确认发薪状态编码：1=已发薪，2=待发薪，因此筛选项固定为这两个文案。
  { label: "已发薪", value: "已发薪" },
  { label: "待发薪", value: "待发薪" },
];

const salaryImportConfigMap: Record<
  SalaryImportType,
  {
    title: string;
    fieldLabel: string;
    noticeItems: string[];
    uploadButtonText: string;
    templateFileName: string;
    templateContent?: string;
    templateDownloadUrl?: string;
  }
> = {
  salaryData: {
    title: "导入工资数据",
    fieldLabel: "工资数据",
    noticeItems: [
      "请将导出的名单数据补充完整后，将名单上传到此处",
      "表格中请不要随意添加其他信息，否则会导入失败",
    ],
    uploadButtonText: "上传数据",
    templateFileName: "导入工资数据模板.xls",
    templateContent:
      "\uFEFF序号\t单位\t编号\t姓名\t小时单价\t绩效分数\t工时(小时)\t费用小计\t综合考核费\t应付费用合计\t备注\n",
  },
  salaryDisbursement: {
    title: "导入发放工资",
    fieldLabel: "工资数据",
    noticeItems: [
      "导入发放工资后，此工厂本月工厂账单将无法更新，请知悉~",
      "工资单未确认前，工资数据可导入多次，系统默认使用最新导入的数据",
    ],
    uploadButtonText: "上传数据",
    templateFileName: "导入发放工资模板.xls",
    // 发放工资模板地址统一从常量文件读取，后续模板目录调整时不需要回头逐页修改。
    templateDownloadUrl: TEMPLATE_FILE_URLS.salaryPayout,
  },
};

function normalizeUploadFile(
  event?: { fileList?: UploadFile[] } | UploadFile[],
) {
  if (Array.isArray(event)) {
    return event;
  }

  return event?.fileList ?? [];
}

function formatAmount(value?: number) {
  if (value === undefined) {
    return "-";
  }

  return value.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatEditablePrice(value?: number) {
  if (value === undefined) {
    return "";
  }

  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/\.?0+$/, "");
}

function hasProxyCollector(proxyIdCard?: string) {
  // 用户已确认“代收”标识以代收人身份证号是否存在为准，这里统一收口判断，避免页面内散落同类逻辑。
  return Boolean(proxyIdCard?.trim() && proxyIdCard?.trim() !== '-');
}

function buildSalaryDetailSummary(summary?: SalaryListItem): SalaryDetailSummary | null {
  if (!summary) {
    return null;
  }

  // 薪资明细分页接口当前不返回头部摘要，这里先复用列表页已确认字段承接顶部展示和“核算中”编辑态判断。
  return {
    id: summary.id,
    salaryMonth: summary.salaryMonth,
    factoryId: summary.factoryId,
    factoryName: summary.factoryName,
    status: summary.status,
  };
}

interface SalaryDetailColumnsOptions {
  canEditEmployeeUnitPrice: boolean;
  draftEmployeeUnitPrice: string;
  editingRowId: string | null;
  onCancelEdit: () => void;
  onDraftChange: (value: string) => void;
  onSaveEdit: () => void;
  onStartEdit: (record: SalaryDetailListItem) => void;
}

function getColumns({
  canEditEmployeeUnitPrice,
  draftEmployeeUnitPrice,
  editingRowId,
  onCancelEdit,
  onDraftChange,
  onSaveEdit,
  onStartEdit,
}: SalaryDetailColumnsOptions): TableXColumnsType<SalaryDetailListItem> {
  return [
    {
      title: "单位",
      dataIndex: "factoryName",
      width: 236,
      ellipsis: true,
      render: (value: SalaryDetailListItem["factoryName"]) => value || "-",
    },
    { title: "姓名", dataIndex: "personName", width: 150 },
    { title: "编号", dataIndex: "employeeNo", width: 150 },
    { title: "渠道", dataIndex: "channelName", width: 150, ellipsis: true, },
    {
      title: "状态",
      dataIndex: "status",
      width: 100,
      render: (value: SalaryDetailListItem["status"]) => (
        <StatusTag value={value} />
      ),
    },
    { title: "小时单价", dataIndex: "hourlyUnitPrice", width: 100 },
    { title: "绩效分数", dataIndex: "performanceScore", width: 100 },
    { title: "服务时间（小时）", dataIndex: "serviceHours", width: 150 },
    {
      title: "费用小计",
      dataIndex: "expenseSubtotal",
      width: 100,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "综合考核费",
      dataIndex: "comprehensiveAssessmentFee",
      width: 110,
      render: (value?: number) => (value === undefined ? "-" : formatAmount(value)),
    },
    {
      title: "应付费用合计",
      dataIndex: "payableExpenseTotal",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "人员政策",
      dataIndex: "personnelPolicy",
      width: 140,
      ellipsis: true,
    },
    {
      title: "员工单价",
      dataIndex: "employeeUnitPrice",
      width: 140,
      render: (value: number | undefined, record) => {
        const isEditing =
          canEditEmployeeUnitPrice && editingRowId === record.id;

        if (isEditing) {
          return (
            <div className="flex items-center gap-2">
              <Input
                autoFocus
                className="h-6 w-[52px] rounded border-[#edeff4] px-2 text-sm text-[#141414] hover:!border-[#8d97f8] focus:!border-[#8d97f8] focus:!shadow-[0_0_0_4px_rgba(98,114,255,0.08)]"
                inputMode="decimal"
                maxLength={10}
                value={draftEmployeeUnitPrice}
                onChange={(event) => onDraftChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void onSaveEdit();
                  }

                  if (event.key === "Escape") {
                    event.preventDefault();
                    onCancelEdit();
                  }
                }}
              />
              <div className="cursor-pointer flex items-center" onClick={onCancelEdit}>
                {Icons.salaryUnitPriceCancelIcon}
              </div>
              <div className="cursor-pointer flex items-center" onClick={() => void onSaveEdit()}>
                {Icons.salaryUnitPriceConfirmIcon}
              </div>
            </div>
          );
        }

        return (
          <div
            onClick={() => onStartEdit(record)}
            className="flex items-center cursor-pointer gap-2"
          >
            <span>{value === undefined ? "-" : formatEditablePrice(value)}</span>
            {canEditEmployeeUnitPrice ? (
              Icons.salaryUnitPriceEditIcon
            ) : null}
          </div>
        );
      },
    },
    {
      title: "保险",
      dataIndex: "insurance",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "工资预支",
      dataIndex: "salaryAdvance",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "人走账清金额",
      dataIndex: "finalSettlementAmount",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "车费",
      dataIndex: "fare",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "体检/住宿费",
      dataIndex: "physicalOrAccommodationFee",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "手续费",
      dataIndex: "serviceFee",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "管理费",
      dataIndex: "managementFee",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "个税",
      dataIndex: "individualTax",
      width: 120,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "小计",
      dataIndex: "subtotal",
      width: 120,
      titleTooltip: "小计=员工单价*服务时间*绩效分数",
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "垫付总额",
      dataIndex: "advanceTotal",
      width: 100,
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "应发",
      dataIndex: "shouldPay",
      width: 120,
      titleTooltip: "应发=小计-垫付总额-管理费-个税-综合考核费-保险费",
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "实发",
      dataIndex: "actualPay",
      width: 120,
      titleTooltip: "应发>0，则实发=应发；应发≤0，则实发=0",
      render: (value?: number) => formatAmount(value),
    },
    {
      title: "备注",
      dataIndex: "remark",
      width: 140,
      ellipsis: true,
      render: (value?: string) =>
        value ? (
          <Tooltip placement="topLeft" title={value}>
            <span className="inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap align-top">
              {value}
            </span>
          </Tooltip>
        ) : (
          "-"
        ),
    },
    {
      title: "收款人",
      dataIndex: "payeeName",
      width: 120,
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <span>{record.payeeName}</span>
          {hasProxyCollector(record.proxyIdCard) ? (
            <span className="inline-flex h-5 items-center rounded border border-[#FF8A33] bg-[rgba(255,138,51,0.08)] px-[6px] text-xs leading-5 text-[#FF8A33]">
              代收
            </span>
          ) : null}
        </div>
      ),
    },
    { title: "收款卡号", dataIndex: "bankCardNo", width: 200 },
    { title: "所属银行", dataIndex: "bankName", width: 110, ellipsis: true },
    { title: "代收人身份证号", dataIndex: "proxyIdCard", width: 170 },
    { title: "代收人手机号", dataIndex: "proxyPhone", width: 130 },
    {
      title: "实际发放",
      dataIndex: "actualDisbursement",
      width: 100,
      render: (value?: number) => formatAmount(value),
    },
  ];
}

export function SalaryDetailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { salaryId } = useParams<{ salaryId: string }>();
  const [importForm] = Form.useForm<SalaryImportFormValues>();
  const routeState = location.state as SalaryDetailLocationState | null;
  const salaryListReturnPath = resolveListReturnPath(routeState, "/salary");
  const [detailSummary, setDetailSummary] = useState<SalaryDetailSummary | null>(() =>
    buildSalaryDetailSummary(routeState?.summary),
  );
  const [detailList, setDetailList] = useState<SalaryDetailListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedStatus, setSelectedStatus] = useState<SalaryDetailPayStatus>();
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [draftEmployeeUnitPrice, setDraftEmployeeUnitPrice] = useState("");
  const [importType, setImportType] = useState<SalaryImportType | null>(null);
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [importSuccessModalOpen, setImportSuccessModalOpen] = useState(false);
  const [importFailureModalOpen, setImportFailureModalOpen] = useState(false);
  const [exportSuccessModalOpen, setExportSuccessModalOpen] = useState(false);
  const [exportFailureModalOpen, setExportFailureModalOpen] = useState(false);
  const keywordComposingRef = useRef(false);
  const keywordDebounceRef = useRef(
    // 员工信息查询需要输入即时回显，但列表接口不应在每次键入时都触发一次请求，因此沿用项目里的防抖查询模式。
    debounce((nextKeyword: string) => {
      setKeyword(nextKeyword);
      setPageNo(1);
    }, 300),
  );
  const importFileList = Form.useWatch("fileList", importForm) ?? [];
  const currentImportConfig = importType ? salaryImportConfigMap[importType] : null;

  useEffect(() => {
    // 从列表进入详情页时优先复用路由里带过来的摘要，避免在详情接口未返回摘要字段时顶部信息丢失。
    setDetailSummary(buildSalaryDetailSummary(routeState?.summary));
  }, [routeState?.summary]);

  useEffect(() => {
    return () => {
      // 页面离开时取消尚未执行的员工信息查询，避免卸载后又补发一次无效请求。
      keywordDebounceRef.current.cancel();
    };
  }, []);

  const loadSalaryDetailList = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!salaryId) {
        return false;
      }

      if (!options?.silent) {
        setLoading(true);
      }

      try {
        const result = await getSalaryDetail({
          salaryRecordId: salaryId,
          pageIndex: pageNo,
          pageSize,
          status: selectedStatus,
          employeeKeyword: keyword.trim() || undefined,
        });

        setDetailList(result.list);
        setTotal(result.total);
        return true;
      } catch {
        setDetailList([]);
        setTotal(0);
        message.error("工资记录不存在");
        navigate(salaryListReturnPath, { replace: true });
        return false;
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [keyword, navigate, pageNo, pageSize, salaryId, salaryListReturnPath, selectedStatus],
  );

  useEffect(() => {
    if (!salaryId) {
      navigate(salaryListReturnPath, { replace: true });
      return;
    }

    let active = true;

    setLoading(true);
    // 薪资明细查询参数由筛选条件和分页共同决定，统一从后端拉取，避免前端留存过期计算结果。
    getSalaryDetail({
      salaryRecordId: salaryId,
      pageIndex: pageNo,
      pageSize,
      status: selectedStatus,
      employeeKeyword: keyword.trim() || undefined,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setDetailList(result.list);
        setTotal(result.total);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setDetailList([]);
        setTotal(0);
        message.error("工资记录不存在");
        navigate(salaryListReturnPath, { replace: true });
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [keyword, navigate, pageNo, pageSize, salaryId, salaryListReturnPath, selectedStatus]);

  const canEditEmployeeUnitPrice = detailSummary?.status === "核算中";
  // 导入按钮按薪资明细列表首条 calculationStatus 控制，后端返回 2 表示已完成，不再允许导入。
  const canRenderImportButtons = detailList[0]?.calculationStatus !== 2;

  const breadcrumbItems = useMemo(
    () => [{ title: "员工薪资", to: salaryListReturnPath }, { title: "查看明细" }],
    [salaryListReturnPath],
  );

  const handleStartEdit = (record: SalaryDetailListItem) => {
    if (!canEditEmployeeUnitPrice) {
      return;
    }

    setEditingRowId(record.id);
    setDraftEmployeeUnitPrice(formatEditablePrice(record.employeeUnitPrice));
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setDraftEmployeeUnitPrice("");
  };

  const handleOpenImportModal = (nextImportType: SalaryImportType) => {
    importForm.resetFields();
    setImportType(nextImportType);
  };

  const handleCloseImportModal = () => {
    importForm.resetFields();
    setImportType(null);
  };

  const handleDownloadImportTemplate = () => {
    if (!currentImportConfig) {
      return;
    }

    if (currentImportConfig.templateDownloadUrl) {
      // 发放工资模板改为直连后端已上传的正式模板地址，保持和业务提供文件完全一致。
      window.open(currentImportConfig.templateDownloadUrl, "_blank", "noopener,noreferrer");
      return;
    }

    if (!currentImportConfig.templateContent) {
      return;
    }

    const blob = new Blob([currentImportConfig.templateContent], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = currentImportConfig.templateFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
  };

  const handleSubmitImport = async () => {
    if (importFileList.length === 0 || !salaryId || !importType) {
      return;
    }

    try {
      setImportSubmitting(true);
      const uploadedFile = importFileList[0];
      const fileUrl = uploadedFile ? getUploadedFileUrl(uploadedFile) : "";

      if (!fileUrl) {
        message.error("请先完成文件上传");
        return;
      }

      if (importType === "salaryData") {
        // 导入工资数据按接口文档提交统一上传后的 fileUrl，并带上当前薪资核算记录 ID。
        await importSalaryWage({
          fileUrl,
          salaryRecordId: salaryId,
        });
      } else {
        // 导入实际工资发放与工资数据导入入参结构一致，仅接口路径不同。
        await importSalaryPayout({
          fileUrl,
          salaryRecordId: salaryId,
        });
      }

      // 工资数据和发放工资导入会更新当前明细，导入接口成功后立即静默刷新列表，避免页面继续展示旧数据。
      await loadSalaryDetailList({ silent: true });
      handleCloseImportModal();
      setImportSuccessModalOpen(true);
    } catch {
      setImportFailureModalOpen(true);
    } finally {
      setImportSubmitting(false);
    }
  };

  const handleViewImportRecord = () => {
    setImportSuccessModalOpen(false);
    setImportFailureModalOpen(false);
    navigate("/tasks/import");
  };

  const handleSaveEdit = async () => {
    if (!editingRowId || !salaryId) {
      return;
    }

    const normalizedValue = draftEmployeeUnitPrice.trim();

    if (!normalizedValue) {
      message.error("请输入员工单价");
      return;
    }

    if (!validators.money.test(normalizedValue)) {
      message.error("请输入正确的员工单价");
      return;
    }

    if (Number(normalizedValue) <= 0) {
      message.error("请输入大于0的员工单价");
      return;
    }

    // 员工单价影响小计、应发、实发等链路字段，保存成功后必须重新拉取后端明细作为最终展示来源。
    await updateSalaryDetailUnitPrice({
      salaryRecordId: salaryId,
      detailId: editingRowId,
      employeeUnitPrice: normalizedValue,
    });

    const refreshed = await loadSalaryDetailList({ silent: true });

    if (!refreshed) {
      return;
    }

    message.success("员工单价修改成功");
    handleCancelEdit();
  };

  const handleSubmitExportLedger = async () => {
    if (!salaryId) {
      return;
    }

    try {
      await exportSalaryRoster({
        salaryRecordId: salaryId,
        // 导出工资名单需要与当前筛选条件保持一致，发薪状态按已确认编码在 API 层统一映射。
        status: selectedStatus,
        employeeKeyword: keyword.trim() || undefined,
        pageIndex: pageNo,
        pageSize,
      });
      setExportSuccessModalOpen(true);
    } catch {
      setExportFailureModalOpen(true);
    }
  };

  const handleSubmitExportDetail = async () => {
    if (!salaryId) {
      return;
    }

    try {
      await exportSalaryDetail({
        salaryRecordId: salaryId,
        // 薪资明细导出需要与当前筛选条件保持一致，发薪状态按已确认编码在 API 层统一映射。
        status: selectedStatus,
        employeeKeyword: keyword.trim() || undefined,
        pageIndex: pageNo,
        pageSize,
      });
      setExportSuccessModalOpen(true);
    } catch {
      setExportFailureModalOpen(true);
    }
  };

  const handleViewExportRecord = () => {
    setExportSuccessModalOpen(false);
    setExportFailureModalOpen(false);
    navigate("/tasks/export");
  };

  const columns = useMemo(
    () =>
      getColumns({
        canEditEmployeeUnitPrice,
        draftEmployeeUnitPrice,
        editingRowId,
        onCancelEdit: handleCancelEdit,
        onDraftChange: setDraftEmployeeUnitPrice,
        onSaveEdit: handleSaveEdit,
        onStartEdit: handleStartEdit,
      }),
    [canEditEmployeeUnitPrice, draftEmployeeUnitPrice, editingRowId],
  );

  return (
    <PageFormLayout
      breadcrumbItems={breadcrumbItems}
      bodyClassName="pb-6"
      footer={<></>}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {!loading ? <Space size={16} wrap>
          {canRenderImportButtons ? (
            <>
              <PermissionButton
                perm={PERMISSION_CODES.salary.importWage}
                variant="primary"
                onClick={() => handleOpenImportModal("salaryData")}
              >
                {Icons.exportWhiteIcon}
                导入工资数据
              </PermissionButton>
              <PermissionButton
                perm={PERMISSION_CODES.salary.importPayout}
                variant="default"
                onClick={() => handleOpenImportModal("salaryDisbursement")}
              >
                {Icons.exportIcon("currentColor")}
                导入发放工资
              </PermissionButton>
              <PermissionButton
                perm={PERMISSION_CODES.salary.exportLedger}
                variant={"default"}
                onClick={() => {
                  void handleSubmitExportLedger();
                }}
              >
                {Icons.importIcon("currentColor")}
                导出名单
              </PermissionButton>
            </>
          ) : null}
          <PermissionButton
            perm={PERMISSION_CODES.salary.exportDetail}
            variant={canRenderImportButtons ? "default" : "primary"}
            onClick={() => {
              void handleSubmitExportDetail();
            }}
          >
            {Icons.importIcon("currentColor")}
            导出明细
          </PermissionButton>
        </Space> : null}

        <div className="flex flex-wrap items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">
              发薪状态
            </span>
            <SelectX<SalaryDetailPayStatus>
              allowClear
              className="w-[210px]"
              options={salaryDetailStatusOptions}
              optionFilterProp="label"
              placeholder="请选择发薪状态"
              showSearch
              value={selectedStatus}
              onChange={(value) => {
                setSelectedStatus(value || undefined);
                setPageNo(1);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm leading-[22px] text-[#495366]">
              员工信息
            </span>
            <QueryInput
              className="w-[210px]"
              placeholder="姓名/身份证号/员工编号"
              value={keywordInput}
              onChange={(event) => {
                const nextKeyword = event.target.value;

                setKeywordInput(nextKeyword);
                // 中文输入法处于组合态时不能触发查询，否则列表 loading 会打断输入法候选词。
                if (!keywordComposingRef.current) {
                  keywordDebounceRef.current(nextKeyword);
                }
              }}
              onCompositionStart={() => {
                keywordComposingRef.current = true;
              }}
              onCompositionEnd={(event) => {
                keywordComposingRef.current = false;
                // 组合态结束后以输入框当前值触发查询，避免事件顺序差异导致漏查。
                const nextKeyword = event.currentTarget.value;
                setKeywordInput(nextKeyword);
                keywordDebounceRef.current(nextKeyword);
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-[60px] text-sm leading-[22px] text-[rgba(0,0,0,0.6)]">
        <span>
          统计月份：
          {detailSummary
            ? dayjs(detailSummary.salaryMonth, "YYYY-MM").format("M月")
            : "-"}
        </span>
        <span>所属工厂：{detailSummary?.factoryName ?? "-"}</span>
      </div>

      <TableX<SalaryDetailListItem>
        className="mt-4"
        columns={columns}
        dataSource={detailList}
        loading={loading}
        pageNo={pageNo}
        pageSize={pageSize}
        total={total}
        scroll={{ x: 4100 }}
        onPageChange={(nextPageNo, nextPageSize) => {
          setPageNo(nextPageNo);
          setPageSize(nextPageSize);
        }}
      />
      <FormModal
        open={importType !== null}
        title={currentImportConfig?.title ?? "导入记录"}
        width={442}
        confirmDisabled={importFileList.length === 0}
        confirmLoading={importSubmitting}
        onCancel={handleCloseImportModal}
        onConfirm={handleSubmitImport}
      >
        <NoticeCard items={currentImportConfig?.noticeItems ?? []} />
        <Form form={importForm} layout="horizontal">
          <FormImportRecordField
            controlWidth={295}
            getValueFromEvent={normalizeUploadFile}
            label={currentImportConfig?.fieldLabel ?? "上传记录"}
            labelWidth={85}
            name="fileList"
            required
            rules={[{ required: true, message: "请上传导入文件" }]}
            uploadProps={{
              fileNamePlaceholder: "#文件名称#.excel",
              uploadButtonText: currentImportConfig?.uploadButtonText,
              // 员工薪资导入文件改为统一上传并存到 TOS，提交业务接口时直接复用上传返回的 fileUrl。
              useServerUpload: true,
              storageMode: "TOS",
              onDownloadTemplate:
                currentImportConfig?.title === "导入工资数据"
                  ? undefined
                  : handleDownloadImportTemplate,
            }}
          />
        </Form>
      </FormModal>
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
        onCancel={() => setImportFailureModalOpen(false)}
        open={importFailureModalOpen}
        status="error"
        title="导入失败"
      />
      <TaskNoticeModal
        actionText="查看导出记录"
        description="由于数据较多，系统已在后台进行导出，您可退出当前页面进行其他操作，也可在【导出记录】列表查看任务并下载"
        onAction={handleViewExportRecord}
        onCancel={() => setExportSuccessModalOpen(false)}
        open={exportSuccessModalOpen}
        title="导出任务创建成功"
      />
      <TaskNoticeModal
        actionText="查看导出记录"
        description="导出失败，请前往【导出记录】查看失败原因及处理结果。"
        onAction={handleViewExportRecord}
        onCancel={() => setExportFailureModalOpen(false)}
        open={exportFailureModalOpen}
        status="error"
        title="导出失败"
      />
    </PageFormLayout>
  );
}
