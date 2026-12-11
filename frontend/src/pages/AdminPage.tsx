import { useState, type ComponentType, type SVGProps } from 'react';
import { useAdminAction, useAdminSummary, useAdminUsers, type AdminAction } from '../api/admin';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { BanIcon, CheckIcon, ClockIcon, CloseIcon, ShieldIcon, UsersIcon } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState, Spinner } from '../components/States';
import { useToast } from '../components/Toast';
import { errorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { AdminSummary, AdminUser, UserStatus } from '../lib/types';

interface StatusInfo {
  label: string;
  badge: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const STATUS: Record<UserStatus, StatusInfo> = {
  PENDING: { label: 'Pendente', badge: 'bg-amber-50 text-amber-800 border-amber-200', icon: ClockIcon },
  APPROVED: { label: 'Liberado', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckIcon },
  REJECTED: { label: 'Recusado', badge: 'bg-red-50 text-red-700 border-red-200', icon: CloseIcon },
  REVOKED: { label: 'Acesso removido', badge: 'bg-slate-100 text-slate-600 border-slate-200', icon: BanIcon },
};

const FILTERS: { value: UserStatus | undefined; label: string; count?: keyof AdminSummary }[] = [
  { value: 'PENDING', label: 'Pendentes', count: 'pending' },
  { value: 'APPROVED', label: 'Liberados', count: 'approved' },
  { value: 'REJECTED', label: 'Recusados', count: 'rejected' },
  { value: 'REVOKED', label: 'Removidos', count: 'revoked' },
  { value: undefined, label: 'Todos' },
];

const CONFIRM: Record<'reject' | 'revoke', { title: string; label: string; message: (name: string) => string }> = {
  reject: {
    title: 'Recusar solicitação',
    label: 'Recusar',
    message: (name) => `Recusar a solicitação de "${name}"? A pessoa não conseguirá entrar no sistema.`,
  },
  revoke: {
    title: 'Remover acesso',
    label: 'Remover acesso',
    message: (name) =>
      `Remover o acesso de "${name}"? A pessoa será desconectada na hora. Os dados dela são mantidos e você pode liberar de novo depois.`,
  },
};

const SUCCESS: Record<AdminAction, string> = {
  approve: 'Acesso liberado.',
  reject: 'Solicitação recusada.',
  revoke: 'Acesso removido.',
};

export function AdminPage() {
  const toast = useToast();
  const [filter, setFilter] = useState<UserStatus | undefined>('PENDING');
  const [confirming, setConfirming] = useState<{ user: AdminUser; action: 'reject' | 'revoke' } | null>(null);
  const summary = useAdminSummary().data;
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminUsers(filter);
  const action = useAdminAction();

  const run = (user: AdminUser, kind: AdminAction) => {
    action.mutate(
      { id: user.id, action: kind },
      {
        onSuccess: () => {
          toast.success(SUCCESS[kind]);
          setConfirming(null);
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };

  const busyId = action.isPending ? action.variables?.id : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ShieldIcon}
        title="Administração"
        subtitle="Aprove solicitações de acesso e gerencie quem pode usar o sistema."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pendentes" value={summary?.pending} tone="text-amber-600" icon={ClockIcon} />
        <StatTile label="Liberados" value={summary?.approved} tone="text-emerald-600" icon={UsersIcon} />
        <StatTile label="Recusados" value={summary?.rejected} tone="text-red-600" icon={CloseIcon} />
        <StatTile label="Removidos" value={summary?.revoked} tone="text-slate-500" icon={BanIcon} />
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-surface p-1 shadow-card dark:shadow-card-dark">
        {FILTERS.map((item) => {
          const active = item.value === filter;
          const count = item.count && summary ? summary[item.count] : undefined;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${
                active ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              {item.label}
              {count !== undefined && count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className={`card overflow-hidden transition-opacity ${isFetching && !isLoading ? 'opacity-70' : ''}`}>
        {isLoading && <LoadingState label="Carregando usuários..." />}
        {isError && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
        {data && data.length === 0 && (
          <EmptyState
            title={filter === 'PENDING' ? 'Nenhuma solicitação pendente' : 'Nenhum usuário encontrado'}
            description={filter === 'PENDING' ? 'Novas solicitações de acesso aparecem aqui.' : undefined}
          />
        )}
        {data && data.length > 0 && (
          <>
            <div className="scroll-area hidden md:block">
              <table className="w-full text-sm">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3">Usuário</th>
                    <th className="whitespace-nowrap px-4 py-3">Solicitado em</th>
                    <th className="whitespace-nowrap px-4 py-3">Liberado em</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.map((user) => (
                    <tr key={user.id} className="row">
                      <td className="max-w-[16rem] px-4 py-3">
                        <UserCell user={user} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(user.requestedAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {user.approvedAt ? formatDateTime(user.approvedAt) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge user={user} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <Actions
                            user={user}
                            busy={busyId === user.id}
                            onRun={run}
                            onConfirm={(kind) => setConfirming({ user, action: kind })}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="scroll-area divide-y divide-slate-200 md:hidden">
              {data.map((user) => (
                <li key={user.id} className="row space-y-3 px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <UserCell user={user} />
                    <StatusBadge user={user} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                    <span>
                      Solicitado em
                      <br />
                      <strong className="font-medium text-slate-700">{formatDateTime(user.requestedAt)}</strong>
                    </span>
                    <span>
                      Liberado em
                      <br />
                      <strong className="font-medium text-slate-700">
                        {user.approvedAt ? formatDateTime(user.approvedAt) : '—'}
                      </strong>
                    </span>
                  </div>
                  {user.role !== 'ADMIN' && (
                    <Actions
                      user={user}
                      busy={busyId === user.id}
                      onRun={run}
                      onConfirm={(kind) => setConfirming({ user, action: kind })}
                    />
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!confirming}
        title={confirming ? CONFIRM[confirming.action].title : ''}
        message={confirming ? CONFIRM[confirming.action].message(confirming.user.name) : ''}
        confirmLabel={confirming ? CONFIRM[confirming.action].label : ''}
        loading={action.isPending}
        onConfirm={() => confirming && run(confirming.user, confirming.action)}
        onClose={() => setConfirming(null)}
      />
    </div>
  );
}

function StatTile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value?: number;
  tone: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}) {
  return (
    <div className="card flex items-center gap-3 px-4 py-3">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 ${tone}`}>
        <Icon width={20} height={20} />
      </span>
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-bold tabular-nums text-slate-900">{value ?? '–'}</p>
      </div>
    </div>
  );
}

function UserCell({ user }: { user: AdminUser }) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-violet-600 text-sm font-semibold text-white">
        {initials}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-800">{user.name}</p>
        <p className="truncate text-xs text-slate-500">{user.email}</p>
      </div>
    </div>
  );
}

function StatusBadge({ user }: { user: AdminUser }) {
  if (user.role === 'ADMIN') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-brand-500/30 bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
        <ShieldIcon width={13} height={13} />
        Administrador
      </span>
    );
  }
  const info = STATUS[user.status];
  const Icon = info.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.badge}`}
      title={user.statusChangedAt ? `Desde ${formatDateTime(user.statusChangedAt)}` : undefined}
    >
      <Icon width={13} height={13} />
      {info.label}
    </span>
  );
}

function Actions({
  user,
  busy,
  onRun,
  onConfirm,
}: {
  user: AdminUser;
  busy: boolean;
  onRun: (user: AdminUser, action: AdminAction) => void;
  onConfirm: (action: 'reject' | 'revoke') => void;
}) {
  if (user.role === 'ADMIN') {
    return <span className="text-xs text-slate-400">—</span>;
  }
  const spinner = busy && <Spinner className="h-4 w-4" />;
  switch (user.status) {
    case 'PENDING':
      return (
        <div className="flex gap-2">
          <button type="button" className="btn-primary px-3 py-2" disabled={busy} onClick={() => onRun(user, 'approve')}>
            {spinner ?? <CheckIcon width={16} height={16} />}
            Aprovar
          </button>
          <button type="button" className="btn-secondary px-3 py-2" disabled={busy} onClick={() => onConfirm('reject')}>
            <CloseIcon width={16} height={16} />
            Recusar
          </button>
        </div>
      );
    case 'APPROVED':
      return (
        <button
          type="button"
          className="btn-secondary px-3 py-2 text-red-700 hover:border-red-300 hover:bg-red-50"
          disabled={busy}
          onClick={() => onConfirm('revoke')}
        >
          <BanIcon width={16} height={16} />
          Remover acesso
        </button>
      );
    default:
      return (
        <button type="button" className="btn-secondary px-3 py-2" disabled={busy} onClick={() => onRun(user, 'approve')}>
          {spinner ?? <CheckIcon width={16} height={16} />}
          Liberar acesso
        </button>
      );
  }
}
