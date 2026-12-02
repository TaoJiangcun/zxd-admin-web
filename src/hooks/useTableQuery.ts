import { useCallback, useState } from 'react';

export function useTableQuery<T extends object = Record<string, unknown>>() {
  const [params, setParams] = useState<T & { pageNo: number; pageSize: number }>({ pageNo: 1, pageSize: 20 } as T & { pageNo: number; pageSize: number });

  const updateParams = useCallback((next: Partial<T>) => {
    setParams((prev) => ({ ...prev, ...next, pageNo: 1 }));
  }, []);

  const updatePage = useCallback((pageNo: number, pageSize: number) => {
    setParams((prev) => ({ ...prev, pageNo, pageSize }));
  }, []);

  return { params, updateParams, updatePage };
}
