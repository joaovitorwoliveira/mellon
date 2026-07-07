import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

const SHOW_DELAY_MS = 280;
const GAP_PX = 6;

type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

type TooltipProps = {
  label: string;
  children: ReactNode;
  side?: TooltipSide;
  className?: string;
};

function tooltipStyle(rect: DOMRect, side: TooltipSide): CSSProperties {
  if (side === 'left') {
    return {
      position: 'fixed',
      top: rect.top + rect.height / 2,
      left: rect.left - GAP_PX,
      transform: 'translate(-100%, -50%)',
      zIndex: 9999,
    };
  }
  if (side === 'right') {
    return {
      position: 'fixed',
      top: rect.top + rect.height / 2,
      left: rect.right + GAP_PX,
      transform: 'translateY(-50%)',
      zIndex: 9999,
    };
  }
  if (side === 'top') {
    return {
      position: 'fixed',
      top: rect.top - GAP_PX,
      left: rect.left + rect.width / 2,
      transform: 'translate(-50%, -100%)',
      zIndex: 9999,
    };
  }
  return {
    position: 'fixed',
    top: rect.bottom + GAP_PX,
    left: rect.left + rect.width / 2,
    transform: 'translateX(-50%)',
    zIndex: 9999,
  };
}

export function Tooltip({ label, children, side = 'top', className }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({});
  const anchorRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);

  const syncPosition = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    setStyle(tooltipStyle(el.getBoundingClientRect(), side));
  }, [side]);

  const show = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      syncPosition();
      setVisible(true);
    }, SHOW_DELAY_MS);
  };

  const hide = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    syncPosition();
    window.addEventListener('scroll', syncPosition, true);
    window.addEventListener('resize', syncPosition);
    return () => {
      window.removeEventListener('scroll', syncPosition, true);
      window.removeEventListener('resize', syncPosition);
    };
  }, [visible, syncPosition]);

  const wrapperClass = className ?? 'inline-flex';

  return (
    <>
      <span
        ref={anchorRef}
        className={`relative ${wrapperClass}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        {children}
      </span>
      {visible &&
        createPortal(
          <span
            role="tooltip"
            style={style}
            className="pointer-events-none whitespace-nowrap rounded-[6px] border border-border-default bg-bg-overlay px-2 py-[3px] text-[11px] font-medium text-text-primary shadow-[var(--shadow-md)]"
          >
            {label}
          </span>,
          document.body,
        )}
    </>
  );
}
