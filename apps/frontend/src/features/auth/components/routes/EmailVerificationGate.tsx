import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import { MellonLogo } from '@/common/components/MellonLogo';
import { Button } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { CURRENT_USER_KEY, useLogout, useResendVerificationEmail } from '../../hooks/use-auth';
import { useAuth } from '../../store/auth.store';

export function EmailVerificationGate() {
  const user = useAuth((s) => s.user);

  if (user && user.emailVerified === false) {
    return <VerifyEmailPendingScreen email={user.email} />;
  }

  return <Outlet />;
}

function VerifyEmailPendingScreen({ email }: { email: string }) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const theme = useAppPrefs((s) => s.theme);
  const logout = useLogout();
  const resendMutation = useResendVerificationEmail();
  const qc = useQueryClient();
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    try {
      await resendMutation.mutateAsync();
      toast.success(t('auth.verifyEmail.resendSuccess', { email }));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('auth.verifyEmail.resendFailed'));
    }
  };

  const handleCheckAgain = async () => {
    setChecking(true);
    try {
      await qc.invalidateQueries({ queryKey: CURRENT_USER_KEY });
      await qc.refetchQueries({ queryKey: CURRENT_USER_KEY });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[400px] text-center">
        <div className="mb-3 inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-[12px] border border-border-default bg-bg-elevated">
          <MellonLogo size={40} theme={theme} />
        </div>
        <h1 className="text-[18px] font-semibold">{t('auth.verifyEmail.title')}</h1>
        <p className="mt-1 text-text-muted">
          {t('auth.verifyEmail.description')} <span className="text-text-primary">{email}</span>.{' '}
          {t('auth.verifyEmail.openLinkHint')}
        </p>

        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => void handleCheckAgain()} disabled={checking} className="w-full">
            {checking ? t('auth.verifyEmail.checking') : t('auth.verifyEmail.checkAgain')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleResend()}
            disabled={resendMutation.isPending}
            className="w-full"
          >
            {resendMutation.isPending
              ? t('auth.verifyEmail.sending')
              : t('auth.verifyEmail.resend')}
          </Button>
        </div>

        <p className="mt-4 text-[12px] text-text-muted">
          {t('auth.verifyEmail.wrongAccount')}{' '}
          <button type="button" onClick={logout} className="text-accent hover:underline">
            {t('auth.verifyEmail.logOut')}
          </button>
        </p>
      </div>
    </div>
  );
}
