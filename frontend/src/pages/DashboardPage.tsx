import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboard } from '../api/dashboard';
import { useTransactions } from '../api/transactions';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../lib/api';
import { currentMonth, formatDate, formatMoney, formatPercent, formatSignedMoney, isValidMonth, monthLabel } from '../lib/format';
import { chartColors, useTheme } from '../lib/theme';
import type { Dashboard } from '../lib/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { TransactionAvatar } from '../components/TransactionAvatar';
import { MonthPicker } from '../components/MonthPicker';
import { useQuickAdd } from '../components/QuickAdd';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { AlertIcon, ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, HomeIcon, PlusIcon, WalletIcon } from '../components/Icons';
import { PageHeader, SectionTitle } from '../components/PageHeader';

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const quickAdd = useQuickAdd();
  const paramMonth = searchParams.get('month');
  const month = isValidMonth(paramMonth) ? paramMonth : currentMonth();
  const { data, isLoading, isError, error, refetch, isFetching } = useDashboard(month);
  const firstName = user?.name.split(' ')[0];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={HomeIcon}
        title={<>Olá{firstName ? `, ${firstName}` : ''} 👋</>}
        subtitle="Este é o resumo das suas finanças no mês."
        actions={<MonthPicker value={month} onChange={(value) => setSearchParams({ month: value })} />}
      />

      <div className="grid grid-cols-2 gap-3 sm:flex">
        <button type="button" className="btn-secondary" onClick={() => quickAdd.create('EXPENSE')}>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-red-700">
            <PlusIcon width={14} height={14} />
          </span>
          Nova despesa
        </button>
        <button type="button" className="btn-secondary" onClick={() => quickAdd.create('INCOME')}>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <PlusIcon width={14} height={14} />
          </span>
          Nova receita
        </button>
      </div>

      {isLoading && <LoadingState label="Carregando resumo do mês..." />}
      {isError && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
      {data && (
        <div className={`space-y-6 transition-opacity ${isFetching ? 'opacity-70' : ''}`}>
          {data.uncategorizedCount > 0 && (
            <Link
              to={`/transactions?month=${month}&uncategorized=true`}
              className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition hover:bg-amber-100"
            >
              <AlertIcon className="shrink-0 text-amber-500" />
              <span className="flex-1">
                <strong>{data.uncategorizedCount}</strong>{' '}
                {data.uncategorizedCount === 1 ? 'transação sem categoria' : 'transações sem categoria'} neste mês.
              </span>
              <span className="font-semibold">Categorizar →</span>
            </Link>
          )}
          <SummaryCards data={data} />
          <div className="grid gap-6 lg:grid-cols-5">
            <CategoryChart data={data} />
            <DailyChart data={data} />
          </div>
          <RecentTransactions month={month} />
        </div>
      )}
    </div>
  );
}

function SummaryCards({ data }: { data: Dashboard }) {
  const variation = data.previousMonth.variationPercentage;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="relative overflow-hidden rounded-2xl sm:col-span-2 lg:col-span-1 bg-gradient-to-br from-brand-500 via-indigo-600 to-violet-700 p-5 text-white shadow-lg shadow-brand-600/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <p className="text-sm font-medium text-white/80">Saldo do mês</p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <WalletIcon width={18} height={18} />
          </span>
        </div>
        <p className="relative mt-3 whitespace-nowrap text-3xl font-bold tracking-tight tabular-nums">{formatMoney(data.balance)}</p>
        <p className="relative mt-1 text-xs text-white/70">
          {data.balance < 0 ? 'Você gastou mais do que recebeu' : 'Receitas menos despesas'}
        </p>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">Receitas</p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ArrowUpIcon width={18} height={18} />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-slate-900">{formatMoney(data.totalIncome)}</p>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">Despesas</p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ArrowDownIcon width={18} height={18} />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-slate-900">{formatMoney(data.totalExpense)}</p>
        <p className="mt-1 text-xs text-slate-500">
          {variation === null ? (
            <>Sem despesas em {monthLabel(data.previousMonth.month)}</>
          ) : (
            <>
              <span
                className={`mr-1 inline-flex rounded-md px-1.5 py-0.5 font-semibold ${
                  variation > 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {variation > 0 ? '▲' : variation < 0 ? '▼' : '='} {formatPercent(Math.abs(variation))}
              </span>
              vs. {monthLabel(data.previousMonth.month)}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function tooltipStyle(theme: ReturnType<typeof chartColors>) {
  return {
    contentStyle: {
      borderRadius: 12,
      fontSize: 13,
      background: theme.tooltipBg,
      border: `1px solid ${theme.tooltipBorder}`,
      color: theme.tooltipText,
      boxShadow: '0 8px 24px -8px rgb(0 0 0 / 0.25)',
    },
    itemStyle: { color: theme.tooltipText },
    labelStyle: { color: theme.tooltipText, fontWeight: 600 },
  };
}

function CategoryChart({ data }: { data: Dashboard }) {
  const colors = chartColors(useTheme().theme);
  const items = data.expensesByCategory;
  return (
    <section className="card flex min-w-0 flex-col p-5 lg:col-span-3">
      <SectionTitle title="Despesas por categoria" subtitle="Para onde foi o seu dinheiro" />
      {items.length === 0 ? (
        <EmptyState title="Nenhuma despesa no mês" />
      ) : (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-6 sm:flex-row xl:gap-10">
          <div className="relative h-48 w-48 shrink-0 lg:h-40 lg:w-40 xl:h-52 xl:w-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius="64%"
                  outerRadius="90%"
                  paddingAngle={2}
                  cornerRadius={4}
                  stroke={colors.surface}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {items.map((item) => (
                    <Cell key={item.categoryId ?? 'none'} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [formatMoney(Number(value)), String(name)]} {...tooltipStyle(colors)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-slate-500">Total</span>
              <span className="text-sm font-bold tabular-nums text-slate-900 xl:text-lg">{formatMoney(data.totalExpense)}</span>
            </div>
          </div>
          <ul className="max-h-60 w-full min-w-0 max-w-sm flex-1 space-y-2.5 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.categoryId ?? 'none'} className="flex items-center gap-2.5 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="min-w-0 flex-1 truncate text-slate-700" title={item.name}>{item.name}</span>
                <span className="w-11 text-right text-xs tabular-nums text-slate-500 lg:hidden xl:inline">{formatPercent(item.percentage)}</span>
                <span className="whitespace-nowrap text-right font-semibold tabular-nums text-slate-800">{formatMoney(item.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const compactMoney = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

function DailyChart({ data }: { data: Dashboard }) {
  const colors = chartColors(useTheme().theme);
  const hasExpenses = data.expensesByDay.some((d) => d.amount > 0);
  return (
    <section className="card flex min-w-0 flex-col p-5 lg:col-span-2">
      <SectionTitle title="Despesas por dia" subtitle="Quanto você gastou em cada dia do mês" />
      {!hasExpenses ? (
        <EmptyState title="Nenhuma despesa no mês" />
      ) : (
        <div className="mt-4 h-60 min-h-[15rem] flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.expensesByDay} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: colors.tick }} interval="preserveStartEnd" minTickGap={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: colors.tick }}
                tickFormatter={(value: number) => compactMoney.format(value)}
              />
              <Tooltip
                cursor={{ fill: colors.cursor }}
                formatter={(value) => [formatMoney(Number(value)), 'Despesas']}
                labelFormatter={(day) => `Dia ${day}`}
                {...tooltipStyle(colors)}
              />
              <Bar dataKey="amount" fill={colors.bar} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function RecentTransactions({ month }: { month: string }) {
  const quickAdd = useQuickAdd();
  const { data, isLoading } = useTransactions({ month, page: 0, size: 6 });

  return (
    <section className="card overflow-hidden">
      <div className="section-head">
        <SectionTitle title="Últimos lançamentos" subtitle="Os mais recentes do mês" />
        <Link to={`/transactions?month=${month}`} className="flex items-center text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline">
          Ver todos
          <ChevronRightIcon width={16} height={16} />
        </Link>
      </div>
      {isLoading && <LoadingState className="py-10" />}
      {data && data.content.length === 0 && (
        <EmptyState
          title="Nenhum lançamento neste mês"
          action={
            <button type="button" className="btn-primary" onClick={() => quickAdd.create()}>
              <PlusIcon width={18} height={18} />
              Novo lançamento
            </button>
          }
        />
      )}
      {data && data.content.length > 0 && (
        <div className="scroll-area hidden md:block">
          <table className="w-full text-sm">
            <thead className="table-head">
              <tr>
                <th className="px-5 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Descrição</th>
                <th className="px-4 py-3 font-medium">Categoria</th>
                <th className="px-5 py-3 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.content.map((transaction) => (
                <tr key={transaction.id} className="row">
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(transaction.date)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <TransactionAvatar transaction={transaction} />
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800">{transaction.description}</p>
                        <p className="text-xs text-slate-400">{transaction.source === 'IMPORT' ? 'Importada' : 'Manual'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <CategoryBadge name={transaction.category?.name} color={transaction.category?.color} />
                  </td>
                  <td className={`whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums ${transaction.type === 'EXPENSE' ? 'text-red-700' : 'text-emerald-700'}`}>
                    {formatSignedMoney(transaction.amount, transaction.type)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.content.length > 0 && (
        <ul className="scroll-area divide-y divide-slate-200 md:hidden">
          {data.content.map((transaction) => (
            <li key={transaction.id} className="row flex items-center gap-3 px-5 py-3">
              <TransactionAvatar transaction={transaction} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{transaction.description}</p>
                <p className="truncate text-xs text-slate-500">
                  {formatDate(transaction.date)} · {transaction.category?.name ?? 'Sem categoria'}
                </p>
              </div>
              <p className={`whitespace-nowrap text-sm font-semibold tabular-nums ${transaction.type === 'EXPENSE' ? 'text-red-700' : 'text-emerald-700'}`}>
                {formatSignedMoney(transaction.amount, transaction.type)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
