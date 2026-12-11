import type { Transaction } from '../lib/types';
import { ArrowDownIcon, ArrowUpIcon } from './Icons';

// Ícone do lançamento na cor da categoria
export function TransactionAvatar({ transaction }: { transaction: Transaction }) {
  const color = transaction.category?.color ?? '#94A3B8';
  const Icon = transaction.type === 'EXPENSE' ? ArrowDownIcon : ArrowUpIcon;
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
      style={{ backgroundColor: `${color}22`, color }}
    >
      <Icon width={18} height={18} />
    </span>
  );
}
