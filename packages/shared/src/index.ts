// Types
export * from './types/expense.js';
export * from './types/ai.js';

// DTOs
export * from './dtos/expense.dto.js';

// Categories
export const EXPENSE_CATEGORIES = [
  'غذا',
  'حمل و نقل',
  'مسکن',
  'پزشکی',
  'سرگرمی',
  'خرید',
  'آموزش',
  'سفر',
  'خدمات',
  'سایر',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
