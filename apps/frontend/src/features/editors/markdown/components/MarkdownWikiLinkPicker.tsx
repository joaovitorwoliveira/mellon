import { useEffect, useRef } from 'react';

import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';

import type { SnippetSegment, WikiLinkCandidate } from '../../shared/utils/wiki-link-candidates';
import { PICKER_MAX_HEIGHT, PICKER_WIDTH } from '../hooks/use-textarea-caret-position';

type PickerGroup = {
  name: string;
  items: WikiLinkCandidate[];
  status?: 'loading' | 'error';
};

type MarkdownWikiLinkPickerProps = {
  groups: PickerGroup[];
  activeIndex: number;
  position: { top: number; left: number };
  emptyLabel: string;
  loadingLabel: string;
  errorLabel: string;
  onHover: (index: number) => void;
  onSelect: (candidate: WikiLinkCandidate) => void;
};

function scrollItemIntoView(
  container: HTMLDivElement,
  item: HTMLDivElement,
  direction: 'up' | 'down',
) {
  const containerRect = container.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();

  if (direction === 'down' && itemRect.bottom > containerRect.bottom) {
    container.scrollTop += itemRect.bottom - containerRect.bottom;
  } else if (direction === 'up' && itemRect.top < containerRect.top) {
    container.scrollTop -= containerRect.top - itemRect.top;
  }
}

function SnippetLine({ segments }: { segments: SnippetSegment[] }) {
  return (
    <div className="mt-[2px] truncate text-[12px] text-text-muted">
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark
            key={index}
            className="rounded-[2px] bg-transparent font-semibold text-text-primary"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </div>
  );
}

export function MarkdownWikiLinkPicker({
  groups,
  activeIndex,
  position,
  emptyLabel,
  loadingLabel,
  errorLabel,
  onHover,
  onSelect,
}: MarkdownWikiLinkPickerProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<number, HTMLDivElement>());
  const prevIndexRef = useRef(0);

  const flat = groups.flatMap((group) => group.items);

  useEffect(() => {
    const container = listRef.current;
    const item = itemRefs.current.get(activeIndex);
    if (!container || !item) return;

    const direction = activeIndex >= prevIndexRef.current ? 'down' : 'up';
    scrollItemIntoView(container, item, direction);
    prevIndexRef.current = activeIndex;
  }, [activeIndex]);

  let counter = 0;

  return (
    <div
      role="listbox"
      aria-activedescendant={flat[activeIndex] ? `wiki-link-option-${activeIndex}` : undefined}
      className="absolute z-20 overflow-hidden rounded-[10px] border border-border-default bg-bg-overlay shadow-[var(--shadow-md)]"
      style={{
        top: position.top,
        left: position.left,
        width: PICKER_WIDTH,
        maxHeight: PICKER_MAX_HEIGHT,
      }}
      onMouseDown={(event) => event.preventDefault()}
    >
      <div ref={listRef} className="max-h-[248px] overflow-y-auto p-[6px]">
        {groups.map((group) => (
          <div key={group.name}>
            <div className="px-[10px] pb-[5px] pt-[9px] font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
              {group.name}
            </div>
            {group.items.length === 0 && group.status && (
              <div className="px-[11px] py-[9px] text-[12.5px] text-text-muted">
                {group.status === 'loading' ? loadingLabel : errorLabel}
              </div>
            )}
            {group.items.map((item) => {
              const index = counter++;
              const active = index === activeIndex;
              return (
                <div
                  key={`${group.name}-${item.id}-${index}`}
                  id={`wiki-link-option-${index}`}
                  role="option"
                  aria-selected={active}
                  ref={(element) => {
                    if (element) itemRefs.current.set(index, element);
                    else itemRefs.current.delete(index);
                  }}
                  onMouseEnter={() => onHover(index)}
                  onMouseDown={() => onSelect(item)}
                  className={`flex cursor-pointer items-center gap-[11px] rounded-lg px-[11px] ${
                    item.snippet ? 'py-[7px]' : 'h-[38px]'
                  } ${active ? 'bg-bg-elevated' : ''}`}
                >
                  <span
                    className={`flex h-4 w-4 flex-none items-center justify-center text-text-muted ${
                      item.snippet ? 'self-start pt-[2px]' : ''
                    }`}
                  >
                    <FileTypeIcon type={item.kind} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-[11px]">
                      <span className="min-w-0 flex-1 truncate text-[13.5px] text-text-primary">
                        {item.name}
                      </span>
                      <span className="flex-none text-[11.5px] text-text-muted">{item.folder}</span>
                    </div>
                    {item.snippet && <SnippetLine segments={item.snippet} />}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        {flat.length === 0 && !groups.some((group) => group.status) && (
          <div className="p-7 text-center text-[13px] text-text-muted">{emptyLabel}</div>
        )}
      </div>
    </div>
  );
}
