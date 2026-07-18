import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { useTranslation } from '@/common/i18n';
import { markdownPreviewFontSize } from '@/features/editors/shared/utils/editor-metrics';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { markdownUrlTransform } from '../utils/markdown-url-transform';
import { markdownPreviewComponents } from './markdown-preview-components';

type MarkdownPreviewProps = {
  markdown: string;
  wide?: boolean;
};

export function MarkdownPreview({ markdown, wide = false }: MarkdownPreviewProps) {
  const { t } = useTranslation();
  const editorSize = useAppPrefs((s) => s.editorSize);

  return (
    <div className="md-preview min-h-0 flex-1 overflow-y-auto">
      <div
        className={`mx-auto px-8 pb-24 pt-[44px] ${wide ? 'max-w-[980px]' : 'max-w-[680px]'}`}
        style={{ fontSize: `${markdownPreviewFontSize(editorSize)}px` }}
      >
        {markdown.trim() ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            urlTransform={markdownUrlTransform}
            components={markdownPreviewComponents}
          >
            {markdown}
          </ReactMarkdown>
        ) : (
          <p className="m-0 text-text-muted">{t('editors.markdown.nothingToPreview')}</p>
        )}
      </div>
    </div>
  );
}
