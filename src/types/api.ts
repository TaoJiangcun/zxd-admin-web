export interface ApiResponse<T> {
  code: number | string;
  msg: string;
  data: T;
}

export interface PageParams {
  pageNo: number;
  pageSize: number;
}

export interface PageResult<T> {
  list: T[];
  total: number;
}

export type Id = string | number;
