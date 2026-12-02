import { useEffect, useState } from 'react';
import { Form } from 'antd';
import type { CreateAccountParams } from '@/api/account';
import { FormInput } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';

export interface AccountFormValues extends Omit<CreateAccountParams, 'initialPassword'> {
  initialPassword?: CreateAccountParams['initialPassword'];
}

interface AccountFormModalProps {
  // 编辑弹窗仍需回填只读账号和可编辑姓名，因此这里使用表单字段结构而不是接口请求体结构。
  initialValues?: Partial<AccountFormValues>;
  mode: 'create' | 'edit';
  onCancel: () => void;
  onSubmit: (values: AccountFormValues) => Promise<void>;
  open: boolean;
}

const createInitialValues: AccountFormValues = {
  account: '',
  initialPassword: '123456',
  name: '',
};

const accountDescription = '账号需在6-20位，建议使用手机号作为登录账号，便于登录';
const numericAccountPattern = /^\d{6,20}$/;

export function AccountFormModal({
  initialValues,
  mode,
  onCancel,
  onSubmit,
  open,
}: AccountFormModalProps) {
  const [form] = Form.useForm<AccountFormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (mode === 'edit') {
      form.setFieldsValue({
        account: initialValues?.account ?? '',
        name: initialValues?.name ?? '',
      });
      return;
    }

    form.setFieldsValue(createInitialValues);
  }, [form, initialValues, mode, open]);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: AccountFormValues) => {
    setSubmitting(true);
    try {
      await onSubmit({
        account: values.account.trim(),
        name: values.name.trim(),
      });
      form.resetFields();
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
      title={mode === 'edit' ? '编辑账号' : '新增账号'}
      width={428}
    >
      <Form<AccountFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormInput
          description={mode === 'create' ? accountDescription : undefined}
          getValueFromEvent={(event) => event?.target?.value?.replace(/\D/g, '') ?? ''}
          label={mode === 'edit' ? '账号' : '登录账号'}
          labelWidth={80}
          name="account"
          required
          inputProps={{
            className: mode === 'edit' ? '!bg-[#f7f8fa] !text-[#141414]' : undefined,
            // inputMode: 'numeric',
            maxLength: 20,
            placeholder: '请输入账号',
            disabled: mode === 'edit',
            readOnly: mode === 'edit',
          }}
          rules={[
            { required: true, whitespace: true, message: '请输入账号' },
            {
              validator: async (_, value?: string) => {
                const account = value?.trim() ?? '';

                if (!account || mode === 'edit') {
                  return;
                }

                if (!numericAccountPattern.test(account)) {
                  throw new Error(accountDescription);
                }
              },
            },
          ]}
        />

        {mode === 'create' ? (
          <FormInput
            label="初始密码"
            labelWidth={80}
            name="initialPassword"
            required
            
            inputProps={{
              className: '!bg-[#f7f8fa] !text-[#141414]',
              readOnly: true,
              disabled: true,
              style: {
              border: "black !important"
            }
            }}
          />
        ) : null}

        <FormInput
          label="所属人"
          labelWidth={80}
          name="name"
          required
          inputProps={{ maxLength: 5, placeholder: '请输入账号所属人姓名' }}
          rules={[
            { required: true, whitespace: true, message: '请输入账号所属人姓名' },
            {
              pattern: /^[\u4e00-\u9fa5]{1,5}$/,
              message: '请输入账号所属人姓名',
            },
          ]}
        />
      </Form>
    </FormModal>
  );
}
