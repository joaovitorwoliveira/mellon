import { useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { hitTestMarkdownFileLink } from '../../markdown/utils/markdown-file-link-hit-test';
import { countLines, editorLineHeight, LINE_HEIGHT_RATIO } from '../utils/editor-metrics';

type EditorSurfaceProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  onFileLinkFollow?: (fileId: string) => void;
  overlay?: ReactNode;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onCaretChange?: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  containerRef?: React.RefObject<HTMLDivElement | null>;
};

export function EditorSurface({
  value,
  onChange,
  placeholder,
  readOnly,
  onFileLinkFollow,
  overlay,
  onKeyDown,
  onCaretChange,
  textareaRef: textareaRefProp,
  containerRef: containerRefProp,
}: EditorSurfaceProps) {
  const mono = useAppPrefs((s) => s.editorMono);
  const size = useAppPrefs((s) => s.editorSize);
  const gutterRef = useRef<HTMLDivElement>(null);
  const internalTextareaRef = useRef<HTMLTextAreaElement>(null);
  const internalContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = textareaRefProp ?? internalTextareaRef;
  const containerRef = containerRefProp ?? internalContainerRef;

  const lineHeight = editorLineHeight(size);
  const lines = countLines(value);

  const syncGutterScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const editorStyle = {
    fontSize: `${size}px`,
    lineHeight: LINE_HEIGHT_RATIO,
  };

  const handleMouseDown = (event: MouseEvent<HTMLTextAreaElement>) => {
    if (onFileLinkFollow && (event.metaKey || event.ctrlKey)) {
      const offset = event.currentTarget.selectionStart;
      const fileId = hitTestMarkdownFileLink(value, offset);
      if (fileId) {
        event.preventDefault();
        onFileLinkFollow(fileId);
        return;
      }
    }

    requestAnimationFrame(() => onCaretChange?.());
  };

  const handleChange = (nextValue: string) => {
    onChange(nextValue);
    onCaretChange?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
  };

  return (
    <div className="flex h-full min-h-0">
      <div
        ref={gutterRef}
        aria-hidden
        className={`flex-none select-none overflow-hidden py-[44px] pb-24 pr-2 pl-0 text-right text-text-muted ${
          mono ? 'font-mono' : 'font-sans'
        }`}
        style={{
          ...editorStyle,
          width: `${Math.max(2.25, String(lines).length * 0.6 + 1.25)}rem`,
        }}
      >
        {Array.from({ length: lines }, (_, index) => (
          <div key={index + 1} className="tabular-nums" style={{ height: `${lineHeight}px` }}>
            {index + 1}
          </div>
        ))}
      </div>
      <div ref={containerRef} className="relative min-h-0 flex-1">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onKeyUp={onCaretChange}
          onSelect={onCaretChange}
          onClick={onCaretChange}
          onMouseDown={handleMouseDown}
          onScroll={syncGutterScroll}
          placeholder={placeholder}
          readOnly={readOnly}
          spellCheck
          className={`m-0 block h-full min-h-0 w-full resize-none border-none bg-transparent py-[44px] pr-8 pb-24 pl-6 text-text-secondary outline-none ${
            mono ? 'font-mono' : 'font-sans'
          }`}
          style={editorStyle}
        />
        {overlay}
      </div>
    </div>
  );
}
