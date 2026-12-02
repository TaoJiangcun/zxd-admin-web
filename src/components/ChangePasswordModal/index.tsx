import { useEffect, useState } from 'react';
import { Form } from 'antd';
import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { changePassword, type ChangePasswordParams } from '@/api/auth';
import { FormInput } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';
import { createPasswordNoChineseRule, normalizePasswordInput } from '@/utils/validators';

export interface ChangePasswordFormValues extends ChangePasswordParams {
  confirmPassword: string;
}

type PasswordFieldName = keyof ChangePasswordFormValues;

interface ChangePasswordModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

const initialValues: ChangePasswordFormValues = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export function ChangePasswordModal({ open, onCancel, onSuccess }: ChangePasswordModalProps) {
  const [form] = Form.useForm<ChangePasswordFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<PasswordFieldName, boolean>>({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    form.setFieldsValue(initialValues);
    setVisiblePasswords({
      oldPassword: false,
      newPassword: false,
      confirmPassword: false,
    });
  }, [form, open]);

  const handleClose = () => {
    form.resetFields();
    onCancel();
  };

  const renderPasswordEye = (fieldName: PasswordFieldName) => {
    const isVisible = visiblePasswords[fieldName];
    const EyeIcon = isVisible ? EyeOutlined : EyeInvisibleOutlined;

    return (
      <button
        aria-label={isVisible ? '隐藏密码' : '显示密码'}
        className="flex cursor-pointer border-0 bg-transparent p-0 text-[#A2ABBD]"
        type="button"
        onClick={() => {
          // 修改密码仍使用 FormInput 承载表单能力，仅通过 suffix 统一切换输入框明文/密文展示。
          setVisiblePasswords((currentVisiblePasswords) => ({
            ...currentVisiblePasswords,
            [fieldName]: !currentVisiblePasswords[fieldName],
          }));
        }}
        onMouseDown={(event) => event.preventDefault()}
      >
        <EyeIcon />
      </button>
    );
  };

  const handleFinish = async (values: ChangePasswordFormValues) => {
    try {
      setSubmitting(true);
      await changePassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      form.resetFields();
      onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      open={open}
      title="修改密码"
      width={440}
      confirmLoading={submitting}
      onCancel={handleClose}
      onConfirm={() => form.submit()}
      afterClose={() => form.resetFields()}
    >
      <Form<ChangePasswordFormValues> form={form} onFinish={handleFinish} className="zxd-standard-form">
        <FormInput
          name="oldPassword"
          label="旧密码"
          required
          getValueFromEvent={(event) => normalizePasswordInput(event?.target?.value)}
          inputProps={{
            placeholder: '请输入旧密码',
            suffix: renderPasswordEye('oldPassword'),
            type: visiblePasswords.oldPassword ? 'text' : 'password',
            // 修改密码按当前表单规范继续使用 FormInput，但输入阶段统一过滤中文字符。
          }}
          rules={[{ required: true, message: '请输入旧密码' }, createPasswordNoChineseRule()]}
        />
        <FormInput
          name="newPassword"
          label="新密码"
          required
          getValueFromEvent={(event) => normalizePasswordInput(event?.target?.value)}
          inputProps={{
            placeholder: '请输入新密码',
            suffix: renderPasswordEye('newPassword'),
            type: visiblePasswords.newPassword ? 'text' : 'password',
            // 新密码同样过滤中文，其它字符交由后端密码策略最终校验。
          }}
          rules={[{ required: true, message: '请输入新密码' }, createPasswordNoChineseRule()]}
        />
        <FormInput
          name="confirmPassword"
          label="确认新密码"
          required
          getValueFromEvent={(event) => normalizePasswordInput(event?.target?.value)}
          inputProps={{
            placeholder: '请再次输入新密码',
            suffix: renderPasswordEye('confirmPassword'),
            type: visiblePasswords.confirmPassword ? 'text' : 'password',
            // 确认密码保持与新密码相同的中文过滤规则，避免确认值和新密码规则不一致。
          }}
          rules={[
            { required: true, message: '请再次输入新密码' },
            createPasswordNoChineseRule(),
            ({ getFieldValue }) => ({
              validator: async (_, value?: string) => {
                if (!value || value === getFieldValue('newPassword')) {
                  return;
                }

                throw new Error('两次输入的新密码不一致');
              },
            }),
          ]}
        />
      </Form>
    </FormModal>
  );
}
