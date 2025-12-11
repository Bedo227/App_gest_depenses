export type Language = 'en' | 'fr';

export enum Category {
  FOOD = 'Food',
  TRANSPORT = 'Transport',
  HOUSING = 'Housing',
  ENTERTAINMENT = 'Entertainment',
  HEALTH = 'Health',
  OTHER = 'Other'
}

export enum RecurrenceFrequency {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY'
}

export type CurrencyCode = 'USD' | 'EUR' | 'FCFA';

export interface CurrencyConfig {
  symbol: string;
  rate: number;
}

export interface Expense {
  id: string;
  amount: number; // Always stored in USD (Base Currency)
  category: Category;
  date: string; // ISO String
  description: string;
  isRecurring?: boolean;
  frequency?: RecurrenceFrequency;
  lastGenerated?: string; // ISO String of the last time this spawned a child expense
}

export interface Translation {
  appTitle: string;
  addExpense: string;
  expenses: string;
  statistics: string;
  searchPlaceholder: string;
  noExpenses: string;
  total: string;
  save: string;
  cancel: string;
  delete: string;
  description: string;
  amount: string;
  category: string;
  date: string;
  daily: string;
  weekly: string;
  monthly: string;
  selectCategory: string;
  categories: {
    [key in Category]: string;
  };
  recurring: string;
  frequency: string;
  frequencies: {
    [key in RecurrenceFrequency]: string;
  };
  deleteConfirmationTitle: string;
  deleteConfirmationMessage: string;
  confirmDelete: string;
  currency: string;
}