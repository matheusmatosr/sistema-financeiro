import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCategories } from '../../api/categories';
import { useConfirmImport, usePreviewImport } from '../../api/imports';
import { CheckIcon, UploadIcon } from '../../components/Icons';
import { PageHeader } from '../../components/PageHeader';
import { Spinner } from '../../components/States';
import { Steps } from '../../components/Steps';
import { useToast } from '../../components/Toast';
import { errorMessage } from '../../lib/api';
import { formatDate, formatSignedMoney } from '../../lib/format';
import type { Category, ImportResult, PreviewItem, PreviewResponse } from '../../lib/types';

const MAX_SIZE = 5 * 1024 * 1024;

interface ReviewRow {
  item: PreviewItem;
  selected: boolean;
  categoryId: string;
}

export function ImportPage() {
  const toast = useToast();
  const preview = usePreviewImport();
  const confirm = useConfirmImport();
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];

  const [fileError, setFileError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);

  const restart = () => {
    setPreviewData(null);
    setRows([]);
    setResult(null);
    setFileError(null);
    preview.reset();
    confirm.reset();
  };

  const analyze = (file: File) => {
    setFileError(null);
    if (!file.name.toLowerCase().endsWith('.ofx')) {
      setFileError('Selecione um arquivo com extensão .ofx.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setFileError('O arquivo deve ter no máximo 5 MB.');
      return;
    }
    preview.mutate(file, {
      onSuccess: (data) => {
        setPreviewData(data);
        setRows(
          data.items.map((item) => ({
            item,
            selected: !item.duplicate,
            categoryId: item.suggestedCategoryId ? String(item.suggestedCategoryId) : '',
          })),
        );
      },
    });
  };

  const submit = () => {
    if (!previewData) return;
    confirm.mutate(
      {
        fileName: previewData.fileName,
        items: rows.map(({ item, selected, categoryId }) => ({
          date: item.date,
          description: item.description,
          amount: item.amount,
          type: item.type,
          externalId: item.externalId,
          categoryId: categoryId ? Number(categoryId) : null,
          selected,
        })),
      },
      {
        onSuccess: (data) => {
          setResult(data);
          toast.success('Importação concluída.');
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={UploadIcon}
        title="Importar extrato"
        subtitle="Envie o arquivo OFX exportado pelo seu banco, revise as transações e confirme."
      />

      <div className="card px-5 py-4">
        <Steps steps={['Enviar arquivo', 'Revisar', 'Concluído']} current={result ? 3 : previewData ? 1 : 0} />
      </div>

      {result ? (
        <ResultCard result={result} onRestart={restart} />
      ) : previewData ? (
        <Review
          data={previewData}
          rows={rows}
          categories={categories}
          onChange={setRows}
          onCancel={restart}
          onConfirm={submit}
          confirming={confirm.isPending}
        />
      ) : (
        <UploadCard
          loading={preview.isPending}
          error={fileError ?? (preview.isError ? errorMessage(preview.error) : null)}
          onFile={analyze}
        />
      )}
    </div>
  );
}

function UploadCard({ loading, error, onFile }: { loading: boolean; error: string | null; onFile: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div className="card p-5">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-12 text-center transition ${
          dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-300'
        }`}
      >
        {loading ? (
          <>
            <Spinner className="h-8 w-8 text-brand-600 dark:text-brand-400" />
            <p className="text-sm text-slate-600">Analisando o extrato...</p>
          </>
        ) : (
          <>
            <UploadIcon width={36} height={36} className="text-slate-400" />
            <p className="text-sm text-slate-600">
              Arraste o arquivo aqui ou
              <button type="button" className="ml-1 font-medium text-brand-600 dark:text-brand-400 hover:underline" onClick={() => inputRef.current?.click()}>
                selecione do computador
              </button>
            </p>
            <p className="text-xs text-slate-400">Formato .ofx, até 5 MB. O arquivo não é armazenado.</p>
          </>
        )}
        <input ref={inputRef} type="file" accept=".ofx" className="hidden" onChange={onChange} />
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

interface ReviewProps {
  data: PreviewResponse;
  rows: ReviewRow[];
  categories: Category[];
  onChange: (rows: ReviewRow[]) => void;
  onCancel: () => void;
  onConfirm: () => void;
  confirming: boolean;
}

function Review({ data, rows, categories, onChange, onCancel, onConfirm, confirming }: ReviewProps) {
  const selectedCount = rows.filter((r) => r.selected).length;
  const selectable = rows.filter((r) => !r.item.duplicate);
  const allSelected = selectable.length > 0 && selectable.every((r) => r.selected);

  const update = (index: number, changes: Partial<ReviewRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)));

  const toggleAll = () =>
    onChange(rows.map((row) => (row.item.duplicate ? row : { ...row, selected: !allSelected })));

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-slate-600">
          <p className="font-medium text-slate-800">{data.fileName}</p>
          <p>
            {data.total} transações encontradas · {data.duplicates}{' '}
            {data.duplicates === 1 ? 'duplicada' : 'duplicadas'} · {selectedCount} selecionadas
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={confirming}>
            Cancelar
          </button>
          <button type="button" className="btn-primary" onClick={onConfirm} disabled={confirming || selectedCount === 0}>
            {confirming && <Spinner className="h-4 w-4" />}
            Confirmar importação
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="table-head flex items-center gap-2 px-4 py-2.5 normal-case tracking-normal">
          <input
            id="select-all"
            type="checkbox"
            className="rounded border-slate-300"
            checked={allSelected}
            onChange={toggleAll}
            disabled={selectable.length === 0}
          />
          <label htmlFor="select-all" className="text-slate-600">
            Selecionar todas as não duplicadas
          </label>
        </div>
        <ul className="scroll-area divide-y divide-slate-200">
          {rows.map((row, index) => (
            <li
              key={`${row.item.externalId ?? ''}-${index}`}
              className={`row grid gap-3 px-4 py-3 sm:grid-cols-[auto_6rem_1fr_12rem_9rem] sm:items-center ${
                row.item.duplicate ? 'bg-slate-50 text-slate-400' : ''
              }`}
            >
              <div className="flex items-center gap-3 sm:contents">
                <input
                  type="checkbox"
                  className="rounded border-slate-300"
                  checked={row.selected}
                  onChange={(event) => update(index, { selected: event.target.checked })}
                  aria-label={`Importar ${row.item.description}`}
                />
                <span className="text-sm text-slate-500 sm:order-none">{formatDate(row.item.date)}</span>
              </div>
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${row.item.duplicate ? 'text-slate-500' : 'text-slate-800'}`}>
                  {row.item.description}
                </p>
                {row.item.duplicate && (
                  <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                    Duplicada — já existe
                  </span>
                )}
              </div>
              <select
                className="input py-1.5"
                value={row.categoryId}
                onChange={(event) => update(index, { categoryId: event.target.value })}
                aria-label="Categoria"
              >
                <option value="">Sem categoria</option>
                {categories
                  .filter((c) => c.type === row.item.type)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
              <span
                className={`text-right text-sm font-medium tabular-nums ${
                  row.item.type === 'EXPENSE' ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {formatSignedMoney(row.item.amount, row.item.type)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ResultCard({ result, onRestart }: { result: ImportResult; onRestart: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <CheckIcon width={26} height={26} />
      </span>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Importação concluída</h2>
        <p className="mt-1 text-sm text-slate-600">
          <strong>{result.imported}</strong> {result.imported === 1 ? 'transação importada' : 'transações importadas'} ·{' '}
          <strong>{result.skipped}</strong> {result.skipped === 1 ? 'ignorada' : 'ignoradas'}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link to="/transactions" className="btn-primary">
          Ver transações
        </Link>
        <button type="button" className="btn-secondary" onClick={onRestart}>
          Importar outro arquivo
        </button>
      </div>
    </div>
  );
}
