import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import { settingsPath } from '@/common/utils/settings-path';

const INSTALLATION_ID_PARAM = 'installation_id';

export function GithubSetupScreen() {
  const navigate = useNavigate();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const installationId = params.get(INSTALLATION_ID_PARAM);
    const destination = installationId
      ? `${settingsPath('integrations')}?${INSTALLATION_ID_PARAM}=${encodeURIComponent(installationId)}`
      : settingsPath('integrations');

    navigate(destination, { replace: true });
  }, [navigate]);

  return null;
}
