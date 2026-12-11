import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useRegister } from '../api/auth';
import { errorMessage } from '../lib/api';
import { ClockIcon } from '../components/Icons';
import { Spinner } from '../components/States';
import { AuthLayout } from './AuthLayout';

const schema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome.').max(120, 'Nome muito longo.'),
    email: z.string().trim().min(1, 'Informe o e-mail.').email('E-mail inválido.'),
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.').max(72, 'Senha muito longa.'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'As senhas não conferem.',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(({ name, email, password }) =>
    registerUser.mutate(
      { name, email, password },
      {
        onSuccess: (response) => {
          // Primeiro usuário do sistema já sai aprovado como administrador
          if (response.status === 'APPROVED') {
            navigate('/login', { replace: true, state: { notice: response.message } });
          }
        },
      },
    ),
  );

  if (registerUser.data?.status === 'PENDING') {
    return (
      <AuthLayout title="Solicitação enviada" subtitle="Agora é só aguardar a aprovação">
        <div className="card flex flex-col items-center gap-4 p-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ClockIcon width={28} height={28} />
          </span>
          <p className="text-sm leading-relaxed text-slate-600">{registerUser.data.message}</p>
          <Link to="/login" className="btn-primary w-full">
            Voltar para o login
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Solicitar acesso" subtitle="Preencha seus dados. O administrador vai analisar sua solicitação.">
      {registerUser.isError && (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage(registerUser.error)}</p>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="name">
            Nome
          </label>
          <input id="name" autoComplete="name" className="input" {...register('name')} />
          {errors.name && <p className="field-error">{errors.name.message}</p>}
        </div>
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
            autoComplete="new-password"
            className="input"
            {...register('password')}
          />
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="confirmPassword">
            Confirmar senha
          </label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="input"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && <p className="field-error">{errors.confirmPassword.message}</p>}
        </div>
        <button type="submit" className="btn-primary w-full" disabled={registerUser.isPending}>
          {registerUser.isPending && <Spinner className="h-4 w-4" />}
          Solicitar acesso
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Já tem conta?{' '}
        <Link to="/login" className="font-medium text-brand-600 dark:text-brand-400 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  );
}
