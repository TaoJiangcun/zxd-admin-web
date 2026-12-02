import { Form, message, Tooltip } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { FormDrawer } from '@/components/FormDrawer';
import { FormField, FormInput, FormRadioGroup, FormSelect, FormTextarea } from '@/components/FormField';
import {
  advanceCostTypeOptions,
  personnelAdvanceBusinessTypeOptions,
  type AdvanceBusinessTypeCode,
  type AdvanceCostTypeCode,
} from '@/domain/advance/constants';
import type { PersonnelDetailRecord } from '@/domain/personnel/types';
import { normalizeMoneyInput } from '@/utils/money';
import { validators } from '@/utils/validators';

interface PersonnelAdvanceFormDrawerProps {
  open: boolean;
  record?: PersonnelDetailRecord | null;
  onCancel: () => void;
  onSubmit: (payload: {
    businessType: AdvanceBusinessTypeCode;
    costType: AdvanceCostTypeCode;
    amount: number;
    remark?: string;
  }) => Promise<void>;
}

interface PersonnelAdvanceFormValues {
  channelName: string;
  factoryName: string;
  idCard: string;
  name: string;
  businessType?: AdvanceBusinessTypeCode;
  costType?: AdvanceCostTypeCode;
  amount: string;
  remark: string;
}

const initialValues: PersonnelAdvanceFormValues = {
  channelName: '',
  factoryName: '',
  idCard: '',
  name: '',
  businessType: 'companyAdvance',
  costType: undefined,
  amount: '',
  remark: '',
};

const labelWidth = 80;
const controlWidth = 300;

function parseOptionalMoney(value?: string) {
  // 后端未返回垫付金额时保持 undefined，不当作真实 0 参与员工归还金额拦截。
  const normalizedValue = value?.replace(/,/g, '').trim();

  if (!normalizedValue) {
    return undefined;
  }

  const parsedValue = Number(normalizedValue);
  return Number.isFinite(parsedValue) ? parsedValue : undefined;
}

export function PersonnelAdvanceFormDrawer({
  open,
  record,
  onCancel,
  onSubmit,
}: PersonnelAdvanceFormDrawerProps) {
  const [form] = Form.useForm<PersonnelAdvanceFormValues>();
  const [submitting, setSubmitting] = useState(false);

  const currentAdvanceAmount = useMemo(() => parseOptionalMoney(record?.advanceAmount), [record?.advanceAmount]);

  useEffect(() => {
    if (!open) {
      return;
    }

    form.setFieldsValue({
      ...initialValues,
      channelName: record?.channelName ?? '--',
      factoryName: record?.factoryName ?? '--',
      idCard: record?.idCard ?? '--',
      name: record?.name ?? '--',
    });
  }, [form, open, record]);

  const handleClose = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: PersonnelAdvanceFormValues) => {
    const normalizedAmount = values.amount.trim();
    const amount = Number(normalizedAmount);


    setSubmitting(true);

    try {
      if (values.businessType === 'employeeReturn' && currentAdvanceAmount !== undefined && amount > currentAdvanceAmount) {
        message.error('员工归还金额大于垫付金额，无法保存');
        return;
      }

      await onSubmit({
        businessType: values.businessType!,
        costType: values.costType!,
        amount,
        remark: values.remark.trim() || undefined,
      });
      form.resetFields();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormDrawer
      bodyClassName="pb-8"
      confirmLoading={submitting}
      onCancel={handleClose}
      onConfirm={() => form.submit()}
      open={open}
      title="添加垫付记录"
      width={682}
    >
      {record ? (
        <Form<PersonnelAdvanceFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
          <FormField
            className="zxd-form-field-readonly"
            controlWidth={controlWidth}
            label="人员姓名"
            labelWidth={labelWidth}
          >
            {/* 添加垫付时姓名保持单行省略，悬浮后展示完整姓名，避免长内容撑乱表单布局。 */}
            <Tooltip placement="topLeft" title={record.name || '--'}>
              <div className="w-full min-w-0 truncate text-[14px] leading-[22px] text-[#141414]">
                {record.name || '--'}
              </div>
            </Tooltip>
          </FormField>
          <FormInput
            controlWidth={controlWidth}
            inputProps={{ readOnly: true }}
            label="身份证号"
            labelWidth={labelWidth}
            name="idCard"
          />
          <FormInput
            controlWidth={controlWidth}
            inputProps={{ readOnly: true }}
            label="所属工厂"
            labelWidth={labelWidth}
            name="factoryName"
          />
          <FormInput
            controlWidth={controlWidth}
            inputProps={{ readOnly: true }}
            label="所属渠道"
            labelWidth={labelWidth}
            name="channelName"
          />
          <FormRadioGroup
            controlWidth={controlWidth}
            label="业务类型"
            labelWidth={labelWidth}
            name="businessType"
            required
            radioGroupProps={{ options: personnelAdvanceBusinessTypeOptions }}
            rules={[{ required: true, message: '请选择业务类型' }]}
          />

          <FormSelect<AdvanceCostTypeCode>
            controlWidth={controlWidth}
            label="费用类型"
            labelWidth={labelWidth}
            name="costType"
            required
            rules={[{ required: true, message: '请选择费用类型' }]}
            selectProps={{
              options: advanceCostTypeOptions,
              placeholder: '请选择费用类型',
            }}
          />

          <FormInput
            controlWidth={controlWidth}
            getValueFromEvent={(event) => normalizeMoneyInput(event?.target?.value)}
            label="金额"
            labelWidth={labelWidth}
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
            controlWidth={controlWidth}
            label="备注"
            labelWidth={labelWidth}
            name="remark"
            rules={[{ max: 100, message: '备注不能超过100字' }]}
            textareaProps={{
              count: {
                show: true,
                max: 100,
              },
              maxLength: 100,
              placeholder: '请输入内容',
              rows: 5,
              showCount: {
                formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
              },
            }}
          />
        </Form>
      ) : null}
    </FormDrawer>
  );
}
