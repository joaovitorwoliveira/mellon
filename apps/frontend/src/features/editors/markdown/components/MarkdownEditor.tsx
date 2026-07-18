import { lazy, Suspense } from 'react';

import { MarkdownPreviewSkeleton } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { EditorSurface } from '../../shared/components/EditorSurface';
import { useNavigateToFile } from '../hooks/use-navigate-to-file';
import { MarkdownSourceLinkHint } from './MarkdownSourceLinkHint';

const MarkdownPreview = lazy(() =>
  import('./MarkdownPreview').then((module) => ({ default: module.MarkdownPreview })),
);

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
};

function PreviewPane({ markdown, wide }: { markdown: string; wide?: boolean }) {
  return (
    <Suspense fallback={<MarkdownPreviewSkeleton wide={wide} />}>
      <MarkdownPreview markdown={markdown} wide={wide} />
    </Suspense>
  );
}

export function MarkdownEditor({ value, onChange, readOnly }: MarkdownEditorProps) {
  const { t } = useTranslation();
  const viewMode = useAppPrefs((s) => s.mdViewMode);
  const navigateToFile = useNavigateToFile();
  const placeholder = t('editors.markdown.placeholder');
  const showSourceLinkHint = viewMode === 'source' || viewMode === 'split';

  if (viewMode === 'preview') {
    return <PreviewPane markdown={value} wide />;
  }

  if (viewMode === 'split') {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MarkdownSourceLinkHint visible={showSourceLinkHint} />
        <div className="grid min-h-0 flex-1 grid-cols-2">
          <div className="min-h-0 overflow-y-auto border-r border-border-subtle">
            <EditorSurface
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              readOnly={readOnly}
              onFileLinkFollow={navigateToFile}
            />
          </div>
          <PreviewPane markdown={value} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MarkdownSourceLinkHint visible={showSourceLinkHint} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <EditorSurface
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          readOnly={readOnly}
          onFileLinkFollow={navigateToFile}
        />
      </div>
    </div>
  );
}
