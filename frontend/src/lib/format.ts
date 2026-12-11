import type { TransactionType } from './types';

const TIME_ZONE = 'America/Sao_Paulo';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 0 });

export const formatMoney = (value: number) => currency.format(value);

export const formatSignedMoney = (value: number, type: TransactionType) =>
  `${type === 'EXPENSE' ? '−' : '+'} ${currency.format(Math.abs(value))}`;

export const formatPercent = (value: number) => `${percent.format(value)}%`;

/** "2026-12-05" -> "05/12/2026" */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Instante ISO -> "05/12/2026 14:30" no fuso de São Paulo. */
export const formatDateTime = (instant: string) => dateTime.format(new Date(instant)).replace(',', '');

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function today(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Mês atual (AAAA-MM) no fuso de São Paulo. */
export function currentMonth(): string {
  return today().slice(0, 7);
}

export function isValidMonth(month: string | null | undefined): month is string {
  return !!month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** "2026-12" -> "dezembro de 2026" */
export function monthLabel(month: string): string {
  const [year, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, m - 1, 1)),
  );
}

export const typeLabel = (type: TransactionType) => (type === 'INCOME' ? 'Receita' : 'Despesa');
