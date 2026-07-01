import { Link, useNavigate } from 'react-router-dom';

import { toErrorMessage } from '@/common/utils/error';

import { AuthOAuthSection } from '../AuthOAuthSection';
import { useLogin } from '../../hooks/use-auth';
import { AuthForm } from '../AuthForm';

export function LoginScreen() {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useLogin();

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold text-text-primary">Welcome back</h1>
          <p className="mt-1 text-text-muted">Sign in to your workspace</p>
        </div>

        <AuthOAuthSection>
          <AuthForm
            submitLabel="Sign in"
            pending={isPending}
            errorMessage={toErrorMessage(error)}
            onSubmit={(credentials) =>
              mutate(credentials, {
                onSuccess: () => navigate('/workspace', { replace: true }),
              })
            }
            passwordAutoComplete="current-password"
            forgotPasswordHref="/forgot-password"
            footer={
              <>
                No account?{' '}
                <Link to="/register" className="text-accent hover:underline">
                  Create one
                </Link>
              </>
            }
          />
        </AuthOAuthSection>
      </div>
    </div>
  );
}
