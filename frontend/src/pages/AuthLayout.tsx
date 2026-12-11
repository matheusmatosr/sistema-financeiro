import type { ReactNode } from 'react';
import { ThemeToggle } from '../components/ThemeToggle';
import { LogoIcon } from '../components/Icons';

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen">
      <ThemeToggle className="absolute right-4 top-4 z-10" />

      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-brand-500 via-indigo-600 to-violet-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <LogoIcon width={40} height={40} />
          <span className="text-xl font-bold tracking-tight">Conta Certa</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">Suas finanças, claras e organizadas.</h2>
          <p className="mt-4 text-lg text-white/80">
            Lance gastos, importe extratos OFX e acompanhe para onde vai o seu dinheiro todo mês.
          </p>
        </div>
        <p className="relative text-sm text-white/60">Controle financeiro pessoal</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm animate-pop-in">
          <div className="mb-8 flex flex-col items-center gap-4 text-center lg:items-start lg:text-left">
            <LogoIcon width={44} height={44} className="lg:hidden" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
