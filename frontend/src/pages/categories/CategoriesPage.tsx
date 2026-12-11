import { useState } from 'react';
import { useCategories, useDeleteCategory } from '../../api/categories';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PencilIcon, PlusIcon, TagIcon, TrashIcon } from '../../components/Icons';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useToast } from '../../components/Toast';
import { errorMessage } from '../../lib/api';
import type { Category, TransactionType } from '../../lib/types';
import { CategoryFormModal } from './CategoryFormModal';

const SECTIONS: { type: TransactionType; title: string }[] = [
  { type: 'EXPENSE', title: 'Despesas' },
  { type: 'INCOME', title: 'Receitas' },
];

export function CategoriesPage() {
  const toast = useToast();
  const { data, isLoading, isError, error, refetch } = useCategories();
  const remove = useDeleteCategory();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [defaultType, setDefaultType] = useState<TransactionType>('EXPENSE');
  const [deleting, setDeleting] = useState<Category | null>(null);

  const openCreate = (type: TransactionType) => {
    setEditing(null);
    setDefaultType(type);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success('Categoria excluída.');
        setDeleting(null);
      },
      onError: (err) => {
        toast.error(errorMessage(err));
        setDeleting(null);
      },
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={TagIcon}
        title="Categorias"
        subtitle="Organize seus lançamentos. Cada categoria tem uma cor usada nos gráficos."
        actions={
          <button type="button" className="btn-primary" onClick={() => openCreate('EXPENSE')}>
            <PlusIcon width={18} height={18} />
            Nova categoria
          </button>
        }
      />

      {isLoading && <LoadingState label="Carregando categorias..." />}
      {isError && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
      {data && (
        <div className="grid gap-5 lg:grid-cols-2">
          {SECTIONS.map((section) => {
            const items = data.filter((c) => c.type === section.type);
            return (
              <section key={section.type} className="card">
                <div className="section-head">
                  <h2 className="section-title flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${section.type === 'EXPENSE' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    {section.title}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{items.length}</span>
                  </h2>
                  <button type="button" className="btn-ghost text-sm" onClick={() => openCreate(section.type)}>
                    <PlusIcon width={16} height={16} />
                    Adicionar
                  </button>
                </div>
                {items.length === 0 ? (
                  <EmptyState title="Nenhuma categoria" description="Crie uma categoria para organizar suas transações." />
                ) : (
                  <ul className="scroll-area divide-y divide-slate-200">
                    {items.map((category) => (
                      <li key={category.id} className="row flex items-center gap-3 px-5 py-2.5">
                        <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
                        <span className="flex-1 truncate text-sm font-medium text-slate-800">{category.name}</span>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => {
                            setEditing(category);
                            setFormOpen(true);
                          }}
                          aria-label={`Editar ${category.name}`}
                          title="Editar"
                        >
                          <PencilIcon width={18} height={18} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost hover:text-red-600"
                          onClick={() => setDeleting(category)}
                          aria-label={`Excluir ${category.name}`}
                          title="Excluir"
                        >
                          <TrashIcon width={18} height={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <CategoryFormModal
        open={formOpen}
        category={editing}
        defaultType={defaultType}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmDialog
        open={!!deleting}
        title="Excluir categoria"
        message={`Deseja excluir a categoria "${deleting?.name ?? ''}"? As regras ligadas a ela também serão removidas.`}
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
