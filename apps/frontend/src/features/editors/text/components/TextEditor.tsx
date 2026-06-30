import { EditorSurface } from '../../shared/components/EditorSurface';

type TextEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function TextEditor({ value, onChange }: TextEditorProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <EditorSurface value={value} onChange={onChange} placeholder="Start writing…" />
    </div>
  );
}
