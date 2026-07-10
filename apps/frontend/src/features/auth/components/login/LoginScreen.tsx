import { Link, useNavigate } from 'react-router-dom';

import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';

import { useLogin } from '../../hooks/use-auth';
import { AuthForm } from '../AuthForm';
import { AuthOAuthSection } from '../AuthOAuthSection';

export function LoginScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const { mutate, isPending, error } = useLogin();

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold text-text-primary">{t('auth.login.title')}</h1>
          <p className="mt-1 text-text-muted">{t('auth.login.subtitle')}</p>
        </div>

        <AuthOAuthSection>
          <AuthForm
            submitLabel={t('auth.login.submit')}
            pending={isPending}
            errorMessage={errorMessage(error)}
            onSubmit={(credentials) =>
              mutate(credentials, {
                onSuccess: () => navigate('/workspace', { replace: true }),
              })
            }
            passwordAutoComplete="current-password"
            forgotPasswordHref="/forgot-password"
            footer={
              <>
                {t('auth.login.noAccount')}{' '}
                <Link to="/register" className="text-accent hover:underline">
                  {t('auth.login.createOne')}
                </Link>
              </>
            }
          />
        </AuthOAuthSection>
      </div>
    </div>
  );
}
