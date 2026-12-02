import type { SVGProps } from 'react';

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  title?: string;
}

export function Icon({ size = 22, width, height, title, children, ...props }: IconProps) {
  const resolvedWidth = width ?? size;
  const resolvedHeight = height ?? size;
  const hasAccessibleName = Boolean(props['aria-label'] || title);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 22 22"
      width={resolvedWidth}
      height={resolvedHeight}
      focusable="false"
      aria-hidden={hasAccessibleName ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}
