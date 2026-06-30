import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { EditorSurface } from '../../shared/components/EditorSurface';
import { MarkdownPreview } from './MarkdownPreview';

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const viewMode = useAppPrefs((s) => s.mdViewMode);

  if (viewMode === 'preview') {
    return <MarkdownPreview markdown={value} />;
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
        <MarkdownPreview markdown={value} />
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
