import type { SelectProps, UploadFile } from 'antd';
import { BusinessLicenseUpload } from '@/components/BusinessLicenseUpload';
import { FormField, FormInput } from '@/components/FormField';
import { MultiSelectWithTags } from '@/components/MultiSelectWithTags';
import type { ChannelMemberOption } from '@/domain/channel/constants';
import type { ChannelCooperationMode } from '@/domain/channel/types';
import { createContactPhoneRule } from '@/utils/validators';

export interface ChannelFormValues {
  // 渠道名称。
  name: string;
  // 负责人姓名。
  ownerName: string;
  // 联系方式。
  contactPhone: string;
  // 营业执照上传列表。
  businessLicense: UploadFile[];
  // 合作方式列表，当前支持同时选择长线和短线。
  cooperationModes: ChannelCooperationMode[];
  // 渠道成员账号 ID 集合。
  memberIds: string[];
  // 结算账户名称。
  settlementAccountName?: string;
  // 结算账户号。
  accountNo?: string;
  // 开户行名称。
  bankName?: string;
}

interface ChannelFormProps {
  // 渠道成员下拉选项，来源于账号列表接口。
  memberOptions: ChannelMemberOption[];
  // 编辑渠道时详情返回的已选成员，包含已停用等不在下拉候选中的历史成员。
  selectedMemberOptions?: ChannelMemberOption[];
  // 渠道成员下拉加载态，避免接口未返回时误操作。
  memberOptionsLoading?: boolean;
}

const labelWidth = 116;
const wideControlWidth = 300;
const normalControlWidth = 300;

const cooperationModeOptions = [
  { label: '长线', value: '长线' },
  { label: '短线', value: '短线' },
] as const satisfies ReadonlyArray<{ label: string; value: ChannelCooperationMode }>;

const normalizeUploadFile = (event?: { fileList?: UploadFile[] }) => event?.fileList ?? [];

function createSettlementTextRule(message: string) {
  return {
    validator: async (_: unknown, value?: string) => {
      // 结算账户名称和开户行按原型限制为文字，允许中文和英文字母，不允许数字及符号。
      if (value?.trim() && !/^[\u4e00-\u9fa5A-Za-z]+$/.test(value.trim())) {
        throw new Error(message);
      }
    },
  };
}

const filterChannelMemberOption: SelectProps<string, ChannelMemberOption>['filterOption'] = (inputValue, option) => {
  const keyword = inputValue.trim().toLowerCase();

  if (!keyword) {
    return true;
  }

  if (!option) {
    return false;
  }

  // 渠道成员接口当前只确认了姓名和账号字段，搜索也只按这两个真实字段匹配。
  return option.label.toLowerCase().includes(keyword) || option.account.toLowerCase().includes(keyword);
};

export function ChannelForm({ memberOptions, selectedMemberOptions = [], memberOptionsLoading = false }: ChannelFormProps) {
  return (
    <>
      <FormInput
        className="mt-6"
        name="name"
        label="渠道名称"
        required
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        inputProps={{ placeholder: '请输入渠道名称', maxLength: 50 }}
        rules={[{ required: true, whitespace: true, message: '请输入渠道名称' }]}
      />

      <FormInput
        name="ownerName"
        label="负责人"
        required
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        inputProps={{ placeholder: '请输入渠道负责人姓名', maxLength: 10 }}
        rules={[{ required: true, whitespace: true, message: '请输入渠道负责人姓名' }]}
      />

      <FormInput
        name="contactPhone"
        label="联系方式"
        required
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        inputProps={{ placeholder: '请输入联系方式', maxLength: 20 }}
        rules={[
          { required: true, whitespace: true, message: '请输入联系方式' },
          createContactPhoneRule('请输入正确的联系方式'),
        ]}
      />

      <FormField
        name="businessLicense"
        label="营业执照"
        required
        className="upload_form"
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        validateTrigger="onChange"
        valuePropName="fileList"
        getValueFromEvent={normalizeUploadFile}
        rules={[{ required: true, message: '请上传营业执照' }]}
      >
        <BusinessLicenseUpload useServerUpload storageMode="TOS" />
      </FormField>

      <FormField
        name="cooperationModes"
        label="合作方式"
        required
        labelWidth={labelWidth}
        controlWidth={normalControlWidth}
        rules={[{ required: true, type: 'array', min: 1, message: '请选择合作方式' }]}
      >
        <MultiSelectWithTags<ChannelCooperationMode>
          options={[...cooperationModeOptions]}
          placeholder="请选择合作方式"
          tagListWidth={300}
        />
      </FormField>

      <div className="zxd-page-form-section-title mt-8">渠道成员</div>

      <FormField
        name="memberIds"
        label="渠道成员"
        required
        labelWidth={labelWidth}
        controlWidth={normalControlWidth}
        rules={[{ required: true, type: 'array', min: 1, message: '请选择渠道成员' }]}
      >
        <MultiSelectWithTags<string, ChannelMemberOption>
          options={memberOptions}
          selectedOptions={selectedMemberOptions}
          placeholder="请选择渠道成员"
          filterOption={filterChannelMemberOption}
          loading={memberOptionsLoading}
          showSearch
          tagListWidth={500}
        />
      </FormField>

      <div className="zxd-page-form-section-title mt-8">结算账户</div>

      <FormInput
        name="settlementAccountName"
        label="账户名称"
        className="special-extra"
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        description="对公卡请输入账户名称，对私卡请输入收款人姓名"
        inputProps={{ placeholder: '请输入结算账户名称', maxLength: 50 }}
        rules={[createSettlementTextRule('账户名称只能输入文字')]}
      />

      <FormInput
        name="accountNo"
        label="账户号"
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        inputProps={{ placeholder: '请输入结算账户号', maxLength: 50 }}
        rules={[
          {
            pattern: /^\d+$/,
            message: '账户号只能是数字',
          },
        ]} // 结算账户号当前不是必填项，但用户填写后只能提交纯数字，避免把开户行或其他文本误填进账号字段。
      />

      <FormInput
        name="bankName"
        label="开户行"
        labelWidth={labelWidth}
        controlWidth={wideControlWidth}
        inputProps={{ placeholder: '请输入结算账户开户行', maxLength: 50 }}
        rules={[createSettlementTextRule('开户行只能输入文字')]}
      />
    </>
  );
}
