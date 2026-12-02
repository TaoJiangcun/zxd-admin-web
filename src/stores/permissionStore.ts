import { create } from 'zustand';

interface PermissionStore {
  permissions: string[];
  functions: Record<string, string[]>;
  dataScope: Record<string, string>;
  setPermissions: (payload: Pick<PermissionStore, 'permissions' | 'functions' | 'dataScope'>) => void;
  resetPermissions: () => void;
}

export const usePermissionStore = create<PermissionStore>((set) => ({
  permissions: [],
  functions: {},
  dataScope: {},
  // 当前登录账号的功能权限统一收口在这里，按钮展示和路由守卫都从同一份真实接口数据读取。
  setPermissions: ({ permissions, functions, dataScope }) => set({ permissions, functions, dataScope }),
  resetPermissions: () => set({ permissions: [], functions: {}, dataScope: {} }),
}));
