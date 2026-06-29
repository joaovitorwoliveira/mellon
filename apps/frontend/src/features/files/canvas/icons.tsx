import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 16, strokeWidth = 1.7, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const ToolPlusIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M5 12h14M12 5v14" />
  </Icon>
);

export const ToolRectIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <rect x="4" y="6" width="16" height="12" rx="2" />
  </Icon>
);

export const ToolCircleIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <circle cx="12" cy="12" r="8" />
  </Icon>
);

export const ToolArrowIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </Icon>
);

export const ToolFrameIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
  </Icon>
);
