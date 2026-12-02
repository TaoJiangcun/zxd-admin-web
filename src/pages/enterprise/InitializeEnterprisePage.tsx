import { useState } from "react";
import { Avatar, Form, Input, message, Popover } from "antd";
import { useNavigate } from "react-router-dom";
import classNames from "classnames";
import { logout, switchLoginEnterprise } from "@/api/auth";
import {
  buildCreateEnterpriseParams,
  createInitializeEnterprise,
  type EnterpriseFormValues,
} from "@/api/enterprise";
import { DefaultButton, PrimaryButton } from "@/components/PrimaryButton";
import {
  EnterpriseDropIcon,
  EnterpriseFieldIcon,
  type EnterpriseIconName,
} from "@/icons/enterprise";
import { useUserStore } from "@/stores/userStore";
import { createChineseTextRule, createContactPhoneRule, normalizeContactPhoneInput } from "@/utils/validators";
import { UserOutlined } from "@ant-design/icons";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";

type FieldName = keyof EnterpriseFormValues;

const fieldIcons: Record<FieldName, EnterpriseIconName> = {
  name: "company",
  shortName: "editor",
  contact: "account",
  contactPhone: "phone",
};

const fields: Array<{
  label: string;
  name: FieldName;
  placeholder: string;
  required?: boolean;
  max?: number;
}> = [
  {
    name: "name",
    label: "企业名称",
    placeholder: "请输入完整企业名称",
    required: true,
  },
  {
    name: "shortName",
    label: "企业简称",
    placeholder: "请输入企业简称",
    required: true,
  },
  { name: "contact", label: "联系人", placeholder: "请输入联系人", max: 10 },
  {
    name: "contactPhone",
    label: "联系电话",
    placeholder: "请输入联系电话",
    max: 20,
  },
];

export function InitializeEnterprisePage() {
  const navigate = useNavigate();
  const { user, clearSession } = useUserStore();
  const setTokens = useUserStore((state) => state.setTokens);

  const [form] = Form.useForm<EnterpriseFormValues>();
  const completeInitialization = useUserStore(
    (state) => state.completeInitialization,
  );
  const [activeField, setActiveField] = useState<FieldName | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fieldHasError, setFieldHasError] = useState<
    Partial<Record<FieldName, boolean>>
  >({});
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const handleSubmit = async (values: EnterpriseFormValues) => {
    try {
      setSubmitting(true);
      // 首企初始化创建企业已切到 /enterprises，创建成功后还要立刻切换到新企业，保证当前会话上下文同步。
      const enterpriseId = String(await createInitializeEnterprise(
        buildCreateEnterpriseParams(values),
      ));
      const switchResult = await switchLoginEnterprise({
        targetEnterpriseId: enterpriseId,
      });

      if (
        switchResult.requiresRelogin ||
        !switchResult.switched ||
        !switchResult.token ||
        !switchResult.refreshToken
      ) {
        // 首企创建完成但切换企业未拿到可用新会话时，直接清理旧会话并回登录页，避免停留在不完整上下文中。
        clearSession();
        navigate("/login", { replace: true });
        return;
      }

      // 初始化成功后，当前企业令牌要立即切到新企业返回的会话，避免后续请求仍落在旧上下文。
      setTokens({
        accessToken: switchResult.token,
        refreshToken: switchResult.refreshToken,
        currentEnterpriseId: switchResult.enterpriseId ?? enterpriseId,
      });
      // 初始化接口未返回完整企业对象时，本地初始化先复用本次提交的企业名称和简称，保证顶部企业上下文立即可用。
      completeInitialization({
        id: enterpriseId,
        name: values.name?.trim(),
        shortName: values.shortName?.trim(),
      });
      message.success("企业创建成功");
      navigate("/", { replace: true });
    } catch (error) {
      // message.error(error instanceof Error ? error.message : "企业创建失败");
    } finally {
      setSubmitting(false);
    }
  };

  const performLogout = async () => {
    try {
      await logout();
    } catch {
      // 退出接口失败时仍以本地清理为准，避免用户卡在已失效会话里。
    } finally {
      clearSession();
      navigate("/login", { replace: true });
    }
  };

  const handleLogout = async () => {
    setUserPopoverOpen(false);
    await performLogout();
  };

  const handleOpenChangePassword = () => {
    setUserPopoverOpen(false);
    setChangePasswordOpen(true);
  };
  const userContent = (
    <div className="w-[272px]">
      <div className="space-y-5 text-sm">
        <div className="flex items-center">
          <span className="mr-3 shrink-0 text-[#495366]">姓名：</span>
          <span className="text-[15px] text-[#141414]">
            {user?.name ?? "-"}
          </span>
        </div>
        <div className="flex items-center">
          <span className="mr-3 shrink-0 text-[#495366]">账号：</span>
          <span className="text-[15px] text-[#141414]">
            {user?.account ?? "-"}
          </span>
        </div>
      </div>
      <div className="mt-10 flex flex-col gap-3">
        <PrimaryButton className="w-full" onClick={handleOpenChangePassword}>
          修改密码
        </PrimaryButton>
        <DefaultButton className="w-full" onClick={handleLogout}>
          退出登录
        </DefaultButton>
      </div>
    </div>
  );

  return (
    <section className="h-screen w-screen overflow-hidden bg-[#f7f8ff] text-[#141414]">
      <header className="flex h-12 items-center justify-end border-b border-none border-[#edeff4] bg-white px-6">
        <Popover
          arrow={false}
          trigger="click"
          placement="bottomRight"
          overlayClassName="zxd-header-popover"
          content={userContent}
          open={userPopoverOpen}
          onOpenChange={(open) => {
            setUserPopoverOpen(open);
          }}
        >
          <button type="button" className="zxd-header-action cursor-pointer">
            <Avatar
              size={28}
              icon={<UserOutlined />}
              className="bg-[#6272FF]"
            />
            <span className="max-w-[96px] truncate">
              {user?.name ?? "未登录"}
            </span>
            <EnterpriseDropIcon />
            {/* <DownOutlined className="text-xs text-[#98A2B3]" /> */}
          </button>
        </Popover>
      </header>

      <div
        style={{
          boxShadow: "0px 1px 1px 0px rgba(66,75,227,0.08)",
        }}
        className="mx-auto mt-[18px] h-[min(calc(100vh-82px))] overflow-hidden w-[min(994px,calc(100vw-48px))] rounded-xl bg-white px-12 pb-6 pt-[30px]"
      >
        <div className="flex h-[34px] items-center gap-3.5">
          <div className="text-2xl font-bold leading-[34px] text-[#141414]">
            先创建您的第一个企业
          </div>
          <span className="inline-flex h-8 items-center rounded-2xl border border-solid border-[#424be3] bg-[#f4f5fe] px-2.5 text-xs font-normal leading-5 text-[#424be3]">
            首次使用初始化
          </span>
        </div>
        <p className="m-0 mt-3.5 w-full whitespace-nowrap text-sm font-normal leading-[22px] text-[#666]">
          企业是系统中的独立数据空间。创建后，人员、工厂、渠道、驻场、政策和账单等数据都会归属于当前企业，并与其他企业隔离。
        </p>

        <Form<EnterpriseFormValues>
          form={form}
          onFinish={handleSubmit}
          autoComplete="off"
          className="mt-[21px] w-[600px]"
          validateTrigger="onBlur"
          onFieldsChange={(_, allFields) => {
            setFieldHasError({
              name: allFields.some(
                (field) =>
                  field.name[0] === "name" && (field.errors?.length ?? 0) > 0,
              ),
              shortName: allFields.some(
                (field) =>
                  field.name[0] === "shortName" &&
                  (field.errors?.length ?? 0) > 0,
              ),
            });
          }}
        >
          {fields.map((field) => (
            <div className="h-[94px]" key={field.name}>
              <label
                className={classNames(
                  "mb-3 block tracking-[2px] h-[22px] text-base font-normal leading-[22px] text-[#333] [&>span]:text-[#ea0000]",
                  field.name === "shortName" && fieldHasError.name && "mt-4",
                  field.name === "contact" && fieldHasError.shortName && "mt-4",
                )}
                htmlFor={`initialize-${field.name}`}
              >
                {field.required ? <span>*</span> : null}
                {field.label}
              </label>
              <Form.Item
                className="zxd-initialize-enterprise-field !m-0"
                name={field.name}
                getValueFromEvent={(event) =>
                  // 首次创建企业和企业管理新增企业共用联系电话数字化规则，避免两个入口校验表现不一致。
                  field.name === "contactPhone"
                    ? normalizeContactPhoneInput(event?.target?.value)
                    : event?.target?.value
                }
                rules={
                  field.required
                    ? [{ required: true, message: `请输入${field.label}` }]
                    : field.name === "contact"
                      ? [createChineseTextRule("联系人只允许输入中文")]
                      : field.name === "contactPhone"
                        ? [createContactPhoneRule("请输入正确的联系电话")]
                        : undefined
                }
              >
                <div className="zxd-initialize-enterprise-input-shell flex h-10 w-[600px] items-center gap-2 rounded-md border border-solid border-[#e9e9e9] bg-white px-3 transition-[border-color,box-shadow] duration-200 focus-within:border-[#424BE3] focus-within:shadow-[0px_4px_10px_0px_#DBDDFF]">
                  <EnterpriseFieldIcon
                    active={activeField === field.name}
                    name={fieldIcons[field.name]}
                  />
                  <Input
                    id={`initialize-${field.name}`}
                    bordered={false}
                    maxLength={Math.min(field.max ?? 100, 100)}
                    className="!p-0 !text-sm !text-[#141414] placeholder:!text-[#999] !shadow-none"
                    placeholder={field.placeholder}
                    onFocus={() => setActiveField(field.name)}
                    onBlur={() => setActiveField(null)}
                  />
                </div>
              </Form.Item>
            </div>
          ))}

          <PrimaryButton
            htmlType="submit"
            loading={submitting}
            className="mt-4 !h-10 !w-[108px] !rounded-md !text-base !font-normal [&>span]:!leading-7"
          >
            创建企业
          </PrimaryButton>
        </Form>
      </div>
      <ChangePasswordModal
        open={changePasswordOpen}
        onCancel={() => {
          setChangePasswordOpen(false);
        }}
        onSuccess={() => {
          setChangePasswordOpen(false);
        }}
      />
    </section>
  );
}
