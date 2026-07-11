import { useTranslation } from '@/common/i18n';
import { useSidebarResize } from '@/features/shell/hooks/use-sidebar-resize';

export function SidebarResizeHandle() {
  const { t } = useTranslation();
  const { isDragging, handlePointerDown } = useSidebarResize();

  return (
    <div
      onPointerDown={handlePointerDown}
      className={`absolute right-0 top-0 z-20 h-full w-2 cursor-col-resize touch-none select-none transition-colors ${
        isDragging ? 'bg-accent' : 'bg-transparent hover:bg-border-default'
      }`}
      role="separator"
      aria-orientation="vertical"
      aria-label={t('shell.sidebar.resizeSidebar')}
    />
  );
}
