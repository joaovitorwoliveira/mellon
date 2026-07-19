import { ChevronRightIcon } from '@/common/components/icons';
import { useTranslation } from '@/common/i18n';
import { AssistantLauncherButton } from '@/features/assistant/components/AssistantLauncherButton';
import { useTree } from '@/features/explorer/hooks/use-tree';
import type { FileNode } from '@/features/explorer/types/tree.types';
import { breadcrumb } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { MarkdownViewModeToggle } from '../../markdown/components/MarkdownViewModeToggle';
import { BacklinksBadge } from './BacklinksBadge';
import { EditorFileMenu } from './EditorFileMenu';

export function EditorHeader({
  file,
  edited,
  wordCount,
  lineCount,
  saveStatus,
}: {
  file: FileNode;
  edited: string;
  wordCount?: number;
  lineCount?: number;
  saveStatus?: 'idle' | 'dirty' | 'saving' | 'error';
}) {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const segments = breadcrumb(tree, file.id);
  const mdViewMode = useAppPrefs((s) => s.mdViewMode);
  const setMdViewMode = useAppPrefs((s) => s.setMdViewMode);

  const statusLabel =
    saveStatus === 'saving'
      ? t('common.status.saving')
      : saveStatus === 'dirty'
        ? t('editors.header.statusUnsaved')
        : saveStatus === 'error'
          ? t('editors.header.statusError')
          : null;

  const metaParts: string[] = [];
  if (lineCount !== undefined) metaParts.push(t('editors.header.lineCount', { count: lineCount }));
  if (file.type === 'md' && wordCount !== undefined) {
    metaParts.push(t('editors.header.wordCount', { count: wordCount }));
  }
  metaParts.push(t('editors.header.editedAt', { edited }));
  const meta = metaParts.join(' · ');

  return (
    <div className="flex h-[48px] flex-none items-center justify-between border-b border-border-subtle px-[22px]">
      <div className="flex min-w-0 items-center gap-[5px]">
        {segments.map((name, i) => {
          const last = i === segments.length - 1;
          return (
            <span key={i} className="flex items-center gap-[5px]">
              <span
                className={`whitespace-nowrap text-[13px] ${
                  last ? 'font-medium text-text-primary' : 'text-text-muted'
                }`}
              >
                {name}
              </span>
              {!last && (
                <ChevronRightIcon
                  size={13}
                  strokeWidth={1.7}
                  className="flex-none text-text-muted"
                />
              )}
            </span>
          );
        })}
      </div>
      <div className="flex flex-none items-center gap-[10px]">
        {file.type === 'md' && (
          <MarkdownViewModeToggle value={mdViewMode} onChange={setMdViewMode} />
        )}
        <BacklinksBadge fileId={file.id} />
        {statusLabel && (
          <span
            className={`text-[11px] ${saveStatus === 'error' ? 'text-rose-400' : 'text-text-muted'}`}
          >
            {statusLabel}
          </span>
        )}
        <span className="text-[11.5px] tabular-nums text-text-muted">{meta}</span>
        <EditorFileMenu file={file} />
        <AssistantLauncherButton />
      </div>
    </div>
  );
}
