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
import {
  CanvasIcon,
  CloseIcon,
  FileMdIcon,
  SparklesIcon,
  TrashIcon,
} from '@/common/components/icons';
import {
  Button,
  EditorSkeleton,
  FormError,
  IconButton,
  QueryErrorPane,
} from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation, type TranslationKey } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useTree } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { folderPathIds, indexById, resolveCreateParentId } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { useAssistantPanelResize } from '../hooks/use-assistant-panel-resize';
import {
  useAssistantSession,
  useAssistantUsage,
  useClearAssistantSession,
} from '../hooks/use-assistant-session';
import { useGenerateDiagramCanvas } from '../hooks/use-generate-diagram-canvas';
import { useMaterializeStageDocument } from '../hooks/use-materialize-stage-document';
import { useSendAssistantMessage } from '../hooks/use-send-assistant-message';
import { AssistantComposer } from './AssistantComposer';
import { AssistantMessageList } from './AssistantMessageList';
import { AssistantPanelResizeHandle } from './AssistantPanelResizeHandle';
import { AssistantSkillPicker } from './AssistantSkillPicker';

type PendingGuidedHandoff = {
  fileId: string;
  folderId: string | null;
  fromSkillId: DocumentStageSkillId;
};

const SKILL_NAME_KEYS = {
  brainstorm: 'assistant.skills.brainstorm.name',
  grill: 'assistant.skills.grill.name',
  spec: 'assistant.skills.spec.name',
  diagram: 'assistant.skills.diagram.name',
} as const satisfies Record<SkillId, TranslationKey>;

export function AssistantPanel() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const setAssistantPanelOpen = useAppPrefs((s) => s.setAssistantPanelOpen);
  const { panelWidth } = useAssistantPanelResize();
  const selectedId = useNavigation((s) => s.selected);
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);
  const { data: tree = [] } = useTree();

  const openFileId = useMemo(() => {
    if (!selectedId) return null;
    const node = indexById(tree)[selectedId];
    if (!node || node.type === 'folder') return null;
    return node.id;
  }, [selectedId, tree]);

  const { data: session, isLoading, isError, refetch } = useAssistantSession();
  const { data: usage } = useAssistantUsage();
  const clearSession = useClearAssistantSession();
  const assistant = useSendAssistantMessage();
  const materialize = useMaterializeStageDocument();
  const generateDiagram = useGenerateDiagramCanvas();

  const [selectedSkillId, setSelectedSkillId] = useState<SkillId>(DEFAULT_SKILL_ID);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [pendingHandoff, setPendingHandoff] = useState<PendingGuidedHandoff | null>(null);
  const [diagramError, setDiagramError] = useState<string | null>(null);
  const skillSyncedRef = useRef(false);

  const sessionSkill = session ? getSkill(session.skillId) : null;
  const isBusy = assistant.isStreaming || materialize.isPending || generateDiagram.isPending;
  const canMaterialize =
    isDocumentStageSkillId(selectedSkillId) && !!session && session.messages.length > 0 && !isBusy;
  const canGenerateDiagram =
    selectedSkillId === 'diagram' && !!session && session.messages.length > 0 && !isBusy;

  const nextHandoffSkillId = pendingHandoff
    ? getNextKickoffSkillId(pendingHandoff.fromSkillId)
    : null;

  useEffect(() => {
    if (!sessionSkill || skillSyncedRef.current) return;
    skillSyncedRef.current = true;
    setSelectedSkillId(sessionSkill.id);
  }, [sessionSkill]);

  const handleClear = () => {
    setClearConfirmOpen(false);
    setPendingHandoff(null);
    setDiagramError(null);
    clearSession.mutate(undefined, {
      onError: (err) => toast.error(errorMessage(err) ?? t('assistant.clearConfirm.failed')),
    });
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

      <div className="flex h-[48px] flex-none items-center gap-2 border-b border-border-subtle px-3">
        <SparklesIcon size={15} className="flex-none text-text-muted" />
        <AssistantSkillPicker
          value={selectedSkillId}
          onChange={(skillId) => {
            setSelectedSkillId(skillId);
            setPendingHandoff(null);
            setDiagramError(null);
          }}
          disabled={isBusy}
        />
        {isDocumentStageSkillId(selectedSkillId) && (
          <IconButton
            onClick={handleMaterialize}
            disabled={!canMaterialize}
            aria-label={t('assistant.actions.writeToDocument')}
            tooltip={t('assistant.actions.writeToDocument')}
            tooltipSide="bottom"
          >
            <FileMdIcon size={14} />
          </IconButton>
        )}
        {selectedSkillId === 'diagram' && (
          <IconButton
            onClick={handleGenerateDiagram}
            disabled={!canGenerateDiagram}
            aria-label={t('assistant.actions.generateDiagram')}
            tooltip={t('assistant.actions.generateDiagram')}
            tooltipSide="bottom"
          >
            <CanvasIcon size={14} />
          </IconButton>
        )}
        <IconButton
          onClick={() => setClearConfirmOpen(true)}
          disabled={isLoading || !session || session.messages.length === 0 || isBusy}
          aria-label={t('assistant.actions.clearConversation')}
          tooltip={t('assistant.actions.clearConversation')}
          tooltipSide="bottom"
        >
          <TrashIcon size={14} />
        </IconButton>
        <IconButton
          onClick={() => setAssistantPanelOpen(false)}
          aria-label={t('assistant.actions.close')}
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

          {(assistant.errorMessage || diagramError) && (
            <div className="flex-none border-t border-border-subtle px-3 py-2.5">
              <FormError>{diagramError ?? assistant.errorMessage}</FormError>
            </div>
          )}

          {nextHandoffSkillId && (
            <div className="flex flex-none border-t border-border-subtle px-3 py-2.5">
              <Button
                variant="accent-subtle"
                size="sm"
                className="w-full"
                onClick={handleGuidedHandoff}
              >
                {t('assistant.guidedHandoff.continue', {
                  stage: t(SKILL_NAME_KEYS[nextHandoffSkillId]),
                })}
              </Button>
            </div>
          )}

          <AssistantComposer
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
