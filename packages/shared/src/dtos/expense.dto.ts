/**
 * DTO for creating a new expense.
 */
export interface CreateExpenseDto {
  amount: number;
  category: string;
  description: string;
  date: string;
}

/**
 * DTO for updating an existing expense.
 */
export interface UpdateExpenseDto {
  amount?: number;
  category?: string;
  description?: string;
  date?: string;
}

/**
 * DTO for creating a new income.
 */
export interface CreateIncomeDto {
  amount: number;
  source: string;
  description: string;
  date: string;
}

/**
 * DTO for creating a new budget.
 */
export interface CreateBudgetDto {
  category: string;
  amount: number;
  period: 'monthly' | 'weekly' | 'yearly';
  startDate: string;
  endDate: string;
}

/**
 * DTO for updating an existing budget.
 */
export interface UpdateBudgetDto {
  category?: string;
  amount?: number;
  period?: 'monthly' | 'weekly' | 'yearly';
  startDate?: string;
  endDate?: string;
}

/**
 * DTO for searching expenses.
 */
export interface SearchExpensesDto {
  query?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
}

/**
 * DTO for period comparison request.
 */
export interface ComparePeriodsDto {
  period1Start: string;
  period1End: string;
  period2Start: string;
  period2End: string;
}

/**
 * Generic API response wrapper.
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
