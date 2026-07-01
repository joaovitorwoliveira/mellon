import { lazy, Suspense } from 'react';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { EditorSurface } from '../../shared/components/EditorSurface';

const MarkdownPreview = lazy(() =>
  import('./MarkdownPreview').then((module) => ({ default: module.MarkdownPreview })),
);

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

function MarkdownPreviewFallback() {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center text-[13px] text-text-muted">
      Loading preview…
    </div>
  );
}

function PreviewPane({ markdown, wide }: { markdown: string; wide?: boolean }) {
  return (
    <Suspense fallback={<MarkdownPreviewFallback />}>
      <MarkdownPreview markdown={markdown} wide={wide} />
    </Suspense>
  );
}

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const viewMode = useAppPrefs((s) => s.mdViewMode);

  if (viewMode === 'preview') {
    return <PreviewPane markdown={value} wide />;
  }

  if (viewMode === 'split') {
    return (
      <div className="grid min-h-0 flex-1 grid-cols-2">
        <div className="min-h-0 overflow-y-auto border-r border-border-subtle">
          <EditorSurface
            value={value}
            onChange={onChange}
            placeholder="# Start writing in markdown…"
          />
        </div>
        <PreviewPane markdown={value} />
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <EditorSurface
        value={value}
        onChange={onChange}
        placeholder="# Start writing in markdown…"
      />
    </div>
  );
}
