import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Button, Field, FormError } from '@/common/components/ui';

import type { Credentials } from '../types/auth.types';

type AuthFormProps = {
  submitLabel: string;
  pending: boolean;
  errorMessage: string | null;
  onSubmit: (credentials: Credentials) => void;
  footer: ReactNode;
  passwordAutoComplete?: string;
  forgotPasswordHref?: string;
  withConfirmPassword?: boolean;
};

const PASSWORD_MISMATCH_MESSAGE = 'Passwords do not match';

export function AuthForm({
  submitLabel,
  pending,
  errorMessage,
  onSubmit,
  footer,
  passwordAutoComplete = 'current-password',
  forgotPasswordHref,
  withConfirmPassword = false,
}: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mismatchError, setMismatchError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (withConfirmPassword && password !== confirmPassword) {
      setMismatchError(PASSWORD_MISMATCH_MESSAGE);
      return;
    }

    setMismatchError(null);
    onSubmit({ email, password });
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-(--shadow-md)"
      >
        <Field
          label="Email"
          type="email"
          value={email}
          autoComplete="email"
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 bg-bg-elevated"
        />
        <Field
          label="Password"
          type="password"
          value={password}
          autoComplete={passwordAutoComplete}
          onChange={(e) => setPassword(e.target.value)}
          className={`bg-bg-elevated${withConfirmPassword ? ' mb-3' : ''}`}
          trailing={
            forgotPasswordHref ? (
              <Link
                to={forgotPasswordHref}
                className="text-[11px] text-text-muted hover:text-accent"
              >
                Forgot password?
              </Link>
            ) : undefined
          }
        />

        {withConfirmPassword ? (
          <Field
            label="Confirm password"
            type="password"
            value={confirmPassword}
            autoComplete="new-password"
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="bg-bg-elevated"
          />
        ) : null}

        {(mismatchError ?? errorMessage) ? (
          <FormError className="mt-3">{mismatchError ?? errorMessage}</FormError>
        ) : null}

        <Button type="submit" disabled={pending} className="mt-4 w-full">
          {pending ? 'Please wait…' : submitLabel}
        </Button>
      </form>

      <p className="mt-4 text-center text-text-muted">{footer}</p>
    </>
  );
}
