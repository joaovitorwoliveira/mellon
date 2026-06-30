import { Link, useNavigate } from 'react-router-dom';

import { toErrorMessage } from '@/common/utils/error';

import { useLogin } from '../../hooks/use-auth';
import { AuthForm } from '../AuthForm';

export function LoginScreen() {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useLogin();

  return (
    <AuthForm
      title="Welcome back"
      subtitle="Sign in to your workspace"
      submitLabel="Sign in"
      pending={isPending}
      errorMessage={toErrorMessage(error)}
      onSubmit={(credentials) =>
        mutate(credentials, {
          onSuccess: () => navigate('/workspace', { replace: true }),
        })
      }
      footer={
        <>
          No account?{' '}
          <Link to="/register" className="text-accent hover:underline">
            Create one
          </Link>
        </>
      }
    />
  );
}
