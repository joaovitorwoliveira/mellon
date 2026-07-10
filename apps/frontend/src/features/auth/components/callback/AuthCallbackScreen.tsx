import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import { useTranslation } from '@/common/i18n';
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setSession = useAuth((s) => s.setSession);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const params = new URLSearchParams(window.location.search);
    if (params.get('error')) {
      toast.error(t('auth.login.oauthFailed'));
      navigate('/login', { replace: true });
      return;
    }

    const token = readTokenFromHash();
    if (!token) {
      toast.error(t('auth.callback.missingToken'));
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
        toast.error(t('auth.callback.loadAccountFailed'));
        navigate('/login', { replace: true });
      });
  }, [navigate, setSession, t]);

  return (
    <div className="flex h-screen items-center justify-center bg-bg-base text-text-muted">
      {t('auth.callback.signingIn')}
    </div>
  );
}
