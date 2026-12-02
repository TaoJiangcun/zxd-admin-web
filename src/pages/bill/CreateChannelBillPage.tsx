import { Form, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { getChannelOptions } from '@/api/channel';
import {
  createChannelBill,
  getChannelBillDetail,
  updateChannelBill,
  type CreateChannelBillParams,
} from '@/api/bill';
import { PageFormLayout } from '@/components/PageFormLayout';
import type { ChannelBillListItem } from '@/domain/bill/types';
import { getUploadedFileUrl } from '@/utils/upload';
import { resolveListReturnPath } from '@/utils/listNavigation';
import {
  buildChannelBillInitialValues,
  ChannelBillForm,
  type ChannelBillFormValues,
} from './ChannelBillForm';

function buildChannelBillPayload(values: ChannelBillFormValues): CreateChannelBillParams {
  const uploadedFile = values.detailFileList[0];

  return {
    settlementMonth: values.settlementMonth!.format('YYYY-MM'),
    settlementAmount: Number(values.settlementAmount.trim()),
    channelId: values.channelId!,
    billType: values.billType!,
    detailFileName: uploadedFile?.name ?? '',
    // 新增渠道账单接口要求提交真实文件地址，统一从上传组件里取后端返回的 fileUrl。
    detailFileUrl: uploadedFile ? getUploadedFileUrl(uploadedFile) : '',
    billDetailTosUrl: uploadedFile ? getUploadedFileUrl(uploadedFile) : '',
    remark: values.remark?.trim() || undefined,
  };
}

function delay(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function CreateChannelBillPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { channelBillId } = useParams<{ channelBillId: string }>();
  const [form] = Form.useForm<ChannelBillFormValues>();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [channelOptions, setChannelOptions] = useState<Array<{ label: string; value: string }>>([]);
  const isEditMode = Boolean(channelBillId);
  const channelBillListReturnPath = resolveListReturnPath(location.state, '/bill/channel');

  useEffect(() => {
    let active = true;

    // 渠道账单表单里的所属渠道与列表筛选保持一致，统一改走专用下拉接口，避免继续依赖本地 mock。
    getChannelOptions()
      .then((result) => {
        if (!active) {
          return;
        }

        setChannelOptions(
          result.map((item) => ({
            label: item.name,
            value: item.id,
          })),
        );
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setChannelOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!channelBillId) {
      form.resetFields();
      form.setFieldsValue(buildChannelBillInitialValues());
      return;
    }

    let active = true;

    setLoading(true);
    getChannelBillDetail(channelBillId)
      .then((detail: ChannelBillListItem) => {
        if (!active) {
          return;
        }

        if (detail.status !== '待确认') {
          message.error(`${detail.status}账单不支持编辑`);
          navigate(channelBillListReturnPath, { replace: true });
          return;
        }
        

        form.setFieldsValue(buildChannelBillInitialValues(detail));
      })
      .catch(() => {
        if (!active) {
          return;
        }

        message.error('渠道账单不存在');
        navigate(channelBillListReturnPath, { replace: true });
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [channelBillId, channelBillListReturnPath, form, navigate]);

  const breadcrumbItems = useMemo(
    () => [
      { title: '渠道账单', to: channelBillListReturnPath },
      { title: isEditMode ? '编辑账单' : '新增账单' },
    ],
    [channelBillListReturnPath, isEditMode],
  );

  const handleFinish = async (values: ChannelBillFormValues) => {
    try {
      setSubmitting(true);
      const payload = buildChannelBillPayload(values);

      if (!isEditMode && !payload.detailFileUrl) {
        message.error('请先完成账单明细上传');
        return;
      }

      if (isEditMode && channelBillId) {
        await updateChannelBill(channelBillId, payload);
        // 编辑账单与新增账单保持一致，按当前交互要求延迟 3 秒后再提示成功并返回列表页。
        await delay(3000);
        message.success('编辑账单成功');
        navigate(channelBillListReturnPath);
      } else {
        await createChannelBill(payload);
        await delay(3000);
        // 新增账单本质上是异步导入任务提交，这里按用户要求延迟 3 秒后再提示成功并返回列表页。
        message.success('新增账单成功');
        navigate(channelBillListReturnPath);
      }
    } catch (error) {
      // message.error(error instanceof Error ? error.message : `${isEditMode ? '编辑' : '新增'}账单失败`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageFormLayout
      breadcrumbItems={breadcrumbItems}
      confirmLoading={submitting}
      onCancel={() => navigate(channelBillListReturnPath)}
      onConfirm={() => form.submit()}
    >
      <Form<ChannelBillFormValues> className="zxd-standard-form" disabled={loading} form={form} onFinish={handleFinish}>
        <ChannelBillForm channelOptions={channelOptions} />
      </Form>
    </PageFormLayout>
  );
}
