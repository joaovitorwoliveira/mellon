import { useState, type FormEvent, type ReactNode } from 'react';

import { Button, Field, FormError } from '@/common/components/ui';

import type { Credentials } from '../types/auth.types';

type AuthFormProps = {
  title: string;
  subtitle: string;
  submitLabel: string;
  pending: boolean;
  errorMessage: string | null;
  onSubmit: (credentials: Credentials) => void;
  footer: ReactNode;
};

export function AuthForm({
  title,
  subtitle,
  submitLabel,
  pending,
  errorMessage,
  onSubmit,
  footer,
}: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ email, password });
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold text-text-primary">{title}</h1>
          <p className="mt-1 text-text-muted">{subtitle}</p>
        </div>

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
            autoComplete="current-password"
            onChange={(e) => setPassword(e.target.value)}
            className="bg-bg-elevated"
          />

          {errorMessage ? <FormError className="mt-3">{errorMessage}</FormError> : null}

          <Button type="submit" disabled={pending} className="mt-4 w-full">
            {pending ? 'Please wait…' : submitLabel}
          </Button>
        </form>

        <p className="mt-4 text-center text-text-muted">{footer}</p>
      </div>
    </div>
  );
}
