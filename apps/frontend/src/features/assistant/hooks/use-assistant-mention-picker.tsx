import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import { useTranslation } from '@/common/i18n';
import { MarkdownWikiLinkPicker } from '@/features/editors/markdown/components/MarkdownWikiLinkPicker';
import { useTextareaCaretPosition } from '@/features/editors/markdown/hooks/use-textarea-caret-position';
import { useWikiLinkCandidateGroups } from '@/features/editors/shared/hooks/use-wiki-link-candidate-groups';
import type { WikiLinkCandidate } from '@/features/editors/shared/utils/wiki-link-candidates';

import { detectAssistantMentionTrigger } from '../utils/detect-assistant-mention-trigger';
import { insertAssistantMention } from '../utils/insert-assistant-mention';

type UseAssistantMentionPickerOptions = {
  value: string;
  onChange: (value: string) => void;
  onMention: (candidate: WikiLinkCandidate) => void;
  disabled?: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  containerRef: React.RefObject<HTMLElement | null>;
};

export function useAssistantMentionPicker({
  value,
  onChange,
  onMention,
  disabled,
  textareaRef,
  containerRef,
}: UseAssistantMentionPickerOptions) {
  const { t } = useTranslation();
  const [caretOffset, setCaretOffset] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const dismissedTriggerStartRef = useRef<number | null>(null);

  const syncCaret = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    setCaretOffset(textarea.selectionStart);
  }, [textareaRef]);

  const trigger = useMemo(
    () => detectAssistantMentionTrigger(value, caretOffset),
    [caretOffset, value],
  );

  useEffect(() => {
    if (!trigger) {
      dismissedTriggerStartRef.current = null;
      return;
    }
    if (dismissedTriggerStartRef.current !== trigger.triggerStart) {
      setActiveIndex(0);
    }
  }, [trigger]);

  const isOpen =
    !disabled && trigger !== null && dismissedTriggerStartRef.current !== trigger.triggerStart;

  const labels = useMemo(
    () => ({
      groupFileNames: t('assistant.mentionPicker.groupFileNames'),
      groupInDocuments: t('assistant.mentionPicker.groupInDocuments'),
    }),
    [t],
  );

  const groups = useWikiLinkCandidateGroups(trigger?.query ?? '', labels);
  const flat = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const boundedActiveIndex = Math.min(activeIndex, Math.max(0, flat.length - 1));

  const position = useTextareaCaretPosition({
    textareaRef,
    containerRef,
    caretOffset,
    enabled: isOpen,
  });

  const insertCandidate = useCallback(
    (candidate: WikiLinkCandidate) => {
      if (!trigger) return;
      const next = insertAssistantMention(value, trigger.triggerStart, caretOffset, candidate.name);
      onChange(next.text);
      onMention(candidate);
      dismissedTriggerStartRef.current = trigger.triggerStart;
      requestAnimationFrame(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.focus();
        textarea.setSelectionRange(next.caret, next.caret);
        setCaretOffset(next.caret);
      });
    },
    [caretOffset, onChange, onMention, textareaRef, trigger, value],
  );

  const dismiss = useCallback(() => {
    if (trigger) dismissedTriggerStartRef.current = trigger.triggerStart;
  }, [trigger]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (!isOpen) return false;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        setActiveIndex((index) => Math.min(flat.length - 1, index + 1));
        return true;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        setActiveIndex((index) => Math.max(0, index - 1));
        return true;
      }

      if (event.key === 'Enter') {
        if (flat.length === 0) return false;
        event.preventDefault();
        event.stopPropagation();
        const candidate = flat[boundedActiveIndex];
        if (candidate) insertCandidate(candidate);
        return true;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
        return true;
      }

      return false;
    },
    [boundedActiveIndex, dismiss, flat, insertCandidate, isOpen],
  );

  const overlay =
    isOpen && position ? (
      <MarkdownWikiLinkPicker
        groups={groups}
        activeIndex={boundedActiveIndex}
        position={position}
        emptyLabel={t('assistant.mentionPicker.noMatches')}
        loadingLabel={t('assistant.mentionPicker.searching')}
        errorLabel={t('assistant.mentionPicker.searchFailed')}
        onHover={setActiveIndex}
        onSelect={insertCandidate}
      />
    ) : null;

  return {
    overlay,
    handleKeyDown,
    syncCaret,
    isOpen,
  };
}
