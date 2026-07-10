import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import { toast } from '@/common/store/toast.store';
import { setAuthToken } from '@/common/utils/auth-token';

import { getMe } from '../../api/auth.api';
import { useAuth } from '../../store/auth.store';

function readTokenFromHash(): string | null {
  const hash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const params = new URLSearchParams(hash);
  return params.get('token');
}

export function AuthCallbackScreen() {
  const navigate = useNavigate();
  const setSession = useAuth((s) => s.setSession);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const params = new URLSearchParams(window.location.search);
    if (params.get('error')) {
      toast.error('GitHub sign-in failed. Try again or use email.');
      navigate('/login', { replace: true });
      return;
    }

    const token = readTokenFromHash();
    if (!token) {
      toast.error('Missing sign-in token.');
      navigate('/login', { replace: true });
      return;
    }

    setAuthToken(token);
    window.history.replaceState(null, '', window.location.pathname);

    void getMe()
      .then((user) => {
        setSession({ accessToken: token, user });
        navigate('/workspace', { replace: true });
      })
      .catch(() => {
        toast.error('Could not load your account after sign-in.');
        navigate('/login', { replace: true });
      });
  }, [navigate, setSession]);

  return (
    <div className="flex h-screen items-center justify-center bg-bg-base text-text-muted">
      Signing you in…
    </div>
  );
}
