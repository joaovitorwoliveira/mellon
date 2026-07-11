import { Link, useNavigate } from 'react-router-dom';

import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';

import { useRegister } from '../../hooks/use-auth';
import { AuthForm } from '../AuthForm';
import { AuthOAuthSection } from '../AuthOAuthSection';

export function RegisterScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const { mutate, isPending, error } = useRegister();

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold text-text-primary">
            {t('auth.register.title')}
          </h1>
          <p className="mt-1 text-text-muted">{t('auth.register.subtitle')}</p>
        </div>

        <AuthOAuthSection>
          <AuthForm
            submitLabel={t('auth.register.submit')}
            pending={isPending}
            errorMessage={errorMessage(error)}
            passwordAutoComplete="new-password"
            withConfirmPassword
            withName
            onSubmit={(credentials) =>
              mutate(credentials, {
                onSuccess: () => navigate('/workspace', { replace: true }),
              })
            }
            footer={
              <>
                {t('auth.register.hasAccount')}{' '}
                <Link to="/login" className="text-accent hover:underline">
                  {t('auth.register.signIn')}
                </Link>
              </>
            }
          />
        </AuthOAuthSection>
      </div>
    </div>
  );
}
