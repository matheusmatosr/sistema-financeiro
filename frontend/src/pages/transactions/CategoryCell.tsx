import { useState } from 'react';
import { CategoryBadge } from '../../components/CategoryBadge';
import { PencilIcon } from '../../components/Icons';
import { Spinner } from '../../components/States';
import { useToast } from '../../components/Toast';
import { useUpdateTransactionCategory } from '../../api/transactions';
import { errorMessage } from '../../lib/api';
import type { Category, Transaction } from '../../lib/types';

interface Props {
  transaction: Transaction;
  categories: Category[];
}

/** Troca rápida de categoria na própria linha, com opção de criar regra. */
export function CategoryCell({ transaction, categories }: Props) {
  const toast = useToast();
  const update = useUpdateTransactionCategory();
  const [editing, setEditing] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [createRule, setCreateRule] = useState(false);

  const options = categories.filter((c) => c.type === transaction.type);

  const open = () => {
    setCategoryId(transaction.category ? String(transaction.category.id) : '');
    setCreateRule(false);
    setEditing(true);
  };

  const save = () => {
    update.mutate(
      { id: transaction.id, categoryId: categoryId ? Number(categoryId) : null, createRule: createRule && !!categoryId },
      {
        onSuccess: (result) => {
          setEditing(false);
          if (!result.rulePattern) {
            toast.success('Categoria atualizada.');
          } else if (result.appliedCount > 0) {
            const plural = result.appliedCount === 1 ? 'transação foi categorizada' : 'transações foram categorizadas';
            toast.success(`Regra salva. Mais ${result.appliedCount} ${plural}.`);
          } else {
            toast.success('Categoria atualizada e regra salva.');
          }
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={open}
        className="group/cat inline-flex max-w-full items-center gap-1 rounded-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        title="Clique para trocar a categoria"
      >
        <CategoryBadge name={transaction.category?.name} color={transaction.category?.color} />
        <PencilIcon width={13} height={13} className="shrink-0 text-slate-400 opacity-0 transition group-hover/cat:opacity-100 group-focus-visible/cat:opacity-100" />
      </button>
    );
  }

  return (
    <div className="w-full min-w-[13rem] space-y-2 rounded-xl border border-brand-500/40 bg-surface p-2 shadow-card">
      <select
        className="input py-1.5"
        value={categoryId}
        onChange={(event) => setCategoryId(event.target.value)}
        aria-label="Categoria"
        autoFocus
      >
        <option value="">Sem categoria</option>
        {options.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          className="mt-0.5 rounded border-slate-300"
          checked={createRule}
          disabled={!categoryId}
          onChange={(event) => setCreateRule(event.target.checked)}
        />
        Aplicar sempre para essa descrição
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost py-1 text-xs" onClick={() => setEditing(false)}>
          Cancelar
        </button>
        <button type="button" className="btn-primary px-3 py-1 text-xs" onClick={save} disabled={update.isPending}>
          {update.isPending && <Spinner className="h-3 w-3" />}
          Salvar
        </button>
      </div>
    </div>
  );
}
