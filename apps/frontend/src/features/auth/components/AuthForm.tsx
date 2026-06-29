import { type FormEvent, type ReactNode, useState } from 'react';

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
          className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-md)]"
        >
          <Field
            label="Email"
            type="email"
            value={email}
            autoComplete="email"
            onChange={setEmail}
          />
          <Field
            label="Password"
            type="password"
            value={password}
            autoComplete="current-password"
            onChange={setPassword}
          />

          {errorMessage ? (
            <p className="mt-3 text-[12px] text-rose-400" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="mt-4 flex h-9 w-full items-center justify-center rounded-[8px] border-none bg-accent font-medium text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Please wait…' : submitLabel}
          </button>
        </form>

        <p className="mt-4 text-center text-text-muted">{footer}</p>
      </div>
    </div>
  );
}

type FieldProps = {
  label: string;
  type: string;
  value: string;
  autoComplete: string;
  onChange: (value: string) => void;
};

function Field({ label, type, value, autoComplete, onChange }: FieldProps) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-[12px] text-text-secondary">{label}</span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        required
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-[8px] border border-border-default bg-bg-elevated px-3 text-text-primary outline-none transition-colors focus:border-accent-border"
      />
    </label>
  );
}
