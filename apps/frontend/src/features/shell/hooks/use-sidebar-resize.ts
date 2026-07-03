import { useCallback, useRef, useState } from 'react';

import {
  SIDEBAR_COLLAPSE_THRESHOLD,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_RAIL_WIDTH,
  useAppPrefs,
} from '@/features/prefs/store/app-prefs.store';

export function useSidebarResize() {
  const sidebarWidth = useAppPrefs((s) => s.sidebarWidth);
  const sidebarCollapsed = useAppPrefs((s) => s.sidebarCollapsed);
  const setSidebarWidth = useAppPrefs((s) => s.setSidebarWidth);
  const setSidebarCollapsed = useAppPrefs((s) => s.setSidebarCollapsed);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(sidebarWidth);
  const collapsedRef = useRef(sidebarCollapsed);

  collapsedRef.current = sidebarCollapsed;

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const handle = e.currentTarget;
      handle.setPointerCapture(e.pointerId);
      setIsDragging(true);
      startXRef.current = e.clientX;
      startWidthRef.current = collapsedRef.current ? SIDEBAR_RAIL_WIDTH : sidebarWidth;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startXRef.current;
        const newWidth = startWidthRef.current + deltaX;

        if (newWidth < SIDEBAR_COLLAPSE_THRESHOLD) {
          setSidebarCollapsed(true);
          return;
        }

        setSidebarCollapsed(false);
        setSidebarWidth(Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, newWidth)));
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
    [sidebarWidth, setSidebarCollapsed, setSidebarWidth],
  );

  const effectiveWidth = sidebarCollapsed ? SIDEBAR_RAIL_WIDTH : sidebarWidth;

  return { effectiveWidth, isDragging, handlePointerDown };
}
