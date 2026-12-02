import { useEffect, useMemo, useState } from 'react';
import { Form, message } from 'antd';
import { FormInput, FormSelect } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';
import type { ResidentListItem } from '@/domain/resident/types';
import { createContactPhoneRule } from '@/utils/validators';

export interface ResidentFormValues {
  accountId?: string;
  contactPhone: string;
  idCard: string;
  factoryId?: string;
}

interface ResidentFormModalProps {
  accountOptions: Array<{ label: string; value: string }>;
  factoryOptions: Array<{ label: string; value: string }>;
  initialValues?: Partial<ResidentListItem>;
  mode: 'create' | 'edit';
  onCancel: () => void;
  onSubmit: (values: ResidentFormValues) => Promise<void>;
  open: boolean;
}

const initialFormValues: ResidentFormValues = {
  accountId: undefined,
  contactPhone: '',
  idCard: '',
  factoryId: undefined,
};

export function ResidentFormModal({
  accountOptions,
  factoryOptions,
  initialValues,
  mode,
  onCancel,
  onSubmit,
  open,
}: ResidentFormModalProps) {
  const [form] = Form.useForm<ResidentFormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    form.setFieldsValue({
      ...initialFormValues,
      accountId: initialValues?.accountId,
      contactPhone: initialValues?.contactPhone ?? '',
      idCard: initialValues?.idCard ?? '',
      factoryId: initialValues?.factoryId,
    });
  }, [form, initialValues, open]);

  const mergedAccountOptions = useMemo(() => {
    if (!initialValues?.accountId || !initialValues.name) {
      return accountOptions;
    }

    const exists = accountOptions.some((item) => item.value === initialValues.accountId);

    return exists ? accountOptions : [{ label: initialValues.name, value: initialValues.accountId }, ...accountOptions];
  }, [accountOptions, initialValues]);

  const mergedFactoryOptions = useMemo(() => {
    if (!initialValues?.factoryId || !initialValues.factoryName) {
      return factoryOptions;
    }

    const exists = factoryOptions.some((item) => item.value === initialValues.factoryId);

    return exists
      ? factoryOptions
      : [{ label: initialValues.factoryName, value: initialValues.factoryId }, ...factoryOptions];
  }, [factoryOptions, initialValues]);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: ResidentFormValues) => {
    setSubmitting(true);

    try {
      await onSubmit({
        accountId: values.accountId!,
        contactPhone: values.contactPhone.trim(),
        idCard: values.idCard.trim(),
        factoryId: values.factoryId!,
      });
      form.resetFields();
    } catch (error) {
      // message.error(error instanceof Error ? error.message : mode === 'edit' ? '编辑驻场失败' : '新增驻场失败');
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
      title={mode === 'edit' ? '编辑驻场' : '新增驻场'}
      width={428}
    >
      <Form<ResidentFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormSelect<string>
          controlWidth={300}
          label="驻场姓名"
          labelWidth={80}
          name="accountId"
          required
          selectProps={{
            options: mergedAccountOptions,
            placeholder: '请选择驻场姓名',
            showSearch: true,
            optionFilterProp: 'label',
          }}
          rules={[{ required: true, message: '请选择驻场姓名' }]}
        />
        <FormInput
          controlWidth={300}
          label="联系方式"
          labelWidth={80}
          name="contactPhone"
          required
          inputProps={{ maxLength: 20, placeholder: '请输入联系方式' }}
          rules={[
            { required: true, whitespace: true, message: '请输入联系方式' },
            createContactPhoneRule('请输入正确的联系方式'),
          ]}
        />
        <FormInput
          controlWidth={300}
          label="身份证号"
          labelWidth={80}
          name="idCard"
          required
          inputProps={{ maxLength: 18, placeholder: '请输入身份证号' }}
          rules={[
            { required: true, whitespace: true, message: '请输入身份证号' },
            {
              pattern: /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[\dXx]$/,
              message: '请输入18位身份证号',
            },
            // 同一身份证号在同一工厂下的唯一性改由后端统一校验，前端只保留基础格式校验。
          ]}
        />
        <FormSelect<string>
          controlWidth={300}
          label="所属工厂"
          labelWidth={80}
          name="factoryId"
          required
          selectProps={{
            options: mergedFactoryOptions,
            placeholder: '请选择所属工厂',
            showSearch: true,
            optionFilterProp: 'label',
          }}
          rules={[{ required: true, message: '请选择所属工厂' }]}
        />
      </Form>
    </FormModal>
  );
}
