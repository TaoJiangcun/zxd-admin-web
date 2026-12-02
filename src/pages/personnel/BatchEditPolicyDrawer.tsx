import { useEffect, useMemo, useState } from 'react';
import { Form } from 'antd';
import { getChannelOptions } from '@/api/channel';
import { getFactoryOptions } from '@/api/factory';
import { getBatchPolicyCount } from '@/api/personnel';
import { FormDrawer } from '@/components/FormDrawer';
import { FormInput, FormRadioGroup, FormSelect, FormTextarea } from '@/components/FormField';
import {
  batchPolicyEditTargetOptions,
  personnelPolicyTypeOptions,
  type BatchPolicyEditTarget,
  type PersonnelPolicyType,
} from '@/domain/personnel/constants';

export interface BatchEditPolicyFormValues {
  factoryId?: string;
  channelId?: string;
  objectType: BatchPolicyEditTarget;
  count: string;
  policyType?: PersonnelPolicyType;
  userPolicyDetail: string;
  channelPolicyDetail: string;
}

interface BatchEditPolicyDrawerProps {
  onCancel: () => void;
  onSubmit: (values: BatchEditPolicyFormValues) => Promise<void>;
  open: boolean;
}

const labelWidth = 116;
const controlWidth = 300;

const initialValues: BatchEditPolicyFormValues = {
  factoryId: undefined,
  channelId: undefined,
  objectType: 'policyIncomplete',
  count: '0',
  policyType: undefined,
  userPolicyDetail: '',
  channelPolicyDetail: '',
};

function mapBatchPolicyObjectTypeToCode(objectType: BatchPolicyEditTarget): 1 | 2 {
  // 批量编辑政策人数统计接口使用数字编码，前端弹窗继续沿用现有语义化枚举值。
  return objectType === 'policyIncomplete' ? 1 : 2;
}

export function BatchEditPolicyDrawer({ onCancel, onSubmit, open }: BatchEditPolicyDrawerProps) {
  const [form] = Form.useForm<BatchEditPolicyFormValues>();
  const [factoryOptions, setFactoryOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [channelOptions, setChannelOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [countLoading, setCountLoading] = useState(false);

  const selectedFactoryId = Form.useWatch('factoryId', form);
  const selectedChannelId = Form.useWatch('channelId', form);
  const selectedObjectType = Form.useWatch('objectType', form) ?? initialValues.objectType;
  const countValue = Form.useWatch('count', form) ?? initialValues.count;

  useEffect(() => {
    if (!open) {
      return;
    }

    let active = true;

    form.setFieldsValue(initialValues);

    Promise.all([
      // 批量编辑政策的所属工厂改为复用真实工厂下拉，并按当前页面需求展示全部工厂。
      getFactoryOptions({ isAll: true }),
      // 所属渠道改为真实渠道下拉接口，当前接口文档未确认支持按工厂筛选，因此这里只展示接口返回的全量渠道。
      getChannelOptions(),
    ])
      .then(([factoryResult, channelResult]) => {
        if (!active) {
          return;
        }

        setFactoryOptions(
          factoryResult.map((item) => ({
            label: item.factoryName,
            value: item.id,
          })),
        );
        setChannelOptions(
          channelResult.map((item) => ({
            label: item.name,
            value: item.id,
          })),
        );
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setFactoryOptions([]);
        setChannelOptions([]);
      });

    return () => {
      active = false;
    };
  }, [form, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!selectedFactoryId || !selectedChannelId) {
      form.setFieldValue('count', '0');
      setCountLoading(false);
      return;
    }

    let active = true;
    setCountLoading(true);

    getBatchPolicyCount({
      factoryId: selectedFactoryId,
      channelId: selectedChannelId,
      objectType: mapBatchPolicyObjectTypeToCode(selectedObjectType),
    })
      .then((count) => {
        if (!active) {
          return;
        }

        // 人员数量改为展示后端统计结果，避免前端基于当前页数据误算。
        form.setFieldValue('count', String(count));
      })
      .catch(() => {
        if (!active) {
          return;
        }

        form.setFieldValue('count', '0');
      })
      .finally(() => {
        if (active) {
          setCountLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [form, open, selectedChannelId, selectedFactoryId, selectedObjectType]);

  const confirmDisabled = useMemo(() => countLoading || Number(countValue || 0) === 0, [countLoading, countValue]);

  const handleClose = () => {
    form.resetFields();
    onCancel();
  };

  const handleFinish = async (values: BatchEditPolicyFormValues) => {
    await onSubmit({
      ...values,
      count: values.count.trim(),
      userPolicyDetail: values.userPolicyDetail.trim(),
      channelPolicyDetail: values.channelPolicyDetail.trim(),
    });
    form.resetFields();
  };

  return (
    <FormDrawer
      bodyClassName="pb-8"
      confirmDisabled={confirmDisabled}
      onCancel={handleClose}
      onConfirm={() => form.submit()}
      open={open}
      title="批量编辑政策"
      width={682}
    >
      <Form<BatchEditPolicyFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <FormSelect<string>
          controlWidth={controlWidth}
          label="所属工厂"
          labelWidth={labelWidth}
          name="factoryId"
          required
          rules={[{ required: true, message: '请选择所属工厂' }]}
          selectProps={{
            options: factoryOptions,
            optionFilterProp: 'label',
            placeholder: '请选择所属工厂',
            showSearch: true,
          }}
        />

        <FormSelect<string>
          controlWidth={controlWidth}
          label="所属渠道"
          labelWidth={labelWidth}
          name="channelId"
          required
          rules={[{ required: true, message: '请选择所属渠道' }]}
          selectProps={{
            options: channelOptions,
            optionFilterProp: 'label',
            placeholder: '请选择所属渠道',
            showSearch: true,
          }}
        />

        <FormRadioGroup
          controlWidth={controlWidth}
          label="编辑对象"
          labelWidth={labelWidth}
          name="objectType"
          required
          radioGroupProps={{ options: batchPolicyEditTargetOptions }}
          rules={[{ required: true, message: '请选择编辑对象' }]}
        />

        <FormInput
          controlWidth={controlWidth}
          label="人员数量"
          labelWidth={labelWidth}
          name="count"
          required
          inputProps={{ readOnly: true }}
        />

        <FormSelect<PersonnelPolicyType>
          controlWidth={controlWidth}
          label="人员政策类型"
          labelWidth={labelWidth}
          name="policyType"
          required
          rules={[{ required: true, message: '请选择人员政策类型' }]}
          selectProps={{
            options: personnelPolicyTypeOptions,
            placeholder: '请选择人员政策类型',
          }}
        />

        <FormTextarea
          controlWidth={controlWidth}
          label="人员政策明细"
          labelWidth={labelWidth}
          name="userPolicyDetail"
          required
          rules={[{ required: true, whitespace: true, message: '请输入人员政策明细' }]}
          textareaProps={{
            count: {
              show: true,
              max: 1000,
            },
            maxLength: 1000,
            placeholder: '请输入内容',
            rows: 5,
            showCount: {
              formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
            },
          }}
        />

        <FormTextarea
          controlWidth={controlWidth}
          label="渠道政策明细"
          labelWidth={labelWidth}
          name="channelPolicyDetail"
          required
          rules={[{ required: true, whitespace: true, message: '请输入渠道政策明细' }]}
          textareaProps={{
            count: {
              show: true,
              max: 1000,
            },
            maxLength: 1000,
            placeholder: '请输入内容',
            rows: 5,
            showCount: {
              formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
            },
          }}
        />
      </Form>
    </FormDrawer>
  );
}
