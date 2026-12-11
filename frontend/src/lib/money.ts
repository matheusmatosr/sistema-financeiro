/** Converte "1.234,56", "1234,56" ou "1234.56" em número; retorna NaN se inválido. */
export function parseMoneyInput(value: string): number {
  const raw = value.trim().replace(/\s|R\$/g, '');
  if (!raw) return NaN;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN;
  return Number(normalized);
}

/** Converte número em texto editável no padrão brasileiro ("1234,56"). */
export function toMoneyInput(value: number): string {
  return value.toFixed(2).replace('.', ',');
}
