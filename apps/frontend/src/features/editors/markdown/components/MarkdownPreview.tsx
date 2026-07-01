import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { markdownPreviewFontSize } from '@/features/editors/shared/utils/editor-metrics';

import { markdownPreviewComponents } from './markdown-preview-components';

type MarkdownPreviewProps = {
  markdown: string;
};

export function MarkdownPreview({ markdown }: MarkdownPreviewProps) {
  const editorSize = useAppPrefs((s) => s.editorSize);

  return (
    <div className="md-preview min-h-0 flex-1 overflow-y-auto">
      <div
        className="mx-auto max-w-[680px] px-8 pb-24 pt-[44px]"
        style={{ fontSize: `${markdownPreviewFontSize(editorSize)}px` }}
      >
        {markdown.trim() ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownPreviewComponents}>
            {markdown}
          </ReactMarkdown>
        ) : (
          <p className="m-0 text-text-muted">Nothing to preview yet.</p>
        )}
      </div>
    </div>
  );
}
