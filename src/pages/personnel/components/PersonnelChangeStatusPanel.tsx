import {
  Form,
  Modal,
  Tooltip,
  Upload,
  message,
  type UploadFile,
  type UploadProps,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";
import classNames from "classnames";
import { useEffect, useMemo, useState } from "react";
import { getAdvanceRemainingAmount } from "@/api/advance";
import { uploadFile } from "@/api/file";
import {
  changePersonnelStatus,
  recognizePersonnelIdCard,
  recognizePersonnelBankCard,
  type ChangePersonnelStatusParams,
  type RecognizeIdCardMismatchItem,
  type RecognizeIdCardResult,
} from "@/api/personnel";
import addAddNormSvg from "@/assets/icons/add_add_norm.svg?raw";
import idCardPortraitPlaceholder from "@/assets/pic_fan.png";
import idCardNationalEmblemPlaceholder from "@/assets/pic_zheng.png";
import { BusinessLicenseUpload } from "@/components/BusinessLicenseUpload";
import { DatePickerX } from "@/components/DatePickerX";
import {
  FormField,
  FormInput,
  FormRadioGroup,
  FormSelect,
  FormTextarea,
} from "@/components/FormField";
import { DefaultButton, PrimaryButton } from "@/components/PrimaryButton";
import {
  personnelClearAccountsOptions,
  personnelPaymentMethodOptions,
  personnelTransportModeOptions,
  type PersonnelClearAccounts,
  type PersonnelPaymentMethod,
  type PersonnelTransportMode,
} from "@/domain/personnel/constants";
import {
  getPersonStatusCode,
  PERSON_STATUS,
  type PersonStatus,
} from "@/domain/personnel/status";
import { getNextPersonStatuses } from "@/domain/personnel/statusFlow";
import type {
  PersonnelDetailRecord,
  PersonnelFileAttachment,
} from "@/domain/personnel/types";
import Icons from "@/icons/Icons";
import { normalizeMoneyInput } from "@/utils/money";
import { getUploadedFileUrl } from "@/utils/upload";
import { createContactPhoneRule, validators } from "@/utils/validators";

type PersonnelChangeStatusFormValues = {
  bankCardFileList?: UploadFile[];
  bankCardNo?: string;
  bankName?: string;
  clearAccounts?: PersonnelClearAccounts;
  contractFileList?: UploadFile[];
  contractSignedTime?: Dayjs;
  employeeNo?: string;
  idCardNationalEmblemFileList?: UploadFile[];
  idCardPortraitFileList?: UploadFile[];
  insuranceFee?: string;
  onboardedAt?: Dayjs;
  payeeName?: string;
  paymentMethod?: PersonnelPaymentMethod;
  performanceFee?: string;
  proxyIdCardNo?: string;
  proxyPhone?: string;
  remark?: string;
  resignedAt?: Dayjs;
  settlementSalary?: string;
  transportFee?: string;
  transportMode?: PersonnelTransportMode;
};

type PendingIdCardConfirmState = {
  // OCR 校验不一致时暂存本次状态流转入参，用户选择后再继续提交。
  payload: ChangePersonnelStatusParams;
  // 接口返回的字段差异列表，弹窗逐项展示录入信息与身份证识别信息。
  mismatches: RecognizeIdCardMismatchItem[];
  // OCR 识别出的姓名和身份证号，用户采用后用于回到更改状态页即时更新录入信息展示。
  recognizedInfo: AdoptedIdCardInfo;
};

type AdoptedIdCardInfo = {
  // 本次采用 OCR 信息时使用的身份证人像面 URL，用于判断后续提交是否仍是同一组图片。
  idCardFrontUrl?: string;
  // 本次采用 OCR 信息时使用的身份证国徽面 URL，用于判断后续提交是否仍是同一组图片。
  idCardBackUrl?: string;
  // 前端临时采用的 OCR 人员姓名，确认接口成功前不视为已落库。
  userName?: string;
  // 前端临时采用的 OCR 身份证号，确认接口成功前不视为已落库。
  idCardNo?: string;
};

type IdCardOcrDecision = AdoptedIdCardInfo & {
  // true 表示采用 OCR 信息覆盖人员资料，false 表示保留当前录入信息。
  confirmOcrIdCard: boolean;
};

interface PersonnelChangeStatusPanelProps {
  onCancel: () => void;
  // 状态变更成功后通知外层刷新列表和详情数据。
  onSuccess?: () => void | Promise<void>;
  record: PersonnelDetailRecord;
}

const labelWidth = 80;
const controlWidth = 300;

class LocalSubmitError extends Error {}

function waitForIdCardOcrReady() {
  // 按后端 OCR 结果落库节奏稍作等待，避免识别请求早于身份证图片持久化。
  return new Promise((resolve) => {
    window.setTimeout(resolve, 2000);
  });
}

function formatMoneyInput(value?: string) {
  const normalized = value?.trim();

  if (!normalized) {
    return "";
  }

  return normalized;
}

function parseMoney(value?: string) {
  const normalized = value?.replace(/,/g, "").trim();

  if (!normalized) {
    return 0;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function hasMoneyValue(value?: string) {
  // 展示空态和参与计算分开处理：后端未返回时展示空态，只有计算时才按 0 安全兜底。
  return Boolean(value?.replace(/,/g, "").trim());
}

function toFixedMoney(value: number) {
  return value.toFixed(2);
}

function createMoneyRule(messageText: string) {
  return {
    validator: async (_: unknown, value?: string) => {
      const normalized = value?.trim();

      if (!normalized) {
        return;
      }

      if (!validators.money.test(normalized)) {
        throw new Error(messageText);
      }
    },
  };
}

function buildUploadFilesFromUrls(urls: string[] | undefined, prefix: string) {
  return (urls ?? []).map((url, index) => ({
    uid: `${prefix}-${index}`,
    name: `${prefix}-${index + 1}.png`,
    status: "done" as const,
    url,
  }));
}

function buildUploadFilesFromAttachments(
  files: PersonnelFileAttachment[] | undefined,
) {
  return (files ?? []).map((file, index) => ({
    uid: `${file.id}-${index}`,
    name: file.name,
    status: "done" as const,
    // 合同附件回显继续保留真实 URL，后续提交时可沿用原文件地址而不是丢失成空附件。
    url: file.url,
  }));
}

async function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function resolveUploadFileUrl(file?: UploadFile) {
  return (
    file?.url ??
    file?.thumbUrl ??
    (typeof file?.preview === "string" ? file.preview : undefined)
  );
}

function isLocalPreviewUrl(url: string) {
  return url.startsWith("blob:") || url.startsWith("data:");
}

async function resolveBusinessUploadUrl(
  file: UploadFile | undefined,
  label: string,
) {
  if (!file) {
    throw new LocalSubmitError(`请上传${label}`);
  }

  const uploadedUrl = getUploadedFileUrl(file);

  if (uploadedUrl && !isLocalPreviewUrl(uploadedUrl)) {
    return uploadedUrl;
  }

  if (file.originFileObj instanceof File) {
    // 变更状态接口只接收文件 URL；未走统一上传组件的本地文件在提交前补传到 TOS。
    const result = await uploadFile({
      file: file.originFileObj,
      storageMode: "TOS",
    });

    if (result.fileUrl) {
      // 提交前补传成功后把响应缓存回当前文件；图片未重新选择时复用同一 URL，避免重复上传导致采用标识失效并再次 OCR。
      file.response = result;
      file.status = "done";
      return result.fileUrl;
    }
  }

  throw new LocalSubmitError(`${label}上传中，请稍后再试`);
}

async function resolveOptionalBusinessUploadUrl(file: UploadFile | undefined) {
  // 已签合同流转已入职时上传银行卡选填；只有用户实际选择银行卡文件时才补传并提交文件 URL。
  if (!file) {
    return undefined;
  }

  return resolveBusinessUploadUrl(file, "银行卡");
}

function mapTransportTypeToCode(value?: PersonnelTransportMode) {
  // 状态变更接口使用数字编码，前端表单文案在提交前统一转成后端已确认的 1/2。
  if (value === "大巴") {
    return 1;
  }

  if (value === "自驾") {
    return 2;
  }

  return undefined;
}

function mapPaymentMethodToCode(value?: PersonnelPaymentMethod) {
  // 收款方式提交字段按接口文档使用编码：1=本人收款，2=他人代收。
  if (value === "本人收款") {
    return 1;
  }

  if (value === "他人代收") {
    return 2;
  }

  return undefined;
}

function mapClearAccountsToCode(value?: PersonnelClearAccounts) {
  // 离职账清提交字段按接口文档使用编码：1=是，0=否。
  if (value === "是") {
    return 1;
  }

  if (value === "否") {
    return 0;
  }

  return undefined;
}

function getMismatchByFieldName(
  mismatches: RecognizeIdCardMismatchItem[],
  fieldName: string,
) {
  return mismatches.find(
    (item) =>
      item.fieldName === fieldName || item.fieldName.includes(fieldName),
  );
}

function getRecognizedValue(
  result: RecognizeIdCardResult,
  fieldName: string,
) {
  return getMismatchByFieldName(result.mismatches ?? [], fieldName)
    ?.recognizedValue;
}

function buildAdoptedIdCardInfo(
  result: RecognizeIdCardResult,
  payload: ChangePersonnelStatusParams,
): AdoptedIdCardInfo {
  // OCR 接口同时可能在顶层和 mismatches 中返回识别值，这里优先取顶层字段，不完整时再从差异项兜底。
  return {
    idCardFrontUrl: payload.idCardFrontUrl,
    idCardBackUrl: payload.idCardBackUrl,
    userName: result.userName || getRecognizedValue(result, "人员姓名"),
    idCardNo: result.idCardNo || getRecognizedValue(result, "身份证号"),
  };
}

function hasCurrentIdCardOcrDecision(
  decision: IdCardOcrDecision | null,
  payload: ChangePersonnelStatusParams,
) {
  // 采用或暂不处理的选择只对同一组身份证图片生效；换图后必须重新走 OCR 校验。
  return Boolean(
    decision &&
      decision.idCardFrontUrl === payload.idCardFrontUrl &&
      decision.idCardBackUrl === payload.idCardBackUrl,
  );
}

function getSingleUploadFileList(event?: { fileList?: UploadFile[] }) {
  return event?.fileList?.slice(-1) ?? [];
}

function getContractUploadFileIcon(file: UploadFile) {
  const fileName = file.name || file.url || "";
  const fileType = file.type || (file.originFileObj as File | undefined)?.type || "";

  // 合同上传支持 PDF/Word/图片，列表不要依赖图片缩略图，按文件类型展示通用合同图标。
  if (/\.docx?$/i.test(fileName) || fileType.includes("word") || fileType.includes("msword")) {
    return Icons.personnelContractWordFileIcon;
  }

  if (fileType.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(fileName)) {
    return Icons.personnelContractImageFileIcon;
  }

  return Icons.personnelContractPdfFileIcon;
}

type IdCardUploadSlotProps = {
  fileList?: UploadFile[];
  label: string;
  onChange?: UploadProps["onChange"];
  placeholderSrc: string;
};

function IdCardUploadSlot({
  fileList,
  label,
  onChange,
  placeholderSrc,
}: IdCardUploadSlotProps) {
  const [previewSrc, setPreviewSrc] = useState<string>(placeholderSrc);
  const hasUploadedFile = Boolean(fileList?.length);
  const currentFile = fileList?.[0];

  useEffect(() => {
    let cancelled = false;

    async function syncPreview() {
      const existingPreview = resolveUploadFileUrl(currentFile);

      if (existingPreview) {
        if (!cancelled) {
          setPreviewSrc(existingPreview);
        }
        return;
      }

      if (currentFile?.originFileObj instanceof File) {
        const nextPreview = await readFileAsDataUrl(currentFile.originFileObj);

        if (!cancelled) {
          setPreviewSrc(nextPreview || placeholderSrc);
        }
        return;
      }

      if (!cancelled) {
        setPreviewSrc(placeholderSrc);
      }
    }

    // 身份证上传槽是自定义卡片，需要主动同步本地预览，避免已选择文件后仍显示占位图。
    void syncPreview();

    return () => {
      cancelled = true;
    };
  }, [currentFile, placeholderSrc]);

  return (
    <Upload
      accept="image/*"
      beforeUpload={() => false}
      fileList={fileList}
      maxCount={1}
      onChange={onChange}
      showUploadList={false}
    >
      <div className="group cursor-pointer">
        <div
          className={classNames(
            "relative h-[68px] w-[108px] overflow-hidden rounded-[4px] border bg-[#F4F6FB] transition-colors",
            hasUploadedFile
              ? "border-[#D9DFEA]"
              : "border-dashed border-[#C7CCD8] group-hover:border-[#424BE3]",
          )}
        >
          <img
            alt={label}
            className="h-full w-full object-cover"
            src={previewSrc ?? placeholderSrc}
          />
          {!hasUploadedFile ? (
            <>
              <div className="absolute left-1/2 top-[8px] h-[22px] w-[22px] -translate-x-1/2 rounded-[2px] border-[#AEB6C5]" />
              <span
                aria-hidden
                className="absolute left-1/2 top-[9px] h-5 w-5 -translate-x-1/2 text-[#999999] transition-colors group-hover:text-[#424BE3]"
                dangerouslySetInnerHTML={{ __html: addAddNormSvg }}
              />
              {/* 身份证正反面提示只在未上传时展示，上传后缩略图不再覆盖提示文字。 */}
              <div className="absolute inset-0 flex items-center justify-center px-2 pt-5">
                <span
                  className="text-center text-[10px] font-medium leading-[14px] text-[#303133]"
                  style={{ textShadow: "0 1px 2px rgba(255, 255, 255, 0.72)" }}
                >
                  {label}
                </span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </Upload>
  );
}

function buildInitialValues(
  record: PersonnelDetailRecord,
): PersonnelChangeStatusFormValues {
  return {
    bankCardFileList: record.bankCardImageUrl
      ? [
          {
            uid: "bank-card",
            name: "银行卡.png",
            status: "done",
            url: record.bankCardImageUrl,
          },
        ]
      : [],
    bankCardNo: record.bankCardNo ?? "",
    bankName: record.bankName ?? "",
    clearAccounts:
      (record.clearAccounts as PersonnelClearAccounts | undefined) ?? "是",
    contractFileList: buildUploadFilesFromAttachments(record.contractFiles),
    contractSignedTime: record.contractSignedAt
      ? dayjs(record.contractSignedAt)
      : undefined,
    employeeNo: record.employeeNo ?? "",
    idCardNationalEmblemFileList: buildUploadFilesFromUrls(
      record.idCardImageUrls?.[0] ? [record.idCardImageUrls[0]] : [],
      "id-card-national-emblem",
    ),
    idCardPortraitFileList: buildUploadFilesFromUrls(
      record.idCardImageUrls?.[1] ? [record.idCardImageUrls[1]] : [],
      "id-card-portrait",
    ),
    insuranceFee: formatMoneyInput(record.insuranceFee),
    onboardedAt: record.onboardedAt ? dayjs(record.onboardedAt) : undefined,
    payeeName:
      record.paymentMethod === "他人代收"
        ? (record.payeeName ?? "")
        : record.payeeName ?? "",
    // 已签合同流转已入职时收款方式不再默认“本人收款”，未选择时按空态提交。
    paymentMethod: record.paymentMethod as PersonnelPaymentMethod | undefined,
    performanceFee: formatMoneyInput(record.performanceFee),
    proxyIdCardNo: record.proxyIdCardNo ?? "",
    proxyPhone: record.proxyPhone ?? "",
    remark:
      record.status === PERSON_STATUS.abandoned ? (record.remark ?? "") : "",
    resignedAt: record.resignedAt ? dayjs(record.resignedAt) : undefined,
    settlementSalary: formatMoneyInput(record.settlementSalary),
    transportFee: formatMoneyInput(record.transportFee),
    transportMode:
      (record.transportMode as PersonnelTransportMode | undefined) ?? "大巴",
  };
}

async function buildChangeStatusPayload(
  targetStatus: PersonStatus,
  values: PersonnelChangeStatusFormValues,
  record: PersonnelDetailRecord,
): Promise<ChangePersonnelStatusParams> {
  const targetStatusCode = getPersonStatusCode(targetStatus);

  if (!targetStatusCode) {
    throw new LocalSubmitError("目标状态编码不存在");
  }

  const payload: ChangePersonnelStatusParams = {
    targetStatus: targetStatusCode,
  };

  if (targetStatus === PERSON_STATUS.arrived) {
    // 身份证正面按人像面提交，背面按国徽面提交，避免把页面展示顺序误当成接口字段语义。
    payload.idCardFrontUrl = await resolveBusinessUploadUrl(
      values.idCardPortraitFileList?.[0],
      "身份证人像面",
    );
    payload.idCardBackUrl = await resolveBusinessUploadUrl(
      values.idCardNationalEmblemFileList?.[0],
      "身份证国徽面",
    );
    // 默认保留当前录入信息；用户在 OCR 差异弹窗采用识别信息后，提交前会覆盖为 true。
    payload.confirmOcrIdCard = false;
    payload.transportType = mapTransportTypeToCode(values.transportMode);

    if (values.transportMode === "大巴") {
      payload.transportCost = formatMoneyInput(values.transportFee);
    }
  }

  if (targetStatus === PERSON_STATUS.abandoned) {
    payload.abandonReason = values.remark?.trim() || "";
  }

  if (targetStatus === PERSON_STATUS.contracted) {
    const contractFileList = values.contractFileList ?? [];
    // 已面试流转已签合同时，合同签署时间按后端最新要求以 yyyy-MM-dd 提交。
    payload.contractSignedTime = values.contractSignedTime?.format("YYYY-MM-DD");
    payload.contractFileUrls = await Promise.all(
      contractFileList.map((file, index) =>
        resolveBusinessUploadUrl(file, `合同文件${index + 1}`),
      ),
    );
  }

  if (targetStatus === PERSON_STATUS.onboarded) {
    const employeeNo = values.employeeNo?.trim();
    const paymentMethodCode = mapPaymentMethodToCode(values.paymentMethod);
    const bankCardImageUrl = await resolveOptionalBusinessUploadUrl(
      values.bankCardFileList?.[0],
    );
    const payeeName = values.payeeName?.trim();
    const bankCardNo = values.bankCardNo?.trim();
    const bankName = values.bankName?.trim();
    const proxyIdCardNo = values.proxyIdCardNo?.trim();
    const proxyPhone = values.proxyPhone?.trim();

    payload.employmentDate = values.onboardedAt?.format("YYYY-MM-DD");
    payload.employeeNo = employeeNo || undefined;
    if (paymentMethodCode) {
      // 收款方式本身选填；一旦选择收款方式，除上传银行卡外的收款字段都由表单必填校验保证。
      payload.paymentMethod = paymentMethodCode;
      payload.bankCardImageUrl = bankCardImageUrl;
      payload.payeeName = payeeName || undefined;
      payload.bankCardNo = bankCardNo || undefined;
      payload.bankName = bankName || undefined;

      if (values.paymentMethod === "他人代收") {
        payload.proxyIdCardNo = proxyIdCardNo || undefined;
        payload.proxyPhone = proxyPhone || undefined;
      }
    }
  }

  if (targetStatus === PERSON_STATUS.resigned) {
    payload.resignationDate = values.resignedAt?.format("YYYY-MM-DD");
    payload.settled = mapClearAccountsToCode(values.clearAccounts);

    if (values.clearAccounts === "是") {
      payload.settlementSalary = formatMoneyInput(values.settlementSalary);
      payload.insuranceExpense = formatMoneyInput(values.insuranceFee);
      payload.performanceExpense = formatMoneyInput(values.performanceFee);
    }
  }

  return payload;
}

function ReadonlyFormInput({
  label,
  value,
  labelWidth,
  withTooltip = false,
}: {
  label: string;
  value?: string;
  labelWidth?: number;
  withTooltip?: boolean;
}) {
  const displayValue = value || "--";

  if (withTooltip) {
    return (
      <FormField
        className="zxd-form-field-readonly"
        controlWidth={controlWidth}
        label={label}
        labelWidth={labelWidth || 80}
      >
        {/* 更改状态中的长姓名保持单行省略，悬浮时通过 Tooltip 展示完整内容。 */}
        <Tooltip title={displayValue} placement="topLeft">
          <div className="w-full min-w-0 truncate text-[14px] leading-[22px] text-[#141414]">
            {displayValue}
          </div>
        </Tooltip>
      </FormField>
    );
  }

  return (
    <FormInput
      controlWidth={controlWidth}
      inputProps={{ readOnly: true, value: displayValue }}
      label={label}
      labelWidth={labelWidth || 80}
    />
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="text-[16px] font-semibold leading-6 text-[#181E29]">
      {title}
    </div>
  );
}

function IdCardOcrMismatchModal({
  mismatches,
  onAdopt,
  onCancel,
  onKeepCurrent,
  open,
}: {
  mismatches: RecognizeIdCardMismatchItem[];
  onAdopt: () => void;
  onCancel: () => void;
  onKeepCurrent: () => void;
  open: boolean;
}) {
  const nameMismatch = getMismatchByFieldName(mismatches, "人员姓名");
  const idCardMismatch = getMismatchByFieldName(mismatches, "身份证号");
  const renderCompareItem = (label: string, value?: string) => (
    <FormField
      className="!mb-3 zxd-form-field-readonly"
      controlWidth={260}
      label={label}
      labelWidth={92}
    >
      <div className="min-h-[22px] break-all text-[14px] leading-[22px] text-[#141414]">
        {value || "-"}
      </div>
    </FormField>
  );

  return (
    <Modal
      centered
      className="zxd-form-modal"
      footer={
        <div className="zxd-form-modal-footer">
          <DefaultButton className="!w-fit !px-4" onClick={onKeepCurrent}>
            暂不处理
          </DefaultButton>
          <PrimaryButton className="!w-fit !px-4" onClick={onAdopt}>
            采用识别信息
          </PrimaryButton>
        </div>
      }
      maskClosable={false}
      open={open}
      styles={{ mask: { backgroundColor: "rgba(0,0,0,0.5)" } }}
      title="提示"
      width={440}
      onCancel={onCancel}
    >
      <div className="rounded-[6px] bg-[#F8FAFC] p-3">
        <div className="flex items-start gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            fill="none"
            version="1.1"
            width="22"
            height="22"
            viewBox="0 0 22 22"
          >
            <path
              d="M20.625,11.0000029C20.625002,5.6842628,16.315742999999998,1.3750016265105,11.0000029,1.3750000000015095C5.6842628,1.3749970549466,1.3750016265105,5.6842566,1.3750000000015095,10.9999971C1.3749970549466,16.315739,5.6842566,20.624998,10.9999971,20.625C16.315739,20.625002,20.624998,16.315742999999998,20.625,11.0000029ZM7.7974963,6.802865C7.7974963,6.802865,11.0000162,10.0247831,11.0000162,10.0247831C11.0000162,10.0247831,14.202537,6.802865,14.202537,6.802865C14.202537,6.802865,15.177739,7.7721977,15.177739,7.7721977C15.177739,7.7721977,11.969366,11.0000038,11.969366,11.0000038C11.969366,11.0000038,15.177728,14.227798,15.177728,14.227798C15.177728,14.227798,14.202524,15.197129,14.202524,15.197129C14.202524,15.197129,11.0000153,11.975224,11.0000153,11.975224C11.0000153,11.975224,7.7975092,15.197129,7.7975092,15.197129C7.7975092,15.197129,6.8223052,14.227797,6.8223052,14.227797C6.8223052,14.227797,10.0306673,11.0000038,10.0306673,11.0000038C10.0306673,11.0000038,6.8222933,7.7721968,6.8222933,7.7721968C6.8222933,7.7721968,7.7974963,6.802865,7.7974963,6.802865Z"
              fill="#F65159"
              fillOpacity="1"
            />
          </svg>
          <div>
            <div className="text-[16px] leading-6 text-[#181E29]">
              身份证信息检验不一致
            </div>
            <div className="mt-2 text-[14px] leading-[22px] text-[#818999]">
              系统识别到身份证信息与原录入信息存在差异，请核对并修改
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {nameMismatch ? (
          <div>
            <div className="text-[14px] font-semibold leading-[22px] text-[#333333]">
              人员姓名
            </div>
            <div className="mt-4">
              {renderCompareItem("录入信息", nameMismatch.currentValue)}
              {renderCompareItem("身份证信息", nameMismatch.recognizedValue)}
            </div>
          </div>
        ) : null}

        {idCardMismatch ? (
          <div>
            <div className="text-[14px] font-semibold leading-[22px] text-[#333333]">
              身份证号
            </div>
            <div className="mt-4">
              {renderCompareItem("录入信息", idCardMismatch.currentValue)}
              {renderCompareItem("身份证信息", idCardMismatch.recognizedValue)}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

export function PersonnelChangeStatusPanel({
  onCancel,
  onSuccess,
  record,
}: PersonnelChangeStatusPanelProps) {
  const [form] = Form.useForm<PersonnelChangeStatusFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [bankCardRecognizing, setBankCardRecognizing] = useState(false);
  const [remainingWageAdvanceAmount, setRemainingWageAdvanceAmount] =
    useState<string>();
  const [pendingIdCardConfirm, setPendingIdCardConfirm] =
    useState<PendingIdCardConfirmState | null>(null);
  const [idCardOcrDecision, setIdCardOcrDecision] =
    useState<IdCardOcrDecision | null>(null);
  const nextStatuses = useMemo(
    () => getNextPersonStatuses(record.status),
    [record.status],
  );
  const [selectedTargetStatus, setSelectedTargetStatus] =
    useState<PersonStatus>(nextStatuses[0] ?? record.status);

  const paymentMethod = Form.useWatch("paymentMethod", form);
  const clearAccounts = Form.useWatch("clearAccounts", form) ?? "是";
  const transportMode = Form.useWatch("transportMode", form) ?? "大巴";
  const settlementSalaryInput = Form.useWatch("settlementSalary", form);

  const resignedAdvanceAmount = record.resignedAdvanceAmount ?? record.advanceAmount;
  const wageAdvanceAmount = remainingWageAdvanceAmount;
  const actualSalary = useMemo(() => {
    if (
      selectedTargetStatus !== PERSON_STATUS.resigned ||
      clearAccounts !== "是"
    ) {
      return record.actualSalary ?? "--";
    }

    if (!hasMoneyValue(settlementSalaryInput) && !hasMoneyValue(wageAdvanceAmount)) {
      return "--";
    }

    // 实发工资需要随录入的结算工资实时展示，后端空值只在计算时按 0 处理，避免出现 NaN/null。
    return toFixedMoney(parseMoney(settlementSalaryInput) + parseMoney(wageAdvanceAmount));
  }, [
    clearAccounts,
    record.actualSalary,
    selectedTargetStatus,
    settlementSalaryInput,
    wageAdvanceAmount,
  ]);

  useEffect(() => {
    const defaultTargetStatus = nextStatuses[0] ?? record.status;
    setSelectedTargetStatus(defaultTargetStatus);
    setPendingIdCardConfirm(null);
    setIdCardOcrDecision(null);
    form.resetFields();
    form.setFieldsValue(buildInitialValues(record));
  }, [form, nextStatuses, record]);

  useEffect(() => {
    if (selectedTargetStatus !== PERSON_STATUS.resigned || clearAccounts !== "是") {
      setRemainingWageAdvanceAmount(undefined);
      return;
    }

    let active = true;

    // 已入职流转已离职时，“工资支出”没有详情字段，必须单独读取剩余金额接口且不传 costType。
    getAdvanceRemainingAmount({ channelUserId: record.id, costType: "3" })
      .then((amount) => {
        if (active) {
          setRemainingWageAdvanceAmount(amount);
        }
      })
      .catch(() => {
        if (active) {
          setRemainingWageAdvanceAmount(undefined);
        }
      });

    return () => {
      active = false;
    };
  }, [clearAccounts, record.id, selectedTargetStatus]);

  useEffect(() => {
    if (paymentMethod !== "本人收款") {
      return;
    }

    // 本人收款只清理代收人扩展字段，不再自动填入人员姓名作为收款人。
    form.setFieldsValue({
      proxyIdCardNo: "",
      proxyPhone: "",
    });
  }, [form, paymentMethod]);

  useEffect(() => {
    if (transportMode !== "自驾") {
      return;
    }

    form.setFieldsValue({
      transportFee: "",
    });
  }, [form, transportMode]);

  const handleTargetStatusChange = (targetStatus: PersonStatus) => {
    setSelectedTargetStatus(targetStatus);
    setPendingIdCardConfirm(null);
    setIdCardOcrDecision(null);
    form.resetFields();
    form.setFieldsValue(buildInitialValues(record));
  };

  const submitChangeStatusPayload = async (
    payload: ChangePersonnelStatusParams,
  ) => {
    await changePersonnelStatus(record.id, payload);
    message.success("更改状态成功");
    try {
      // 所有状态变更成功后都先通知外层重新请求列表接口，再关闭抽屉回到列表。
      await onSuccess?.();
    } finally {
      onCancel();
    }
  };

  const handleSubmit = async (values: PersonnelChangeStatusFormValues) => {
    if (nextStatuses.length === 0) {
      return;
    }

    try {
      setSubmitting(true);
      // 身份证重复、政策不完整等业务异常以后端状态机校验为准，前端不再根据列表标记提前拦截。
      const payload = await buildChangeStatusPayload(
        selectedTargetStatus,
        values,
        record,
      );
      const hasCurrentIdCardDecision =
        selectedTargetStatus === PERSON_STATUS.arrived &&
        hasCurrentIdCardOcrDecision(idCardOcrDecision, payload);

      if (
        selectedTargetStatus === PERSON_STATUS.arrived &&
        !hasCurrentIdCardDecision
      ) {
        await waitForIdCardOcrReady();
        // 身份证上传齐全后先调用 OCR 校验；信息不一致时按设计稿弹出确认弹窗，暂缓状态流转提交。
        const idCardOcrResult = await recognizePersonnelIdCard(record.id, {
          frontUrl: payload.idCardFrontUrl ?? "",
          backUrl: payload.idCardBackUrl ?? "",
        });

        if (idCardOcrResult && idCardOcrResult.consistent === false) {
          setPendingIdCardConfirm({
            payload,
            mismatches: idCardOcrResult.mismatches ?? [],
            recognizedInfo: buildAdoptedIdCardInfo(idCardOcrResult, payload),
          });
          return;
        }
      }

      if (hasCurrentIdCardDecision) {
        // 已确认的选择随状态流转一次性提交，不再额外调用身份证 OCR confirm 接口。
        payload.confirmOcrIdCard = idCardOcrDecision?.confirmOcrIdCard ?? false;
      }

      await submitChangeStatusPayload(payload);
    } catch (error) {
      if (error instanceof LocalSubmitError) {
        message.error(error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeepCurrentIdCardInfo = () => {
    if (!pendingIdCardConfirm) {
      return;
    }

    // 暂不处理仅记录保留原信息的选择，返回主表单后仍需再次点击“确定”才发起状态流转。
    setIdCardOcrDecision({
      idCardFrontUrl: pendingIdCardConfirm.payload.idCardFrontUrl,
      idCardBackUrl: pendingIdCardConfirm.payload.idCardBackUrl,
      confirmOcrIdCard: false,
    });
    setPendingIdCardConfirm(null);
  };

  const handleAdoptRecognizedIdCardInfo = () => {
    if (!pendingIdCardConfirm) {
      return;
    }

    // 点击采用只更新前端展示并记录选择；真正点击“确定”时通过状态流转字段通知后端覆盖。
    setIdCardOcrDecision({
      ...pendingIdCardConfirm.recognizedInfo,
      confirmOcrIdCard: true,
    });
    setPendingIdCardConfirm(null);
    message.success("已采用识别信息，请再次确认更改状态");
  };

  const handleBankCardUploadChange = async (info: {
    fileList: UploadFile[];
  }) => {
    const nextFile = info.fileList[0];

    if (!nextFile || nextFile.status === "uploading") {
      return;
    }

    const imageUrl = getUploadedFileUrl(nextFile);

    if (!imageUrl || isLocalPreviewUrl(imageUrl)) {
      return;
    }

    try {
      setBankCardRecognizing(true);
      // 银行卡上传完成后立即调用 OCR，页面只回填后端明确返回的卡号和开户银行名称。
      const result = await recognizePersonnelBankCard(record.id, { imageUrl });

      form.setFieldsValue({
        bankCardNo: result?.bankCardNo ?? form.getFieldValue("bankCardNo"),
        bankName: result?.bankName ?? form.getFieldValue("bankName"),
      });
    } catch {
      // OCR 接口业务异常由 request 拦截器统一展示后端文案，这里只负责收起识别中的状态。
    } finally {
      setBankCardRecognizing(false);
    }
  };

  const displayedUserName = idCardOcrDecision?.confirmOcrIdCard
    ? idCardOcrDecision.userName || record.name
    : record.name;
  const displayedIdCardNo = idCardOcrDecision?.confirmOcrIdCard
    ? idCardOcrDecision.idCardNo || record.idCard
    : record.idCard;

  return (
    <Form<PersonnelChangeStatusFormValues>
      className="flex min-h-full flex-col"
      form={form}
      layout="horizontal"
      validateTrigger="onBlur"
      onFinish={handleSubmit}
    >
      {record.status !== "已离职" && record.status !== "放弃入职" && (
        <div className="rounded-[6px] border border-[#EFF0F2] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[14px] leading-[22px] text-[#495366]">
              状态流转
            </span>
            <span className="inline-flex py-1 min-w-[88px] h-[32px] items-center justify-center rounded-full bg-[#F1F3F7] px-6 text-[14px] font-semibold leading-[26px] text-[#181E29]">
              {record.status}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              xmlnsXlink="http://www.w3.org/1999/xlink"
              fill="none"
              version="1.1"
              width="24"
              height="24"
              viewBox="0 0 24 24"
            >
              <defs>
                <clipPath id="master_svg0_918_007567">
                  <rect x="0" y="0" width="24" height="24" rx="0" />
                </clipPath>
              </defs>
              <g clipPath="url(#master_svg0_918_007567)">
                <path
                  d="M17.099999,10.500000499999999L3,10.500000499999999L3,12.5L17.099999,12.5L14,15.6000004L15.4,17L20.9,11.499999500000001L15.5,6L14.099999,7.4000002L17.099999,10.500000499999999Z"
                  fill="#444444"
                  fillOpacity="1"
                />
              </g>
            </svg>
            <div className="flex flex-wrap items-center gap-5">
              {nextStatuses.map((status) => {
                const active = status === selectedTargetStatus;

                return (
                  <button
                    key={status}
                    className={classNames(
                      "inline-flex py-1 min-w-[88px] cursor-pointer h-[32px] items-center justify-center rounded-full border px-6 text-[14px] font-semibold leading-[26px]",
                      active
                        ? "border-[#636AE8] bg-[#636AE8] text-white"
                        : "border-[#636AE8] bg-white text-[#4A55FF]",
                    )}
                    style={{
                      background: active
                        ? "linear-gradient( 135deg, #3A43E1 0%, #8D97F8 100%), #424BE3"
                        : "white",
                    }}
                    type="button"
                    onClick={() => handleTargetStatusChange(status)}
                  >
                    <span>{status}</span>
                    {active && nextStatuses.length>1 && (
                      <span className="ml-3">
                        {
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            xmlnsXlink="http://www.w3.org/1999/xlink"
                            fill="none"
                            version="1.1"
                            width="10"
                            height="7"
                            viewBox="0 0 10 7"
                          >
                            <path
                              d="M3.6548221,7L0,3.4244604L0.7106598,2.7194242L3.6548221,5.6402879L9.28934,0L10,0.70503581L3.6548221,7Z"
                              fill="#FFFFFF"
                              fillOpacity="1"
                            />
                          </svg>
                        }
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div
        className={classNames(
          "mt-6 flex-1",
          (record.status === "已离职" || record.status === "放弃入职") &&
            "!mt-0",
        )}
      >
        <div className="space-y-4">
          <ReadonlyFormInput
            label="人员姓名"
            labelWidth={
              record.status === PERSON_STATUS.departed &&
              selectedTargetStatus === PERSON_STATUS.arrived
                ? 100
                : 80
            }
            value={displayedUserName}
            withTooltip
          />
          {selectedTargetStatus === PERSON_STATUS.resigned ? (
            <ReadonlyFormInput label="当前状态" value={record.status} />
          ) : null}
          <ReadonlyFormInput labelWidth={record.status === PERSON_STATUS.departed &&
          selectedTargetStatus === PERSON_STATUS.arrived ? 100 : 80} label="身份证号" value={displayedIdCardNo} />
          {selectedTargetStatus === PERSON_STATUS.resigned ? (
            <ReadonlyFormInput  label="员工编号" value={record.employeeNo} />
          ) : null}
        </div>

        <div className="mt-4">
          {record.status === PERSON_STATUS.departed &&
          selectedTargetStatus === PERSON_STATUS.arrived ? (
            <>
              <FormField
                controlWidth={controlWidth}
                label="身份证照片"
                labelWidth={100}
                required
              >
                <div className="flex flex-wrap items-start gap-4 pt-1">
                  <Form.Item<PersonnelChangeStatusFormValues>
                    className="mb-0"
                    getValueFromEvent={getSingleUploadFileList}
                    name="idCardPortraitFileList"
                    rules={[
                      {
                        required: true,
                        type: "array",
                        min: 1,
                        message: "请上传身份证人像面",
                      },
                    ]}
                    valuePropName="fileList"
                  >
                    <IdCardUploadSlot
                      label="身份证人像面"
                      placeholderSrc={idCardPortraitPlaceholder}
                    />
                  </Form.Item>
                  <Form.Item<PersonnelChangeStatusFormValues>
                    className="mb-0"
                    getValueFromEvent={getSingleUploadFileList}
                    name="idCardNationalEmblemFileList"
                    rules={[
                      {
                        required: true,
                        type: "array",
                        min: 1,
                        message: "请上传身份证国徽面",
                      },
                    ]}
                    valuePropName="fileList"
                  >
                    <IdCardUploadSlot
                      label="身份证国徽面"
                      placeholderSrc={idCardNationalEmblemPlaceholder}
                    />
                  </Form.Item>
                </div>
              </FormField>
              <FormRadioGroup
                controlWidth={controlWidth}
                label="交通方式"
                labelWidth={100}
                name="transportMode"
                required
                radioGroupProps={{
                  className: "!flex gap-10",
                  options: personnelTransportModeOptions,
                }}
                rules={[{ required: true, message: "请选择交通方式" }]}
              />
              {transportMode === "大巴" ? (
                <FormInput
                  controlWidth={controlWidth}
                  inputProps={{ placeholder: "请输入交通费用" }}
                  label="交通费用"
                  labelWidth={100}
                  name="transportFee"
                  required
                  rules={[
                    {
                      required: true,
                      whitespace: true,
                      message: "请输入交通费用",
                    },
                    createMoneyRule("请输入正确的交通费用"),
                  ]}
                />
              ) : null}
            </>
          ) : null}

          {selectedTargetStatus === PERSON_STATUS.abandoned ? (
            <FormTextarea
              controlWidth={controlWidth}
              label="备注"
              labelWidth={labelWidth}
              name="remark"
              required={false}
              rules={[
                { max: 1000, message: "备注最多输入1000字" },
              ]}
              textareaProps={{
                maxLength: 1000,
                placeholder: "请输入原因",
                rows: 6,
                readOnly: record.status === "放弃入职",
                showCount: true,
              }}
            />
          ) : null}

          {record.status === PERSON_STATUS.interviewed &&
          selectedTargetStatus === PERSON_STATUS.contracted ? (
            <>
              <FormField
                controlWidth={controlWidth}
                label="签署时间"
                labelWidth={80}
                name="contractSignedTime"
                required
                rules={[{ required: true, message: "请选择签署时间" }]}
              >
                <DatePickerX
                  allowClear
                  className="w-full"
                  placeholder="请选择签署时间"
                />
              </FormField>
              <FormField
                controlWidth={controlWidth}
                getValueFromEvent={(event) => event?.fileList ?? []}
                label="上传合同"
                labelWidth={80}
                name="contractFileList"
                required
                rules={[
                  {
                    required: true,
                    type: "array",
                    min: 1,
                    message: "请上传合同",
                  },
                ]}
                valuePropName="fileList"
              >
                <BusinessLicenseUpload
                  accept=".pdf,.doc,.docx,image/*"
                  actionText="上传文件"
                  alt="合同文件上传"
                  className="zxd-contract-upload"
                  disablePreview
                  iconRender={getContractUploadFileIcon}
                  isImageUrl={() => false}
                  maxCount={10}
                  maxCountMessage="最多上传10个文件"
                  multiple
                  showUploadList={{
                    showDownloadIcon: false,
                    // 合同可能是 PDF/Word，上传列表只展示文件名和删除入口，不再打开图片预览。
                    showPreviewIcon: false,
                    showRemoveIcon: true,
                  }}
                  storageMode="TOS"
                  useServerUpload
                  variant="compact"
                />
              </FormField>
            </>
          ) : null}

          {record.status === PERSON_STATUS.contracted &&
          selectedTargetStatus === PERSON_STATUS.onboarded ? (
            <>
              <FormField
                controlWidth={controlWidth}
                label="入职时间"
                labelWidth={labelWidth}
                name="onboardedAt"
                required
                rules={[{ required: true, message: "请选择入职时间" }]}
              >
                <DatePickerX
                  allowClear
                  className="w-full"
                  placeholder="请选择入职时间"
                />
              </FormField>
              <FormInput
                controlWidth={controlWidth}
                inputProps={{ placeholder: "请输入员工编号" }}
                label="员工编号"
                labelWidth={labelWidth}
                name="employeeNo"
              />

              <div className="mb-4 mt-[30px] border-b border-[#EDEFF4] pb-[14px]">
                <SectionTitle title="收款信息" />
              </div>
              <FormRadioGroup
                controlWidth={controlWidth}
                label="收款方式"
                labelWidth={labelWidth}
                name="paymentMethod"
                radioGroupProps={{ options: personnelPaymentMethodOptions }}
              />
              {paymentMethod ? (
                <>
                  <FormField
                    controlWidth={controlWidth}
                    getValueFromEvent={(event) => event?.fileList?.slice(-1) ?? []}
                    label="上传银行卡"
                    labelWidth={labelWidth}
                    name="bankCardFileList"
                    valuePropName="fileList"
                  >
                    <BusinessLicenseUpload
                      maxCount={1}
                      storageMode="TOS"
                      actionText={<span className="text-[#A2ABBD]">上传后自动识别银行卡号和开户银行</span>}
                      alt="银行卡上传"
                      description={<span><span className="text-[#424BE3]">{'点击上传'}</span>带银行卡号的一面</span>}
                      useServerUpload
                      onChange={(info) => void handleBankCardUploadChange(info)}
                    />
                  </FormField>
                  <FormInput
                    controlWidth={controlWidth}
                    inputProps={{ placeholder: "请输入收款人姓名" }}
                    label="收款人"
                    labelWidth={labelWidth}
                    name="payeeName"
                    required
                    rules={[{ required: true, whitespace: true, message: "请输入收款人姓名" }]}
                  />
                  <FormInput
                    controlWidth={controlWidth}
                    inputProps={{
                      disabled: bankCardRecognizing,
                      placeholder: bankCardRecognizing
                        ? "银行卡识别中"
                        : "请输入员工银行卡号",
                    }}
                    label="银行卡号"
                    labelWidth={labelWidth}
                    name="bankCardNo"
                    required
                    rules={[{ required: true, whitespace: true, message: "请输入员工银行卡号" }]}
                  />
                  <FormInput
                    controlWidth={controlWidth}
                    inputProps={{
                      disabled: bankCardRecognizing,
                      placeholder: bankCardRecognizing
                        ? "银行卡识别中"
                        : "请输入所属银行，例如：中国银行",
                    }}
                    label="所属银行"
                    labelWidth={labelWidth}
                    name="bankName"
                    required
                    rules={[{ required: true, whitespace: true, message: "请输入所属银行" }]}
                  />
                  {paymentMethod === "他人代收" ? (
                    <>
                      <FormInput
                        controlWidth={controlWidth}
                        inputProps={{
                          maxLength: 18,
                          placeholder: "请输入代收人身份证号",
                        }}
                        label="身份证号"
                        labelWidth={labelWidth}
                        name="proxyIdCardNo"
                        required
                        rules={[
                          {
                            required: true,
                            whitespace: true,
                            message: "请输入代收人身份证号",
                          },
                          {
                            validator: async (_: unknown, value?: string) => {
                              const normalized = value?.trim();

                              if (!normalized) {
                                return;
                              }

                              if (!validators.idCard.test(normalized)) {
                                throw new Error("请输入正确的代收人身份证号");
                              }
                            },
                          },
                        ]}
                      />
                      <FormInput
                        controlWidth={controlWidth}
                        inputProps={{
                          maxLength: 20,
                          placeholder: "请输入代收人联系方式",
                        }}
                        label="联系方式"
                        labelWidth={labelWidth}
                        name="proxyPhone"
                        required
                        rules={[
                          {
                            required: true,
                            whitespace: true,
                            message: "请输入代收人联系方式",
                          },
                          createContactPhoneRule("请输入正确的代收人联系方式"),
                        ]}
                      />
                    </>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}

          {record.status === PERSON_STATUS.onboarded &&
          selectedTargetStatus === PERSON_STATUS.resigned ? (
            <>
              <FormField
                controlWidth={controlWidth}
                label="离职时间"
                labelWidth={labelWidth}
                name="resignedAt"
                required
                rules={[{ required: true, message: "请选择离职时间" }]}
              >
                <DatePickerX
                  allowClear
                  className="w-full"
                  placeholder="请选择离职时间"
                />
              </FormField>
              <FormSelect<PersonnelClearAccounts>
                controlWidth={controlWidth}
                label="离职账清"
                labelWidth={labelWidth}
                name="clearAccounts"
                required
                rules={[{ required: true, message: "请选择离职账清" }]}
                selectProps={{
                  allowClear: false,
                  options: personnelClearAccountsOptions,
                  placeholder: "请选择离职账清",
                }}
              />
              {clearAccounts === "是" ? (
                <>
                  <FormInput
                    controlWidth={controlWidth}
                    getValueFromEvent={(event) => normalizeMoneyInput(event?.target?.value)}
                    inputProps={{ placeholder: "请输入结算工资" }}
                    label="结算工资"
                    labelWidth={labelWidth}
                    name="settlementSalary"
                    required
                    rules={[
                      {
                        required: true,
                        whitespace: true,
                        message: "请输入结算工资",
                      },
                      createMoneyRule("请输入正确的结算工资"),
                    ]}
                  />
                  <FormInput
                    controlWidth={controlWidth}
                    getValueFromEvent={(event) => normalizeMoneyInput(event?.target?.value)}
                    inputProps={{ placeholder: "请输入保险支出" }}
                    label="保险支出"
                    labelWidth={labelWidth}
                    name="insuranceFee"
                    required
                    rules={[
                      {
                        required: true,
                        whitespace: true,
                        message: "请输入保险支出",
                      },
                      createMoneyRule("请输入正确的保险支出"),
                    ]}
                  />
                  <FormInput
                    controlWidth={controlWidth}
                    getValueFromEvent={(event) => normalizeMoneyInput(event?.target?.value)}
                    inputProps={{ placeholder: "请输入绩效支出" }}
                    label="绩效支出"
                    labelWidth={labelWidth}
                    name="performanceFee"
                    required
                    rules={[
                      {
                        required: true,
                        whitespace: true,
                        message: "请输入绩效支出",
                      },
                      createMoneyRule("请输入正确的绩效支出"),
                    ]}
                  />
                  <div className="space-y-4 pt-2">
                    <ReadonlyFormInput
                      label="垫付金额"
                      value={resignedAdvanceAmount ?? "--"}
                    />
                    <ReadonlyFormInput
                      label="工资支出"
                      value={wageAdvanceAmount ?? "--"}
                    />
                    <ReadonlyFormInput label="实发工资" value={actualSalary} />
                  </div>
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {record.status !== "已离职" && record.status !== "放弃入职" && (
        <div className="zxd-form-drawer-footer sticky bottom-[-24px] z-10 -mb-6 -mx-6 mt-8 flex shrink-0 items-center gap-3 bg-white px-8 py-4 shadow-[0_-6px_16px_rgba(24,30,41,0.06)]">
          <DefaultButton className="!w-fit !px-[30px]" onClick={onCancel}>
            取消
          </DefaultButton>
          <PrimaryButton
            className="!w-fit !px-[30px]"
            disabled={nextStatuses.length === 0}
            loading={submitting}
            onClick={() => void form.submit()}
          >
            确定
          </PrimaryButton>
        </div>
      )}

      <IdCardOcrMismatchModal
        mismatches={pendingIdCardConfirm?.mismatches ?? []}
        open={Boolean(pendingIdCardConfirm)}
        onAdopt={handleAdoptRecognizedIdCardInfo}
        onCancel={() => setPendingIdCardConfirm(null)}
        onKeepCurrent={handleKeepCurrentIdCardInfo}
      />
    </Form>
  );
}
