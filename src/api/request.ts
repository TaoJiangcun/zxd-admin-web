import axios, { type InternalAxiosRequestConfig } from "axios";
import { message } from "antd";
import { useUserStore } from "@/stores/userStore";
import type { RefreshTokenResult } from "@/types/auth";
import type { ApiResponse } from "@/types/api";

const SUCCESS_CODES = new Set([0, "0", "000000"]);
const REDIRECT_LOGIN_PATH = `${window.location.origin}${window.location.pathname}#/login`;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  skipAuthRefresh?: boolean;
}

export const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 30000,
});

const refreshRequest = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 30000,
});

let refreshPromise: Promise<string | null> | null = null;

function redirectToLogin() {
  if (window.location.hash !== "#/login") {
    window.location.replace(REDIRECT_LOGIN_PATH);
  }
}

async function tryRefreshToken() {
  const { token, refreshToken, currentEnterpriseId, setTokens, clearSession } =
    useUserStore.getState();

  if (!refreshToken) {
    clearSession();
    redirectToLogin();
    return null;
  }

  try {
    const response = await refreshRequest.post(
      "/login/refresh",
      { refreshToken },
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(currentEnterpriseId
            ? { "X-Enterprise-Id": currentEnterpriseId }
            : {}),
        },
      },
    );
    const result = response.data as ApiResponse<RefreshTokenResult>;

    if (
      !result ||
      typeof result !== "object" ||
      !("code" in result) ||
      !SUCCESS_CODES.has(result.code)
    ) {
      throw result;
    }

    setTokens({
      accessToken: result.data.token,
      refreshToken: result.data.refreshToken,
      currentEnterpriseId: result.data.enterpriseId ?? currentEnterpriseId,
    });
    return result.data.token;
  } catch {
    clearSession();
    redirectToLogin();
    return null;
  }
}

request.interceptors.request.use((config) => {
  const { token, currentEnterpriseId } = useUserStore.getState();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (currentEnterpriseId) {
    config.headers["X-Enterprise-Id"] = currentEnterpriseId;
  }

  return config;
});

request.interceptors.response.use(
  (response) => {
    const result = response.data as ApiResponse<unknown>;

    if (result && typeof result === "object" && "code" in result) {
      if (!SUCCESS_CODES.has(result.code)) {
        if (result.msg === "人员员工编号为空，无法查询历史工时") {
          return Promise.reject(result);
        }
        message.error(result.msg || "请求失败");
        return Promise.reject(result);
      }

      return result.data;
    }

    return response.data;
  },
  async (error) => {
    const originalRequest = error?.config as RetryableRequestConfig | undefined;
    const status = error?.response?.status;

    if (status === 401) {
      if (!originalRequest) {
        useUserStore.getState().clearSession();
        redirectToLogin();
        return Promise.reject(error);
      }

      const shouldSkipRefresh =
        originalRequest._retry ||
        originalRequest.skipAuthRefresh ||
        originalRequest.url === "/login" ||
        originalRequest.url === "/login/refresh" ||
        // 主动退出登录时如果登录令牌已失效，应直接清本地登录态，而不是续期后再退出。
        originalRequest.url === "/login/logout";

      if (shouldSkipRefresh) {
        useUserStore.getState().clearSession();
        redirectToLogin();
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      refreshPromise ??= tryRefreshToken().finally(() => {
        refreshPromise = null;
      });
      const nextToken = await refreshPromise;

      if (nextToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return request(originalRequest);
      }

      return Promise.reject(error);
    }

    message.error(error?.response?.data?.msg || "网络异常");
    return Promise.reject(error);
  },
);
