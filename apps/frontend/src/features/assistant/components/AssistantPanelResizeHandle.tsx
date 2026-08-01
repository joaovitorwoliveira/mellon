import { useTranslation } from '@/common/i18n';

import { useAssistantPanelResize } from '../hooks/use-assistant-panel-resize';

export function AssistantPanelResizeHandle() {
  const { t } = useTranslation();
  const { isDragging, handlePointerDown } = useAssistantPanelResize();

  return (
    <div
      onPointerDown={handlePointerDown}
      className={`absolute left-0 top-0 z-20 h-full w-2 cursor-col-resize touch-none select-none transition-colors ${
        isDragging ? 'bg-accent' : 'bg-transparent hover:bg-border-default'
      }`}
      role="separator"
      aria-orientation="vertical"
      aria-label={t('assistant.panel.resize')}
    />
  );
}
