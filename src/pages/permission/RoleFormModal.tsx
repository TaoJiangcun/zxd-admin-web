import { useEffect, useState } from 'react';
import { Form } from 'antd';
import { FormInput } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';

export interface PermissionRoleFormValues {
  name: string;
}

interface RoleFormModalProps {
  mode?: 'create' | 'edit';
  initialValues?: Partial<PermissionRoleFormValues>;
  open: boolean;
  onCancel: () => void;
  onSubmit: (values: PermissionRoleFormValues) => void | Promise<void>;
}

const createInitialValues: PermissionRoleFormValues = {
  name: '',
};

export function RoleFormModal({
  mode = 'create',
  initialValues,
  open,
  onCancel,
  onSubmit,
}: RoleFormModalProps) {
  const [form] = Form.useForm<PermissionRoleFormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    form.setFieldsValue({
      name: initialValues?.name ?? createInitialValues.name,
    });
  }, [form, initialValues?.name, open]);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: PermissionRoleFormValues) => {
    try {
      setSubmitting(true);
      await onSubmit({
        name: values.name.trim(),
      });
      form.resetFields();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      open={open}
      title={mode === 'edit' ? '编辑角色' : '添加角色'}
      cancelText="取消"
      okText="确定"
      confirmLoading={submitting}
      width={428}
      onCancel={handleCancel}
      onConfirm={() => form.submit()}
      afterClose={() => form.resetFields()}
    >
      <Form<PermissionRoleFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormInput
          name="name"
          label="角色名称"
          labelWidth={80}
          required
          inputProps={{ placeholder: '请输入角色名称' }}
          rules={[{ required: true, whitespace: true, message: '请输入角色名称' }]}
        />
      </Form>
    </FormModal>
  );
}
