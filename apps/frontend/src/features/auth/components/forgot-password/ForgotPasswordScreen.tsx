import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { Button, Field, FormError } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';

import { forgotPassword } from '../../api/auth.api';

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await forgotPassword({ email });
      setSent(true);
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
          <h1 className="text-[18px] font-semibold">{t('auth.forgotPassword.title')}</h1>
          <p className="mt-1 text-text-muted">
            {sent ? t('auth.forgotPassword.sentMessage') : t('auth.forgotPassword.description')}
          </p>
        </div>
        {sent ? (
          <Link
            to="/login"
            className="inline-flex h-9 w-full items-center justify-center rounded-[8px] bg-accent px-4 text-[13px] font-medium text-white"
          >
            {t('auth.forgotPassword.backToLogin')}
          </Link>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-(--shadow-md)"
          >
            <Field
              label={t('auth.form.emailLabel')}
              type="email"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
              className="bg-bg-elevated"
            />
            {error ? <FormError className="mt-3">{error}</FormError> : null}
            <Button type="submit" disabled={pending} className="mt-4 w-full">
              {pending ? t('auth.forgotPassword.sending') : t('auth.forgotPassword.submit')}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
