import { useEffect, useMemo, useRef, useState } from 'react';

import {
  DEFAULT_SKILL_ID,
  getNextKickoffSkillId,
  getSkill,
  isDocumentStageSkillId,
  type DocumentStageSkillId,
  type SkillId,
} from '@mellon/shared';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { BotIcon, CloseIcon, PlusIcon, SpinnerIcon } from '@/common/components/icons';
import {
  Button,
  EditorSkeleton,
  FormError,
  IconButton,
  QueryErrorPane,
} from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import { useTree } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { folderPathIds, indexById, resolveCreateParentId } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { useAssistantErrorMessage } from '../hooks/use-assistant-error-message';
import { useAssistantPanelResize } from '../hooks/use-assistant-panel-resize';
import {
  useAssistantSession,
  useAssistantUsage,
  useClearAssistantSession,
} from '../hooks/use-assistant-session';
import { useGenerateDiagramCanvas } from '../hooks/use-generate-diagram-canvas';
import { useMaterializeStageDocument } from '../hooks/use-materialize-stage-document';
import { useSendAssistantMessage } from '../hooks/use-send-assistant-message';
import { ASSISTANT_SKILL_LABELS } from '../utils/assistant-skill-labels';
import { AssistantActivityIndicator } from './AssistantActivityIndicator';
import { AssistantComposer } from './AssistantComposer';
import { AssistantMessageList } from './AssistantMessageList';
import { AssistantPanelResizeHandle } from './AssistantPanelResizeHandle';

type PendingGuidedHandoff = {
  fileId: string;
  folderId: string | null;
  fromSkillId: DocumentStageSkillId;
};

export function AssistantPanel() {
  const { t } = useTranslation();
  const errorMessage = useAssistantErrorMessage();
  const setAssistantPanelOpen = useAppPrefs((s) => s.setAssistantPanelOpen);
  const { panelWidth } = useAssistantPanelResize();
  const selectedId = useNavigation((s) => s.selected);
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);
  const { data: tree = [] } = useTree();

  const openFile = useMemo(() => {
    if (!selectedId) return null;
    const node = indexById(tree)[selectedId];
    if (!node || node.type === 'folder') return null;
    return node;
  }, [selectedId, tree]);

  const openFileId = openFile?.id ?? null;

  const { data: session, isLoading, isError, refetch } = useAssistantSession();
  const { data: usage } = useAssistantUsage();
  const clearSession = useClearAssistantSession();
  const assistant = useSendAssistantMessage();
  const materialize = useMaterializeStageDocument();
  const generateDiagram = useGenerateDiagramCanvas();

  const [selectedSkillId, setSelectedSkillId] = useState<SkillId>(DEFAULT_SKILL_ID);
  const [newConversationConfirmOpen, setNewConversationConfirmOpen] = useState(false);
  const [pendingHandoff, setPendingHandoff] = useState<PendingGuidedHandoff | null>(null);
  const [diagramError, setDiagramError] = useState<string | null>(null);
  const skillSyncedRef = useRef(false);

  const sessionSkill = session ? getSkill(session.skillId) : null;
  const isBusy = assistant.isStreaming || materialize.isPending || generateDiagram.isPending;
  const showMaterializeAction =
    isDocumentStageSkillId(selectedSkillId) && !!session && session.messages.length > 0;
  const showGenerateDiagramAction =
    selectedSkillId === 'diagram' && !!session && session.messages.length > 0;
  const canMaterialize = showMaterializeAction && !isBusy;
  const canGenerateDiagram = showGenerateDiagramAction && !isBusy;

  const nextHandoffSkillId = pendingHandoff
    ? getNextKickoffSkillId(pendingHandoff.fromSkillId)
    : null;

  const showStageActions =
    showMaterializeAction ||
    showGenerateDiagramAction ||
    !!nextHandoffSkillId ||
    materialize.isPending ||
    generateDiagram.isPending;

  useEffect(() => {
    if (!sessionSkill || skillSyncedRef.current) return;
    skillSyncedRef.current = true;
    setSelectedSkillId(sessionSkill.id);
  }, [sessionSkill]);

  const handleNewConversation = () => {
    setNewConversationConfirmOpen(false);
    setPendingHandoff(null);
    setDiagramError(null);
    clearSession.mutate(undefined, {
      onError: (err) =>
        toast.error(errorMessage(err) ?? t('assistant.newConversationConfirm.failed')),
    });
  };

  const handleSkillChange = (skillId: SkillId) => {
    setSelectedSkillId(skillId);
    setPendingHandoff(null);
    setDiagramError(null);
  };

  const handleMaterialize = () => {
    if (!canMaterialize || !isDocumentStageSkillId(selectedSkillId)) return;
    const folderId = resolveCreateParentId(tree, selectedId);
    const selectedNode = selectedId ? indexById(tree)[selectedId] : undefined;
    const previousDocumentId =
      selectedNode && (selectedNode.type === 'md' || selectedNode.type === 'note')
        ? selectedNode.id
        : undefined;
    const fromSkillId = selectedSkillId;
    materialize.mutate(
      { skillId: fromSkillId, folderId, previousDocumentId },
      {
        onSuccess: (file) => {
          toast.success(t('assistant.materialize.success', { name: file.name }));
          if (getNextKickoffSkillId(fromSkillId)) {
            setPendingHandoff({
              fileId: file.id,
              folderId: file.folderId,
              fromSkillId,
            });
          } else {
            setPendingHandoff(null);
          }
        },
        onError: (err) => {
          toast.error(errorMessage(err) ?? t('assistant.materialize.failed'));
        },
      },
    );
  };

  const handleGenerateDiagram = () => {
    if (!canGenerateDiagram) return;
    setDiagramError(null);
    const folderId = resolveCreateParentId(tree, selectedId);
    generateDiagram.mutate(
      { folderId, openFileId },
      {
        onSuccess: (file) => {
          toast.success(t('assistant.generateDiagram.success', { name: file.name }));
          setPendingHandoff(null);
          if (file.folderId) {
            expandFolders(folderPathIds(tree, file.folderId));
          }
          select(file.id);
        },
        onError: (err) => {
          setDiagramError(errorMessage(err) ?? t('assistant.generateDiagram.failed'));
        },
      },
    );
  };

  const handleGuidedHandoff = () => {
    if (!pendingHandoff || !nextHandoffSkillId) return;
    if (pendingHandoff.folderId) {
      expandFolders(folderPathIds(tree, pendingHandoff.folderId));
    }
    select(pendingHandoff.fileId);
    setSelectedSkillId(nextHandoffSkillId);
    setPendingHandoff(null);
  };

  return (
    <aside
      className="relative flex flex-none flex-col border-l border-border-subtle bg-bg-surface"
      style={{ width: `${panelWidth}px` }}
    >
      <AssistantPanelResizeHandle />

      <div className="flex h-[48px] flex-none items-center gap-2.5 border-b border-border-subtle px-3">
        <BotIcon size={20} className="flex-none text-text-muted" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-text-primary">
            {t('assistant.panel.title')}
          </div>
          <div className="truncate text-[11px] text-text-muted">
            {t(ASSISTANT_SKILL_LABELS[selectedSkillId].name)}
          </div>
        </div>
        <IconButton
          onClick={() => setNewConversationConfirmOpen(true)}
          disabled={isLoading || !session || session.messages.length === 0 || isBusy}
          aria-label={t('assistant.actions.newConversation')}
          tooltip={t('assistant.actions.newConversation')}
          tooltipSide="left"
          className="h-[30px] w-[30px]"
        >
          <PlusIcon size={17} />
        </IconButton>
        <IconButton
          onClick={() => setAssistantPanelOpen(false)}
          aria-label={t('assistant.actions.close')}
          className="h-[30px] w-[30px]"
        >
          <CloseIcon size={17} />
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
                onClick={() => setNewConversationConfirmOpen(true)}
                className="mt-1 text-accent hover:underline"
              >
                {t('assistant.truncation.startFresh')}
              </button>
            </div>
          )}

          {(assistant.errorMessage || diagramError) && (
            <div className="flex-none border-t border-border-subtle px-3 py-2.5">
              <FormError>{diagramError ?? assistant.errorMessage}</FormError>
            </div>
          )}

          {openFile && (
            <div className="flex flex-none items-center gap-2 border-t border-border-subtle px-3 py-2">
              <FileTypeIcon type={openFile.type} size={14} className="flex-none text-text-muted" />
              <span className="min-w-0 truncate text-[12px] text-text-secondary">
                {openFile.name}
              </span>
            </div>
          )}

          {showStageActions && (
            <div className="flex flex-none flex-col gap-2 border-t border-border-subtle px-3 py-2.5">
              {materialize.isPending && (
                <AssistantActivityIndicator
                  active
                  labels={[
                    t('assistant.activity.materialize.reading'),
                    t('assistant.activity.materialize.synthesizing'),
                    t('assistant.activity.materialize.writing'),
                  ]}
                />
              )}
              {generateDiagram.isPending && (
                <AssistantActivityIndicator
                  active
                  labels={[
                    t('assistant.activity.generateDiagram.reading'),
                    t('assistant.activity.generateDiagram.building'),
                    t('assistant.activity.generateDiagram.writing'),
                  ]}
                />
              )}
              {showMaterializeAction && (
                <Button
                  variant="accent-subtle"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={handleMaterialize}
                  disabled={!canMaterialize}
                  aria-busy={materialize.isPending}
                >
                  {materialize.isPending && <SpinnerIcon size={13} />}
                  {materialize.isPending
                    ? t('assistant.actions.writeToDocumentPending')
                    : t('assistant.actions.writeToDocument')}
                </Button>
              )}
              {showGenerateDiagramAction && (
                <Button
                  variant="accent-subtle"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={handleGenerateDiagram}
                  disabled={!canGenerateDiagram}
                  aria-busy={generateDiagram.isPending}
                >
                  {generateDiagram.isPending && <SpinnerIcon size={13} />}
                  {generateDiagram.isPending
                    ? t('assistant.actions.generateDiagramPending')
                    : t('assistant.actions.generateDiagram')}
                </Button>
              )}
              {nextHandoffSkillId && !materialize.isPending && !generateDiagram.isPending && (
                <Button
                  variant="accent-subtle"
                  size="sm"
                  className="w-full"
                  onClick={handleGuidedHandoff}
                >
                  {t('assistant.guidedHandoff.continue', {
                    stage: t(ASSISTANT_SKILL_LABELS[nextHandoffSkillId].name),
                  })}
                </Button>
              )}
            </div>
          )}

          <AssistantComposer
            skillId={selectedSkillId}
            onSkillChange={handleSkillChange}
            isStreaming={isBusy}
            onSend={({ content, mentionedFileIds }) => {
              setDiagramError(null);
              void assistant.send({
                content,
                skillId: selectedSkillId,
                mentionedFileIds: mentionedFileIds.length > 0 ? mentionedFileIds : undefined,
                openFileId,
              });
            }}
            onStop={assistant.stop}
            usage={usage}
          />
        </>
      )}

      {newConversationConfirmOpen && (
        <ConfirmDialog
          title={t('assistant.newConversationConfirm.title')}
          message={t('assistant.newConversationConfirm.message')}
          confirmLabel={t('assistant.newConversationConfirm.confirm')}
          onConfirm={handleNewConversation}
          onCancel={() => setNewConversationConfirmOpen(false)}
        />
      )}
    </aside>
  );
}
