import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/States';
import { useToast } from '../../components/Toast';
import { useSaveTransaction } from '../../api/transactions';
import { errorMessage } from '../../lib/api';
import { today } from '../../lib/format';
import { parseMoneyInput, toMoneyInput } from '../../lib/money';
import type { Category, Transaction, TransactionType } from '../../lib/types';

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data.'),
  description: z.string().trim().max(255, 'Máximo de 255 caracteres.'),
  amount: z
    .string()
    .refine((value) => parseMoneyInput(value) > 0, 'Informe um valor maior que zero (ex.: 1.234,56).'),
  type: z.enum(['INCOME', 'EXPENSE']),
  categoryId: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  transaction: Transaction | null;
  defaultType?: TransactionType;
  categories: Category[];
  onClose: () => void;
}

const emptyValues = (type: TransactionType = 'EXPENSE'): FormValues => ({
  date: today(),
  description: '',
  amount: '',
  type,
  categoryId: '',
});

export function TransactionFormModal({ open, transaction, defaultType = 'EXPENSE', categories, onClose }: Props) {
  const toast = useToast();
  const save = useSaveTransaction();
  const { reset: resetMutation } = save;
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: emptyValues() });

  useEffect(() => {
    if (!open) return;
    resetMutation();
    reset(
      transaction
        ? {
            date: transaction.date,
            description: transaction.description,
            amount: toMoneyInput(transaction.amount),
            type: transaction.type,
            categoryId: transaction.category ? String(transaction.category.id) : '',
          }
        : emptyValues(defaultType),
    );
  }, [open, transaction, defaultType, reset, resetMutation]);

  const type = watch('type');
  const categoryId = watch('categoryId');
  const options = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (categoryId && !categories.some((c) => c.type === type && String(c.id) === categoryId)) {
      setValue('categoryId', '');
    }
  }, [type, categoryId, categories, setValue]);

  const onSubmit = handleSubmit((values) => {
    const input = {
      date: values.date,
      description: values.description.trim(),
      amount: parseMoneyInput(values.amount),
      type: values.type,
      categoryId: values.categoryId ? Number(values.categoryId) : null,
    };
    save.mutate(
      { id: transaction?.id, input },
      {
        onSuccess: () => {
          toast.success(transaction ? 'Lançamento atualizado.' : 'Lançamento adicionado.');
          onClose();
        },
      },
    );
  });

  return (
    <Modal
      open={open}
      title={transaction ? 'Editar lançamento' : 'Novo lançamento'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="transaction-form" className="btn-primary" disabled={save.isPending}>
            {save.isPending && <Spinner className="h-4 w-4" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="transaction-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {save.isError && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage(save.error)}</p>
        )}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Tipo">
          {(['EXPENSE', 'INCOME'] as const).map((option) => (
            <label
              key={option}
              className={`cursor-pointer rounded-lg px-3 py-2 text-center text-sm font-semibold transition ${
                type === option
                  ? option === 'EXPENSE'
                    ? 'bg-surface text-red-700 shadow-sm'
                    : 'bg-surface text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <input type="radio" value={option} className="sr-only" {...register('type')} />
              {option === 'EXPENSE' ? 'Despesa' : 'Receita'}
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="tx-date">
              Data
            </label>
            <input id="tx-date" type="date" className="input" {...register('date')} />
            {errors.date && <p className="field-error">{errors.date.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="tx-amount">
              Valor (R$)
            </label>
            <input id="tx-amount" inputMode="decimal" placeholder="0,00" className="input text-base font-semibold tabular-nums" {...register('amount')} />
            {errors.amount && <p className="field-error">{errors.amount.message}</p>}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="tx-description">
            Descrição <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <input id="tx-description" className="input" placeholder="Ex.: Mercado, Aluguel, Salário" {...register('description')} />
          {errors.description && <p className="field-error">{errors.description.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="tx-category">
            Categoria
          </label>
          <select id="tx-category" className="input" {...register('categoryId')}>
            <option value="">Sem categoria</option>
            {options.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
