import { useTranslation } from '@/common/i18n';

import { EditorSurface } from '../../shared/components/EditorSurface';

type TextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
};

export function TextEditor({ value, onChange, readOnly }: TextEditorProps) {
  const { t } = useTranslation();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <EditorSurface
        value={value}
        onChange={onChange}
        placeholder={t('editors.text.placeholder')}
        readOnly={readOnly}
      />
    </div>
  );
}
