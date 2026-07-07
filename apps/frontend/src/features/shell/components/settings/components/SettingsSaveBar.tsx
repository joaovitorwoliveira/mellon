import { Button, FormError } from '@/common/components/ui';

type SettingsSaveBarProps = {
  dirty: boolean;
  saving?: boolean;
  error?: string | null;
  onSave: () => void;
  onReset: () => void;
};

export function SettingsSaveBar({
  dirty,
  saving = false,
  error = null,
  onSave,
  onReset,
}: SettingsSaveBarProps) {
  if (!dirty && !error) return null;

  return (
    <div className="mt-10 flex flex-col gap-2 border-t border-border-subtle pt-6">
      {error && <FormError>{error}</FormError>}
      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" size="lg" onClick={onReset} disabled={!dirty || saving}>
          Reset
        </Button>
        <Button size="lg" variant="accent-subtle" onClick={onSave} disabled={!dirty || saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </div>
  );
}
