import { useLayoutEffect, useState } from 'react';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { LINE_HEIGHT_RATIO } from '../../shared/utils/editor-metrics';
import {
  clampPickerPosition,
  measureTextareaCaretPoint,
  type TextareaCaretPoint,
} from '../utils/textarea-caret-position';

const PICKER_WIDTH = 320;
const PICKER_MAX_HEIGHT = 280;

type UseTextareaCaretPositionOptions = {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  containerRef: React.RefObject<HTMLElement | null>;
  caretOffset: number;
  enabled: boolean;
};

export function useTextareaCaretPosition({
  textareaRef,
  containerRef,
  caretOffset,
  enabled,
}: UseTextareaCaretPositionOptions): TextareaCaretPoint | null {
  const mono = useAppPrefs((s) => s.editorMono);
  const size = useAppPrefs((s) => s.editorSize);
  const [position, setPosition] = useState<TextareaCaretPoint | null>(null);

  useLayoutEffect(() => {
    if (!enabled) {
      setPosition(null);
      return;
    }

    const textarea = textareaRef.current;
    const container = containerRef.current;
    if (!textarea || !container) {
      setPosition(null);
      return;
    }

    const update = () => {
      const point = measureTextareaCaretPoint(textarea, caretOffset);
      const clamped = clampPickerPosition(
        point,
        PICKER_WIDTH,
        PICKER_MAX_HEIGHT,
        container.clientWidth,
        container.clientHeight,
      );
      setPosition(clamped);
    };

    update();

    textarea.addEventListener('scroll', update);
    window.addEventListener('resize', update);

    return () => {
      textarea.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [caretOffset, containerRef, enabled, mono, size, textareaRef]);

  return position;
}

export { LINE_HEIGHT_RATIO, PICKER_MAX_HEIGHT, PICKER_WIDTH };
