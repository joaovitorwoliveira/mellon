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
      {error && <div className="text-[12px] text-red-400">{error}</div>}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onReset}
          disabled={!dirty || saving}
          className="h-[34px] cursor-pointer rounded-lg border border-border-default bg-bg-surface px-4 text-[13px] text-text-secondary transition-colors hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!dirty || saving}
          className="h-[34px] cursor-pointer rounded-lg border-none bg-accent px-4 text-[13px] font-medium text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}
