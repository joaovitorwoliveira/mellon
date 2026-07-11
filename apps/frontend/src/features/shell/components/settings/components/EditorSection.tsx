import { useEffect, useState } from 'react';

import { Toggle } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { LINE_HEIGHT_RATIO } from '@/features/editors/shared/utils/editor-metrics';
import {
  MAX_EDITOR_SIZE,
  MIN_EDITOR_SIZE,
  useAppPrefs,
} from '@/features/prefs/store/app-prefs.store';

import { SectionTitle } from './SectionTitle';
import { SettingsSaveBar } from './SettingsSaveBar';

export function EditorSection() {
  const { t } = useTranslation();
  const savedMono = useAppPrefs((s) => s.editorMono);
  const savedSize = useAppPrefs((s) => s.editorSize);
  const setEditorMono = useAppPrefs((s) => s.setEditorMono);
  const setEditorSize = useAppPrefs((s) => s.setEditorSize);

  const [draftMono, setDraftMono] = useState(savedMono);
  const [draftSize, setDraftSize] = useState(savedSize);

  useEffect(() => {
    setDraftMono(savedMono);
    setDraftSize(savedSize);
  }, [savedMono, savedSize]);

  const dirty = draftMono !== savedMono || draftSize !== savedSize;

  const reset = () => {
    setDraftMono(savedMono);
    setDraftSize(savedSize);
  };

  const save = () => {
    setEditorMono(draftMono);
    setEditorSize(draftSize);
    toast.success(t('shell.editor.saved'));
  };

  const previewStyle = {
    fontSize: `${draftSize}px`,
    lineHeight: LINE_HEIGHT_RATIO,
  };

  return (
    <>
      <SectionTitle title={t('shell.editor.title')} subtitle={t('shell.editor.subtitle')} />
      <div className="flex max-w-[420px] flex-col gap-[26px]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-medium">{t('shell.editor.interfaceFont')}</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">
              {t('shell.editor.usedAcrossApp')}
            </div>
          </div>
          <div className="flex h-[34px] items-center gap-2 rounded-lg border border-border-default bg-bg-surface px-3 text-[13px] text-text-muted">
            Geist
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[13px] font-medium">{t('shell.editor.fontSize')}</div>
            <div className="font-mono text-[12px] text-text-secondary">{draftSize}px</div>
          </div>
          <input
            type="range"
            min={MIN_EDITOR_SIZE}
            max={MAX_EDITOR_SIZE}
            step={1}
            value={draftSize}
            onChange={(e) => setDraftSize(Number(e.target.value))}
            className="w-full"
            style={{ accentColor: 'var(--accent)' }}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-medium">{t('shell.editor.monospaceForCode')}</div>
            <div className="mt-[2px] text-[11.5px] text-text-muted">
              {t('shell.editor.monospaceHint')}
            </div>
          </div>
          <Toggle
            checked={draftMono}
            onChange={setDraftMono}
            aria-label={t('shell.editor.monospaceForCode')}
          />
        </div>
        <div className="rounded-[11px] border border-border-subtle bg-bg-surface p-5">
          <div className="mb-3 text-[12px] font-medium text-text-muted">
            {t('settings.appearance.preview')}
          </div>
          <div
            className={`text-text-secondary ${draftMono ? 'font-mono' : 'font-sans'}`}
            style={previewStyle}
          >
            {t('shell.editor.previewSentence')}
            <br />
            <span className="text-text-muted">
              function hello() {'{'} return &apos;world&apos;; {'}'}
            </span>
          </div>
        </div>
      </div>
      <SettingsSaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
