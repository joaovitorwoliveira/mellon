import type { ReactNode } from 'react';

import { useTranslation } from '@/common/i18n';
import { useTree } from '@/features/explorer/hooks/use-tree';
import { indexById } from '@/features/explorer/utils/tree';

import { useNavigateToFile } from '../hooks/use-navigate-to-file';
import { markdownFileLinkFallbackText } from '../utils/markdown-file-link-fallback-text';
import { parseMellonFileHref } from '../utils/parse-mellon-file-href';

type MarkdownFileLinkProps = {
  fileId: string;
  fallbackText: string;
};

type MarkdownPreviewAnchorProps = {
  href?: string;
  children?: ReactNode;
};

export function MarkdownPreviewAnchor({ href, children, ...props }: MarkdownPreviewAnchorProps) {
  const fileId = parseMellonFileHref(href);
  if (fileId) {
    return (
      <MarkdownFileLink
        fileId={fileId}
        fallbackText={markdownFileLinkFallbackText(children, fileId)}
      />
    );
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}

export function MarkdownFileLink({ fileId, fallbackText }: MarkdownFileLinkProps) {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const navigateToFile = useNavigateToFile();
  const node = indexById(tree)[fileId];
  const broken = !node || node.type === 'folder';
  const label = broken ? fallbackText : node.name;

  if (broken) {
    return (
      <span
        className="md-file-link md-file-link--broken"
        title={t('editors.markdown.fileLink.brokenTooltip')}
      >
        <span className="md-file-link__label">{label}</span>
        <span className="md-file-link__badge">{t('editors.markdown.fileLink.broken')}</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      className="md-file-link md-file-link--internal"
      onClick={() => navigateToFile(fileId)}
    >
      {label}
    </button>
  );
}
