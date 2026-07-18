const MIRROR_STYLE_PROPS = [
  'direction',
  'boxSizing',
  'width',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'textTransform',
  'wordSpacing',
  'textIndent',
  'lineHeight',
  'whiteSpace',
  'wordWrap',
  'overflowWrap',
  'tabSize',
] as const;

export type TextareaCaretPoint = {
  top: number;
  left: number;
};

export function measureTextareaCaretPoint(
  textarea: HTMLTextAreaElement,
  caretOffset: number,
): TextareaCaretPoint {
  const mirror = document.createElement('div');
  const computed = window.getComputedStyle(textarea);

  for (const prop of MIRROR_STYLE_PROPS) {
    mirror.style.setProperty(prop, computed.getPropertyValue(prop));
  }

  mirror.style.position = 'absolute';
  mirror.style.visibility = 'hidden';
  mirror.style.pointerEvents = 'none';
  mirror.style.top = '0';
  mirror.style.left = '-9999px';
  mirror.style.height = 'auto';
  mirror.style.minHeight = '0';
  mirror.style.maxHeight = 'none';
  mirror.style.overflow = 'hidden';
  mirror.style.whiteSpace = 'pre-wrap';

  const textBefore = textarea.value.slice(0, caretOffset);
  const textAfter = textarea.value.slice(caretOffset) || '\u200b';

  mirror.textContent = textBefore;
  const marker = document.createElement('span');
  marker.textContent = textAfter[0] === '\n' ? ' ' : (textAfter[0] ?? '\u200b');
  mirror.appendChild(marker);

  document.body.appendChild(mirror);

  const markerRect = marker.getBoundingClientRect();
  const mirrorRect = mirror.getBoundingClientRect();

  document.body.removeChild(mirror);

  return {
    top: markerRect.top - mirrorRect.top - textarea.scrollTop,
    left: markerRect.left - mirrorRect.left - textarea.scrollLeft,
  };
}

export function clampPickerPosition(
  point: TextareaCaretPoint,
  pickerWidth: number,
  pickerHeight: number,
  containerWidth: number,
  containerHeight: number,
): TextareaCaretPoint {
  const padding = 8;
  const lineHeight = 20;
  const top = Math.min(
    Math.max(padding, point.top + lineHeight),
    Math.max(padding, containerHeight - pickerHeight - padding),
  );
  const left = Math.min(
    Math.max(padding, point.left),
    Math.max(padding, containerWidth - pickerWidth - padding),
  );
  return { top, left };
}
