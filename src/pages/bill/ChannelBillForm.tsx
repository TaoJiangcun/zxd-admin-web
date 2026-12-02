import type { UploadFile } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { DatePickerX } from '@/components/DatePickerX';
import { FormField, FormInput, FormSelect, FormTextarea } from '@/components/FormField';
import { FormImportRecordField } from '@/components/ImportRecordField';
import { NoticeCard } from '@/components/NoticeCard';
import type { ChannelBillType } from '@/domain/bill/types';
import { normalizeMoneyInput } from '@/utils/money';
import { validators } from '@/utils/validators';

export interface ChannelBillFormValues {
  settlementMonth?: Dayjs;
  settlementAmount: string;
  channelId?: string;
  billType?: ChannelBillType;
  detailFileList: UploadFile[];
  remark?: string;
}

interface ChannelBillFormProps {
  channelOptions: Array<{ label: string; value: string }>;
}

const labelWidth = 80;
const controlWidth = 300;

const channelBillTypeOptions: Array<{ label: ChannelBillType; value: ChannelBillType }> = [
  { label: '长线账单', value: '长线账单' },
  { label: '短线账单', value: '短线账单' },
];

function normalizeUploadFile(event?: { fileList?: UploadFile[] } | UploadFile[]) {
  if (Array.isArray(event)) {
    return event;
  }

  return event?.fileList ?? [];
}

export function buildChannelBillFileList(detailFileName?: string, detailFileUrl?: string): UploadFile[] {
  if (!detailFileName) {
    return [];
  }

  return [
    {
      uid: 'channel-bill-detail',
      name: detailFileName,
      status: 'done',
      // 编辑渠道账单时把后端返回的下载地址带回 fileList，未重新上传也能保留原文件地址提交。
      url: detailFileUrl,
    },
  ];
}

export function buildChannelBillInitialValues(detail?: {
  settlementMonth: string;
  settlementAmount?: number;
  channelId: string;
  billType: ChannelBillType;
  detailFileName: string;
  billDetailUrl?: string;
  remark?: string;
}): ChannelBillFormValues {
  if (!detail) {
    return {
      settlementMonth: undefined,
      settlementAmount: '',
      channelId: undefined,
      billType: undefined,
      detailFileList: [],
      remark: '',
    };
  }

  return {
    channelId: detail.channelId,
    settlementMonth: dayjs(detail.settlementMonth, 'YYYY-MM'),
    settlementAmount: detail.settlementAmount === undefined ? '' : `${detail.settlementAmount}`,
    billType: detail.billType,
    // 详情接口已确认返回 billDetailUrl，这里同步带回上传控件，避免编辑时不重新传文件就把地址清空。
    detailFileList: buildChannelBillFileList(detail.detailFileName, detail.billDetailUrl),
    remark: detail.remark ?? '',
  };
}

export function ChannelBillForm({ channelOptions }: ChannelBillFormProps) {
  return (
    <>
      <NoticeCard
        className="mt-0 w-fit rounded-[4px] pr-8"
        items={['说明：同一渠道同一月份同一账单类型的账单明细如果导入多次，都将采用最新一次数据']}
      />

      <FormField
        controlWidth={controlWidth}
        getValueFromEvent={(value: Dayjs | null) => value ?? undefined}
        label="结算月份"
        labelWidth={labelWidth}
        name="settlementMonth"
        required
        rules={[{ required: true, message: '请选择结算月份' }]}
      >
        <DatePickerX
          allowClear
          className="w-full"
          disabledDate={(currentDate) => Boolean(currentDate?.isAfter(dayjs(), 'month'))}
          format="YYYY-MM"
          picker="month"
          placeholder="请选择结算月份"
        />
      </FormField>

      <FormInput
        controlWidth={controlWidth}
        getValueFromEvent={(event) => normalizeMoneyInput(event?.target?.value)}
        inputProps={{ inputMode: 'decimal', maxLength: 20, placeholder: '请输入结算金额' }}
        label="结算金额"
        labelWidth={labelWidth}
        name="settlementAmount"
        required
        rules={[
          { required: true, whitespace: true, message: '请输入结算金额' },
          {
            validator: async (_, value?: string) => {
              const normalizedValue = value?.trim();

              if (!normalizedValue) {
                return;
              }

              if (!validators.money.test(normalizedValue)) {
                throw new Error('请输入正确的结算金额');
              }

              if (Number(normalizedValue) <= 0) {
                throw new Error('请输入大于0的结算金额');
              }
            },
          },
        ]}
      />

      <FormSelect<string>
        controlWidth={controlWidth}
        label="所属渠道"
        labelWidth={labelWidth}
        name="channelId"
        required
        selectProps={{
          options: channelOptions,
          optionFilterProp: 'label',
          placeholder: '请选择所属渠道',
          showSearch: true,
        }}
        rules={[{ required: true, message: '请选择所属渠道' }]}
      />

      <FormSelect<ChannelBillType>
        controlWidth={controlWidth}
        label="账单类型"
        labelWidth={labelWidth}
        name="billType"
        required
        selectProps={{
          options: channelBillTypeOptions,
          placeholder: '请选择账单类型',
        }}
        rules={[{ required: true, message: '请选择账单类型' }]}
      />

      <FormImportRecordField
        className="special-extra"
        controlWidth={218}
        getValueFromEvent={normalizeUploadFile}
        label="账单明细"
        labelWidth={labelWidth}
        name="detailFileList"
        required
        validateTrigger="onChange"
        rules={[{ required: true, message: '请上传账单明细' }]}
        uploadProps={{
          fileNamePlaceholder: '#文件名称#.excel',
          uploadButtonText: '上传账单',
          // 渠道账单明细需要走统一上传并落到 TOS，后续新增接口直接复用上传响应里的真实文件地址。
          useServerUpload: true,
          storageMode: 'TOS',
          warningClassNames: 'w-[500px] !text-[#FA7C14]',
          fileListClassNames: 'w-[500px]',
          warning: '请确保上传的Excel表前三列分别为“序号”“姓名”“身份证号”，否则将导入失败',
        }}
      />

      <FormTextarea
        controlWidth={controlWidth}
        label="备注"
        labelWidth={labelWidth}
        name="remark"
        className="max-h-[500px]"
        rules={[{ max: 1000, message: '备注不能超过1000字' }]}
        textareaProps={{
          maxLength: 1000,
          className: '!min-h-[120px]',
          placeholder: '请输入内容',
          rows: 6,
          count: {
            show: true,
            max: 1000,
          },
          showCount: {
            formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
          },
        }}
      />
    </>
  );
}
