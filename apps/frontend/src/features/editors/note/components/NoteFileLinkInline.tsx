import type { ReactCustomInlineContentRenderProps } from '@blocknote/react';

import { useTranslation } from '@/common/i18n';
import { useNavigateToFile } from '@/features/editors/markdown/hooks/use-navigate-to-file';
import { useTree } from '@/features/explorer/hooks/use-tree';

import { resolveNoteFileLinkDisplay } from '../utils/resolve-note-file-link-display';

type NoteFileLinkInlineProps = ReactCustomInlineContentRenderProps<
  {
    readonly type: 'fileLink';
    readonly propSchema: {
      readonly fileId: { readonly default: '' };
      readonly text: { readonly default: '' };
    };
    readonly content: 'none';
  },
  Record<string, never>
>;

export function NoteFileLinkInline({ inlineContent, contentRef }: NoteFileLinkInlineProps) {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const navigateToFile = useNavigateToFile();
  const { fileId, text } = inlineContent.props;
  const { label, broken } = resolveNoteFileLinkDisplay(fileId, text, tree);

  if (broken) {
    return (
      <span
        ref={contentRef}
        className="note-file-link note-file-link--broken"
        title={t('editors.note.fileLink.brokenTooltip')}
      >
        <span className="note-file-link__label">{label}</span>
        <span className="note-file-link__badge">{t('editors.note.fileLink.broken')}</span>
      </span>
    );
  }

  return (
    <button
      ref={contentRef}
      type="button"
      className="note-file-link note-file-link--internal"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => navigateToFile(fileId)}
    >
      {label}
    </button>
  );
}
