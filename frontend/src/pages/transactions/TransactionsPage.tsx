import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCategories } from '../../api/categories';
import { useDashboard } from '../../api/dashboard';
import { useDeleteTransaction, useTransactions, type TransactionFilters } from '../../api/transactions';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ListIcon, PencilIcon, PlusIcon, SearchIcon, TrashIcon } from '../../components/Icons';
import { PageHeader } from '../../components/PageHeader';
import { MonthPicker } from '../../components/MonthPicker';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useToast } from '../../components/Toast';
import { errorMessage } from '../../lib/api';
import { currentMonth, formatDate, formatMoney, formatSignedMoney, isValidMonth } from '../../lib/format';
import type { Category, Transaction, TransactionType } from '../../lib/types';
import { CategoryCell } from './CategoryCell';
import { useQuickAdd } from '../../components/QuickAdd';
import { TransactionAvatar } from '../../components/TransactionAvatar';

const PAGE_SIZE = 20;
const UNCATEGORIZED = 'none';

export function TransactionsPage() {
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];
  const remove = useDeleteTransaction();

  const month = isValidMonth(params.get('month')) ? params.get('month')! : currentMonth();
  const uncategorized = params.get('uncategorized') === 'true';
  const categoryId = Number(params.get('categoryId')) || undefined;
  const typeParam = params.get('type');
  const type: TransactionType | undefined = typeParam === 'INCOME' || typeParam === 'EXPENSE' ? typeParam : undefined;
  const search = params.get('search') ?? '';
  const page = Math.max(0, Number(params.get('page')) || 0);

  const [searchInput, setSearchInput] = useState(search);
  const quickAdd = useQuickAdd();
  const [showFilters, setShowFilters] = useState(false);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const updateParams = (changes: Record<string, string | undefined>) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
      if (!('page' in changes)) next.delete('page');
      return next;
    });
  };

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (searchInput.trim() !== search) updateParams({ search: searchInput.trim() || undefined });
    }, 400);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const filters: TransactionFilters = {
    month,
    categoryId: uncategorized ? undefined : categoryId,
    uncategorized,
    type,
    search: search || undefined,
    page,
    size: PAGE_SIZE,
  };
  const { data, isLoading, isError, error, refetch, isFetching } = useTransactions(filters);
  const summary = useDashboard(month).data;

  const categoryFilterValue = uncategorized ? UNCATEGORIZED : categoryId ? String(categoryId) : '';
  const hasFilters = uncategorized || !!categoryId || !!type || !!search;

  const clearFilters = () => {
    setSearchInput('');
    updateParams({ uncategorized: undefined, categoryId: undefined, type: undefined, search: undefined });
  };

  const openCreate = () => quickAdd.create();
  const openEdit = (transaction: Transaction) => quickAdd.edit(transaction);

  const confirmDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success('Lançamento excluído.');
        setDeleting(null);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ListIcon}
        title="Transações"
        subtitle="Adicione, edite ou remova seus lançamentos."
        actions={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <PlusIcon width={18} height={18} />
            Novo lançamento
          </button>
        }
      />

      {summary && (
        <div className="grid grid-cols-3 gap-3">
          <MiniStat label="Receitas" value={formatMoney(summary.totalIncome)} tone="text-emerald-700" />
          <MiniStat label="Despesas" value={formatMoney(summary.totalExpense)} tone="text-red-700" />
          <MiniStat label="Saldo" value={formatMoney(summary.balance)} tone={summary.balance < 0 ? 'text-red-700' : 'text-slate-900'} />
        </div>
      )}

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_1.3fr_auto]">
        <div className="flex items-end justify-between gap-2">
          <div>
            <span className="label">Mês</span>
            <MonthPicker value={month} onChange={(value) => updateParams({ month: value })} />
          </div>
          <button
            type="button"
            className={`btn-secondary sm:hidden ${showFilters || hasFilters ? 'border-brand-500 text-brand-700' : ''}`}
            onClick={() => setShowFilters((value) => !value)}
            aria-expanded={showFilters}
          >
            <SearchIcon width={16} height={16} />
            Filtros
          </button>
        </div>
        <div className={showFilters ? '' : 'hidden sm:block'}>
          <label className="label" htmlFor="filter-category">
            Categoria
          </label>
          <select
            id="filter-category"
            className="input"
            value={categoryFilterValue}
            onChange={(event) => {
              const value = event.target.value;
              updateParams({
                uncategorized: value === UNCATEGORIZED ? 'true' : undefined,
                categoryId: value && value !== UNCATEGORIZED ? value : undefined,
              });
            }}
          >
            <option value="">Todas</option>
            <option value={UNCATEGORIZED}>Sem categoria</option>
            <CategoryOptions categories={categories} />
          </select>
        </div>
        <div className={showFilters ? '' : 'hidden sm:block'}>
          <label className="label" htmlFor="filter-type">
            Tipo
          </label>
          <select
            id="filter-type"
            className="input"
            value={type ?? ''}
            onChange={(event) => updateParams({ type: event.target.value || undefined })}
          >
            <option value="">Todos</option>
            <option value="EXPENSE">Despesas</option>
            <option value="INCOME">Receitas</option>
          </select>
        </div>
        <div className={showFilters ? '' : 'hidden sm:block'}>
          <label className="label" htmlFor="filter-search">
            Buscar
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" width={16} height={16} />
            <input
              id="filter-search"
              className="input pl-9"
              placeholder="Descrição"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
        </div>
        <div className={`flex items-end ${showFilters ? '' : 'hidden sm:flex'}`}>
          <button
            type="button"
            className="btn-secondary w-full"
            onClick={clearFilters}
            disabled={!hasFilters && !searchInput}
            title="Limpar filtros"
          >
            <CloseIcon width={16} height={16} />
            Limpar
          </button>
        </div>
      </div>

      <div className={`card overflow-hidden transition-opacity ${isFetching && !isLoading ? 'opacity-70' : ''}`}>
        {isLoading && <LoadingState label="Carregando transações..." />}
        {isError && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
        {data && data.content.length === 0 && (
          <EmptyState
            title={hasFilters ? 'Nenhuma transação encontrada' : 'Nenhuma transação neste mês'}
            description={
              hasFilters
                ? 'Tente ajustar os filtros.'
                : 'Cadastre uma transação manualmente ou importe o extrato OFX do seu banco.'
            }
            action={
              !hasFilters && (
                <button type="button" className="btn-primary" onClick={openCreate}>
                  <PlusIcon width={18} height={18} />
                  Novo lançamento
                </button>
              )
            }
          />
        )}
        {data && data.content.length > 0 && (
          <>
            <div className="scroll-area hidden md:block">
              <table className="w-full text-sm">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3 font-medium">Data</th>
                    <th className="px-4 py-3 font-medium">Descrição</th>
                    <th className="px-4 py-3 font-medium">Categoria</th>
                    <th className="px-4 py-3 text-right font-medium">Valor</th>
                    <th className="px-4 py-3" aria-label="Ações" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.content.map((transaction) => (
                    <tr key={transaction.id} className="row">
                      <td className="whitespace-nowrap px-4 py-3 align-middle text-slate-600">{formatDate(transaction.date)}</td>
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
                        <CategoryCell transaction={transaction} categories={categories} />
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${amountColor(transaction)}`}>
                        {formatSignedMoney(transaction.amount, transaction.type)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-right">
                        <RowActions onEdit={() => openEdit(transaction)} onDelete={() => setDeleting(transaction)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="scroll-area divide-y divide-slate-200 md:hidden">
              {data.content.map((transaction) => (
                <li key={transaction.id} className="row space-y-2 px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <TransactionAvatar transaction={transaction} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-800">{transaction.description}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(transaction.date)}
                        {transaction.source === 'IMPORT' && ' · Importada'}
                      </p>
                    </div>
                    <p className={`whitespace-nowrap font-semibold tabular-nums ${amountColor(transaction)}`}>
                      {formatSignedMoney(transaction.amount, transaction.type)}
                    </p>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <CategoryCell transaction={transaction} categories={categories} />
                    <RowActions onEdit={() => openEdit(transaction)} onDelete={() => setDeleting(transaction)} />
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <span>
                {data.totalElements} {data.totalElements === 1 ? 'transação' : 'transações'}
              </span>
              {data.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={page === 0}
                    onClick={() => updateParams({ page: String(page - 1) })}
                    aria-label="Página anterior"
                  >
                    <ChevronLeftIcon />
                  </button>
                  <span>
                    {page + 1} de {data.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={page + 1 >= data.totalPages}
                    onClick={() => updateParams({ page: String(page + 1) })}
                    aria-label="Próxima página"
                  >
                    <ChevronRightIcon />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        title="Excluir lançamento"
        message={`Deseja excluir "${deleting?.description ?? ''}"? Esta ação não pode ser desfeita.`}
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="card px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-0.5 truncate text-sm font-bold tabular-nums sm:text-lg ${tone}`}>{value}</p>
    </div>
  );
}

function amountColor(transaction: Transaction) {
  return transaction.type === 'EXPENSE' ? 'text-red-700' : 'text-emerald-700';
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className="btn-ghost" onClick={onEdit} aria-label="Editar" title="Editar">
        <PencilIcon width={18} height={18} />
      </button>
      <button type="button" className="btn-ghost hover:text-red-600" onClick={onDelete} aria-label="Excluir" title="Excluir">
        <TrashIcon width={18} height={18} />
      </button>
    </div>
  );
}

function CategoryOptions({ categories }: { categories: Category[] }) {
  const groups: { label: string; type: TransactionType }[] = [
    { label: 'Despesas', type: 'EXPENSE' },
    { label: 'Receitas', type: 'INCOME' },
  ];
  return (
    <>
      {groups.map((group) => (
        <optgroup key={group.type} label={group.label}>
          {categories
            .filter((c) => c.type === group.type)
            .map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
        </optgroup>
      ))}
    </>
  );
}
