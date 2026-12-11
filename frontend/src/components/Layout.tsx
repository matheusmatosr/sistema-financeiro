import { NavLink, Outlet } from 'react-router-dom';
import type { ComponentType, SVGProps } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../lib/theme';
import { useAdminSummary } from '../api/admin';
import { HomeIcon, ListIcon, LogoIcon, LogoutIcon, MoonIcon, PlusIcon, RuleIcon, ShieldIcon, SunIcon, TagIcon, UploadIcon } from './Icons';
import { QuickAddProvider, useQuickAdd } from './QuickAdd';
import { ThemeToggle } from './ThemeToggle';

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', short: 'Início', icon: HomeIcon },
  { to: '/transactions', label: 'Transações', short: 'Transações', icon: ListIcon },
  { to: '/import', label: 'Importar extrato', short: 'Importar', icon: UploadIcon },
  { to: '/categories', label: 'Categorias', short: 'Categorias', icon: TagIcon },
  { to: '/rules', label: 'Regras', short: 'Regras', icon: RuleIcon },
];

const ADMIN_ITEM: NavItem = { to: '/admin', label: 'Administração', short: 'Admin', icon: ShieldIcon };

export function Layout() {
  return (
    <QuickAddProvider>
      <Shell />
    </QuickAddProvider>
  );
}

function Shell() {
  const { user, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const quickAdd = useQuickAdd();
  const isAdmin = user?.role === 'ADMIN';
  const pending = useAdminSummary(isAdmin).data?.pending ?? 0;
  const nav = isAdmin ? [...NAV, ADMIN_ITEM] : NAV;
  const initials = (user?.name ?? '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-surface md:flex">
        <div className="flex items-center gap-2.5 px-5 py-6">
          <LogoIcon />
          <span className="text-lg font-bold tracking-tight text-slate-900">Conta Certa</span>
        </div>

        <div className="px-3 pb-4">
          <button type="button" className="btn-primary w-full" onClick={() => quickAdd.create()}>
            <PlusIcon width={18} height={18} />
            Novo lançamento
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 before:absolute before:-left-3 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-brand-500'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`
              }
            >
              <Icon width={19} height={19} />
              <span className="flex-1">{label}</span>
              {to === '/admin' && pending > 0 && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold leading-none text-white" title="Solicitações pendentes">
                  {pending}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="m-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-violet-600 text-sm font-semibold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondary px-2 py-2 text-xs" onClick={toggle}>
              {theme === 'dark' ? <SunIcon width={16} height={16} /> : <MoonIcon width={16} height={16} />}
              {theme === 'dark' ? 'Claro' : 'Escuro'}
            </button>
            <button type="button" className="btn-secondary px-2 py-2 text-xs" onClick={signOut}>
              <LogoutIcon width={16} height={16} />
              Sair
            </button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-surface/80 px-4 py-3 backdrop-blur-lg md:hidden">
        <div className="flex items-center gap-2">
          <LogoIcon width={28} height={28} />
          <span className="font-bold tracking-tight text-slate-900">Conta Certa</span>
        </div>
        <div className="flex items-center">
          <ThemeToggle />
          <button type="button" className="btn-ghost" onClick={signOut} aria-label="Sair" title="Sair">
            <LogoutIcon />
          </button>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-10 md:pt-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>

      <button
        type="button"
        onClick={() => quickAdd.create()}
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-600/40 transition active:scale-95 md:hidden"
        aria-label="Novo lançamento"
      >
        <PlusIcon width={26} height={26} />
      </button>

      <nav
        style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}
        className="fixed inset-x-0 bottom-0 z-40 grid border-t border-slate-200 bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
        {nav.map(({ to, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
                isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500'
              }`
            }
          >
            <span className="relative">
              <Icon width={22} height={22} />
              {to === '/admin' && pending > 0 && (
                <span className="absolute -right-2 -top-1 min-w-[1rem] rounded-full bg-amber-500 px-1 text-center text-[10px] font-bold leading-4 text-white">
                  {pending}
                </span>
              )}
            </span>
            {short}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
