

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export interface Transaction {
  id: number;
  // FIX: Added user_id to match the database schema and resolve type inconsistencies.
  user_id: string;
  text: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
}

export interface AIInsight {
  summary: string;
  topCategories: {
    category: string;
    amount: number;
  }[];
  savingsSuggestion: string;
  healthScore: number;
}

export interface AddTransactionPayload {
  text: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  isRecurring: boolean;
  recurringMonths: number;
}
