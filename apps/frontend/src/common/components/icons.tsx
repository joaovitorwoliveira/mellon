import { useId, type ReactNode, type SVGProps } from 'react';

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

function CreateBadgeIcon({
  children,
  badgeCenter = { x: 18.5, y: 18.5 },
  ...props
}: IconProps & { children: ReactNode; badgeCenter?: { x: number; y: number } }) {
  const maskId = useId();
  const { x, y } = badgeCenter;
  return (
    <Icon {...props}>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect x="0" y="0" width="24" height="24" fill="white" />
        <circle cx={x} cy={y} r="6.25" fill="black" />
      </mask>
      <g mask={`url(#${maskId})`}>{children}</g>
      <path d={`M${x} ${y - 3.25}v6.5M${x - 3.25} ${y}h6.5`} strokeWidth={2.1} />
    </Icon>
  );
}

export const PlusIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const TrashIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M10 11v6M14 11v6" />
  </Icon>
);

export const SearchIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </Icon>
);

export const ChevronRightIcon = (p: IconProps) => (
  <Icon strokeWidth={2} {...p}>
    <path d="m9 18 6-6-6-6" />
  </Icon>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

const folderPaths = (
  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
);

const filePaths = (
  <>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v5h5" />
  </>
);

const fileMdPaths = (
  <>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v5h5" />
    <path d="M8 13h6M8 17h5" />
  </>
);

const templatePaths = (
  <>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v5h5" />
    <path d="M8 12h8M8 16h5" />
    <path d="M8 8h3" />
  </>
);

const fileTxtPaths = (
  <>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v5h5" />
    <path d="M8 13h2M8 17h2" />
  </>
);

const canvasPaths = (
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M9 21V9" />
  </>
);

const notePaths = (
  <>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v5h5" />
    <path d="M8 10h8M8 14h8M8 18h5" />
  </>
);

export const FolderIcon = (p: IconProps) => (
  <Icon strokeWidth={1.6} {...p}>
    {folderPaths}
  </Icon>
);

export const FileMdIcon = (p: IconProps) => (
  <Icon strokeWidth={1.6} {...p}>
    {fileMdPaths}
  </Icon>
);

export const FileTxtIcon = (p: IconProps) => (
  <Icon strokeWidth={1.6} {...p}>
    {fileTxtPaths}
  </Icon>
);

export const CanvasIcon = (p: IconProps) => (
  <Icon strokeWidth={1.5} {...p}>
    {canvasPaths}
  </Icon>
);

export const NoteIcon = (p: IconProps) => (
  <Icon strokeWidth={1.6} {...p}>
    {notePaths}
  </Icon>
);

export const NewFolderIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.6} badgeCenter={{ x: 18.5, y: 17.5 }} {...p}>
    <g transform="translate(12 11) scale(1.06) translate(-12 -12)">{folderPaths}</g>
  </CreateBadgeIcon>
);

export const NewFileIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.6} {...p}>
    {filePaths}
  </CreateBadgeIcon>
);

export const NewTemplateIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.6} {...p}>
    {templatePaths}
  </CreateBadgeIcon>
);

export const NewFileMdIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.6} {...p}>
    {fileMdPaths}
  </CreateBadgeIcon>
);

export const NewFileTxtIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.6} {...p}>
    {fileTxtPaths}
  </CreateBadgeIcon>
);

export const NewCanvasIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.5} {...p}>
    {canvasPaths}
  </CreateBadgeIcon>
);

export const NewNoteIcon = (p: IconProps) => (
  <CreateBadgeIcon strokeWidth={1.6} {...p}>
    {notePaths}
  </CreateBadgeIcon>
);

export const MoreHorizontalIcon = (p: IconProps) => (
  <Icon strokeWidth={1.6} {...p}>
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
    <circle cx="5" cy="12" r="1" />
  </Icon>
);

export const MoreVerticalIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="19" r="1" />
  </Icon>
);

export const SunIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icon>
);

export const MoonIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </Icon>
);

export const SettingsIcon = (p: IconProps) => (
  <Icon strokeWidth={1.5} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </Icon>
);

export const ChevronLeftIcon = (p: IconProps) => (
  <Icon strokeWidth={2} {...p}>
    <path d="m15 18-6-6 6-6" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icon>
);

export const LogOutIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </Icon>
);

export const BellIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Icon>
);

export const ColumnsIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <rect x="3" y="4" width="8" height="16" rx="1.5" />
    <rect x="13" y="4" width="8" height="16" rx="1.5" />
  </Icon>
);

export const SourceViewIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M8 6h8M8 10h8M8 14h5" />
    <path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
  </Icon>
);

export const EyeIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
    <circle cx="12" cy="12" r="2.5" />
  </Icon>
);

export const UserIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Icon>
);

export const PaletteIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M12 22a1 1 0 0 1 0-20 10 10 0 0 1 10 10 1 1 0 0 1-1 1h-6.8a1 1 0 0 0-.8.4l-1.9 2.533a1 1 0 0 1-.8.4H12Z" />
    <circle cx="7" cy="7" r="1" />
    <circle cx="12" cy="7" r="1" />
    <circle cx="17" cy="7" r="1" />
  </Icon>
);

export const GripVerticalIcon = (p: IconProps) => (
  <Icon strokeWidth={2.2} {...p}>
    <circle cx="9" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="9" cy="18" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="18" r="1" fill="currentColor" stroke="none" />
  </Icon>
);

export const KeyboardIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M6 8h.001M10 8h.001M14 8h.001M18 8h.001M8 12h.001M12 12h.001M16 12h.001M7.5 15h9" />
  </Icon>
);

export const PenLineIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Icon>
);

export const InfoIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </Icon>
);

export const UsersIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);

export const RouteIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <circle cx="6" cy="19" r="3" />
    <path d="M9 19h8.5a2.5 2.5 0 0 0 0-5h-11a2.5 2.5 0 0 1 0-5H18" />
    <circle cx="18" cy="5" r="3" />
  </Icon>
);

export const LayoutGridIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
  </Icon>
);

export const BriefcaseIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    <rect x="2" y="6" width="20" height="14" rx="2" />
  </Icon>
);

export const PanelLeftIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M9 3v18" />
  </Icon>
);

export const BotIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M12 5V2" />
    <rect x="4" y="5" width="16" height="14" rx="3" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="M9 11v2" />
    <path d="M15 11v2" />
  </Icon>
);

export const SendIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <path d="M22 2 11 13" />
    <path d="M22 2 15 22 11 13 2 9Z" />
  </Icon>
);

export const StopIcon = (p: IconProps) => (
  <Icon strokeWidth={1.7} {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
  </Icon>
);

export const SpinnerIcon = ({ className = '', ...p }: IconProps) => (
  <Icon strokeWidth={1.7} className={`animate-spin ${className}`.trim()} {...p}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </Icon>
);
