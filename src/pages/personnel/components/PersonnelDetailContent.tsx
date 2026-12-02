import { EyeOutlined, FileOutlined } from "@ant-design/icons";
import classNames from "classnames";
import type { ReactNode } from "react";
import type {
  PersonnelDetailRecord,
  PersonnelFileAttachment,
} from "@/domain/personnel/types";
import Icons from "@/icons/Icons";
import { triggerRemoteFileDownload } from "@/utils/download";
import { Tooltip, Image } from "antd";

interface InfoField {
  label: string;
  value?: string;
  valueNode?: ReactNode;
}

function SectionIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      fill="none"
      version="1.1"
      width="12.72119140625"
      height="13.998046875"
      viewBox="0 0 12.72119140625 13.998046875"
    >
      <g>
        <path
          d="M3.1801758,2.5443115C3.1801758,2.8955078,3.4649048,3.1802976,3.8162231,3.1802976C4.1674805,3.1802976,4.4522095,2.8955078,4.4522095,2.5443115L4.4522095,2.2252197L8.2685547,2.2252197L8.2685547,2.5443115C8.2685547,2.8955078,8.5533447,3.1802976,8.9046021,3.1802976C9.2558594,3.1802976,9.5405884,2.8955078,9.5405884,2.5443115L9.5405884,2.2943797C10.136351,2.3940663,10.541277,2.5862606,10.816284,2.8922119C11.242188,3.3659666,11.449097,4.2192383,11.449097,5.5009766L11.449097,9.4318848C11.449097,10.744019,11.280456,11.502563,10.884826,11.96814C10.445374,12.48584,9.6138916,12.726807,8.2687988,12.726807L4.4524536,12.726807C3.1071777,12.726807,2.276001,12.48584,1.8363036,11.96814C1.4407959,11.502563,1.2721558,10.744019,1.2721558,9.4318848L1.2721558,5.5009766C1.2721558,4.2203369,1.4790648,3.3677976,1.904663,2.8950195C2.1790192,2.5900061,2.5839932,2.397424,3.1801758,2.2962554L3.1801758,2.5443115ZM4.4522095,0.953125L4.4522095,0.63598633C4.4522095,0.28479004,4.1674805,0,3.8162231,0C3.4649048,0,3.1801758,0.28479004,3.1801758,0.63598633L3.1801758,1.0084133C2.4112134,1.1092221,1.5747621,1.3599266,0.95928955,2.0439453C0.30480954,2.770874,0,3.8693845,0,5.5009766L0,9.4318848C0,10.588867,0.10302734,11.892822,0.86688232,12.79187C1.5662842,13.615479,2.7058716,13.998779,4.4524536,13.998779L8.2687988,13.998779C10.015503,13.998779,11.154785,13.615479,11.85437,12.79187C12.618224,11.892822,12.72119,10.588867,12.72119,9.4318848L12.72119,5.5009766C12.72119,3.8686523,12.416503,2.7695312,11.762329,2.041748C11.247892,1.4694438,10.549287,1.1411984,9.5405884,1.0084788L9.5405884,0.63598633C9.5405884,0.28479004,9.2558594,0,8.9046021,0C8.5533447,0,8.2685547,0.28479004,8.2685547,0.63598633L8.2685547,0.953125L4.4522095,0.953125ZM3.180542,8.2681885L8.2689819,8.2681885C8.6203003,8.2681885,8.9050293,7.9833984,8.9050293,7.6320801C8.9050293,7.2808838,8.6203003,6.9960938,8.2689819,6.9960938L3.180542,6.9960938C2.8292236,6.9960938,2.5444336,7.2808838,2.5444336,7.6320801C2.5444336,7.9833984,2.8292236,8.2681885,3.180542,8.2681885ZM3.180542,10.81311L6.3607788,10.81311C6.7121582,10.81311,6.9968872,10.52832,6.9968872,10.177002C6.9968872,9.8256836,6.7121582,9.5410156,6.3607788,9.5410156L3.180542,9.5410156C2.8292236,9.5410156,2.5444336,9.8256836,2.5444336,10.177002C2.5444336,10.52832,2.8292236,10.81311,3.180542,10.81311Z"
          fillRule="evenodd"
          fill="#151B26"
          fillOpacity="1"
        />
      </g>
    </svg>
  );
}

function FileTypeBadge({ type }: { type: PersonnelFileAttachment["type"] }) {
  const config = {
    word: Icons.personnelContractWordFileIcon,
    pdf: Icons.personnelContractPdfFileIcon,
    image: Icons.personnelContractImageFileIcon,
    file: Icons.personnelContractImageFileIcon,
  }[type];

  return (
    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
      {config}
    </span>
  );
}

function ContractFileLink({ file }: { file: PersonnelFileAttachment }) {
  const handleDownload = () => {
    // 人员详情合同附件沿用接口返回的真实 URL 下载，避免页面重新拼接或假设文件路径规则。
    triggerRemoteFileDownload(file.url, file.name);
  };

  return (
    <Tooltip title={file.name}>
      <button
        type="button"
        className="cursor-pointer break-all border-0 bg-transparent p-0 text-left text-[#4A55FF] hover:text-[#6C75FF]"
        onClick={handleDownload}
      >
        {file.name.length <= 40
          ? file.name
          : `${file.name.substring(0, 40)}...`}
      </button>
    </Tooltip>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <div className="mb-3 flex items-center gap-2 border-b border-[#edeff4] pb-3 text-[#181e29]">
        <SectionIcon />
        <span className="text-[14px] font-bold leading-5 text-[rgba(0,0,0,0.9)]">
          {title}
        </span>
      </div>
      {children}
    </section>
  );
}

function FieldItem({ label, value, valueNode }: InfoField) {
  return (
    <div className="flex min-w-0 items-start gap-3 text-sm leading-[22px]">
      <span className="shrink-0 text-[#495366]">{label}</span>
      <Tooltip title={(valueNode ?? value) ? (valueNode ?? value) : "-"}>
        <div className="min-w-0 flex-1 break-all text-ellipsis  whitespace-nowrap overflow-hidden flex-nowrap text-[#141414]">
          {(valueNode ?? value) ? (valueNode ?? value) : "-"}
        </div>
      </Tooltip>
    </div>
  );
}

function InfoCard({
  fields,
  columns = 2,
  extra,
}: {
  fields: InfoField[];
  columns?: 1 | 2;
  extra?: ReactNode;
}) {
  return (
    <div
      className={classNames(
        "grid gap-x-12 gap-y-4 rounded-[6px] bg-[#f7f8fa] px-6 py-3",
        {
          "grid-cols-1": columns === 1,
          "grid-cols-2": columns === 2,
        },
      )}
    >
      {fields.map((field) => (
        <FieldItem key={field.label} {...field} />
      ))}
      {extra}
    </div>
  );
}

function PolicyTable({
  rows,
}: {
  rows: Array<{ label: string; value?: string }>;
}) {
  return (
    <div className="overflow-hidden rounded-[6px] border border-[#edeff4] bg-white">
      {rows.map((row, index) => (
        <div
          key={row.label}
          className={classNames("grid grid-cols-[160px_minmax(0,1fr)]", {
            "border-t border-[#edeff4]": index > 0,
          })}
        >
          <div className="bg-[#f7f8fa] px-4 py-4 text-sm leading-[22px] text-[#495366]">
            {row.label}
          </div>
          <div className="whitespace-pre-wrap break-words px-4 py-4 text-sm leading-[22px] text-[#141414]">
            {/* 政策说明按后端原文展示，保留用户录入的换行并允许长内容自动折行。 */}
            {row.value || "--"}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PersonnelDetailContent({
  record,
}: {
  record: PersonnelDetailRecord;
}) {
  const basicFields: InfoField[] = [
    { label: "人员姓名", value: record.name },
    { label: "人员状态", value: record.status },
    { label: "所属工厂", value: record.factoryName },
    { label: "联系方式", value: record.phone },
    { label: "身份证号", value: record.idCard },
    { label: "员工编号", value: record.employeeNo },
    { label: "所属渠道", value: record.channelName },
    { label: "录入人", value: record.addName },
    { label: "备注说明", value: record.entryRemark },
    { label: "录入时间", value: record.createdAt },
    { label: "垫付金额", value: record.advanceAmount },
  ];

  const onboardFields: InfoField[] = [
    { label: "入职时间", value: record.onboardedAt },
    { label: "员工编号", value: record.employeeNo },
    { label: "收款方式", value: record.paymentMethod },
    { label: "收款人", value: record.payeeName },
    { label: "银行卡号", value: record.bankCardNo },
    { label: "所属银行", value: record.bankName },
  ];

  const proxyFields: InfoField[] = [
    { label: "身份证号", value: record.proxyIdCardNo },
    { label: "联系方式", value: record.proxyPhone },
  ];
  const isProxyPayment = record.paymentMethod === "他人代收";

  const resignedFields: InfoField[] = [
    { label: "离职时间", value: record.resignedAt },
    { label: "人走账清", value: record.clearAccounts },
    { label: "结算工资", value: record.settlementSalary },
    { label: "保险支出", value: record.insuranceFee },
    { label: "绩效支出", value: record.performanceFee },
    { label: "垫付金额", value: record.resignedAdvanceAmount },
    { label: "工资预支", value: record.wageAdvance },
    { label: "实发工资", value: record.actualSalary },
  ];

  const hasArrivalInfo = Boolean(
    record.idCardImageUrls?.length ||
    record.transportMode ||
    record.transportFee,
  );
  const hasContractInfo = Boolean(
    record.contractSignedAt || record.contractFiles?.length,
  );
  // 合同文件按类型分组：文档保留原下载样式，图片单独整行展示缩略图并支持点击预览。
  const contractDocumentFiles =
    record.contractFiles?.filter((file) => file.type !== "image") ?? [];
  const contractImageFiles =
    record.contractFiles?.filter((file) => file.type === "image") ?? [];
  const hasOnboardInfo =
    onboardFields.some((field) => field.value) ||
    (isProxyPayment && proxyFields.some((field) => field.value));
  const hasResignedInfo = resignedFields.some((field) => field.value);

  return (
    <>
      <Section title="基础信息">
        <InfoCard fields={basicFields} />
      </Section>

      <Section title="政策信息">
        <div className="mb-3 text-sm font-medium leading-[22px] text-[#333333]">
          人员政策
        </div>
        <PolicyTable
          rows={[
            { label: "政策类型", value: record.userPolicyType },
            { label: "政策说明", value: record.userPolicyDetail },
          ]}
        />

        <div className="mb-3 mt-4 text-sm font-medium leading-[22px] text-[#333333]">
          渠道政策
        </div>
        <PolicyTable
          rows={[{ label: "政策说明", value: record.channelPolicyDetail }]}
        />
      </Section>

      {hasArrivalInfo ? (
        <Section title="入厂信息">
          <div className="rounded-[6px] bg-[#f7f8fa] px-6 py-3">
            <div className="mb-4 flex items-start gap-3 text-sm leading-[22px]">
              <span className="shrink-0 text-[#495366]">身份证照片</span>
              <div className="flex flex-wrap gap-4">
                {record.idCardImageUrls?.map((url, index) => (
                  <Image
                    key={`${url}-${index}`}
                    className="overflow-hidden rounded-[4px] border border-[#edeff4]"
                    height={60}
                    preview={{ mask: "查看" }}
                    src={url}
                    width={96}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-12 gap-y-4">
              <FieldItem label="交通方式" value={record.transportMode} />
              <FieldItem label="交通费用" value={record.transportFee} />
            </div>
          </div>
        </Section>
      ) : null}

      {hasContractInfo ? (
        <Section title="合同信息">
          <div className="rounded-[6px] bg-[#f7f8fa] px-6 py-3">
            <div className="mb-4">
              <FieldItem label="签署时间" value={record.contractSignedAt} />
            </div>
            <div className="flex items-start gap-3 text-sm leading-[22px]">
              <span className="shrink-0 text-[#495366]">合同文件</span>
              <div className="min-w-0 flex-1">
                {contractDocumentFiles.length ? (
                  <div className="flex min-w-0 flex-wrap items-center gap-4">
                    {contractDocumentFiles.map((file) => (
                      <div
                        key={file.id}
                        className="flex min-w-0 items-center gap-2"
                      >
                        <FileTypeBadge type={file.type} />
                        <ContractFileLink file={file} />
                      </div>
                    ))}
                  </div>
                ) : null}
                {contractImageFiles.length ? (
                  <div
                    className={classNames(
                      "flex flex-wrap items-center gap-3",
                      contractDocumentFiles.length ? "mt-3" : "",
                    )}
                  >
                    {/* 合同图片悬浮时仅展示小眼睛，点击后仍使用 Antd 原图预览。 */}
                    {contractImageFiles.map((file) => (
                      <Image
                        key={file.id}
                        alt={file.name}
                        className="cursor-pointer object-cover"
                        height={48}
                        preview={{
                          mask: <EyeOutlined className="text-[14px]" />,
                        }}
                        src={file.url}
                        width={36.8}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </Section>
      ) : null}

      {hasOnboardInfo ? (
        <Section title="入职信息">
          <InfoCard
            fields={onboardFields}
            extra={
              isProxyPayment ? (
                <div className="col-span-2">
                  {/* 他人代收信息按设计稿独立成组，字段仍沿用接口返回的代收人身份证号和联系方式。 */}
                  <div className="mb-3 text-sm font-medium leading-[22px] text-[#333333]">
                    代收人信息
                  </div>
                  <div className="grid grid-cols-2 gap-x-12 gap-y-4">
                    {proxyFields.map((field) => (
                      <FieldItem key={field.label} {...field} />
                    ))}
                  </div>
                </div>
              ) : null
            }
          />
        </Section>
      ) : null}

      {hasResignedInfo ? (
        <Section title="离职信息">
          <InfoCard fields={resignedFields} />
        </Section>
      ) : null}

      {record.remark ? (
        <Section title="其他信息">
          <InfoCard
            columns={1}
            fields={[{ label: "备注", value: record.remark }]}
          />
        </Section>
      ) : null}
    </>
  );
}
