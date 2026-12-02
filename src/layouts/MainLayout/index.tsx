import { useEffect, useState } from 'react';
import { CheckOutlined, DownOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Layout, Menu, Popover, Tooltip } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentSessionProfile, logout, switchLoginEnterprise } from '@/api/auth';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { DefaultButton, PrimaryButton } from '@/components/PrimaryButton';
import LogoIcon from '@/assets/icons/logo.svg';
import { getFirstAccessibleRoute } from '@/domain/permission/currentAccountPermissions';
import Icons from '@/icons/Icons';
import { useUserStore } from '@/stores/userStore';
import { getMenuItems, getSelectedMenuKey } from './menu';
import { EnterpriseDropIcon } from '@/icons/enterprise';

const { Header, Sider, Content } = Layout;
const LOGIN_REDIRECT_PATH = `${window.location.origin}${window.location.pathname}#/login`;
const FORCE_LOGOUT_MESSAGE_STORAGE_KEY = 'forceLogoutMessage';
const FORCE_LOGOUT_MESSAGE = '新企业和当前企业登录密码不一致，请重新登录';

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, enterprises, currentEnterpriseId, clearSession, setTokens } = useUserStore();
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const [enterprisePopoverOpen, setEnterprisePopoverOpen] = useState(false);
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [switchingEnterpriseId, setSwitchingEnterpriseId] = useState<string>();
  const userPermissions = user?.permissions;

  const currentEnterprise = enterprises.find((item) => item.id === currentEnterpriseId);
  const isBillRoute = location.pathname.startsWith('/bill/') || location.pathname.startsWith('/salary');
  const selectedMenuKey = getSelectedMenuKey(location.pathname);

  useEffect(() => {
    if (!isBillRoute) {
      return;
    }

    // 进入账单子页面时保证父菜单展开；切换到其他一级菜单时保留用户当前的展开状态，不再随路由自动闭合。
    setOpenKeys((currentKeys) =>
      currentKeys.includes('/bill') ? currentKeys : [...currentKeys, '/bill'],
    );
  }, [isBillRoute]);

  const performLogout = async () => {
    try {
      await logout();
    } catch {
      // 退出接口失败时仍以本地清理为准，避免用户卡在已失效会话里。
    } finally {
      clearSession();
      navigate('/login', { replace: true });
    }
  };

  const handleLogout = async () => {
    setUserPopoverOpen(false);
    await performLogout();
  };

  const handleForceRelogin = async () => {
    // 企业列表已明确标记不能直接切换时，要先记录提示文案，再走统一退出链路回到登录页。
    sessionStorage.setItem(FORCE_LOGOUT_MESSAGE_STORAGE_KEY, FORCE_LOGOUT_MESSAGE);
    setEnterprisePopoverOpen(false);
    await performLogout();
  };

  const handleSwitchEnterprise = async (enterpriseId: string) => {
    if (enterpriseId === currentEnterpriseId || switchingEnterpriseId) {
      setEnterprisePopoverOpen(false);
      return;
    }

    const targetEnterprise = enterprises.find((item) => item.id === enterpriseId);

    if (targetEnterprise?.directSwitch === false) {
      await handleForceRelogin();
      return;
    }

    try {
      setSwitchingEnterpriseId(enterpriseId);
      const result = await switchLoginEnterprise({ targetEnterpriseId: enterpriseId });

      if (result.requiresRelogin || !result.switched || !result.token || !result.refreshToken) {
        // 切换接口要求重新登录时，同样提示用户当前会话不能直接切换到目标企业。
        sessionStorage.setItem(FORCE_LOGOUT_MESSAGE_STORAGE_KEY, FORCE_LOGOUT_MESSAGE);
        clearSession();
        window.location.replace(LOGIN_REDIRECT_PATH);
        return;
      }

      // 切换企业成功后要写入新的登录令牌和企业上下文，再整页刷新让页面按新企业重新初始化。
      setTokens({
        accessToken: result.token,
        refreshToken: result.refreshToken,
        currentEnterpriseId: result.enterpriseId ?? enterpriseId,
      });
      setEnterprisePopoverOpen(false);
      const nextProfile = await getCurrentSessionProfile();
      useUserStore.getState().setProfile(nextProfile);
      // 403 页面没有可激活的侧边菜单，切换企业后需按新权限重新选择入口；正常业务页仍保留当前路由。
      const shouldResolveAccessibleRoute = location.pathname === '/403';
      const nextRoute = shouldResolveAccessibleRoute
        ? getFirstAccessibleRoute(nextProfile.user.permissions)
        : `${location.pathname}${location.search}`;

      // 重写目标路由后整页刷新，让菜单权限、激活项和页面数据全部基于新企业会话重新初始化。
      window.history.replaceState(null, '', `${window.location.origin}${window.location.pathname}#${nextRoute}`);
      window.location.reload();
    } finally {
      setSwitchingEnterpriseId(undefined);
    }
  };

  const handleOpenChangePassword = () => {
    setUserPopoverOpen(false);
    setChangePasswordOpen(true);
  };

  const handleCloseChangePassword = () => {
    setChangePasswordOpen(false);
  };

  const handleChangePasswordSuccess = async () => {
    setChangePasswordOpen(false);
    // 改密成功后按需求强制退出，复用统一退出链路确保服务端会话一并失效。
    await performLogout();
  };

  const enterpriseContent = (
    <div className="w-[272px]">
      <div className="space-y-2">
        {enterprises.map((item) => {
          const active = item.id === currentEnterpriseId;

          return (
            <button
              key={item.id}
              type="button"
              className={`flex h-14 w-full cursor-pointer items-center justify-between rounded-xl border-none px-6 text-left text-[15px] transition ${
                active ? 'bg-[#F3F4FF] text-[#6272FF]' : 'text-[#333333] !bg-transparent hover:!bg-[#F3F4FF] hover:text-[#6272FF]'
              }`}
              onClick={() => void handleSwitchEnterprise(item.id)}
            >
              <Tooltip title={item.name}>
                <span className="truncate">{item.name}</span>
              </Tooltip>
              {active ? <CheckOutlined className="ml-4 text-sm text-[#6272FF]" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );

  const userContent = (
    <div className="w-[272px]">
      <div className="space-y-5 text-sm">
        <div className="flex items-center">
          <span className="mr-3 shrink-0 text-[#495366]">姓名：</span>
          <span className="text-[15px] text-[#141414]">{user?.name ?? '-'}</span>
        </div>
        <div className="flex items-center">
          <span className="mr-3 shrink-0 text-[#495366]">账号：</span>
          <span className="text-[15px] text-[#141414]">{user?.account ?? '-'}</span>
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

  const menuItems = getMenuItems({ pathname: location.pathname, permissions: userPermissions });

  return (
    <Layout className="h-screen overflow-hidden bg-[#F7F8FF]">
      {menuItems?.length !== 0 && <Sider width={180} className="h-screen bg-[#F7F8FF]">
        <div className="flex h-12 shrink-0 items-center bg-[#fff] px-6 text-lg font-bold text-brand-500">
          <img src={LogoIcon}/>
        </div>
        <div className="zxd-main-sider-scroll min-h-0 w-[180px] flex-1 overflow-auto" style={{ boxShadow: '0px 1px 1px 0px #9EA3F0' }}>
          <Menu
            className="zxd-main-menu"
            mode="inline"
            selectedKeys={selectedMenuKey ? [selectedMenuKey] : []}
            openKeys={openKeys}
            items={menuItems}
            onOpenChange={(keys) => setOpenKeys(keys as string[])}
            onClick={({ key }) => navigate(key)}
          />
        </div>
      </Sider>}
      <Layout className="h-screen min-w-0 overflow-hidden">
        <Header className="flex h-12 shrink-0 items-center justify-between bg-white px-5">
          <div />
          <div className="flex items-center gap-3">
            <Popover
              arrow={false}
              trigger="click"
              placement="bottomRight"
              overlayClassName="zxd-header-popover"
              content={enterpriseContent}
              open={enterprisePopoverOpen}
              onOpenChange={(open) => {
                setEnterprisePopoverOpen(open);
                if (open) {
                  setUserPopoverOpen(false);
                }
              }}
            >
              <button type="button" className="zxd-header-action zxd-header-action-company cursor-pointer">
                <span className="shrink-0 mt-1">{Icons.headerEnterpriseIcon}</span>
                <span className="truncate">{currentEnterprise?.name ?? '选择企业'}</span>
                <EnterpriseDropIcon />
              </button>
            </Popover>
            <Popover
              arrow={false}
              trigger="click"
              placement="bottomRight"
              overlayClassName="zxd-header-popover"
              content={userContent}
              open={userPopoverOpen}
              onOpenChange={(open) => {
                setUserPopoverOpen(open);
                if (open) {
                  setEnterprisePopoverOpen(false);
                }
              }}
            >
              <button type="button" className="zxd-header-action cursor-pointer">
                <Avatar size={28} icon={<UserOutlined />} className="bg-[#6272FF]" />
                <span className="max-w-[96px] truncate">{user?.name ?? '未登录'}</span>
                <EnterpriseDropIcon />
                {/* <DownOutlined className="text-xs text-[#98A2B3]" /> */}
              </button>
            </Popover>
          </div>
        </Header>
        <Content className="min-h-0 min-w-0 overflow-y-auto bg-[#F7F8FF]">
          <div className="min-h-full p-4">
            <Outlet />
          </div>
        </Content>
      </Layout>
      <ChangePasswordModal
        open={changePasswordOpen}
        onCancel={handleCloseChangePassword}
        onSuccess={handleChangePasswordSuccess}
      />
    </Layout>
  );
}
