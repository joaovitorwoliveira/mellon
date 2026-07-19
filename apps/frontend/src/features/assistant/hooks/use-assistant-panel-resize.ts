import { useCallback, useRef, useState } from 'react';

import {
  ASSISTANT_PANEL_COLLAPSE_THRESHOLD,
  ASSISTANT_PANEL_MAX_WIDTH,
  ASSISTANT_PANEL_MIN_WIDTH,
  useAppPrefs,
} from '@/features/prefs/store/app-prefs.store';

export function useAssistantPanelResize() {
  const panelWidth = useAppPrefs((s) => s.assistantPanelWidth);
  const setAssistantPanelWidth = useAppPrefs((s) => s.setAssistantPanelWidth);
  const setAssistantPanelOpen = useAppPrefs((s) => s.setAssistantPanelOpen);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(panelWidth);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const handle = e.currentTarget;
      handle.setPointerCapture(e.pointerId);
      setIsDragging(true);
      startXRef.current = e.clientX;
      startWidthRef.current = panelWidth;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const deltaX = startXRef.current - moveEvent.clientX;
        const newWidth = startWidthRef.current + deltaX;

        if (newWidth < ASSISTANT_PANEL_COLLAPSE_THRESHOLD) {
          setAssistantPanelOpen(false);
          return;
        }

        setAssistantPanelWidth(
          Math.min(ASSISTANT_PANEL_MAX_WIDTH, Math.max(ASSISTANT_PANEL_MIN_WIDTH, newWidth)),
        );
      };

      const endDrag = (upEvent: PointerEvent) => {
        setIsDragging(false);
        handle.releasePointerCapture(upEvent.pointerId);
        handle.removeEventListener('pointermove', handlePointerMove);
        handle.removeEventListener('pointerup', endDrag);
        handle.removeEventListener('pointercancel', endDrag);
      };

      handle.addEventListener('pointermove', handlePointerMove);
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    },
    [panelWidth, setAssistantPanelWidth, setAssistantPanelOpen],
  );

  return { panelWidth, isDragging, handlePointerDown };
}
