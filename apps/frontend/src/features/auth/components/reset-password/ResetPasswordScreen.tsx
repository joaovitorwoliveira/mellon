import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button, Field, FormError } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';

import { resetPassword } from '../../api/auth.api';

export function ResetPasswordScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const token = new URLSearchParams(window.location.search).get('token') ?? '';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) {
      setError(t('auth.resetPassword.invalidLink'));
      return;
    }
    setPending(true);
    setError(null);
    try {
      await resetPassword({ token, newPassword: password });
      navigate('/login', { replace: true });
      toast.success(t('auth.resetPassword.success'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold">{t('auth.resetPassword.title')}</h1>
        </div>
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-(--shadow-md)"
        >
          <Field
            label={t('auth.resetPassword.newPasswordLabel')}
            type="password"
            value={password}
            autoComplete="new-password"
            onChange={(e) => setPassword(e.target.value)}
            className="bg-bg-elevated"
          />
          {error ? <FormError className="mt-3">{error}</FormError> : null}
          <Button type="submit" disabled={pending || !token} className="mt-4 w-full">
            {pending ? t('auth.resetPassword.saving') : t('auth.resetPassword.submit')}
          </Button>
        </form>
      </div>
    </div>
  );
}
