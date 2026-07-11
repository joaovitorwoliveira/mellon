import type { ReactNode } from 'react';

import { Button } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

import { startGitHubOAuth } from '../api/auth.api';

type AuthOAuthSectionProps = {
  children: ReactNode;
};

export function AuthOAuthSection({ children }: AuthOAuthSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="w-full max-w-[360px]">
      <Button type="button" variant="secondary" className="w-full" onClick={startGitHubOAuth}>
        {t('auth.oauth.continueWithGithub')}
      </Button>
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="text-[11px] uppercase tracking-[0.08em] text-text-muted">
          {t('auth.oauth.or')}
        </span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>
      {children}
    </div>
  );
}
