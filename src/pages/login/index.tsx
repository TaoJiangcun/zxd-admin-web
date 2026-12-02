import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { Form, Input, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import bgLeftImage from '@/assets/login/bg-left@2x.png';
import bgLoginRight from '@/assets/login/bg_login_right.png';
import { getCurrentSessionProfile, getLoginCaptcha, login } from '@/api/auth';
import { PrimaryButton } from '@/components/PrimaryButton';
import { getFirstAccessibleRoute } from '@/domain/permission/currentAccountPermissions';
import {
  CaptchaRefreshIcon,
  LoginAccountIcon,
  LoginCodeIcon,
  LoginVerificationIcon,
  PasswordVisibilityIcon,
} from '@/icons/login';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';

interface LoginFormValues {
  account: string;
  password: string;
  verificationCode: string;
}

type LoginFieldName = keyof LoginFormValues;

type LoginStatusIconComponent = ComponentType<{ active?: boolean; className?: string }>;

const LEADING_ICONS: Record<LoginFieldName, LoginStatusIconComponent> = {
  account: LoginAccountIcon,
  password: LoginCodeIcon,
  verificationCode: LoginVerificationIcon,
};
const FORCE_LOGOUT_MESSAGE_STORAGE_KEY = 'forceLogoutMessage';

function normalizeCaptchaImage(value?: string) {
  if (!value) {
    return '';
  }

  if (value.startsWith('data:')) {
    return value;
  }

  return `data:image/png;base64,${value}`;
}

export function LoginPage() {
  const navigate = useNavigate();
  const [form] = Form.useForm<LoginFormValues>();
  const [captchaId, setCaptchaId] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeField, setActiveField] = useState<LoginFieldName | null>(null);
  const accountValue = Form.useWatch('account', form);
  const passwordValue = Form.useWatch('password', form);
  const verificationCodeValue = Form.useWatch('verificationCode', form);
  const clearSession = useUserStore((state) => state.clearSession);
  const setProfile = useUserStore((state) => state.setProfile);
  const setTokens = useUserStore((state) => state.setTokens);
  const setPermissions = usePermissionStore((state) => state.setPermissions);

  const AccountIcon = LEADING_ICONS.account;
  const PasswordIcon = LEADING_ICONS.password;
  const VerificationIcon = LEADING_ICONS.verificationCode;
  const loginDisabled =
    submitting ||
    captchaLoading ||
    !captchaId ||
    !accountValue?.trim() ||
    !passwordValue?.trim() ||
    !verificationCodeValue?.trim();

  const refreshCaptcha = async () => {
    if (captchaLoading) {
      return;
    }
    try {
      setCaptchaLoading(true);
      const result = await getLoginCaptcha();

      setCaptchaId(result.captchaId);
      setCaptchaImage(normalizeCaptchaImage(result.imageBase64));
    } catch (error) {
      setCaptchaId('');
      setCaptchaImage('');
      message.error(error instanceof Error ? error.message : '获取验证码失败');
    } finally {
      setCaptchaLoading(false);
    }

    form.setFields([{ name: 'verificationCode', value: '', errors: [] }]);
  };

  useEffect(() => {
    // 强制退回登录页时，提示文案先写入 sessionStorage，这里在页面重新进入后只消费一次。
    const forceLogoutMessage = sessionStorage.getItem(FORCE_LOGOUT_MESSAGE_STORAGE_KEY);

    if (forceLogoutMessage) {
      sessionStorage.removeItem(FORCE_LOGOUT_MESSAGE_STORAGE_KEY);
      message.warning(forceLogoutMessage);
    }

    void refreshCaptcha();
  }, []);

  const handleSubmit = async (values: LoginFormValues) => {
    if (submitting) {
      return;
    }

    try {
      setSubmitting(true);
      const result = await login({
        account: values.account,
        password: values.password,
        captchaId,
        captchaCode: values.verificationCode.trim(),
        clientType: 'PC',
      });
      setTokens({
        accessToken: result.token,
        refreshToken: result.refreshToken,
        currentEnterpriseId: result.enterpriseId,
      });
      const profile = await getCurrentSessionProfile();

      setProfile(profile);
      setPermissions({
        // 登录成功后只缓存当前账号详情里明确返回的权限编码，避免前端继续写死全量权限占位。
        permissions: profile.user.permissions,
        functions: {},
        dataScope: {},
      });

      message.success('登录成功');
      // 登录成功后的跳转与刷新页面后的守卫都统一读取当前账号详情返回的首企初始化标记。
      const needsInitialization = profile.needCreateEnterprise;

      navigate(needsInitialization ? '/initialize-enterprise' : getFirstAccessibleRoute(profile.user.permissions), { replace: true });
    } catch (error) {
      clearSession();
      void refreshCaptcha();
      form.resetFields(['verificationCode']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="h-screen w-screen overflow-hidden bg-white">
      <div className="flex h-full w-full bg-white">
        <div
          className="min-w-0 w-3/5 bg-[#eef3ff] bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${bgLeftImage})` }}
        />
        <div
          className="relative w-2/5 h-full shrink-0 justify-center overflow-hidden flex items-center bg-white bg-cover bg-center bg-no-repeat px-[90px]"
          style={{ backgroundImage: `url(${bgLoginRight})` }}
        >
          <div className="relative z-10 w-full max-w-[400px]">
            <div className="mb-[60px] text-center">
              <h1 className="text-[30px] font-meidum leading-none tracking-[9px] text-[#141414]">欢迎登录</h1>
            </div>

            <Form<LoginFormValues>
              form={form}
              initialValues={{
                account: '',
                password: '',
                verificationCode: '',
              }}
              onFinish={handleSubmit}
              autoComplete="off"
              validateTrigger="onBlur"
            >
              <Form.Item
                name="account"
                className="zxd-login-form-item"
                rules={[{ required: true, message: '请输入手机号/账号' }]}
              >
                <div className="zxd-login-field-shell">
                  <AccountIcon active={activeField === 'account'} className="h-[22px] w-[22px] shrink-0" />
                  <Input
                    bordered={false}
                    size="large"
                    maxLength={100}
                    placeholder="请输入手机号/账号"
                    className="zxd-login-input !rounded-none focus:placeholder:text-black"
                    onFocus={() => setActiveField('account')}
                    onBlur={() => setActiveField(null)}
                  />
                </div>
              </Form.Item>

              <Form.Item
                name="password"
                className="zxd-login-form-item"
                rules={[{ required: true, message: '请输入密码' }]}
              >
                <div className="zxd-login-field-shell">
                  <PasswordIcon active={activeField === 'password'} className="h-[22px] w-[22px] shrink-0" />
                  <Input.Password
                    bordered={false}
                    size="large"
                    autoComplete=""
                    maxLength={100}
                    placeholder="请输入密码"
                    className="zxd-login-input-password focus:placeholder:!text-black"
                    onFocus={() => setActiveField('password')}
                    onBlur={() => setActiveField(null)}
                    iconRender={(visible) => (
                      <PasswordVisibilityIcon visible={visible} className="h-[18px] w-[22px] cursor-pointer" />
                    )}
                  />
                </div>
              </Form.Item>

              <div className="mb-6 flex items-start gap-3">
                <Form.Item
                  name="verificationCode"
                  className="zxd-login-form-item !mb-0 min-w-0 flex-1"
                  rules={[{ required: true, message: '请输入验证码' }]}
                >
                  <div className="zxd-login-field-shell">
                    <VerificationIcon
                      active={activeField === 'verificationCode'}
                      className="h-[22px] w-[22px] shrink-0"
                    />
                    <Input
                      bordered={false}
                      size="large"
                      maxLength={4}
                      placeholder="请输入验证码"
                      className="zxd-login-input uppercase focus:placeholder:text-black"
                      onFocus={() => setActiveField('verificationCode')}
                      onBlur={() => setActiveField(null)}
                    />
                  </div>
                </Form.Item>

                <button type="button" className="zxd-login-captcha-box" onClick={() => void refreshCaptcha()}>
                  {captchaImage ? (
                    <img alt="图形验证码" className="h-full w-full rounded-md" src={captchaImage} />
                  ) : (
                    <span>{captchaLoading ? '加载中' : '验证码'}</span>
                  )}
                </button>

                <button type="button" className="zxd-login-refresh" onClick={() => void refreshCaptcha()}>
                  <CaptchaRefreshIcon className="h-4 w-4" />
                  <span>换一张</span>
                </button>
              </div>

              <PrimaryButton
                htmlType="submit"
                block
                disabled={loginDisabled}
                loading={submitting}
                className="zxd-login-submit !mt-9"
              >
                登录
              </PrimaryButton>
            </Form>
          </div>
        </div>
      </div>
    </section>
  );
}
