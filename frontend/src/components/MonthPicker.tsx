import { monthLabel, shiftMonth } from '../lib/format';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

interface MonthPickerProps {
  value: string;
  onChange: (month: string) => void;
}

export function MonthPicker({ value, onChange }: MonthPickerProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-surface p-1 shadow-soft dark:shadow-none">
      <button
        type="button"
        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        onClick={() => onChange(shiftMonth(value, -1))}
        aria-label="Mês anterior"
      >
        <ChevronLeftIcon />
      </button>
      <label className="relative min-w-[8.5rem] cursor-pointer whitespace-nowrap px-2 text-center text-sm font-semibold text-slate-800">
        <span className="inline-block first-letter:uppercase">{monthLabel(value)}</span>
        <input
          type="month"
          value={value}
          onChange={(event) => event.target.value && onChange(event.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label="Selecionar mês"
        />
      </label>
      <button
        type="button"
        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        onClick={() => onChange(shiftMonth(value, 1))}
        aria-label="Próximo mês"
      >
        <ChevronRightIcon />
      </button>
    </div>
  );
}
