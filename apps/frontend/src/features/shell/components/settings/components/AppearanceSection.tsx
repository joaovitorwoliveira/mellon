import { useEffect, useState } from 'react';

import { Badge, Button, SegmentedControl } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { accents } from '@/features/prefs/constants/accents';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import type { AccentKey, Theme } from '@/features/prefs/types/app-prefs.types';

import { SectionTitle } from './SectionTitle';
import { SettingsSaveBar } from './SettingsSaveBar';

export function AppearanceSection() {
  const savedTheme = useAppPrefs((s) => s.theme);
  const savedAccent = useAppPrefs((s) => s.accent);
  const setTheme = useAppPrefs((s) => s.setTheme);
  const setAccent = useAppPrefs((s) => s.setAccent);

  const [draftTheme, setDraftTheme] = useState<Theme>(savedTheme);
  const [draftAccent, setDraftAccent] = useState<AccentKey>(savedAccent);

  useEffect(() => {
    setDraftTheme(savedTheme);
    setDraftAccent(savedAccent);
  }, [savedTheme, savedAccent]);

  const dirty = draftTheme !== savedTheme || draftAccent !== savedAccent;

  const reset = () => {
    setDraftTheme(savedTheme);
    setDraftAccent(savedAccent);
  };

  const save = () => {
    setTheme(draftTheme);
    setAccent(draftAccent);
    toast.success('Appearance updated');
  };

  return (
    <>
      <SectionTitle
        title="Appearance"
        subtitle="Preview your choices below, then save to apply across Mellon."
      />
      <div
        data-theme={draftTheme}
        data-accent={draftAccent}
        className="mb-8 rounded-[11px] border border-border-subtle bg-bg-base p-5"
      >
        <div className="mb-3 text-[12px] font-medium text-text-muted">Preview</div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" className="cursor-default">
            Primary action
          </Button>
          <Badge>Selected item</Badge>
          <span className="text-[13px] text-text-secondary">Body text sample</span>
        </div>
      </div>
      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">Theme</div>
        <SegmentedControl
          value={draftTheme}
          onChange={setDraftTheme}
          options={[
            { value: 'dark', label: 'dark' },
            { value: 'light', label: 'light' },
          ]}
        />
      </div>
      <div>
        <div className="mb-1 text-[13px] font-medium">Accent color</div>
        <div className="mb-4 text-[12px] text-text-muted">
          One discreet signal color, used across selections and actions.
        </div>
        <div className="flex flex-wrap gap-[14px]">
          {accents.map(({ key, hex }) => {
            const active = draftAccent === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setDraftAccent(key)}
                aria-label={key}
                aria-pressed={active}
                className="h-[26px] w-[26px] cursor-pointer rounded-full border-none p-0"
                style={{
                  background: hex,
                  boxShadow: active
                    ? `0 0 0 2px var(--bg-base), 0 0 0 4px ${hex}`
                    : '0 0 0 1px var(--border-default)',
                }}
              />
            );
          })}
        </div>
      </div>
      <SettingsSaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
