import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import { MellonLogo } from '@/common/components/MellonLogo';
import { Button } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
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
  const theme = useAppPrefs((s) => s.theme);
  const logout = useLogout();
  const resendMutation = useResendVerificationEmail();
  const qc = useQueryClient();
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    try {
      await resendMutation.mutateAsync();
      toast.success(`Verification email sent to ${email}.`);
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not resend the email. Try again in a few minutes.');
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
        <h1 className="text-[18px] font-semibold">Confirm your email</h1>
        <p className="mt-1 text-text-muted">
          We sent a confirmation link to <span className="text-text-primary">{email}</span>. Open it
          to start using Mellon.
        </p>

        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => void handleCheckAgain()} disabled={checking} className="w-full">
            {checking ? 'Checking…' : "I've confirmed my email"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleResend()}
            disabled={resendMutation.isPending}
            className="w-full"
          >
            {resendMutation.isPending ? 'Sending…' : 'Resend email'}
          </Button>
        </div>

        <p className="mt-4 text-[12px] text-text-muted">
          Wrong account?{' '}
          <button type="button" onClick={logout} className="text-accent hover:underline">
            Log out
          </button>
        </p>
      </div>
    </div>
  );
}
