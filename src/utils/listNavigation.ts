import type { SetURLSearchParams } from 'react-router-dom';

/** 从路由状态读取返回地址，并限制其只能回到指定列表路由。 */
export function resolveListReturnPath(routeState: unknown, listPath: string) {
  if (!routeState || typeof routeState !== 'object' || !('returnTo' in routeState)) {
    return listPath;
  }

  const returnTo = routeState.returnTo;
  return typeof returnTo === 'string' && (returnTo === listPath || returnTo.startsWith(`${listPath}?`))
    ? returnTo
    : listPath;
}

/** 只接受正整数分页参数，避免无效 URL 值进入表格和分页接口。 */
export function parsePositiveInteger(value: string | null, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/** 从列表 URL 读取序列化筛选状态；缺失或损坏时回退为空状态。 */
export function readListState<T extends object>(searchParams: URLSearchParams): Partial<T> {
  const serialized = searchParams.get('listState');
  if (!serialized) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(serialized);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Partial<T>) : {};
  } catch {
    return {};
  }
}

/** 将列表筛选状态写入 URL，使用 replace 避免每次筛选都新增浏览器历史记录。 */
export function writeListState(setSearchParams: SetURLSearchParams, state: object) {
  setSearchParams(
    (current) => {
      const next = new URLSearchParams(current);
      next.set('listState', JSON.stringify(state));
      return next;
    },
    { replace: true },
  );
}
