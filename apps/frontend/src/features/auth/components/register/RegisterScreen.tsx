import { Link, useNavigate } from 'react-router-dom';

import { toErrorMessage } from '@/common/utils/error';

import { useRegister } from '../../hooks/use-auth';
import { AuthForm } from '../AuthForm';
import { AuthOAuthSection } from '../AuthOAuthSection';

export function RegisterScreen() {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useRegister();

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 text-center">
          <h1 className="text-[18px] font-semibold text-text-primary">Create your account</h1>
          <p className="mt-1 text-text-muted">Start organizing your notes</p>
        </div>

        <AuthOAuthSection>
          <AuthForm
            submitLabel="Create account"
            pending={isPending}
            errorMessage={toErrorMessage(error)}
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
                Already have an account?{' '}
                <Link to="/login" className="text-accent hover:underline">
                  Sign in
                </Link>
              </>
            }
          />
        </AuthOAuthSection>
      </div>
    </div>
  );
}
