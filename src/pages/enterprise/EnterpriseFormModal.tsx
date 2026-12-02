import { useEffect, useState } from 'react';
import { Form, message } from 'antd';
import type { EnterpriseFormValues } from '@/api/enterprise';
import { FormInput } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';
import { createChineseTextRule, createContactPhoneRule, normalizeContactPhoneInput } from '@/utils/validators';

interface EnterpriseFormModalProps {
  initialValues?: Partial<EnterpriseFormValues>;
  mode: 'create' | 'edit';
  onCancel: () => void;
  onSubmit: (values: EnterpriseFormValues) => Promise<void>;
  open: boolean;
}

const initialFormValues: EnterpriseFormValues = {
  name: '',
  shortName: '',
  contact: '',
  contactPhone: '',
};

export function EnterpriseFormModal({
  initialValues,
  mode,
  onCancel,
  onSubmit,
  open,
}: EnterpriseFormModalProps) {
  const [form] = Form.useForm<EnterpriseFormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    form.setFieldsValue({
      ...initialFormValues,
      ...initialValues,
    });
  }, [form, initialValues, open]);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: EnterpriseFormValues) => {
    // 企业编辑接口字段尚未收到新的接口字段确认，先在表单层统一做去空格标准化，交由页面按各自接口映射。
    const normalizedValues: EnterpriseFormValues = {
      name: values.name.trim(),
      shortName: values.shortName.trim(),
      contact: values.contact.trim(),
      contactPhone: values.contactPhone.trim(),
    };

    setSubmitting(true);
    try {
      await onSubmit(normalizedValues);
      form.resetFields();
    } catch (error) {
      // message.error(error instanceof Error ? error.message : mode === 'edit' ? '编辑企业失败' : '新增企业失败');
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
      title={mode === 'edit' ? '编辑企业' : '新增企业'}
      width={428}
    >
      <Form<EnterpriseFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormInput
          label="企业名称"
          labelWidth={80}
          name="name"
          required
          inputProps={{ placeholder: '请输入企业全称' }}
          // 按当前确认，企业管理中的企业名称重复性不由前端拦截，交给后端接口最终校验。
          rules={[{ required: true, whitespace: true, message: '请输入企业全称' }]}
        />
        <FormInput
          label="企业简称"
          labelWidth={80}
          name="shortName"
          required
          inputProps={{ placeholder: '请输入企业简称' }}
          // 按当前确认，企业管理中的企业简称重复性也不由前端拦截，新增和编辑都交给后端接口最终校验。
          rules={[{ required: true, whitespace: true, message: '请输入企业简称' }]}
        />
        <FormInput
          label="联系人"
          labelWidth={80}
          name="contact"
          inputProps={{ maxLength: 10, placeholder: '请输入联系人姓名' }}
          // 新增/编辑企业联系人按最新确认只允许中文，长度由 maxLength 限制为最多 10 个字。
          rules={[createChineseTextRule('联系人只允许输入中文')]}
        />
        <FormInput
          label="联系电话"
          labelWidth={80}
          name="contactPhone"
          getValueFromEvent={(event) => normalizeContactPhoneInput(event?.target?.value)}
          inputProps={{ placeholder: '请输入联系电话', maxLength: 20 }}
          // 新增/编辑企业联系电话复用统一联系方式规则，输入阶段同步过滤非数字。
          rules={[createContactPhoneRule('请输入正确的联系电话')]}
        />
      </Form>
    </FormModal>
  );
}
