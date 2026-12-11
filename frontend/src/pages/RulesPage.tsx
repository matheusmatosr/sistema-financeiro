import { useState } from 'react';
import { useDeleteRule, useRules } from '../api/rules';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { RuleIcon, TrashIcon } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useToast } from '../components/Toast';
import { errorMessage } from '../lib/api';
import { typeLabel } from '../lib/format';
import type { Rule } from '../lib/types';

export function RulesPage() {
  const toast = useToast();
  const { data, isLoading, isError, error, refetch } = useRules();
  const remove = useDeleteRule();
  const [deleting, setDeleting] = useState<Rule | null>(null);

  const confirmDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success('Regra excluída.');
        setDeleting(null);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader icon={RuleIcon} title="Regras" subtitle="Categorizam automaticamente as transações pela descrição." />

      <div className="rounded-2xl border border-brand-500/30 bg-brand-50 px-4 py-3 text-sm text-slate-700">
        <strong className="text-brand-700">Como criar uma regra:</strong> em Transações, clique na categoria de um
        lançamento, escolha a nova categoria e marque <em>&quot;Aplicar sempre para essa descrição&quot;</em>.
      </div>

      <div className="card overflow-hidden">
        {isLoading && <LoadingState label="Carregando regras..." />}
        {isError && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
        {data && data.length === 0 && (
          <EmptyState
            title="Nenhuma regra cadastrada"
            description="As regras aparecem aqui quando você categoriza uma transação com a opção “Aplicar sempre”."
          />
        )}
        {data && data.length > 0 && (
          <ul className="scroll-area divide-y divide-slate-200">
            {data.map((rule) => (
              <li key={rule.id} className="row flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-500">Descrição contém</p>
                  <p className="break-words font-mono text-sm font-medium text-slate-800">{rule.pattern}</p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{typeLabel(rule.categoryType)}</span>
                    <CategoryBadge name={rule.categoryName} color={rule.categoryColor} />
                  </div>
                  <button
                    type="button"
                    className="btn-ghost hover:text-red-600"
                    onClick={() => setDeleting(rule)}
                    aria-label="Excluir regra"
                    title="Excluir regra"
                  >
                    <TrashIcon width={18} height={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        title="Excluir regra"
        message={`Deseja excluir a regra "${deleting?.pattern ?? ''}"? As transações já categorizadas não serão alteradas.`}
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
