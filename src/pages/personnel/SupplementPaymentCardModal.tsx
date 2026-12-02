import { Form, type UploadFile } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { recognizePersonnelBankCard } from '@/api/personnel';
import { BusinessLicenseUpload } from '@/components/BusinessLicenseUpload';
import { FormDrawer } from '@/components/FormDrawer';
import { FormField, FormInput, FormRadioGroup } from '@/components/FormField';
import { personnelPaymentMethodOptions, type PersonnelPaymentMethod } from '@/domain/personnel/constants';
import type { PersonnelDetailRecord } from '@/domain/personnel/types';
import { getUploadedFileUrl } from '@/utils/upload';
import { createContactPhoneRule, validators } from '@/utils/validators';

type SupplementPaymentCardFormValues = {
  bankCardFileList?: UploadFile[];
  bankCardNo: string;
  bankName: string;
  onboardedAt: string;
  payeeName: string;
  paymentMethod: PersonnelPaymentMethod;
  personIdCard: string;
  personName: string;
  proxyIdCardNo?: string;
  proxyPhone?: string;
};

interface SupplementPaymentCardModalProps {
  open: boolean;
  record: PersonnelDetailRecord | null;
  submitting?: boolean;
  onCancel: () => void;
  onSubmit: (values: SupplementPaymentCardFormValues) => Promise<void> | void;
}

async function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function isLocalPreviewUrl(url: string) {
  // OCR 接口只能接收统一上传后的真实地址，本地预览地址只用于图片展示，不能传给后端识别。
  return url.startsWith('blob:') || url.startsWith('data:');
}

const labelWidth = 80;
const controlWidth = 300;

export function SupplementPaymentCardModal({
  open,
  record,
  submitting = false,
  onCancel,
  onSubmit,
}: SupplementPaymentCardModalProps) {
  const [form] = Form.useForm<SupplementPaymentCardFormValues>();
  const [bankCardRecognizing, setBankCardRecognizing] = useState(false);
  const recognizedBankCardUrlRef = useRef('');
  const paymentMethod = Form.useWatch('paymentMethod', form);

  useEffect(() => {
    if (!open) {
      form.resetFields();
      setBankCardRecognizing(false);
      recognizedBankCardUrlRef.current = '';
      return;
    }

    const bankCardFileList = record?.bankCardImageUrl
      ? [
          {
            uid: '-1',
            name: '收款卡.png',
            status: 'done' as const,
            url: record.bankCardImageUrl,
          },
        ]
      : [];

    form.setFieldsValue({
      bankCardFileList,
      bankCardNo: record?.bankCardNo ?? '',
      bankName: record?.bankName ?? '',
      // 补录收款卡的入职时间以后端人员列表新增的 employmentDate 为准，不再读取详情态字段兜底。
      onboardedAt: record?.employmentDate ?? '--',
      payeeName: record?.payeeName ?? '',
      // 补录收款卡打开时默认选中第一个收款方式；已有历史值时优先回显历史收款方式。
      paymentMethod: (record?.paymentMethod as PersonnelPaymentMethod | undefined) ?? personnelPaymentMethodOptions[0]?.value,
      personIdCard: record?.idCard ?? '--',
      personName: record?.name ?? '--',
      proxyIdCardNo: record?.proxyIdCardNo ?? '',
      proxyPhone: record?.proxyPhone ?? '',
    });
  }, [form, open, record]);

  useEffect(() => {
    if (!open || !record) {
      return;
    }

    if (paymentMethod === '本人收款') {
      // 本人收款只清空代收人扩展字段，不再自动把人员姓名填成收款人。
      form.setFieldsValue({
        proxyIdCardNo: '',
        proxyPhone: '',
      });
      return;
    }

    form.setFieldsValue({
      payeeName: record.payeeName && record.paymentMethod === '他人代收' ? record.payeeName : '',
    });
  }, [form, open, paymentMethod, record]);

  const handleBankCardUploadChange = async (info: { fileList: UploadFile[] }) => {
    const nextFile = info.fileList[0];

    if (!nextFile) {
      form.setFieldsValue({
        bankCardNo: '',
        bankName: '',
      });
      setBankCardRecognizing(false);
      return;
    }

    if (nextFile.originFileObj && !nextFile.thumbUrl && !nextFile.url) {
      nextFile.thumbUrl = await readFileAsDataUrl(nextFile.originFileObj as File);
    }

    if (!record || nextFile.status === 'uploading') {
      return;
    }

    const imageUrl = getUploadedFileUrl(nextFile);

    if (!imageUrl || isLocalPreviewUrl(imageUrl) || recognizedBankCardUrlRef.current === imageUrl) {
      return;
    }

    try {
      setBankCardRecognizing(true);
      recognizedBankCardUrlRef.current = imageUrl;
      // 补录收款卡上传完成后立即走银行卡 OCR，只回填接口明确返回的银行卡号和所属银行。
      const result = await recognizePersonnelBankCard(record.id, { imageUrl });

      form.setFieldsValue({
        bankCardNo: result?.bankCardNo ?? form.getFieldValue('bankCardNo'),
        bankName: result?.bankName ?? form.getFieldValue('bankName'),
      });
    } catch {
      // OCR 失败文案由请求拦截器统一展示，这里只负责恢复输入态，用户仍可手动填写。
      recognizedBankCardUrlRef.current = '';
    } finally {
      setBankCardRecognizing(false);
    }
  };

  return (
    <FormDrawer
      bodyClassName="pb-8"
      confirmLoading={submitting || bankCardRecognizing}
      open={open}
      title="补录收款卡"
      width={682}
      onCancel={onCancel}
      onConfirm={() => void form.submit()}
    >
      <Form className="zxd-standard-form" form={form} layout="horizontal" validateTrigger="onBlur" onFinish={onSubmit}>
        <FormInput controlWidth={controlWidth} inputProps={{ readOnly: true }} label="人员姓名" labelWidth={labelWidth} name="personName" />
        <FormInput controlWidth={controlWidth} inputProps={{ readOnly: true }} label="身份证号" labelWidth={labelWidth} name="personIdCard" />
        {/* <FormInput controlWidth={controlWidth} inputProps={{ readOnly: true }} label="入职时间" labelWidth={labelWidth} name="onboardedAt" /> */}
        <FormRadioGroup
          controlWidth={controlWidth}
          label="收款方式"
          labelWidth={labelWidth}
          name="paymentMethod"
          required
          radioGroupProps={{ options: personnelPaymentMethodOptions }}
          rules={[{ required: true, message: '请选择收款方式' }]}
        />
        <FormField
          controlWidth={controlWidth}
          getValueFromEvent={(event) => event?.fileList?.slice(-1) ?? []}
          label="上传银行卡"
          labelWidth={labelWidth}
          name="bankCardFileList"
          valuePropName="fileList"
        >
          
          <BusinessLicenseUpload
            actionText={<span className="text-[#A2ABBD]">上传后自动识别银行卡号和开户银行</span>}
                      alt="合同文件上传"
                      description={<span><span className="text-[#424BE3]">{'点击上传'}</span>带银行卡号的一面</span>}
            maxCount={1}
            storageMode="TOS"
            useServerUpload
            onChange={handleBankCardUploadChange}
          />
        </FormField>
        <FormInput
          controlWidth={controlWidth}
          inputProps={{ placeholder: '请输入收款人' }}
          label="收款人"
          labelWidth={labelWidth}
          name="payeeName"
          required
          rules={[{ required: true, whitespace: true, message: '请输入收款人' }]}
        />
        <FormInput
          controlWidth={controlWidth}
          inputProps={{
            disabled: bankCardRecognizing,
            placeholder: bankCardRecognizing ? '银行卡识别中' : '请输入银行卡号',
          }}
          label="银行卡号"
          labelWidth={labelWidth}
          name="bankCardNo"
          required
          rules={[{ required: true, whitespace: true, message: '请输入银行卡号' }]}
        />
        <FormInput
          controlWidth={controlWidth}
          inputProps={{
            disabled: bankCardRecognizing,
            placeholder: bankCardRecognizing ? '银行卡识别中' : '请输入所属银行',
          }}
          label="所属银行"
          labelWidth={labelWidth}
          name="bankName"
          required
          rules={[{ required: true, whitespace: true, message: '请输入所属银行' }]}
        />
        {paymentMethod === '他人代收' ? (
          <>
            <FormInput
              controlWidth={controlWidth}
              inputProps={{ maxLength: 18, placeholder: '请输入代收人身份证号' }}
              label="身份证号"
              labelWidth={labelWidth}
              name="proxyIdCardNo"
              required
              rules={[
                { required: true, whitespace: true, message: '请输入代收人身份证号' },
                {
                  validator: async (_, value?: string) => {
                    const normalizedValue = value?.trim();

                    if (!normalizedValue) {
                      return;
                    }

                    if (!validators.idCard.test(normalizedValue)) {
                      throw new Error('请输入正确的代收人身份证号');
                    }
                  },
                },
              ]}
            />
            <FormInput
              controlWidth={controlWidth}
              inputProps={{ maxLength: 20, placeholder: '请输入代收人联系方式' }}
              label="联系方式"
              labelWidth={labelWidth}
              name="proxyPhone"
              required
              rules={[
                { required: true, whitespace: true, message: '请输入代收人联系方式' },
                createContactPhoneRule('请输入正确的代收人联系方式'),
              ]}
            />
          </>
        ) : null}
      </Form>
    </FormDrawer>
  );
}
