import { FormInput, FormSelect, FormTextarea } from '@/components/FormField';
import { personnelPolicyTypeOptions, type PersonnelPolicyType } from '@/domain/personnel/constants';
import { createContactPhoneRule, validators } from '@/utils/validators';

export interface PersonnelFormValues {
  name: string;
  contactPhone: string;
  idCard: string;
  factoryId?: string;
  // 基础信息中的选填备注说明，最多 1000 字。
  remark?: string;
  policyType?: PersonnelPolicyType;
  personnelPolicyDetail?: string;
  channelPolicyDetail?: string;
}

interface PersonnelFormProps {
  basicInfoDisabled?: boolean;
  factoryOptions: Array<{ label: string; value: string }>;
}

const labelWidth = 116;
const controlWidth = 300;

export function PersonnelForm({ basicInfoDisabled = false, factoryOptions }: PersonnelFormProps) {
  return (
    <>
      <FormInput
        className="mt-6"
        controlWidth={controlWidth}
        inputProps={{ disabled: basicInfoDisabled, maxLength: 20, placeholder: '请输入人员姓名' }}
        label="人员姓名"
        labelWidth={labelWidth}
        name="name"
        required
        rules={[{ required: true, whitespace: true, message: '请输入人员姓名' }]}
      />

      <FormInput
        controlWidth={controlWidth}
        inputProps={{ maxLength: 20, placeholder: '请输入联系方式' }}
        label="联系方式"
        labelWidth={labelWidth}
        name="contactPhone"
        required
        rules={[
          { required: true, whitespace: true, message: '请输入联系方式' },
          createContactPhoneRule('请输入正确的联系方式'),
        ]}
      />

      <FormInput
        controlWidth={controlWidth}
        inputProps={{ disabled: basicInfoDisabled, maxLength: 18, placeholder: '请输入身份证号' }}
        label="身份证号"
        labelWidth={labelWidth}
        name="idCard"
        required
        rules={[
          { required: true, whitespace: true, message: '请输入身份证号' },
          {
            validator: async (_, value?: string) => {
              const normalizedValue = value?.trim();

              if (!normalizedValue) {
                return;
              }

              if (!validators.idCard.test(normalizedValue)) {
                throw new Error('请输入正确的身份证号');
              }
            },
          },
        ]}
      />

      <FormSelect<string>
        controlWidth={controlWidth}
        label="所属工厂"
        labelWidth={labelWidth}
        name="factoryId"
        required
        rules={[{ required: true, message: '请选择所属工厂' }]}
        selectProps={{
          disabled: basicInfoDisabled,
          options: factoryOptions,
          optionFilterProp: 'label',
          placeholder: '请选择所属工厂',
          showSearch: true,
        }}
      />

      {/* 备注说明属于基础信息，按确认的原型放在所属工厂之后，新增和编辑共用。 */}
      <FormTextarea
        controlWidth={controlWidth}
        label="备注说明"
        labelWidth={labelWidth}
        name="remark"
        rules={[{ max: 1000 }]}
        textareaProps={{ maxLength: 1000, placeholder: '请输入', rows: 3, showCount: true }}
      />

      <div className="zxd-page-form-section-title mt-8">政策信息</div>

      <FormSelect<PersonnelPolicyType>
        controlWidth={controlWidth}
        label="人员政策类型"
        labelWidth={labelWidth}
        name="policyType"
        selectProps={{
          options: personnelPolicyTypeOptions,
          placeholder: '请选择人员政策类型',
        }}
      />

      <FormTextarea
        controlWidth={controlWidth}
        rules={[{ max: 1000, message: '备注不能超过100字' }]}
          textareaProps={{
            maxLength: 1000,
            placeholder: '请输入内容',
            rows: 3,
            count: {
              show: true,
              max: 1000,
            },
            showCount: {
              formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
            },
          }}
        label="人员政策明细"
        labelWidth={labelWidth}
        name="personnelPolicyDetail"
      />

      <FormTextarea
        controlWidth={controlWidth}
        rules={[{ max: 1000, message: '备注不能超过100字' }]}
          textareaProps={{
            maxLength: 1000,
            placeholder: '请输入内容',
            rows: 3,
            count: {
              show: true,
              max: 1000,
            },
            showCount: {
              formatter: ({ count, maxLength }) => `${count}/${maxLength}`,
            },
          }}
        label="渠道政策明细"
        labelWidth={labelWidth}
        name="channelPolicyDetail"
      />
    </>
  );
}
