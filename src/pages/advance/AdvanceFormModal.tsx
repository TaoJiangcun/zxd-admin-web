import { useEffect, useState } from 'react';
import { Form, message, type SelectProps } from 'antd';
import { getAdvancePersonOptions, type CreateAdvanceParams } from '@/api/advance';
import { PersonSelectOption } from '@/components/PersonSelectOption';
import { FormInput, FormSelect, FormTextarea } from '@/components/FormField';
import { FormModal } from '@/components/FormModal';
import {
  advanceCostTypeOptions,
  personnelAdvanceBusinessTypeOptions,
  type AdvanceBusinessTypeCode,
  type AdvanceCostTypeCode,
} from '@/domain/advance/constants';
import type { PersonIdentityOption } from '@/domain/personnel/constants';
import { normalizeMoneyInput } from '@/utils/money';
import { validators } from '@/utils/validators';

interface AdvanceFormModalProps {
  channelOptions: Array<{ label: string; value: string }>;
  onCancel: () => void;
  onSubmit: (values: CreateAdvanceParams) => Promise<void>;
  open: boolean;
}

interface AdvanceFormValues {
  amount: string;
  businessType?: AdvanceBusinessTypeCode;
  costType?: AdvanceCostTypeCode;
  channelId?: string;
  channelUserId?: string;
  remark: string;
}

const initialFormValues: AdvanceFormValues = {
  amount: '',
  businessType: undefined,
  costType: undefined,
  channelId: undefined,
  channelUserId: undefined,
  remark: '',
};

const filterPersonOption: SelectProps<string, PersonIdentityOption>['filterOption'] = (inputValue, option) => {
  const keyword = inputValue.trim().toLowerCase();

  if (!keyword) {
    return true;
  }

  if (!option) {
    return false;
  }

  return option.label.toLowerCase().includes(keyword) || option.idCard.toLowerCase().includes(keyword);
};

export function AdvanceFormModal({ channelOptions, onCancel, onSubmit, open }: AdvanceFormModalProps) {
  const [form] = Form.useForm<AdvanceFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [personOptions, setPersonOptions] = useState<PersonIdentityOption[]>([]);
  const [personOptionsLoading, setPersonOptionsLoading] = useState(false);

  const selectedChannelId = Form.useWatch('channelId', form);

  useEffect(() => {
    if (!open) {
      setPersonOptions([]);
      setPersonOptionsLoading(false);
      return;
    }

    form.setFieldsValue(initialFormValues);
  }, [form, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!selectedChannelId) {
      // 只有先选中渠道后，才允许继续选择该渠道下的人员。
      setPersonOptions([]);
      form.setFieldValue('channelUserId', undefined);
      return;
    }

    let active = true;
    setPersonOptionsLoading(true);

    getAdvancePersonOptions(selectedChannelId)
      .then((result) => {
        if (!active) {
          return;
        }

        // 新增垫付记录的所属人员改成按渠道实时查询，避免列表筛选的全量数据和新增弹窗串用。
        const nextPersonOptions = result.map((item) => ({
          label: item.name,
          value: item.id,
          idCard: item.idCard,
        }));
        const selectedChannelUserId = form.getFieldValue('channelUserId');
        const stillAvailable = nextPersonOptions.some((item) => item.value === selectedChannelUserId);

        setPersonOptions(nextPersonOptions);
        if (!stillAvailable) {
          form.setFieldValue('channelUserId', undefined);
        }
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setPersonOptions([]);
        form.setFieldValue('channelUserId', undefined);
      })
      .finally(() => {
        if (active) {
          setPersonOptionsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [form, open, selectedChannelId]);

  const handleCancel = () => {
    form.resetFields();
    setPersonOptions([]);
    onCancel();
  };

  const handleFinish = async (values: AdvanceFormValues) => {
    setSubmitting(true);

    try {
      await onSubmit({
        amount: Number(values.amount),
        businessType: values.businessType!,
        costType: values.costType!,
        channelId: values.channelId!,
        channelUserId: values.channelUserId!,
        remark: values.remark.trim() || undefined,
      });
      form.resetFields();
    } catch (error) {
      // message.error(error instanceof Error ? error.message : '新增垫付记录失败');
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
      title="新增垫付记录"
      width={428}
    >
      <Form<AdvanceFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormSelect<string>
          controlWidth={300}
          label="所属渠道"
          labelWidth={80}
          name="channelId"
          required
          selectProps={{
            options: channelOptions,
            placeholder: '请选择所属渠道',
            showSearch: true,
            optionFilterProp: 'label',
          }}
          rules={[{ required: true, message: '请选择所属渠道' }]}
        />
        <FormSelect<string, PersonIdentityOption>
          controlWidth={300}
          label="所属人员"
          labelWidth={80}
          name="channelUserId"
          required
          selectProps={{
            filterOption: filterPersonOption,
            loading: personOptionsLoading,
            options: personOptions,
            optionRender: ({ data }) => <PersonSelectOption name={data.label} secondaryText={data.idCard} />,
            placeholder: '请选择所属人员',
            showSearch: true,
          }}
          rules={[{ required: true, message: '请选择所属人员' }]}
        />
        <FormSelect<AdvanceBusinessTypeCode>
          controlWidth={300}
          label="业务类型"
          labelWidth={80}
          name="businessType"
          required
          selectProps={{
            options: personnelAdvanceBusinessTypeOptions,
            placeholder: '请选择业务类型',
          }}
          rules={[{ required: true, message: '请选择业务类型' }]}
        />
        <FormSelect<AdvanceCostTypeCode>
          controlWidth={300}
          label="费用类型"
          labelWidth={80}
          name="costType"
          required
          selectProps={{
            options: advanceCostTypeOptions,
            placeholder: '请选择费用类型',
          }}
          rules={[{ required: true, message: '请选择费用类型' }]}
        />
        <FormInput
          controlWidth={300}
          getValueFromEvent={(event) => normalizeMoneyInput(event?.target?.value)}
          label="金额"
          labelWidth={80}
          name="amount"
          required
          inputProps={{ inputMode: 'decimal', maxLength: 20, placeholder: '请输入金额' }}
          rules={[
            { required: true, whitespace: true, message: '请输入金额' },
            {
              validator: async (_, value?: string) => {
                const normalizedValue = value?.trim();

                if (!normalizedValue) {
                  return;
                }

                if (!validators.money.test(normalizedValue)) {
                  throw new Error('请输入正确的金额');
                }

                if (Number(normalizedValue) <= 0) {
                  throw new Error('请输入大于0的金额');
                }
              },
            },
          ]}
        />
        <FormTextarea
          controlWidth={300}
          label="备注"
          labelWidth={80}
          name="remark"
          rules={[{ max: 100, message: '备注不能超过100字' }]}
          textareaProps={{
            maxLength: 100,
            placeholder: '请输入内容',
            rows: 3,
            count: {
              show: true,
              max: 100,
            },
            showCount: {
              formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
            },
          }}
        />
      </Form>
    </FormModal>
  );
}
