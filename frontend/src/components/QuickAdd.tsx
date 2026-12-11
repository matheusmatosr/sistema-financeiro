import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useCategories } from '../api/categories';
import { TransactionFormModal } from '../pages/transactions/TransactionFormModal';
import type { Transaction, TransactionType } from '../lib/types';

interface QuickAddValue {
  create: (type?: TransactionType) => void;
  edit: (transaction: Transaction) => void;
}

const QuickAddContext = createContext<QuickAddValue | null>(null);

// Formulário de lançamento acessível de qualquer tela
export function QuickAddProvider({ children }: { children: ReactNode }) {
  const categories = useCategories().data ?? [];
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [defaultType, setDefaultType] = useState<TransactionType>('EXPENSE');

  const create = useCallback((type: TransactionType = 'EXPENSE') => {
    setEditing(null);
    setDefaultType(type);
    setOpen(true);
  }, []);
  const edit = useCallback((transaction: Transaction) => {
    setEditing(transaction);
    setOpen(true);
  }, []);

  return (
    <QuickAddContext.Provider value={{ create, edit }}>
      {children}
      <TransactionFormModal
        open={open}
        transaction={editing}
        defaultType={defaultType}
        categories={categories}
        onClose={() => setOpen(false)}
      />
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd(): QuickAddValue {
  const context = useContext(QuickAddContext);
  if (!context) throw new Error('useQuickAdd deve ser usado dentro de QuickAddProvider');
  return context;
}
