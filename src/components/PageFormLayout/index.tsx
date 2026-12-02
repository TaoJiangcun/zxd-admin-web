import { Breadcrumb } from 'antd';
import classNames from 'classnames';
import type { PropsWithChildren, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DefaultButton, PrimaryButton } from '@/components/PrimaryButton';

interface PageFormBreadcrumbItem {
  title: ReactNode;
  to?: string;
}

interface PageFormLayoutProps extends PropsWithChildren {
  breadcrumbItems: PageFormBreadcrumbItem[];
  sectionTitle?: ReactNode;
  className?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  cancelText?: string;
  confirmLoading?: boolean;
  okText?: string;
  onCancel?: () => void;
  onConfirm?: () => void;
}

export function PageFormLayout({
  breadcrumbItems,
  sectionTitle,
  children,
  className,
  bodyClassName,
  footer,
  cancelText = '取消',
  confirmLoading = false,
  okText = '确定',
  onCancel,
  onConfirm,
}: PageFormLayoutProps) {
  const items = breadcrumbItems.map((item, index) => ({
    title:
      item.to && index < breadcrumbItems.length - 1 ? (
        <Link className="zxd-page-form-breadcrumb-link" to={item.to}>
          {item.title}
        </Link>
      ) : (
        item.title
      ),
  }));

  return (
    <section className={classNames('flex h-[calc(100vh-80px)] min-w-0 flex-col overflow-hidden', className)}>
      <header className="mb-3 flex h-5 min-w-0 shrink-0 items-center gap-3">
        <span
          className="h-4 w-1 shrink-0 rounded-full"
          style={{ background: 'linear-gradient(135deg, #3A43E1 0%, #8D97F8 100%), #424BE3' }}
        />
        <Breadcrumb className="zxd-page-form-breadcrumb" items={items} separator="/" />
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-white">
        <div className={classNames('min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-6', bodyClassName)}>
          {sectionTitle ? <div className="zxd-page-form-section-title">{sectionTitle}</div> : null}
          {children}
        </div>

        {footer ?? (
          <div className="zxd-page-form-footer mt-auto flex shrink-0 justify-start gap-3 bg-white px-[72px] py-2">
            <DefaultButton className="!w-fit !px-[30px]" onClick={onCancel}>
              {cancelText}
            </DefaultButton>
            <PrimaryButton className="!w-fit !px-[30px]" loading={confirmLoading} onClick={onConfirm}>
              {okText}
            </PrimaryButton>
          </div>
        )}
      </div>
    </section>
  );
}
