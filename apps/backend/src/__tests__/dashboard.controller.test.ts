import { jest } from '@jest/globals';
import { DashboardController } from '../presentation/controllers/dashboard.controller.js';
import { Expense } from '../domain/entities/expense.entity.js';
import { Income } from '../domain/entities/income.entity.js';
import type { ExpenseService } from '../application/services/expense.service.js';
import type { IncomeService } from '../application/services/income.service.js';
import type { BudgetService } from '../application/services/budget.service.js';

function mockReq(overrides: Record<string, unknown> = {}) {
  return { body: {}, params: {}, query: {}, ...overrides } as unknown as import('express').Request;
}

function mockRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return res as unknown as import('express').Response & { status: jest.Mock; json: jest.Mock };
}

function createMockExpenseService(): jest.Mocked<ExpenseService> {
  return {
    createExpense: jest.fn(),
    getExpenseById: jest.fn(),
    getAllExpenses: jest.fn(),
    updateExpense: jest.fn(),
    deleteExpense: jest.fn(),
    searchExpenses: jest.fn(),
    getTotalExpenses: jest.fn(),
    getCategoryTotals: jest.fn(),
    getHighestExpenseCategory: jest.fn(),
    comparePeriods: jest.fn(),
  } as unknown as jest.Mocked<ExpenseService>;
}

function createMockIncomeService(): jest.Mocked<IncomeService> {
  return {
    createIncome: jest.fn(),
    getAllIncome: jest.fn(),
    getTotalIncome: jest.fn(),
  } as unknown as jest.Mocked<IncomeService>;
}

function createMockBudgetService(): jest.Mocked<BudgetService> {
  return {
    createBudget: jest.fn(),
    getAllBudgets: jest.fn(),
    getTotalBudget: jest.fn(),
    updateBudget: jest.fn(),
    deleteBudget: jest.fn(),
    getRemainingBudget: jest.fn(),
    getRemainingBudgetByCategory: jest.fn(),
  } as unknown as jest.Mocked<BudgetService>;
}

describe('DashboardController', () => {
  let expenseService: jest.Mocked<ExpenseService>;
  let incomeService: jest.Mocked<IncomeService>;
  let budgetService: jest.Mocked<BudgetService>;
  let controller: DashboardController;

  beforeEach(() => {
    expenseService = createMockExpenseService();
    incomeService = createMockIncomeService();
    budgetService = createMockBudgetService();
    controller = new DashboardController(expenseService, incomeService, budgetService);
  });

  it('aggregates summary data from all three services', async () => {
    // Expense data
    const exp1 = new Expense(1, 300, 'غذا', 'a', new Date('2026-01-15T00:00:00.000Z'));
    const exp2 = new Expense(2, 200, 'سفر', 'b', new Date('2026-01-10T00:00:00.000Z'));
    expenseService.getTotalExpenses.mockResolvedValue(500);
    expenseService.getHighestExpenseCategory.mockResolvedValue({
      category: 'غذا',
      totalAmount: 300,
      count: 1,
    });
    expenseService.getAllExpenses.mockResolvedValue([exp1, exp2]);

    // Income data
    const inc1 = new Income(3, 5000, 'حقوق', 'c', new Date('2026-01-01T00:00:00.000Z'));
    incomeService.getTotalIncome.mockResolvedValue(5000);
    incomeService.getAllIncome.mockResolvedValue([inc1]);

    // Budget data
    budgetService.getRemainingBudget.mockResolvedValue(4500);

    const res = mockRes();
    await controller.getSummary(mockReq(), res);

    const { data } = res.json.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(data.totalExpenses).toBe(500);
    expect(data.totalIncome).toBe(5000);
    expect(data.remainingBudget).toBe(4500);
    expect(data.highestExpenseCategory).toEqual({ category: 'غذا', totalAmount: 300, count: 1 });
  });

  it('combines expenses and income, sorts by date desc, and slices to 5', async () => {
    const older = new Expense(1, 100, 'غذا', 'a', new Date('2026-01-01T00:00:00.000Z'));
    const newer = new Income(2, 200, 'حقوق', 'b', new Date('2026-01-10T00:00:00.000Z'));

    expenseService.getTotalExpenses.mockResolvedValue(100);
    expenseService.getHighestExpenseCategory.mockResolvedValue(null);
    expenseService.getAllExpenses.mockResolvedValue([older]);

    incomeService.getTotalIncome.mockResolvedValue(200);
    incomeService.getAllIncome.mockResolvedValue([newer]);

    budgetService.getRemainingBudget.mockResolvedValue(100);

    const res = mockRes();
    await controller.getSummary(mockReq(), res);

    const { data } = res.json.mock.calls[0][0] as {
      data: { recentTransactions: Array<{ type: string; date: string }> };
    };
    // newer income should be first
    expect(data.recentTransactions[0].type).toBe('income');
    expect(data.recentTransactions[1].type).toBe('expense');
    expect(data.recentTransactions).toHaveLength(2);
  });

  it('returns 500 when any service throws', async () => {
    expenseService.getTotalExpenses.mockRejectedValue(new Error('db down'));
    const res = mockRes();
    await controller.getSummary(mockReq(), res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
