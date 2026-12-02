import { useEffect, useState } from 'react';
import { Form, message, type UploadFile } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { DatePickerX } from '@/components/DatePickerX';
import { FormField, FormSelect } from '@/components/FormField';
import { FormImportRecordField } from '@/components/ImportRecordField';
import { FormModal } from '@/components/FormModal';
import { NoticeCard } from '@/components/NoticeCard';
import type { CreateFactoryBillParams } from '@/api/bill';
import { getUploadedFileUrl } from '@/utils/upload';

interface FactoryBillFormValues {
  // 结算月份在表单中先用 Dayjs 承接，提交时再转换成接口要求的 yyyy-MM。
  settlementMonth?: Dayjs;
  // 所属工厂 ID。
  factoryId?: string;
  // 账单明细上传列表，提交时只取第一个文件对应的真实 fileUrl。
  fileList?: UploadFile[];
}

interface FactoryBillFormModalProps {
  factoryOptions: Array<{ label: string; value: string }>;
  onCancel: () => void;
  onDownloadTemplate: () => void;
  onSubmit: (values: CreateFactoryBillParams) => Promise<void>;
  open: boolean;
}

const initialFormValues: FactoryBillFormValues = {
  settlementMonth: undefined,
  factoryId: undefined,
  fileList: [],
};

function normalizeUploadFile(value?: UploadFile[] | { fileList?: UploadFile[] }) {
  if (Array.isArray(value)) {
    return value;
  }

  return value?.fileList ?? [];
}

export function FactoryBillFormModal({
  factoryOptions,
  onCancel,
  onDownloadTemplate,
  onSubmit,
  open,
}: FactoryBillFormModalProps) {
  const [form] = Form.useForm<FactoryBillFormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    // 每次重新打开弹窗都回到初始状态，避免上一次上传结果残留到下一次导入。
    form.setFieldsValue(initialFormValues);
  }, [form, open]);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: FactoryBillFormValues) => {
    const uploadedFile = values.fileList?.[0];
    const fileUrl = uploadedFile ? getUploadedFileUrl(uploadedFile) : '';

    if (!fileUrl) {
      message.error('请先完成账单明细上传');
      return;
    }

    setSubmitting(true);

    try {
      // 厂家账单导入接口按文档示例接收扁平结构，这里在弹窗层完成字段转换，页面层只关心提交结果。
      await onSubmit({
        month: values.settlementMonth!.format('YYYY-MM'),
        factoryId: values.factoryId!,
        fileUrl,
      });
      form.resetFields();
    } catch {
      // 提交失败后的统一反馈由页面层的任务提示弹窗承接，这里不再额外叠加 message 提示。
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      confirmLoading={submitting}
      onCancel={handleCancel}
      onConfirm={() => form.submit()}
      open={open}
      title="新增账单"
      width={428}
    >
      <NoticeCard items={['说明：同一工厂同一月份账单明细如果导入多次，都将采用最新一次数据']} />

      <Form<FactoryBillFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormField
          controlWidth={300}
          getValueFromEvent={(value: Dayjs | null) => value ?? undefined}
          label="结算月份"
          labelWidth={80}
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

        <FormSelect<string>
          controlWidth={300}
          label="所属工厂"
          labelWidth={80}
          name="factoryId"
          required
          selectProps={{
            options: factoryOptions,
            optionFilterProp: 'label',
            placeholder: '请选择所属工厂',
            showSearch: true,
          }}
          rules={[{ required: true, message: '请选择所属工厂' }]}
        />

        <FormImportRecordField
          controlWidth={218}
          getValueFromEvent={normalizeUploadFile}
          label="账单明细"
          labelWidth={80}
          name="fileList"
          required
          rules={[{ required: true, message: '请上传账单明细' }]}
          uploadProps={{
            fileNamePlaceholder: '#文件名称#.excel',
            onDownloadTemplate,
            uploadButtonText: '上传账单',
            useServerUpload: true,
            storageMode: 'TOS',
          }}
        />
      </Form>
    </FormModal>
  );
}
