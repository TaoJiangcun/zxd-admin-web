import classNames from 'classnames';
import type { HTMLAttributes, PropsWithChildren, ReactNode } from 'react';

interface PageContainerProps extends PropsWithChildren {
  title: string;
  query?: ReactNode;
  extra?: ReactNode;
  className?: string;
  queryClassName?: string;
  bodyClassName?: string;
  headerClassName?: string;
  contentProps?: HTMLAttributes<HTMLDivElement>;
}

export function PageContainer({
  title,
  query,
  extra,
  children,
  className,
  queryClassName,
  bodyClassName,
  headerClassName,
  contentProps,
}: PageContainerProps) {
  const { className: contentClassName, ...restContentProps } = contentProps ?? {};
  return (
    <section className={classNames('min-w-0 min-h-full', className)}>
      <header className={classNames('mb-3 flex h-5 min-w-0 items-center gap-3', headerClassName)}>
        <span className="h-4 w-1 shrink-0 rounded-full" style={{ background: "linear-gradient(135deg, #3A43E1 0%, #8D97F8 100%), #424BE3" }} />
        <h1 className="m-0 truncate text-sm font-normal leading-5 text-[rgba(51,51,51,1)]">{title}</h1>
      </header>

      {query ? (
        <div className={classNames('mb-4 rounded-xl bg-white px-6 py-6', queryClassName)}>
          {query}
        </div>
      ) : null}

      <div
        {...restContentProps}
        className={classNames(
          'min-w-0 rounded-xl overflow-auto bg-white px-6 py-6',
          'h-[calc(100vh-120px)]',
          bodyClassName,
          contentClassName,
        )}
      >
        {extra ? <div className="mb-4 flex min-h-8 items-center justify-between gap-3">{extra}</div> : null}
        {children}
      </div>
    </section>
  );
}
