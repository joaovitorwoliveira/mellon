import { useState } from 'react';

import { EMAIL_PREVIEWS, SUPPORTED_LOCALES, type Locale } from '@mellon/shared';

import { Button, SegmentedControl } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

import { CatalogBlock } from './CatalogBlock';

const LOCALE_LABEL_KEYS: Record<
  Locale,
  'settings.appearance.languageEnglish' | 'settings.appearance.languagePortuguese'
> = {
  en: 'settings.appearance.languageEnglish',
  'pt-BR': 'settings.appearance.languagePortuguese',
};

export function EmailCatalog() {
  const { t } = useTranslation();
  const [previewLocale, setPreviewLocale] = useState<Locale>('en');
  const [plaintextIds, setPlaintextIds] = useState<Set<string>>(new Set());

  const togglePlaintext = (id: string) => {
    setPlaintextIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div>
      <div className="mb-8">
        <div className="mb-1 text-[13px] font-medium">
          {t('shell.designSystem.emailPreviewLocale')}
        </div>
        <div className="mb-4 text-[12px] text-text-muted">
          {t('shell.designSystem.emailPreviewLocaleDescription')}
        </div>
        <SegmentedControl
          value={previewLocale}
          onChange={setPreviewLocale}
          options={SUPPORTED_LOCALES.map((locale) => ({
            value: locale,
            label: t(LOCALE_LABEL_KEYS[locale]),
          }))}
        />
      </div>

      {EMAIL_PREVIEWS.map((preview) => {
        const locale = preview.id === 'product-feedback' ? 'en' : previewLocale;
        const template = preview.render(locale);
        const showPlaintext = plaintextIds.has(preview.id);

        return (
          <CatalogBlock key={preview.id} name={preview.name} description={preview.description}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="font-mono text-[11px] text-text-secondary">{template.subject}</div>
              <Button variant="ghost" size="xs" onClick={() => togglePlaintext(preview.id)}>
                {showPlaintext
                  ? t('shell.designSystem.viewHtml')
                  : t('shell.designSystem.viewPlaintext')}
              </Button>
            </div>
            {showPlaintext ? (
              <pre className="max-h-[420px] overflow-auto rounded-[8px] border border-border-subtle bg-bg-base p-4 text-[12px] whitespace-pre-wrap text-text-secondary">
                {template.text}
              </pre>
            ) : (
              <iframe
                title={preview.name}
                srcDoc={template.html}
                sandbox=""
                className="h-[420px] w-full rounded-[8px] border border-border-subtle bg-bg-base"
              />
            )}
          </CatalogBlock>
        );
      })}
    </div>
  );
}
