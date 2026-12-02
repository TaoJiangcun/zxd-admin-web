import { create } from 'zustand';
import { usePermissionStore } from '@/stores/permissionStore';
import type { AuthSessionPayload, EnterpriseInfo, UserInfo } from '@/types/auth';

interface UserStore {
  token: string;
  refreshToken: string;
  user?: UserInfo;
  enterprises: EnterpriseInfo[];
  currentEnterpriseId?: string;
  needCreateEnterprise: boolean;
  addEnterprise: (enterprise: EnterpriseInfo) => void;
  setEnterprises: (enterprises: EnterpriseInfo[]) => void;
  updateEnterprise: (enterprise: EnterpriseInfo) => void;
  completeInitialization: (enterprise: EnterpriseInfo) => void;
  setTokens: (payload: { accessToken: string; refreshToken: string; currentEnterpriseId?: string }) => void;
  setNeedCreateEnterprise: (value: boolean) => void;
  setProfile: (payload: Omit<AuthSessionPayload, 'accessToken' | 'refreshToken'>) => void;
  setSession: (payload: AuthSessionPayload) => void;
  switchEnterprise: (enterpriseId: string) => void;
  clearSession: () => void;
}

const USER_STORAGE_KEY = 'userInfo';
const ENTERPRISES_STORAGE_KEY = 'enterpriseList';
const ACCESS_TOKEN_STORAGE_KEY = 'accessToken';
const TOKEN_STORAGE_KEY = 'token';
const REFRESH_TOKEN_STORAGE_KEY = 'refreshToken';
const ENTERPRISE_ID_STORAGE_KEY = 'enterpriseId';
const NEED_CREATE_ENTERPRISE_STORAGE_KEY = 'needCreateEnterprise';

function readStorageJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);

  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

export const useUserStore = create<UserStore>((set) => ({
  token: localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) ?? localStorage.getItem(TOKEN_STORAGE_KEY) ?? '',
  refreshToken: localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY) ?? '',
  user: readStorageJson<UserInfo | undefined>(USER_STORAGE_KEY, undefined),
  enterprises: readStorageJson<EnterpriseInfo[]>(ENTERPRISES_STORAGE_KEY, []),
  currentEnterpriseId: localStorage.getItem(ENTERPRISE_ID_STORAGE_KEY) ?? undefined,
  needCreateEnterprise: localStorage.getItem(NEED_CREATE_ENTERPRISE_STORAGE_KEY) === 'true',
  addEnterprise: (enterprise) => {
    set((state) => {
      const enterprises = [...state.enterprises, enterprise];
      localStorage.setItem(ENTERPRISES_STORAGE_KEY, JSON.stringify(enterprises));
      return { enterprises };
    });
  },
  setEnterprises: (enterprises) => {
    // 企业切换下拉数据要与 /login/enterprises 保持一致，这里统一覆盖 store 和本地缓存。
    localStorage.setItem(ENTERPRISES_STORAGE_KEY, JSON.stringify(enterprises));
    set({ enterprises });
  },
  updateEnterprise: (enterprise) => {
    set((state) => {
      const enterprises = state.enterprises.map((item) => (item.id === enterprise.id ? enterprise : item));
      localStorage.setItem(ENTERPRISES_STORAGE_KEY, JSON.stringify(enterprises));
      return { enterprises };
    });
  },
  setTokens: ({ accessToken, refreshToken, currentEnterpriseId }) => {
    localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
    if (currentEnterpriseId) {
      localStorage.setItem(ENTERPRISE_ID_STORAGE_KEY, currentEnterpriseId);
    } else {
      localStorage.removeItem(ENTERPRISE_ID_STORAGE_KEY);
    }
    set({ token: accessToken, refreshToken, currentEnterpriseId });
  },
  setNeedCreateEnterprise: (value) => {
    // 首企初始化标记需要跨刷新保留，直到创建企业成功或明确拿到不需要初始化的最新状态再清除。
    localStorage.setItem(NEED_CREATE_ENTERPRISE_STORAGE_KEY, String(value));
    set({ needCreateEnterprise: value });
  },
  setProfile: ({ user, enterprises, currentEnterpriseId, needCreateEnterprise }) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    localStorage.setItem(ENTERPRISES_STORAGE_KEY, JSON.stringify(enterprises));
    if (currentEnterpriseId) {
      localStorage.setItem(ENTERPRISE_ID_STORAGE_KEY, currentEnterpriseId);
    } else {
      localStorage.removeItem(ENTERPRISE_ID_STORAGE_KEY);
    }
    // 刷新页面后的会话恢复要同步覆盖首企初始化标记，保证守卫判断与当前账号详情接口一致。
    localStorage.setItem(NEED_CREATE_ENTERPRISE_STORAGE_KEY, String(needCreateEnterprise));
    set({ user, enterprises, currentEnterpriseId, needCreateEnterprise });
  },
  setSession: ({ accessToken, refreshToken, user, enterprises, currentEnterpriseId, needCreateEnterprise }) => {
    localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    localStorage.setItem(ENTERPRISES_STORAGE_KEY, JSON.stringify(enterprises));
    if (currentEnterpriseId) {
      localStorage.setItem(ENTERPRISE_ID_STORAGE_KEY, currentEnterpriseId);
    } else {
      localStorage.removeItem(ENTERPRISE_ID_STORAGE_KEY);
    }
    localStorage.setItem(NEED_CREATE_ENTERPRISE_STORAGE_KEY, String(needCreateEnterprise));
    set({ token: accessToken, refreshToken, user, enterprises, currentEnterpriseId, needCreateEnterprise });
  },
  completeInitialization: (enterprise) => {
    const enterprises = [enterprise];
    localStorage.setItem(ENTERPRISES_STORAGE_KEY, JSON.stringify(enterprises));
    localStorage.setItem(ENTERPRISE_ID_STORAGE_KEY, enterprise.id);
    localStorage.setItem(NEED_CREATE_ENTERPRISE_STORAGE_KEY, 'false');
    set({ enterprises, currentEnterpriseId: enterprise.id, needCreateEnterprise: false });
  },
  switchEnterprise: (enterpriseId) => {
    localStorage.setItem(ENTERPRISE_ID_STORAGE_KEY, enterpriseId);
    set({ currentEnterpriseId: enterpriseId });
  },
  clearSession: () => {
    localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(ENTERPRISES_STORAGE_KEY);
    localStorage.removeItem(ENTERPRISE_ID_STORAGE_KEY);
    localStorage.removeItem(NEED_CREATE_ENTERPRISE_STORAGE_KEY);
    usePermissionStore.getState().resetPermissions();
    set({ token: '', refreshToken: '', user: undefined, enterprises: [], currentEnterpriseId: undefined, needCreateEnterprise: false });
  },
}));
