export type TransactionType = 'INCOME' | 'EXPENSE';
export type TransactionSource = 'MANUAL' | 'IMPORT';

export type UserRole = 'USER' | 'ADMIN';
export type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  status: UserStatus;
  message: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  requestedAt: string;
  approvedAt: string | null;
  statusChangedAt: string | null;
}

export interface AdminSummary {
  pending: number;
  approved: number;
  rejected: number;
  revoked: number;
}

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  color: string;
  createdAt: string;
}

export interface CategoryInput {
  name: string;
  type: TransactionType;
  color: string;
}

export interface CategorySummary {
  id: number;
  name: string;
  color: string;
}

export interface Transaction {
  id: number;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: CategorySummary | null;
  source: TransactionSource;
  createdAt: string;
}

export interface TransactionInput {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: number | null;
}

export interface UpdateCategoryResult {
  transaction: Transaction;
  rulePattern: string | null;
  appliedCount: number;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Rule {
  id: number;
  pattern: string;
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  categoryType: TransactionType;
  createdAt: string;
}

export interface PreviewItem {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  externalId: string | null;
  suggestedCategoryId: number | null;
  suggestedCategoryName: string | null;
  duplicate: boolean;
}

export interface PreviewResponse {
  fileName: string;
  total: number;
  duplicates: number;
  items: PreviewItem[];
}

export interface ConfirmItem {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  externalId: string | null;
  categoryId: number | null;
  selected: boolean;
}

export interface ImportResult {
  batchId: number;
  imported: number;
  skipped: number;
}

export interface CategoryExpense {
  categoryId: number | null;
  name: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface DailyExpense {
  day: number;
  date: string;
  amount: number;
}

export interface Dashboard {
  month: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  expensesByCategory: CategoryExpense[];
  expensesByDay: DailyExpense[];
  previousMonth: {
    month: string;
    totalExpense: number;
    variationPercentage: number | null;
  };
  uncategorizedCount: number;
}

export interface ApiErrorBody {
  status: number;
  message: string;
  errors: { field: string; message: string }[];
}
