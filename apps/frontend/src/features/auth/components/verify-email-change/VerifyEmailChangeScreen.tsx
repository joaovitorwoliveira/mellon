import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { useConfirmEmailChange } from '../../hooks/use-auth';

export function VerifyEmailChangeScreen() {
  const confirm = useConfirmEmailChange();
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const { mutate } = confirm;
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current || !token) return;
    firedRef.current = true;
    mutate({ token });
  }, [mutate, token]);

  const status = !token || confirm.isError ? 'error' : confirm.isSuccess ? 'success' : 'loading';

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 bg-bg-base px-4 text-center">
      {status === 'loading' && <p className="text-text-muted">Confirming your new email…</p>}
      {status === 'success' && (
        <>
          <p className="text-text-primary">Email updated successfully.</p>
          <Link
            to="/workspace"
            className="inline-flex h-9 items-center justify-center rounded-[8px] bg-accent px-4 text-[13px] font-medium text-white"
          >
            Back to workspace
          </Link>
        </>
      )}
      {status === 'error' && (
        <>
          <p className="text-text-secondary">This verification link is invalid or expired.</p>
          <Link
            to="/workspace"
            className="inline-flex h-9 items-center justify-center rounded-[8px] border border-border-default px-4 text-[13px] text-text-primary"
          >
            Back to workspace
          </Link>
        </>
      )}
    </div>
  );
}
