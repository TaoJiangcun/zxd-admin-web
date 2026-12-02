import { Form, message } from 'antd';
import type { UploadFile } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { getAccountOptions, type AccountOptionItem } from '@/api/account';
import { createChannel, getChannelDetail, updateChannel, type CreateChannelParams } from '@/api/channel';
import type { UploadFileResponse } from '@/api/file';
import { PageFormLayout } from '@/components/PageFormLayout';
import type { ChannelMemberOption } from '@/domain/channel/constants';
import type { ChannelDetailItem } from '@/domain/channel/types';
import { getUploadedFileUrl } from '@/utils/upload';
import { resolveListReturnPath } from '@/utils/listNavigation';
import { ChannelForm, type ChannelFormValues } from './ChannelForm';

function normalizeOptionalFormText(value: string) {
  return value === '-' ? '' : value;
}

function buildBusinessLicenseFileList(url: string): UploadFile[] {
  if (!url) {
    return [];
  }

  return [
    {
      uid: 'business-license',
      name: '营业执照',
      status: 'done',
      url,
    },
  ];
}

function buildFormValues(detail: ChannelDetailItem): ChannelFormValues {
  return {
    name: detail.name,
    ownerName: detail.ownerName,
    contactPhone: detail.contactPhone,
    businessLicense: buildBusinessLicenseFileList(detail.businessLicenseUrl),
    cooperationModes: detail.cooperationModes,
    memberIds: detail.memberIds,
    settlementAccountName: normalizeOptionalFormText(detail.settlementAccountName),
    accountNo: normalizeOptionalFormText(detail.accountNo),
    bankName: normalizeOptionalFormText(detail.bankName),
  };
}

async function resolveBusinessLicenseUrl(file?: UploadFile) {
  if (!file) {
    return '';
  }

  const uploadResponse = file.response as UploadFileResponse | undefined;
  const uploadedUrl = getUploadedFileUrl(file);

  if (uploadResponse && uploadedUrl) {
    // 新上传的营业执照必须使用统一上传接口返回的真实 fileUrl，避免旧的 uploading 状态误挡保存流程。
    return uploadedUrl;
  }

  if (file.status === 'uploading') {
    throw new Error('营业执照正在上传中，请稍后再保存');
  }

  if (file.status === 'error') {
    throw new Error('营业执照上传失败，请重新上传');
  }

  if (!file.originFileObj && file.url) {
    // 编辑回显的历史文件没有本地 File 对象，说明已经是后端保存过的营业执照地址，可直接继续提交。
    return file.url;
  }

  throw new Error('请先完成营业执照上传');
}

function mapChannelMemberOptions(records: AccountOptionItem[]): ChannelMemberOption[] {
  // 渠道成员下拉改用账号 options 接口；该接口只返回 id/name，账号搜索字段先置空，筛选范围由 status=0&status=1 交给后端控制。
  return records.map((item) => ({
    label: item.name,
    value: item.id,
    account: '',
  }));
}

function mapSelectedChannelMemberOptions(detail: ChannelDetailItem): ChannelMemberOption[] {
  // 编辑渠道时详情可能包含已停用成员，这些成员不进入下拉候选，但需要作为已选标签展示并随保存继续提交。
  return detail.members
    .filter((member) => member.id && member.name)
    .map((member) => ({
      label: member.name,
      value: member.id,
      account: '',
    }));
}

export function CreateChannelPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { channelId } = useParams<{ channelId: string }>();
  const [form] = Form.useForm<ChannelFormValues>();
  const [loading, setLoading] = useState(false);
  const [memberOptions, setMemberOptions] = useState<ChannelMemberOption[]>([]);
  const [selectedMemberOptions, setSelectedMemberOptions] = useState<ChannelMemberOption[]>([]);
  const [memberOptionsLoading, setMemberOptionsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const isEditMode = Boolean(channelId);
  const channelListReturnPath = resolveListReturnPath(location.state, '/channel');

  useEffect(() => {
    let active = true;

    setMemberOptionsLoading(true);
    getAccountOptions({ status: [0, 1] })
      .then((result) => {
        if (!active) {
          return;
        }

        setMemberOptions(mapChannelMemberOptions(result));
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setMemberOptions([]);
      })
      .finally(() => {
        if (active) {
          setMemberOptionsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!channelId) {
      form.resetFields();
      setSelectedMemberOptions([]);
      return;
    }

    let active = true;

    setLoading(true);
    getChannelDetail(channelId)
      .then((detail) => {
        if (!active) {
          return;
        }

        setSelectedMemberOptions(mapSelectedChannelMemberOptions(detail));
        form.setFieldsValue(buildFormValues(detail));
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setSelectedMemberOptions([]);
        message.error('渠道不存在');
        navigate(channelListReturnPath, { replace: true });
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [channelId, channelListReturnPath, form, navigate]);

  const breadcrumbItems = useMemo(
    () => [
      { title: '渠道管理', to: channelListReturnPath },
      { title: isEditMode ? '编辑渠道' : '新增渠道' },
    ],
    [channelListReturnPath, isEditMode],
  );

  const handleFinish = async (values: ChannelFormValues) => {
    try {
      setSubmitting(true);

      const businessLicenseUrl = await resolveBusinessLicenseUrl(values.businessLicense[0]);
      const payload: CreateChannelParams = {
        name: values.name.trim(),
        ownerName: values.ownerName.trim(),
        contactPhone: values.contactPhone.trim(),
        businessLicenseUrl,
        cooperationModes: values.cooperationModes,
        memberIds: values.memberIds,
        settlementAccountName: values.settlementAccountName?.trim(),
        accountNo: values.accountNo?.trim(),
        bankName: values.bankName?.trim(),
      };

      if (isEditMode && channelId) {
        await updateChannel(channelId, payload);
        message.success('编辑渠道成功');
      } else {
        await createChannel(payload);
        message.success('新增渠道成功');
      }

      navigate(channelListReturnPath);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '渠道保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageFormLayout
      breadcrumbItems={breadcrumbItems}
      sectionTitle="基础信息"
      confirmLoading={submitting}
      onCancel={() => navigate(channelListReturnPath)}
      onConfirm={() => form.submit()}
    >
      <Form<ChannelFormValues> form={form} className="zxd-standard-form" disabled={loading || memberOptionsLoading} onFinish={handleFinish}>
        <ChannelForm
          memberOptions={memberOptions}
          selectedMemberOptions={selectedMemberOptions}
          memberOptionsLoading={memberOptionsLoading}
        />
      </Form>
    </PageFormLayout>
  );
}
