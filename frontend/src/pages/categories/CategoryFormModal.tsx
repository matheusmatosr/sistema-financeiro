import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSaveCategory } from '../../api/categories';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/States';
import { useToast } from '../../components/Toast';
import { errorMessage } from '../../lib/api';
import type { Category, TransactionType } from '../../lib/types';

const PRESET_COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#84CC16', '#16A34A', '#14B8A6',
  '#0EA5E9', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#64748B',
];

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(60, 'Máximo de 60 caracteres.'),
  type: z.enum(['INCOME', 'EXPENSE']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida.'),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  category: Category | null;
  defaultType: TransactionType;
  onClose: () => void;
}

export function CategoryFormModal({ open, category, defaultType, onClose }: Props) {
  const toast = useToast();
  const save = useSaveCategory();
  const { reset: resetMutation } = save;
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!open) return;
    resetMutation();
    reset(
      category
        ? { name: category.name, type: category.type, color: category.color.toUpperCase() }
        : { name: '', type: defaultType, color: PRESET_COLORS[7] },
    );
  }, [open, category, defaultType, reset, resetMutation]);

  const color = watch('color') ?? PRESET_COLORS[7];

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: category?.id, input: { ...values, name: values.name.trim(), color: values.color.toUpperCase() } },
      {
        onSuccess: () => {
          toast.success(category ? 'Categoria atualizada.' : 'Categoria criada.');
          onClose();
        },
      },
    ),
  );

  return (
    <Modal
      open={open}
      title={category ? 'Editar categoria' : 'Nova categoria'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="category-form" className="btn-primary" disabled={save.isPending}>
            {save.isPending && <Spinner className="h-4 w-4" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {save.isError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage(save.error)}</p>
        )}
        <div>
          <label className="label" htmlFor="cat-name">
            Nome
          </label>
          <input id="cat-name" className="input" {...register('name')} />
          {errors.name && <p className="field-error">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="cat-type">
            Tipo
          </label>
          <select id="cat-type" className="input" {...register('type')}>
            <option value="EXPENSE">Despesa</option>
            <option value="INCOME">Receita</option>
          </select>
        </div>
        <div>
          <span className="label">Cor</span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setValue('color', preset, { shouldValidate: true })}
                className={`h-8 w-8 rounded-full ring-offset-2 transition ${
                  color.toUpperCase() === preset ? 'ring-2 ring-slate-800 ring-offset-2 ring-offset-surface' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: preset }}
                aria-label={`Cor ${preset}`}
              />
            ))}
            <label className="relative ml-1 flex h-8 items-center gap-2 rounded-lg border border-slate-300 px-2 text-xs text-slate-600">
              <input
                type="color"
                value={color}
                onChange={(event) => setValue('color', event.target.value.toUpperCase(), { shouldValidate: true })}
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                aria-label="Cor personalizada"
              />
              {color.toUpperCase()}
            </label>
          </div>
          {errors.color && <p className="field-error">{errors.color.message}</p>}
        </div>
      </form>
    </Modal>
  );
}
