/**
 * Core Expense domain type.
 * Represents a single expense transaction in the system.
 */
export interface Expense {
  id: number;
  amount: number;
  category: string;
  description: string;
  date: string; // ISO date string
  createdAt: string;
  updatedAt: string;
}

/**
 * Core Income domain type.
 * Represents a single income transaction in the system.
 */
export interface Income {
  id: number;
  amount: number;
  source: string;
  description: string;
  date: string; // ISO date string
  createdAt: string;
  updatedAt: string;
}

/**
 * Core Budget domain type.
 * Represents a budget allocation for a specific category and period.
 */
export interface Budget {
  id: number;
  category: string;
  amount: number;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Budget period enumeration values.
 */
export type BudgetPeriod = 'monthly' | 'weekly' | 'yearly';

/**
 * Transaction union type for combined expense/income operations.
 */
export type Transaction = Expense | Income;

/**
 * Category summary for reporting.
 */
export interface CategorySummary {
  category: string;
  totalAmount: number;
  count: number;
}

/**
 * Period comparison result.
 */
export interface PeriodComparison {
  period1: {
    startDate: string;
    endDate: string;
    totalExpenses: number;
    totalIncome: number;
  };
  period2: {
    startDate: string;
    endDate: string;
    totalExpenses: number;
    totalIncome: number;
  };
  expenseDifference: number;
  incomeDifference: number;
}

/**
 * Dashboard summary data.
 */
export interface DashboardSummary {
  totalExpenses: number;
  totalIncome: number;
  remainingBudget: number;
  highestExpenseCategory: CategorySummary | null;
  recentTransactions: Transaction[];
}
