import { Link, useNavigate } from 'react-router-dom';

import { toErrorMessage } from '@/common/utils/error';

import { useRegister } from '../../hooks/use-auth';
import { AuthForm } from '../AuthForm';

export function RegisterScreen() {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useRegister();

  return (
    <AuthForm
      title="Create your workspace"
      subtitle="Start organizing your notes"
      submitLabel="Create account"
      pending={isPending}
      errorMessage={toErrorMessage(error)}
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
  );
}
