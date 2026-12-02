import {
  Pagination,
  Select,
  Table,
  Tooltip,
  type TableColumnGroupType,
  type TableColumnType,
  type TableColumnsType,
  type TableProps,
  type TooltipProps,
} from 'antd';
import classNames from 'classnames';
import { isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, Key, ReactNode } from 'react';
import { hasPermission, type PermissionStateLike } from '@/domain/permission/hasPermission';
import { usePermissionStore } from '@/stores/permissionStore';
import { useUserStore } from '@/stores/userStore';

interface TableHeaderHelpIconProps {
  className?: string;
}

function TableHeaderHelpIcon({ className }: TableHeaderHelpIconProps) {
  return (
    <svg
      className={className}
      fill="none"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M8 14.666667C11.682 14.666667 14.666666 11.682 14.666666 8C14.666666 4.3179998 11.682 1.3333334 8 1.3333334C4.3179998 1.3333334 1.3333334 4.3179998 1.3333334 8C1.3333334 11.682 4.3179998 14.666667 8 14.666667ZM8 16C3.582 16 0 12.418 0 8C0 3.5819998 3.582 0 8 0C12.418 0 16 3.582 16 8C16 12.418 12.418 16 8 16Z"
        fill="#616365"
      />
      <path
        d="M8.13998 3.62695C7.16665 3.62695 6.39331 3.90695 5.83331 4.48029C5.25998 5.04029 4.97998 5.80029 4.97998 6.77362H6.39331C6.39331 6.18695 6.51331 5.72029 6.75331 5.40029C7.01998 5.02695 7.45998 4.84029 8.05998 4.84029C8.53998 4.84029 8.91331 4.97362 9.17998 5.24029C9.43331 5.50695 9.56665 5.86695 9.56665 6.33362C9.56665 6.68029 9.44665 7.00029 9.20665 7.30695L8.97998 7.56029C8.15331 8.29362 7.64665 8.84029 7.45998 9.21362C7.28665 9.56029 7.20665 9.98695 7.20665 10.4803V10.707H8.63331V10.4803C8.63331 10.147 8.69998 9.85362 8.84665 9.58695C8.96665 9.34695 9.15331 9.12029 9.39331 8.90695C10.0333 8.36029 10.4066 8.01362 10.5266 7.86695C10.8466 7.44029 11.02 6.89362 11.02 6.24029C11.02 5.44029 10.7533 4.80029 10.2333 4.33362C9.69998 3.85362 9.00665 3.62695 8.13998 3.62695ZM7.91331 11.427C7.63331 11.427 7.40665 11.507 7.23331 11.6936C7.03331 11.867 6.93998 12.0936 6.93998 12.3736C6.93998 12.6403 7.03331 12.867 7.23331 13.0536C7.40665 13.2403 7.63331 13.3336 7.91331 13.3336C8.17998 13.3336 8.41998 13.2403 8.61998 13.067C8.80665 12.8803 8.89998 12.6536 8.89998 12.3736C8.89998 12.0936 8.80665 11.867 8.61998 11.6936C8.43331 11.507 8.19331 11.427 7.91331 11.427Z"
        fill="#616365"
      />
    </svg>
  );
}

interface TableXColumnExtras {
  actionPermissions?: string[];
  titleTooltip?: ReactNode;
  titleTooltipIcon?: ReactNode;
  titleTooltipPlacement?: TooltipProps['placement'];
}

export type TableXColumnType<T extends object = object> = TableColumnType<T> & TableXColumnExtras;
export type TableXColumnGroupType<T extends object = object> = TableColumnGroupType<T> & TableXColumnExtras & {
  children?: TableXColumnsType<T>;
};
export type TableXColumnsType<T extends object = object> = Array<TableXColumnType<T> | TableXColumnGroupType<T>>;

const TABLE_EMPTY_PLACEHOLDER = '-';
const TABLE_ACTION_COLUMN_MIN_WIDTH = 60;

export interface TableXProps<T extends { id?: Key }> extends Omit<TableProps<T>, 'columns'> {
  columns?: TableXColumnsType<T>;
  total?: number;
  pageNo?: number;
  pageSize?: number;
  onPageChange?: (pageNo: number, pageSize: number) => void;
}

interface StickyMetrics {
  container: HTMLElement | Window;
  offsetHeader: number;
}

function findStickyMetrics(element: HTMLDivElement | null): StickyMetrics {
  if (!element || typeof window === 'undefined') {
    return {
      container: window,
      offsetHeader: 0,
    };
  }

  let currentElement: HTMLElement | null = element.parentElement;

  while (currentElement) {
    const { overflow, overflowY, paddingTop } = window.getComputedStyle(currentElement);
    const overflowValue = `${overflow} ${overflowY}`;

    if (/(auto|scroll|overlay)/.test(overflowValue)) {
      return {
        container: currentElement,
        offsetHeader: -Number.parseFloat(paddingTop || '0'),
      };
    }

    currentElement = currentElement.parentElement;
  }

  return {
    container: window,
    offsetHeader: 0,
  };
}

function getTooltipTitle(value: unknown): ReactNode {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  if (Array.isArray(value)) {
    const labels = value
      .map((item) => {
        if (item === null || item === undefined || item === '') {
          return null;
        }

        if (typeof item === 'string' || typeof item === 'number' || typeof item === 'bigint') {
          return String(item);
        }

        return null;
      })
      .filter((item): item is string => Boolean(item));

    return labels.length > 0 ? labels.join(', ') : null;
  }

  if (isValidElement(value)) {
    return null;
  }

  return null;
}

function isEmptyTableCell(value: ReactNode) {
  return value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
}

function isRenderedCellResult<T extends object>(value: unknown): value is { children?: ReactNode; props?: object } {
  return typeof value === 'object' && value !== null && !isValidElement(value) && 'children' in value;
}

function withEmptyPlaceholder(value: ReactNode) {
  return isEmptyTableCell(value) ? TABLE_EMPTY_PLACEHOLDER : value;
}

function normalizeEllipsis(ellipsis: NonNullable<TableProps<unknown>['columns']>[number]['ellipsis']) {
  if (ellipsis && typeof ellipsis === 'object') {
    return {
      ...ellipsis,
      showTitle: false,
    };
  }

  return ellipsis ? { showTitle: false } : ellipsis;
}

function getColumnTitleWithTooltip<T extends object>(
  title: TableColumnType<T>['title'],
  titleTooltip?: ReactNode,
  titleTooltipPlacement: TooltipProps['placement'] = 'top',
  titleTooltipIcon?: ReactNode,
): TableColumnType<T>['title'] {
  if (!titleTooltip) {
    return title;
  }

  const renderTitle = (titleNode: ReactNode) => (
    <span className="inline-flex items-center gap-1">
      <span>{titleNode}</span>
      <Tooltip placement={titleTooltipPlacement} title={titleTooltip}>
        <span className="inline-flex h-4 w-4 shrink-0 cursor-help items-center justify-center">
          {titleTooltipIcon ?? <TableHeaderHelpIcon />}
        </span>
      </Tooltip>
    </span>
  );

  if (typeof title === 'function') {
    return (props) => renderTitle(title(props));
  }

  return renderTitle(title);
}

function shouldShowColumnByPermission<T extends object>(column: TableXColumnType<T> | TableXColumnGroupType<T>, permissionState: PermissionStateLike) {
  if (!column.actionPermissions?.length) {
    return true;
  }

  // 操作列按列上声明的按钮权限做整体判断；所有按钮都无权限时直接移除整列，避免空操作列占位。
  return column.actionPermissions.some((permission) => hasPermission(permissionState, permission));
}

function normalizeColumns<T extends { id?: Key }>(
  columns: TableXColumnsType<T> | undefined,
  permissionState: PermissionStateLike,
  actionColumnWidth?: number,
): TableColumnsType<T> | undefined {
  return columns?.filter((column) => shouldShowColumnByPermission(column, permissionState)).map((column) => {
    const { actionPermissions, ...columnConfig } = column;
    const isActionColumn = Boolean(actionPermissions?.length);
    const nextClassName = classNames(columnConfig.className, isActionColumn && 'zxd-table-x-action-column');
    const nextTitle = getColumnTitleWithTooltip(
      columnConfig.title,
      columnConfig.titleTooltip,
      columnConfig.titleTooltipPlacement,
      columnConfig.titleTooltipIcon,
    );
    const originalRender = columnConfig.render;

    if ('children' in columnConfig && columnConfig.children) {
      return {
        ...columnConfig,
        className: nextClassName,
        title: nextTitle,
        children: normalizeColumns(columnConfig.children, permissionState, actionColumnWidth),
      };
    }

    if (originalRender) {
      return {
        ...columnConfig,
        className: nextClassName,
        title: nextTitle,
        // 操作列以当前实际渲染的按钮宽度为准，权限变化后不会继续保留无效空白。
        width: isActionColumn ? actionColumnWidth ?? TABLE_ACTION_COLUMN_MIN_WIDTH : columnConfig.width,
        render: (value, record, index) => {
          const renderedCell = originalRender(value, record, index);

          if (isRenderedCellResult<T>(renderedCell)) {
            return {
              ...renderedCell,
              // 自定义 render 也统一处理空内容，避免各页面重复写 value || '-' 的兜底。
              children: withEmptyPlaceholder(renderedCell.children),
            };
          }

          // 自定义 render 返回空节点时统一展示占位符；按钮、标签等有效节点保持原样。
          return withEmptyPlaceholder(renderedCell);
        },
      };
    }

    return {
      ...columnConfig,
      className: nextClassName,
      title: nextTitle,
      width: isActionColumn ? actionColumnWidth ?? TABLE_ACTION_COLUMN_MIN_WIDTH : columnConfig.width,
      ellipsis: normalizeEllipsis(columnConfig.ellipsis),
      render: (value: unknown) => {
        const cellValue = withEmptyPlaceholder(value as ReactNode);

        if (!columnConfig.ellipsis) {
          // 普通字段没有值时统一展示占位符，0、false 等有效值不视为空值。
          return cellValue;
        }

        const tooltipTitle = getTooltipTitle(value);

        if (!tooltipTitle) {
          return cellValue;
        }

        return (
          <Tooltip title={tooltipTitle} placement="topLeft">
            <span className="inline-block max-w-full overflow-hidden align-top text-ellipsis whitespace-nowrap pr-4">
              {cellValue}
            </span>
          </Tooltip>
        );
      },
    };
  });
}

function getNumericColumnsWidth<T extends object>(columns: TableColumnsType<T> | undefined): number | undefined {
  if (!columns?.length) {
    return undefined;
  }

  return columns.reduce<number | undefined>((totalWidth, column) => {
    if (totalWidth === undefined) {
      return undefined;
    }

    if ('children' in column && column.children?.length) {
      const childrenWidth = getNumericColumnsWidth(column.children);
      return childrenWidth === undefined ? undefined : totalWidth + childrenWidth;
    }

    return typeof column.width === 'number' ? totalWidth + column.width : undefined;
  }, 0);
}

function releaseLastDataColumnWidth<T extends object>(
  columns: TableColumnsType<T> | undefined,
): TableColumnsType<T> | undefined {
  if (!columns?.length) {
    return columns;
  }

  let flexibleColumnIndex = -1;

  for (let index = columns.length - 1; index >= 0; index -= 1) {
    const column = columns[index];
    const isActionColumn = String(column.className ?? '').includes('zxd-table-x-action-column');

    if (
      !isActionColumn &&
      !('children' in column && column.children?.length) &&
      typeof column.width === 'number'
    ) {
      flexibleColumnIndex = index;
      break;
    }
  }

  if (flexibleColumnIndex < 0) {
    return columns;
  }

  // 最靠右的普通数据列吸收宽容器剩余空间，操作列因此始终保持按钮内容宽度。
  return columns.map((column, index) =>
    index === flexibleColumnIndex ? { ...column, width: undefined } : column,
  );
}

function normalizeHorizontalScroll<T extends object>(
  scroll: TableProps<T>['scroll'],
  columns: TableColumnsType<T> | undefined,
) {
  if (!scroll || !('x' in scroll) || !scroll.x) {
    return scroll;
  }

  if (typeof scroll.x === 'number') {
    const columnsWidth = getNumericColumnsWidth(columns);
    const contentWidth = columnsWidth ?? scroll.x;

    // 列宽都明确时以实际可见列宽总和为准，避免旧 scroll.x 的剩余宽度按比例分配后把操作列拉宽。
    return { ...scroll, x: `max(${contentWidth}px, 100%)` };
  }

  if (typeof scroll.x === 'string' && !scroll.x.includes('%') && !scroll.x.includes('max(')) {
    // 字符串宽度同样补上 100% 下限，兼容 px/rem/calc 等页面传参，避免逐页维护固定操作列右侧留白。
    return { ...scroll, x: `max(${scroll.x}, 100%)` };
  }

  return scroll;
}

export function TableX<T extends { id?: Key }>({
  total = 0,
  pageNo = 1,
  pageSize = 20,
  onPageChange,
  rowKey,
  pagination,
  className,
  sticky,
  ...props
}: TableXProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stickyMetrics, setStickyMetrics] = useState<StickyMetrics>({
    container: typeof window === 'undefined' ? ({} as Window) : window,
    offsetHeader: 0,
  });
  const [actionColumnWidth, setActionColumnWidth] = useState<number>();
  const paginationProps = typeof pagination === 'object' ? pagination : {};
  const current = paginationProps.current ?? pageNo;
  const currentPageSize = paginationProps.pageSize ?? pageSize;
  const totalCount = paginationProps.total ?? total;
  const pageSizeOptions = (paginationProps.pageSizeOptions ?? [10, 20, 50, 100]).map(Number);
  const handlePageChange = paginationProps.onChange ?? onPageChange;
  const permissionState = usePermissionStore();
  const userPermissions = useUserStore((state) => state.user?.permissions);
  const measuredColumns = normalizeColumns(props.columns, {
    ...permissionState,
    permissions: permissionState.permissions.length ? permissionState.permissions : userPermissions,
  }, actionColumnWidth);
  const normalizedScroll = normalizeHorizontalScroll(props.scroll, measuredColumns);
  const normalizedColumns =
    typeof props.scroll?.x === 'number' && getNumericColumnsWidth(measuredColumns) !== undefined
      ? releaseLastDataColumnWidth(measuredColumns)
      : measuredColumns;
  // 横向滚动表格会启用 antd sticky scrollbar，这里给根节点打标供全局样式预留底部滚动槽。
  const hasHorizontalScroll = Boolean(normalizedScroll && 'x' in normalizedScroll && normalizedScroll.x);

  useLayoutEffect(() => {
    setStickyMetrics(findStickyMetrics(rootRef.current));
  }, []);

  useLayoutEffect(() => {
    const actionCells = rootRef.current?.querySelectorAll<HTMLElement>(
      '.ant-table-tbody .zxd-table-x-action-column',
    );

    if (!actionCells?.length) {
      return;
    }

    // 只测量表体操作按钮的内容宽度；表头内部会被 Antd 拉伸，参与测量会导致操作列反复吸收剩余空间。
    const measuredWidth = Array.from(actionCells).reduce((maxWidth, cell) => {
      const contentElement = cell.firstElementChild as HTMLElement | null;
      const contentWidth = contentElement?.scrollWidth ?? 0;
      const style = window.getComputedStyle(cell);
      const horizontalPadding = Number.parseFloat(style.paddingLeft || '0') + Number.parseFloat(style.paddingRight || '0');

      return Math.max(maxWidth, Math.ceil(contentWidth + horizontalPadding));
    }, TABLE_ACTION_COLUMN_MIN_WIDTH);

    setActionColumnWidth((currentWidth) =>
      currentWidth === measuredWidth ? currentWidth : measuredWidth,
    );
  });

  const stickyConfig =
    sticky === false
      ? false
      : sticky === true || sticky === undefined
        ? {
            offsetHeader: stickyMetrics.offsetHeader,
            getContainer: () => stickyMetrics.container,
          }
        : {
            offsetHeader: stickyMetrics.offsetHeader,
            getContainer: () => stickyMetrics.container,
            ...sticky,
          };

  return (
    <div
      ref={rootRef}
      className={classNames('zxd-table-x', hasHorizontalScroll && 'zxd-table-x-has-x-scroll', className)}
      style={{
        '--zxd-table-x-action-column-width': `${actionColumnWidth ?? TABLE_ACTION_COLUMN_MIN_WIDTH}px`,
      } as CSSProperties}
    >
      <Table<T>
        rowKey={rowKey ?? ((record) => record.id ?? JSON.stringify(record))}
        pagination={false}
        sticky={stickyConfig}
        {...props}
        columns={normalizedColumns}
        scroll={normalizedScroll}
      />

      {pagination !== false && totalCount > 0 ? (
        <div className="zxd-table-x-footer">
          <div>共{total}条</div>
          <Pagination
            {...paginationProps}
            current={current}
            pageSize={currentPageSize}
            total={totalCount}
            size="small"
            showLessItems
            showSizeChanger={false}
            showQuickJumper
            showTotal={() => `共 ${Math.max(1, Math.ceil(totalCount / currentPageSize))} 页`}
            locale={{ jump_to: '前往', page: '页' }}
            onChange={handlePageChange}
            className="zxd-table-x-pagination"
          />
          <Select
            size="small"
            value={currentPageSize}
            options={pageSizeOptions.map((value) => ({ value, label: `${value}条/页` }))}
            onChange={(value) => handlePageChange?.(1, value)}
            className="zxd-table-x-page-size"
            popupClassName="zxd-table-x-page-size-dropdown"
          />
        </div>
      ) : null}
    </div>
  );
}
