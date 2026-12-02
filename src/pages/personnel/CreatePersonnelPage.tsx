import { Form, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  createPersonnel,
  getPersonnelDetail,
  updatePersonnel,
  type PersonnelDetailFormData,
  type PersonnelUpsertPayload,
} from '@/api/personnel';
import { getFactoryOptions, type FactoryOptionItem } from '@/api/factory';
import { PageFormLayout } from '@/components/PageFormLayout';
import type { PersonnelPolicyType } from '@/domain/personnel/constants';
import { PERSON_STATUS, type PersonStatus } from '@/domain/personnel/status';
import { PersonnelForm, type PersonnelFormValues } from './PersonnelForm';
import { resolveListReturnPath } from '@/utils/listNavigation';

function mapPolicyTypeToFormValue(policyType?: 1 | 2): PersonnelPolicyType | undefined {
  // 详情接口返回的是数字编码，编辑表单继续使用中文枚举选项展示。
  if (policyType === 1) {
    return '长线政策';
  }

  if (policyType === 2) {
    return '短线政策';
  }

  return undefined;
}

function buildPersonnelFormValues(detail: PersonnelDetailFormData): PersonnelFormValues {
  // 编辑页字段命名和详情接口不完全一致，这里统一映射成表单结构，避免页面里散落后端命名。
  return {
    name: detail.userName,
    contactPhone: detail.contactPhone,
    idCard: detail.idCardNo,
    factoryId: detail.factoryId,
    // 未填写的历史备注回显为空，允许编辑后显式清空。
    remark: detail.remark ?? '',
    policyType: mapPolicyTypeToFormValue(detail.policyType),
    personnelPolicyDetail: detail.userPolicyDetail ?? '',
    channelPolicyDetail: detail.channelPolicyDetail ?? '',
  };
}

function mapPolicyTypeToCode(policyType: PersonnelPolicyType): 1 | 2 {
  // 新增和编辑接口都要求传政策类型编码，页面层继续保留中文选项。
  return policyType === '长线政策' ? 1 : 2;
}

function buildPersonnelSubmitPayload(values: PersonnelFormValues): PersonnelUpsertPayload {
  const personnelPolicyDetail = values.personnelPolicyDetail?.trim();
  const channelPolicyDetail = values.channelPolicyDetail?.trim();

  // 政策信息按你的最新要求改为选填，只有用户实际填写后才透传给后端。
  return {
    userName: values.name.trim(),
    contactPhone: values.contactPhone.trim(),
    idCardNo: values.idCard.trim(),
    factoryId: values.factoryId!,
    // 空字符串也必须提交，后端用它区分清空备注与保留原值。
    remark: values.remark?.trim() ?? '',
    policyType: values.policyType ? mapPolicyTypeToCode(values.policyType) : undefined,
    userPolicyDetail: personnelPolicyDetail || undefined,
    channelPolicyDetail: channelPolicyDetail || undefined,
  };
}

export function CreatePersonnelPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { personnelId } = useParams<{ personnelId: string }>();
  const [form] = Form.useForm<PersonnelFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [factoryList, setFactoryList] = useState<FactoryOptionItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatus, setEditStatus] = useState<PersonStatus>();
  const isEditMode = Boolean(personnelId);
  const personnelListReturnPath = resolveListReturnPath(location.state, '/personnel');
  // 只有已发车人员允许修改基础信息，其余状态进入编辑页时仅开放三项政策信息。
  const basicInfoDisabled = isEditMode && editStatus !== PERSON_STATUS.departed;

  const factoryOptions = useMemo(
    () =>
      factoryList.map((item) => ({
        label: item.factoryName,
        value: item.id,
      })),
    [factoryList],
  );

  useEffect(() => {
    let active = true;

    // 新增人员的所属工厂按需求文档只允许选择合作中工厂，因此这里沿用工厂下拉真实接口。
    getFactoryOptions().then((result) => {
      if (!active) {
        return;
      }

      setFactoryList(result);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!personnelId) {
      form.resetFields();
      setEditStatus(undefined);
      return;
    }

    let active = true;
    // 切换不同人员编辑页时先收紧基础字段，待真实详情状态返回后再决定是否开放。
    setEditStatus(undefined);
    setDetailLoading(true);

    getPersonnelDetail(personnelId)
      .then((detail) => {
        if (!active) {
          return;
        }

        setEditStatus(detail.status);
        form.setFieldsValue(buildPersonnelFormValues(detail));
      })
      .catch(() => {
        if (!active) {
          return;
        }

        message.error('人员不存在');
        navigate(personnelListReturnPath, { replace: true });
      })
      .finally(() => {
        if (active) {
          setDetailLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [form, navigate, personnelId, personnelListReturnPath]);

  const breadcrumbItems = useMemo(
    () => [
      { title: '人员管理', to: personnelListReturnPath },
      { title: isEditMode ? '编辑人员' : '新增人员' },
    ],
    [isEditMode, personnelListReturnPath],
  );

  const handleFinish = async (values: PersonnelFormValues) => {
    try {
      setSubmitting(true);

      const submitPayload = buildPersonnelSubmitPayload(values);

      if (isEditMode && personnelId) {
        // 编辑人员沿用和新增一致的字段映射，避免两条链路的政策字段处理不一致。
        await updatePersonnel(personnelId, submitPayload);
        message.success('编辑人员成功');
      } else {
        // 新增人员的政策信息改为选填后，提交时不再强制补空字符串或默认编码。
        await createPersonnel(submitPayload);
        message.success('新增人员成功');
      }

      navigate(personnelListReturnPath);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageFormLayout
      breadcrumbItems={breadcrumbItems}
      sectionTitle="基础信息"
      confirmLoading={submitting || detailLoading}
      onCancel={() => navigate(personnelListReturnPath)}
      onConfirm={() => form.submit()}
    >
      <Form<PersonnelFormValues> className="zxd-standard-form" form={form} onFinish={handleFinish}>
        <PersonnelForm basicInfoDisabled={basicInfoDisabled} factoryOptions={factoryOptions} />
      </Form>
    </PageFormLayout>
  );
}
