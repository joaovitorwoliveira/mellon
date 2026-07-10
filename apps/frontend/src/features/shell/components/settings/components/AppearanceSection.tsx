import { useEffect, useState } from 'react';

import type { Locale } from '@mellon/shared';
import { SUPPORTED_LOCALES } from '@mellon/shared';

import { Badge, Button, SegmentedControl } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { accents } from '@/features/prefs/constants/accents';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import type { AccentKey, Theme } from '@/features/prefs/types/app-prefs.types';

import { SectionTitle } from './SectionTitle';
import { SettingsSaveBar } from './SettingsSaveBar';

const LOCALE_LABEL_KEYS: Record<
  Locale,
  'settings.appearance.languageEnglish' | 'settings.appearance.languagePortuguese'
> = {
  en: 'settings.appearance.languageEnglish',
  'pt-BR': 'settings.appearance.languagePortuguese',
};

export function AppearanceSection() {
  const { t } = useTranslation();
  const savedTheme = useAppPrefs((s) => s.theme);
  const savedAccent = useAppPrefs((s) => s.accent);
  const savedLocale = useAppPrefs((s) => s.locale);
  const setTheme = useAppPrefs((s) => s.setTheme);
  const setAccent = useAppPrefs((s) => s.setAccent);
  const setLocale = useAppPrefs((s) => s.setLocale);

  const [draftTheme, setDraftTheme] = useState<Theme>(savedTheme);
  const [draftAccent, setDraftAccent] = useState<AccentKey>(savedAccent);
  const [draftLocale, setDraftLocale] = useState<Locale>(savedLocale);

  useEffect(() => {
    setDraftTheme(savedTheme);
    setDraftAccent(savedAccent);
    setDraftLocale(savedLocale);
  }, [savedTheme, savedAccent, savedLocale]);

  const dirty =
    draftTheme !== savedTheme || draftAccent !== savedAccent || draftLocale !== savedLocale;

  const reset = () => {
    setDraftTheme(savedTheme);
    setDraftAccent(savedAccent);
    setDraftLocale(savedLocale);
  };

  const save = () => {
    setTheme(draftTheme);
    setAccent(draftAccent);
    setLocale(draftLocale);
    toast.success(t('settings.appearance.saved'));
  };

  return (
    <>
      <SectionTitle
        title={t('settings.appearance.title')}
        subtitle={t('settings.appearance.subtitle')}
      />
      <div
        data-theme={draftTheme}
        data-accent={draftAccent}
        className="mb-8 rounded-[11px] border border-border-subtle bg-bg-base p-5"
      >
        <div className="mb-3 text-[12px] font-medium text-text-muted">
          {t('settings.appearance.preview')}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" className="cursor-default">
            {t('settings.appearance.previewPrimaryAction')}
          </Button>
          <Badge>{t('settings.appearance.previewSelectedItem')}</Badge>
          <span className="text-[13px] text-text-secondary">
            {t('settings.appearance.previewBodyText')}
          </span>
        </div>
      </div>
      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">{t('settings.appearance.themeLabel')}</div>
        <SegmentedControl
          value={draftTheme}
          onChange={setDraftTheme}
          options={[
            { value: 'dark', label: t('settings.appearance.themeDark') },
            { value: 'light', label: t('settings.appearance.themeLight') },
          ]}
        />
      </div>
      <div className="mb-8">
        <div className="mb-1 text-[13px] font-medium">{t('settings.appearance.languageLabel')}</div>
        <div className="mb-4 text-[12px] text-text-muted">
          {t('settings.appearance.languageDescription')}
        </div>
        <SegmentedControl
          value={draftLocale}
          onChange={setDraftLocale}
          options={SUPPORTED_LOCALES.map((locale) => ({
            value: locale,
            label: t(LOCALE_LABEL_KEYS[locale]),
          }))}
        />
      </div>
      <div>
        <div className="mb-1 text-[13px] font-medium">{t('settings.appearance.accentLabel')}</div>
        <div className="mb-4 text-[12px] text-text-muted">
          {t('settings.appearance.accentDescription')}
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
