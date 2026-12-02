import { useEffect, useState } from 'react';
import { Form } from 'antd';
import { getAreaTree, type AreaCascaderOption } from '@/api/area';
import { FormCascader, FormInput } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';

export interface FactoryFormValues {
  // 工厂名称
  name: string;
  // 工厂所在地编码路径，供级联组件回显
  location: string[];
  // 工厂所在地末级行政区划编码，提交真实接口时直接复用
  locationCode: string;
}

interface FactoryFormModalProps {
  initialValues?: Partial<FactoryFormValues>;
  mode: 'create' | 'edit';
  open: boolean;
  onCancel: () => void;
  onSubmit: (values: FactoryFormValues) => void | Promise<void>;
}

const createInitialValues: FactoryFormValues = {
  name: '',
  location: [],
  locationCode: '',
};

function getLastLocationCode(selectedOptions?: AreaCascaderOption[]) {
  // 新增工厂接口只接收末级编码，这里从最后一个级联节点提取，避免页面自行拼接编码。
  return selectedOptions?.[selectedOptions.length - 1]?.code ?? '';
}

export function FactoryFormModal({
  initialValues,
  mode,
  open,
  onCancel,
  onSubmit,
}: FactoryFormModalProps) {
  const [form] = Form.useForm<FactoryFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [locationOptions, setLocationOptions] = useState<AreaCascaderOption[]>([]);
  const [locationOptionsLoading, setLocationOptionsLoading] = useState(false);
  const isLocationOptionsReady = locationOptions.length > 0;

  useEffect(() => {
    if (!open) {
      return;
    }

    if (mode === 'edit') {
      // 编辑态在行政区划树还没准备好之前，先不要把编码路径塞进级联值里，避免输入框先闪出 code。
      form.setFieldsValue({
        name: initialValues?.name ?? '',
        location: isLocationOptionsReady ? (initialValues?.location ?? []) : [],
        locationCode: initialValues?.locationCode ?? '',
      });
      return;
    }

    form.setFieldsValue(createInitialValues);
  }, [form, initialValues, isLocationOptionsReady, mode, open]);

  useEffect(() => {
    if (!open || locationOptions.length > 0) {
      return;
    }

    let active = true;

    setLocationOptionsLoading(true);
    getAreaTree()
      .then((options) => {
        if (!active) {
          return;
        }

        setLocationOptions(options);
      })
      .finally(() => {
        if (active) {
          setLocationOptionsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [locationOptions.length, open]);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: FactoryFormValues) => {
    try {
      setSubmitting(true);
      await onSubmit(values);
      form.resetFields();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      open={open}
      title={mode === 'edit' ? '编辑工厂' : '新增工厂'}
      confirmLoading={submitting}
      onCancel={handleCancel}
      onConfirm={() => form.submit()}
      afterClose={() => form.resetFields()}
    >
      <Form<FactoryFormValues> form={form} onFinish={handleFinish} className="zxd-standard-form">
        <Form.Item name="locationCode" hidden>
          <input type="hidden" />
        </Form.Item>

        <FormInput
          name="name"
          label="工厂名称"
          required
          inputProps={{ placeholder: '请输入工厂名称', maxLength: 50 }}
          // 工厂名称唯一性改由后端接口兜底，这里只保留必填校验，避免前端本地数据和真实库状态不一致。
          rules={[{ required: true, message: '请输入工厂名称' }]}
        />

        <FormCascader
          name="location"
          label="工厂所在地"
          required
          cascaderProps={{
            // 工厂所在地只展示省、市、区三级，街道节点由区域接口映射层统一过滤。
            options: locationOptions,
            placeholder: '请选择工厂所在地',
            disabled: locationOptionsLoading,
            onChange: (_: any, selectedOptions: any) => {
              const currentOptions = selectedOptions as AreaCascaderOption[] | undefined;

              // 表单里单独同步末级编码，提交新增/编辑接口时直接复用，避免页面层再自行反查。
              form.setFieldValue('locationCode', getLastLocationCode(currentOptions));
            },
          }}
          rules={[{ required: true, message: '请选择工厂所在地' }]}
        />
      </Form>
    </FormModal>
  );
}
