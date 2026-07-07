import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { useVerifyEmail } from '../../hooks/use-auth';
import { selectIsAuthenticated, useAuth } from '../../store/auth.store';

export function VerifyEmailScreen() {
  const verify = useVerifyEmail();
  const isAuthenticated = useAuth(selectIsAuthenticated);
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const { mutate } = verify;
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current || !token) return;
    firedRef.current = true;
    mutate({ token });
  }, [mutate, token]);

  const status = !token || verify.isError ? 'error' : verify.isSuccess ? 'success' : 'loading';
  const continueTo = isAuthenticated ? '/workspace' : '/login';
  const continueLabel = isAuthenticated ? 'Continue to your workspace' : 'Sign in';

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 bg-bg-base px-4 text-center">
      {status === 'loading' && <p className="text-text-muted">Confirming your email…</p>}
      {status === 'success' && (
        <>
          <p className="text-text-primary">Email confirmed. Welcome to Mellon!</p>
          <Link
            to={continueTo}
            className="inline-flex h-9 items-center justify-center rounded-[8px] bg-accent px-4 text-[13px] font-medium text-white"
          >
            {continueLabel}
          </Link>
        </>
      )}
      {status === 'error' && (
        <>
          <p className="text-text-secondary">This verification link is invalid or expired.</p>
          <p className="max-w-[360px] text-[12px] text-text-muted">
            Sign in and use the resend button to get a fresh link.
          </p>
          <Link
            to={continueTo}
            className="inline-flex h-9 items-center justify-center rounded-[8px] border border-border-default px-4 text-[13px] text-text-primary"
          >
            {continueLabel}
          </Link>
        </>
      )}
    </div>
  );
}
