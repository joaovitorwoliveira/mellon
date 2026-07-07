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
  withName?: boolean;
};

const PASSWORD_MISMATCH_MESSAGE = 'Passwords do not match';
const MIN_PASSWORD_LENGTH = 8;
const PASSWORD_TOO_SHORT_MESSAGE = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
const PASSWORD_HINT = `At least ${MIN_PASSWORD_LENGTH} characters`;

export function AuthForm({
  submitLabel,
  pending,
  errorMessage,
  onSubmit,
  footer,
  passwordAutoComplete = 'current-password',
  forgotPasswordHref,
  withConfirmPassword = false,
  withName = false,
}: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (withConfirmPassword && password.length < MIN_PASSWORD_LENGTH) {
      setValidationError(PASSWORD_TOO_SHORT_MESSAGE);
      return;
    }

    if (withConfirmPassword && password !== confirmPassword) {
      setValidationError(PASSWORD_MISMATCH_MESSAGE);
      return;
    }

    setValidationError(null);
    onSubmit({ email, password, ...(withName && name.trim() ? { name: name.trim() } : {}) });
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-(--shadow-md)"
      >
        {withName ? (
          <Field
            label="Name (optional)"
            type="text"
            value={name}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            className="mb-3 bg-bg-elevated"
          />
        ) : null}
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

        {withConfirmPassword ? (
          <>
            <p className="mt-1.5 text-[11px] text-text-muted">{PASSWORD_HINT}</p>
            <div className="mt-3">
              <Field
                label="Confirm password"
                type="password"
                value={confirmPassword}
                autoComplete="new-password"
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-bg-elevated"
              />
            </div>
          </>
        ) : null}

        {(validationError ?? errorMessage) ? (
          <FormError className="mt-3">{validationError ?? errorMessage}</FormError>
        ) : null}

        <Button type="submit" disabled={pending} className="mt-4 w-full">
          {pending ? 'Please wait…' : submitLabel}
        </Button>
      </form>

      <p className="mt-4 text-center text-text-muted">{footer}</p>
    </>
  );
}
