import { EyeOutlined, FileOutlined } from '@ant-design/icons';
import { Image, Spin, Tooltip } from 'antd';
import classNames from 'classnames';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getPersonnelStatusRecords } from '@/api/personnel';
import Icons from '@/icons/Icons';
import type {
  PersonnelDetailRecord,
  PersonnelFileAttachment,
  PersonnelStatusRecordItem,
} from '@/domain/personnel/types';
import { triggerRemoteFileDownload } from '@/utils/download';

function FileTypeBadge({ type }: { type: PersonnelFileAttachment['type'] }) {
  const icon = {
    word: Icons.personnelContractWordFileIcon,
    pdf: Icons.personnelContractPdfFileIcon,
    image: Icons.personnelContractImageFileIcon,
    file: Icons.personnelContractImageFileIcon,
  }[type];

  return <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>;
}

function MetaItem({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-[6px] text-[12px] text-[#495366]">
      <span className="inline-flex h-4 w-4 items-center justify-center">{icon}</span>
      <span>{text}</span>
    </span>
  );
}

function InfoField({ label, value, valueClassName }: { label: string; value?: string; valueClassName?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[14px] leading-[20px] text-[#495366]">{label}</div>
      <div className={classNames('mt-3 break-all text-[14px]  text-[#141414]', valueClassName)}>
        {value || '--'}
      </div>
    </div>
  );
}

function InfoRowField({ label, value, valueClassName, wrapperClass }: { label: string;wrapperClass?: string; value?: string; valueClassName?: string }) {
  return (
    <div className={classNames("min-w-0 flex gap-3 flex-row items-center", wrapperClass)}>
      <div className="text-[14px] leading-[20px] w-[70px] text-[#495366]">{label}</div>
      <div className={classNames(' text-[14px]  text-ellipsis  whitespace-nowrap overflow-hidden flex-nowrap  text-[#141414]', valueClassName)}>
        {value || '--'}
      </div>
    </div>
  );
}

function ProcessHeader({ item }: { item: PersonnelStatusRecordItem }) {
  if (item.type === 'initial') {
    return (
      <div className="flex items-center w-[58px] gap-2 flex-col">
        <span className="inline-flex h-[22px] w-[22px] items-center justify-center">
          {Icons.personnelStatusProcessActiveIcon}
        </span>
        <span className="text-[14px] text-[#4A55FF]">{item.toStatus}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-[50px]">
      <div className="flex items-center flex-col w-[56px] gap-2">
        <div className="inline-flex h-[22px] relative w-[22px] items-center justify-center">
          {Icons.personnelStatusProcessNormIcon}
          <div className='h-[2px] w-[80px] absolute right-[-82px] bg-[#D8DEFF]'></div>
        </div>
        <span className="text-[14px] text-[#818999]">{item.fromStatus}</span>
      </div>
      <div className="flex items-center flex-col w-[56px] gap-2">
        <span className="inline-flex h-[22px] w-[22px] items-center justify-center">
          {Icons.personnelStatusProcessActiveIcon}
        </span>
        <span className="text-[14px]  text-[#4A55FF]">{item.toStatus}</span>
      </div>
    </div>
  );
}

function RemarkBlock({ remark }: { remark?: string }) {
  if (!remark) {
    return null;
  }

  return (
    <div className="rounded-[6px] bg-[#F8FAFC] px-5 py-4">
      <span className="text-[14px]  text-[#495366]">备注</span>
      <span className="ml-4 text-[14px]  text-[#141414]">{remark}</span>
    </div>
  );
}

function ArrivalBlock({ item }: { item: PersonnelStatusRecordItem }) {
  if (!item.idCardImageUrls?.length && !item.transportMode && !item.transportFee) {
    return null;
  }

  return (
    <div className="rounded-[6px] bg-[#F8FAFC] p-6">
      <div className="flex items-start gap-4">
        <span className="text-[14px] leading-[20px] text-[#495366]">身份证资料</span>
        <div className="flex flex-wrap gap-3">
          {item.idCardImageUrls?.map((url, index) => (
            <Image
              key={`${item.id}-${index}`}
              className="overflow-hidden rounded-[4px] border border-[#EDEFF4]"
              height={48}
              preview={{ mask: '查看' }}
              src={url}
              width={72}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 gap-6">
        <InfoRowField label="交通方式" value={item.transportMode} />
        <InfoRowField label="交通费用" value={item.transportFee ? `￥${item.transportFee}` : '--'} />
      </div>
    </div>
  );
}

function ContractBlock({ item }: { item: PersonnelStatusRecordItem }) {
  if (!item.contractSignedAt && !item.contractFiles?.length) {
    return null;
  }

  // 状态记录中的合同附件与人员详情保持一致：文档沿用下载样式，图片单独整行展示并支持预览。
  const contractDocumentFiles = item.contractFiles?.filter((file) => file.type !== 'image') ?? [];
  const contractImageFiles = item.contractFiles?.filter((file) => file.type === 'image') ?? [];

  const handleDownloadContractFile = (file: PersonnelFileAttachment) => {
    // 状态记录接口只返回合同文件 URL，点击文件名时直接复用浏览器下载能力打开真实附件。
    triggerRemoteFileDownload(file.url, file.name);
  };

  return (
    <div className="flex flex-col gap-x-6 gap-y-3 rounded-[6px] bg-[#F8FAFC] p-6">
      <InfoRowField label="签署时间" wrapperClass="!items-start" value={item.contractSignedAt} />
      <div className="min-w-0 gap-3 flex flex-row items-start">
        <div className={classNames("text-[14px] w-[70px]  leading-[20px] text-[#495366]")}>合同文件</div>
        <div className="min-w-0 flex-1">
          {contractDocumentFiles.length ? (
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {contractDocumentFiles.map((file) => (
                <div key={file.id} className="flex min-w-0 items-center gap-2">
                  <FileTypeBadge type={file.type} />
                  <Tooltip title={file.name}>
                    <button
                      type="button"
                      className="cursor-pointer break-all border-0 bg-transparent p-0 text-left text-[14px] text-[#4A55FF] hover:text-[#6C75FF]"
                      onClick={() => handleDownloadContractFile(file)}
                    >
                      {file.name.length <= 15 ? file.name : `${file.name.substring(0, 15)}...`}
                    </button>
                  </Tooltip>
                </div>
              ))}
            </div>
          ) : null}
          {contractImageFiles.length ? (
            <div
              className={classNames(
                'flex flex-wrap items-center gap-3',
                contractDocumentFiles.length ? 'mt-3' : '',
              )}
            >
              {/* 状态记录中的合同图片悬浮时只显示小眼睛，避免出现额外预览文案。 */}
              {contractImageFiles.map((file) => (
                <Image
                  key={file.id}
                  alt={file.name}
                  className="cursor-pointer object-cover"
                  height={48}
                  preview={{ mask: <EyeOutlined className="text-[14px]" /> }}
                  src={file.url}
                  width={36.8}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function OnboardBlock({ item }: { item: PersonnelStatusRecordItem }) {
  if (!item.onboardedAt && !item.employeeNo) {
    return null;
  }

  return (
    <div className="rounded-[6px] bg-[#F8FAFC] p-6">
      <div className="grid grid-cols-2 gap-6 border-b border-[#EDEFF4] pb-[18px]">
        <InfoRowField label="入职时间" value={item.onboardedAt} />
        <InfoRowField label="员工编号" value={item.employeeNo} />
      </div>
      <div className="pt-4">
        <div className="text-[16px] font-medium  text-[#181E29]">收款卡信息</div>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
          <InfoRowField label="收款方式" value={item.paymentMethod} />
          <InfoRowField label="收款人" value={item.payeeName} />
          <InfoRowField label="银行卡号" value={item.bankCardNo} />
          <InfoRowField label="所属银行" value={item.bankName} />
          {item.paymentMethod === '他人代收' ? (
            <>
              {/* 状态记录与人员详情保持一致，将代收人资料独立分组展示。 */}
              <div className="col-span-2 mt-1 text-[14px] font-medium leading-[20px] text-[#181E29]">
                代收人信息
              </div>
              <InfoRowField label="身份证号" value={item.proxyIdCardNo ?? item.idCard} />
              <InfoRowField label="联系方式" value={item.proxyPhone ?? item.onboardContactPhone} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ResignedBlock({ item }: { item: PersonnelStatusRecordItem }) {
  if (!item.resignedAt && !item.actualSalary) {
    return null;
  }

  return (
    <>
      <div className="rounded-[6px] bg-[#F8FAFC] p-6">
        <div className="flex flex-row gap-[80px] border-b border-[#EDEFF4] pb-3">
          <InfoField label="离职时间" value={item.resignedAt} />
          <div className="min-w-0">
            <div className="text-[14px] leading-[20px] text-[#495366]">离职账清</div>
            <div className="mt-3">
              <span className="inline-flex h-[22px] items-center rounded-[4px] border border-[#52C41A] bg-[rgba(82,196,26,0.08)] px-3 text-[12px] text-[#52C41A]">
                {item.clearAccounts || '--'}
              </span>
            </div>
          </div>
        </div>
        <div className="pt-3">
          <div className="text-[16px] font-medium  text-[#181E29]">离职结算信息</div>
          <div className="mt-4 grid grid-cols-5 gap-4">
            <InfoField label="结算工资" value={item.settlementSalary ? `￥${item.settlementSalary}` : '--'} />
            <InfoField label="保险支出" value={item.insuranceFee ? `￥${item.insuranceFee}` : '--'} />
            <InfoField label="绩效支出" value={item.performanceFee ? `￥${item.performanceFee}` : '--'} />
            <InfoField label="垫付金额" value={item.advanceAmount ? `￥${item.advanceAmount}` : '--'} />
            <InfoField label="工资预支金额" value={item.wageAdvance ? `￥${item.wageAdvance}` : '--'} />
          </div>
        </div>
      </div>
      <div className="rounded-[6px] border border-[rgba(74,85,255,0.2)] bg-[rgba(74,85,255,0.03)] px-5 py-4">
        <div className="text-[14px] text-[#616365]">实发工资</div>
        <div className="mt-3 text-[18px] font-semibold  text-[#181E29]">
          {item.actualSalary ? `￥${item.actualSalary}` : '--'}
        </div>
      </div>
    </>
  );
}

function InitialBlock({ item }: { item: PersonnelStatusRecordItem }) {
  if (item.toStatus !== "已发车") {
    return null;
  }
  if (!item.initialStatus && !item.initialChannelName) {
    return null;
  }

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-[6px] bg-[#F8FAFC] p-6">
      <InfoRowField label="初始状态" value={item.initialStatus} />
      <InfoRowField label="录入渠道" value={item.initialChannelName} />
    </div>
  );
}

function StatusRecordCard({ item }: { item: PersonnelStatusRecordItem }) {
  return (
    <div className="rounded-[8px] border border-[#EDEFF4] bg-white p-5">
      <ProcessHeader item={item} />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <MetaItem icon={Icons.personnelStatusTimeIcon} text={`变更时间：${item.changedAt}`} />
        <div className=' text-[12px] text-[rgba(129,137,153,0.3)]'>|</div>
        <MetaItem icon={Icons.personnelStatusOperatorIcon} text={`操作人：${item.operator}`} />
      </div>
      <div className="mt-4 space-y-3">
        <RemarkBlock remark={item.remark} />
        <ArrivalBlock item={item} />
        <ContractBlock item={item} />
        <OnboardBlock item={item} />
        <ResignedBlock item={item} />
        <InitialBlock item={item} />
      </div>
    </div>
  );
}

function TimelineStep({
  active = false,
  children,
}: {
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[20px_minmax(0,1fr)] items-stretch">
      <div className="relative min-h-full">
        <div className="absolute left-0 top-[28px] z-[1] h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 bg-white">
          {active ? Icons.personnelStatusDotActiveIcon : Icons.personnelStatusDotNormIcon}
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
function ReadonlyInfoItem({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex min-w-0">
      {/* 摘要标签固定宽度且禁止收缩，避免右侧长内容将“人员姓名”等标签挤压换行。 */}
      <div className="w-[70px] shrink-0 whitespace-nowrap text-sm leading-[22px] text-[#495366]">{label}：</div>
      <div className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[#141414]">
        <Tooltip placement='topLeft' title={value || '-'}>{value || '--'}</Tooltip>
      </div>
    </div>
  );
}

export function PersonnelStatusRecordsPanel({ record }: { record: PersonnelDetailRecord }) {
  const [records, setRecords] = useState<PersonnelStatusRecordItem[]>(record.statusRecords ?? []);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let canceled = false;

    if (!record.id) {
      setRecords(record.statusRecords ?? []);
      return () => {
        canceled = true;
      };
    }

    // 状态记录页签改为实时读取后端接口；详情记录只作为接口缺失展示字段的兜底来源。
    setRecords(record.statusRecords ?? []);
    setLoading(true);
    getPersonnelStatusRecords(record.id, record)
      .then((result) => {
        if (!canceled) {
          setRecords(result);
        }
      })
      .catch(() => {
        if (!canceled) {
          setRecords([]);
        }
      })
      .finally(() => {
        if (!canceled) {
          setLoading(false);
        }
      });

    return () => {
      canceled = true;
    };
  }, [record.id, record.channelName, record.idCard, record.phone]);

  return (
    <div className="pb-2">
     <div className="grid grid-cols-3 gap-x-12 pb-6">
        <ReadonlyInfoItem label="人员姓名" value={record.name} />
        <ReadonlyInfoItem label="所属渠道" value={record.channelName} />
        <ReadonlyInfoItem label="人员状态" value={record.status} />
      </div>

      <Spin spinning={loading}>
        <div className="space-y-4 " style={{ 
          borderLeft: '1px dashed #D8DEEA'
        }}>
          {records.map((item, index) => (
            <TimelineStep key={item.id} active={index === 0}>
              <StatusRecordCard item={item} />
            </TimelineStep>
          ))}
        </div>
      </Spin>
    </div>
  );
}
