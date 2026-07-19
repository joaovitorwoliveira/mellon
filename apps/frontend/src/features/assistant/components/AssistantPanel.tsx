import { useEffect, useRef, useState } from 'react';

import { DEFAULT_SKILL_ID, getSkill, type SkillId } from '@mellon/shared';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { CloseIcon, SparklesIcon, TrashIcon } from '@/common/components/icons';
import {
  Badge,
  EditorSkeleton,
  FormError,
  IconButton,
  QueryErrorPane,
} from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { formatNumber, useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { useAssistantPanelResize } from '../hooks/use-assistant-panel-resize';
import {
  useAssistantSession,
  useAssistantUsage,
  useClearAssistantSession,
} from '../hooks/use-assistant-session';
import { useSendAssistantMessage } from '../hooks/use-send-assistant-message';
import { AssistantComposer } from './AssistantComposer';
import { AssistantMessageList } from './AssistantMessageList';
import { AssistantPanelResizeHandle } from './AssistantPanelResizeHandle';
import { AssistantSkillPicker } from './AssistantSkillPicker';

export function AssistantPanel() {
  const { t, locale } = useTranslation();
  const errorMessage = useErrorMessage();
  const setAssistantPanelOpen = useAppPrefs((s) => s.setAssistantPanelOpen);
  const { panelWidth } = useAssistantPanelResize();

  const { data: session, isLoading, isError, refetch } = useAssistantSession();
  const { data: usage } = useAssistantUsage();
  const clearSession = useClearAssistantSession();
  const assistant = useSendAssistantMessage();

  const [selectedSkillId, setSelectedSkillId] = useState<SkillId>(DEFAULT_SKILL_ID);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const skillSyncedRef = useRef(false);

  const sessionSkill = session ? getSkill(session.skillId) : null;

  useEffect(() => {
    if (!sessionSkill || skillSyncedRef.current) return;
    skillSyncedRef.current = true;
    setSelectedSkillId(sessionSkill.id);
  }, [sessionSkill]);

  const handleClear = () => {
    setClearConfirmOpen(false);
    clearSession.mutate(undefined, {
      onError: (err) => toast.error(errorMessage(err) ?? t('assistant.clearConfirm.failed')),
    });
  };

  const isUnlimited = usage?.unlimited ?? false;

  return (
    <aside
      className="relative flex flex-none flex-col border-l border-border-subtle bg-bg-surface"
      style={{ width: `${panelWidth}px` }}
    >
      <AssistantPanelResizeHandle />

      <div className="flex h-[48px] flex-none items-center gap-2 border-b border-border-subtle px-3">
        <SparklesIcon size={15} className="flex-none text-text-muted" />
        <AssistantSkillPicker
          value={selectedSkillId}
          onChange={setSelectedSkillId}
          disabled={assistant.isStreaming}
        />
        {usage && (
          <Badge variant="muted" className="flex-none whitespace-nowrap">
            {isUnlimited
              ? t('assistant.usage.unlimited')
              : t('assistant.usage.remaining', {
                  remaining: formatNumber(usage.remaining, locale),
                })}
          </Badge>
        )}
        <IconButton
          onClick={() => setClearConfirmOpen(true)}
          disabled={isLoading || !session || session.messages.length === 0 || assistant.isStreaming}
          aria-label={t('assistant.actions.clearConversation')}
          tooltip={t('assistant.actions.clearConversation')}
        >
          <TrashIcon size={14} />
        </IconButton>
        <IconButton
          onClick={() => setAssistantPanelOpen(false)}
          aria-label={t('assistant.actions.close')}
          tooltip={t('assistant.actions.close')}
        >
          <CloseIcon size={14} />
        </IconButton>
      </div>

      {isLoading && <EditorSkeleton />}
      {isError && (
        <QueryErrorPane
          message={t('assistant.session.loadFailed')}
          onRetry={() => void refetch()}
        />
      )}

      {session && (
        <>
          <AssistantMessageList
            messages={session.messages}
            streamingText={assistant.streamingText}
            isStreaming={assistant.isStreaming}
          />

          {assistant.truncationMessage && (
            <div className="flex-none border-t border-border-subtle bg-bg-elevated px-3 py-2.5 text-[12px] text-text-secondary">
              <p>{assistant.truncationMessage}</p>
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                className="mt-1 text-accent hover:underline"
              >
                {t('assistant.truncation.startFresh')}
              </button>
            </div>
          )}

          {assistant.errorMessage && (
            <div className="flex-none border-t border-border-subtle px-3 py-2.5">
              <FormError>{assistant.errorMessage}</FormError>
            </div>
          )}

          <AssistantComposer
            isStreaming={assistant.isStreaming}
            onSend={(content) => void assistant.send({ content, skillId: selectedSkillId })}
            onStop={assistant.stop}
          />
        </>
      )}

      {clearConfirmOpen && (
        <ConfirmDialog
          title={t('assistant.clearConfirm.title')}
          message={t('assistant.clearConfirm.message')}
          confirmLabel={t('assistant.clearConfirm.confirm')}
          onConfirm={handleClear}
          onCancel={() => setClearConfirmOpen(false)}
        />
      )}
    </aside>
  );
}
