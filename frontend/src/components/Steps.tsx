import { CheckIcon } from './Icons';

// Indicador de etapas de um fluxo
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm">
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                done
                  ? 'bg-emerald-500 text-white'
                  : active
                    ? 'bg-brand-500 text-white ring-4 ring-brand-500/20'
                    : 'border border-slate-300 bg-surface text-slate-500'
              }`}
            >
              {done ? <CheckIcon width={14} height={14} /> : index + 1}
            </span>
            <span className={`whitespace-nowrap font-medium ${active ? 'text-slate-900' : 'text-slate-500'}`}>{label}</span>
            {index < steps.length - 1 && <span className={`h-px flex-1 ${done ? 'bg-emerald-500' : 'bg-slate-300'}`} />}
          </li>
        );
      })}
    </ol>
  );
}
