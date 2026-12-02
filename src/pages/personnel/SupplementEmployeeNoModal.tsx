import { Form } from 'antd';
import { useEffect } from 'react';
import { FormInput } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';
import type { PersonnelDetailRecord } from '@/domain/personnel/types';

type SupplementEmployeeNoFormValues = {
  readonlyIdCard: string;
  readonlyName: string;
  readonlyOnboardedAt: string;
  employeeNo: string;
};

interface SupplementEmployeeNoModalProps {
  open: boolean;
  record: PersonnelDetailRecord | null;
  submitting?: boolean;
  onCancel: () => void;
  onSubmit: (values: SupplementEmployeeNoFormValues) => Promise<void> | void;
}

export function SupplementEmployeeNoModal({
  open,
  record,
  submitting = false,
  onCancel,
  onSubmit,
}: SupplementEmployeeNoModalProps) {
  const [form] = Form.useForm<SupplementEmployeeNoFormValues>();

  useEffect(() => {
    if (!open) {
      form.resetFields();
      return;
    }

    form.setFieldsValue({
      readonlyIdCard: record?.idCard ?? '--',
      readonlyName: record?.name ?? '--',
      // 补录员工编号的入职时间以后端人员列表新增的 employmentDate 为准，不再读取详情态字段兜底。
      readonlyOnboardedAt: record?.employmentDate ?? '--',
      employeeNo: record?.employeeNo ?? '',
    });
  }, [form, open, record]);

  return (
    <FormModal
      confirmLoading={submitting}
      open={open}
      title="补录员工编号"
      width={442}
      onCancel={onCancel}
      onConfirm={() => void form.submit()}
    >
      <Form form={form} layout="horizontal" validateTrigger="onBlur" onFinish={onSubmit}>
        <FormInput
          controlWidth={280}
          inputProps={{ readOnly: true }}
          label="人员姓名"
          labelWidth={100}
          name="readonlyName"
        />
        <FormInput
          controlWidth={280}
          inputProps={{ readOnly: true }}
          label="身份证号"
          labelWidth={100}
          name="readonlyIdCard"
        />
        <FormInput
          controlWidth={280}
          inputProps={{ readOnly: true }}
          label="入职时间"
          labelWidth={100}
          name="readonlyOnboardedAt"
        />
        <FormInput
          controlWidth={280}
          inputProps={{ placeholder: '请输入员工编号' }}
          label="员工编号"
          labelWidth={100}
          name="employeeNo"
          required
          rules={[{ required: true, whitespace: true, message: '请输入员工编号' }]}
        />
      </Form>
    </FormModal>
  );
}
