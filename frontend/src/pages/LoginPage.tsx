import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useLogin } from '../api/auth';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../lib/api';
import { Spinner } from '../components/States';
import { AuthLayout } from './AuthLayout';

const schema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.').email('E-mail inválido.'),
  password: z.string().min(1, 'Informe a senha.'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const state = location.state as { from?: string; notice?: string } | null;
  const from = state?.from ?? '/';

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (response) => {
        signIn(response);
        navigate(from, { replace: true });
      },
    }),
  );

  return (
    <AuthLayout title="Entrar" subtitle="Acesse seu controle financeiro">
      {searchParams.get('expired') && !login.isError && (
        <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Sua sessão expirou. Entre novamente.
        </p>
      )}
      {state?.notice && !login.isError && (
        <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.notice}</p>
      )}
      {login.isError && (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage(login.error)}</p>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">
            E-mail
          </label>
          <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="password">
            Senha
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input"
            {...register('password')}
          />
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </div>
        <button type="submit" className="btn-primary w-full" disabled={login.isPending}>
          {login.isPending && <Spinner className="h-4 w-4" />}
          Entrar
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Ainda não tem acesso?{' '}
        <Link to="/register" className="font-medium text-brand-600 dark:text-brand-400 hover:underline">
          Solicitar acesso
        </Link>
      </p>
    </AuthLayout>
  );
}
