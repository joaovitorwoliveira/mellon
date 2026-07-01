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
};

export function AuthForm({
  submitLabel,
  pending,
  errorMessage,
  onSubmit,
  footer,
  passwordAutoComplete = 'current-password',
  forgotPasswordHref,
}: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
          className="bg-bg-elevated"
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

        {errorMessage ? <FormError className="mt-3">{errorMessage}</FormError> : null}

        <Button type="submit" disabled={pending} className="mt-4 w-full">
          {pending ? 'Please wait…' : submitLabel}
        </Button>
      </form>

      <p className="mt-4 text-center text-text-muted">{footer}</p>
    </>
  );
}
