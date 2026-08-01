import { MellonLogo } from '@/common/components/MellonLogo';
import { useTranslation } from '@/common/i18n';
import { about } from '@/features/prefs/constants/settings';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { SettingsFeedbackForm } from './SettingsFeedbackForm';

export function AboutSection() {
  const { t } = useTranslation();
  const theme = useAppPrefs((s) => s.theme);

  return (
    <div className="flex flex-col items-start">
      <div className="mb-[18px] flex h-[42px] w-[42px] items-center justify-center overflow-hidden rounded-[11px] border border-border-default bg-bg-elevated">
        <MellonLogo size={42} theme={theme} />
      </div>
      <div className="text-[18px] font-semibold tracking-[-0.01em]">{about.name}</div>
      <div className="my-[6px] mb-[18px] font-mono text-[12px] text-text-muted">
        {about.version}
      </div>
      <div className="max-w-[480px] space-y-3 text-[13.5px] leading-relaxed text-text-secondary">
        <p>{t('shell.about.description')}</p>
        <p>{t('shell.about.publicProject')}</p>
      </div>
      <a
        href={about.repositoryUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 text-[13px] text-accent hover:underline"
      >
        {t('shell.about.sourceRepository')}
      </a>
      <SettingsFeedbackForm />
    </div>
  );
}
