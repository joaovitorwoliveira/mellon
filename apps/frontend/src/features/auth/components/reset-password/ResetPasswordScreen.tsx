import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button, Field, FormError } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';

import { resetPassword } from '../../api/auth.api';

export function ResetPasswordScreen() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const token = new URLSearchParams(window.location.search).get('token') ?? '';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) {
      setError('Reset link is invalid.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      await resetPassword({ token, newPassword: password });
      navigate('/login', { replace: true });
      toast.success('Password updated. You can sign in now.');
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold">Choose a new password</h1>
        </div>
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-(--shadow-md)"
        >
          <Field
            label="New password"
            type="password"
            value={password}
            autoComplete="new-password"
            onChange={(e) => setPassword(e.target.value)}
            className="bg-bg-elevated"
          />
          {error ? <FormError className="mt-3">{error}</FormError> : null}
          <Button type="submit" disabled={pending || !token} className="mt-4 w-full">
            {pending ? 'Saving…' : 'Update password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
