import { jest } from '@jest/globals';
import { ToolRegistry } from '../application/services/tool-registry.service.js';
import type { ExpenseService } from '../application/services/expense.service.js';
import type { IncomeService } from '../application/services/income.service.js';
import type { BudgetService } from '../application/services/budget.service.js';

function createMockExpenseService(): jest.Mocked<ExpenseService> {
  return {
    createExpense: jest.fn(),
    updateExpense: jest.fn(),
    deleteExpense: jest.fn(),
    getAllExpenses: jest.fn(),
    searchExpenses: jest.fn(),
    getTotalExpenses: jest.fn(),
    comparePeriods: jest.fn(),
    getHighestExpenseCategory: jest.fn(),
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
    getRemainingBudget: jest.fn(),
  } as unknown as jest.Mocked<BudgetService>;
}

const ALL_TOOL_NAMES = [
  'createExpense',
  'updateExpense',
  'deleteExpense',
  'listExpenses',
  'createIncome',
  'listIncome',
  'searchTransactions',
  'calculateTotal',
  'comparePeriods',
  'findHighestExpenseCategory',
  'createBudget',
  'showRemainingBudget',
];

let registry: ToolRegistry;
let expenseService: jest.Mocked<ExpenseService>;
let incomeService: jest.Mocked<IncomeService>;
let budgetService: jest.Mocked<BudgetService>;

beforeEach(() => {
  expenseService = createMockExpenseService();
  incomeService = createMockIncomeService();
  budgetService = createMockBudgetService();
  registry = new ToolRegistry(expenseService, incomeService, budgetService);
});

describe('ToolRegistry', () => {
  describe('getAvailableTools', () => {
    it('returns all 12 tool names', () => {
      const tools = registry.getAvailableTools();
      expect(tools).toHaveLength(12);
      for (const name of ALL_TOOL_NAMES) {
        expect(tools).toContain(name);
      }
    });
  });

  describe('executeTool', () => {
    it('returns error for unknown tool', async () => {
      const result = await registry.executeTool('unknownTool', {});
      expect(result.success).toBe(false);
      expect(result.error).toContain('یافت نشد');
    });

    it('returns error when tool throws Error', async () => {
      expenseService.getAllExpenses.mockRejectedValueOnce(new Error('DB error'));
      const result = await registry.executeTool('listExpenses', {});
      expect(result.success).toBe(false);
      expect(result.error).toBe('DB error');
    });

    it('wraps non-Error throws into generic message', async () => {
      expenseService.getAllExpenses.mockRejectedValueOnce('string error');
      const result = await registry.executeTool('listExpenses', {});
      expect(result.success).toBe(false);
      expect(result.error).toBe('خطای ناشناخته');
    });
  });

  // ── Expense tools ──────────────────────────────────────────────────

  describe('createExpense', () => {
    it('delegates args to expenseService.createExpense', async () => {
      expenseService.createExpense.mockResolvedValueOnce({ id: 1 } as never);
      const result = await registry.executeTool('createExpense', {
        amount: 100,
        category: 'food',
        description: 'lunch',
        date: '2025-01-01',
      });
      expect(result.success).toBe(true);
      expect(expenseService.createExpense).toHaveBeenCalledWith({
        amount: 100,
        category: 'food',
        description: 'lunch',
        date: '2025-01-01',
      });
    });

    it('converts date "today" to ISO string', async () => {
      const before = Date.now();
      expenseService.createExpense.mockResolvedValueOnce({ id: 1 } as never);

      await registry.executeTool('createExpense', {
        amount: 50,
        category: 'transport',
        description: 'taxi',
        date: 'today',
      });

      const calledDate = (expenseService.createExpense.mock.calls[0] as any)[0].date;
      const dateVal = new Date(calledDate).getTime();
      expect(dateVal).toBeGreaterThanOrEqual(before);
      expect(dateVal).toBeLessThanOrEqual(Date.now() + 1000);
    });
  });

  describe('updateExpense', () => {
    it('delegates id + fields to expenseService.updateExpense', async () => {
      expenseService.updateExpense.mockResolvedValueOnce({ id: 1 } as never);
      const result = await registry.executeTool('updateExpense', {
        id: 1,
        amount: 200,
      });
      expect(result.success).toBe(true);
      expect(expenseService.updateExpense).toHaveBeenCalledWith(1, {
        amount: 200,
        category: undefined,
        description: undefined,
        date: undefined,
      });
    });
  });

  describe('deleteExpense', () => {
    it('delegates id to expenseService.deleteExpense', async () => {
      expenseService.deleteExpense.mockResolvedValueOnce(true);
      const result = await registry.executeTool('deleteExpense', { id: 5 });
      expect(result.success).toBe(true);
      expect(expenseService.deleteExpense).toHaveBeenCalledWith(5);
    });
  });

  describe('listExpenses', () => {
    it('calls getAllExpenses with no filters', async () => {
      expenseService.getAllExpenses.mockResolvedValueOnce([]);
      const result = await registry.executeTool('listExpenses', {});
      expect(result.success).toBe(true);
      expect(expenseService.getAllExpenses).toHaveBeenCalled();
    });

    it('calls getAllExpenses even with filter args', async () => {
      expenseService.getAllExpenses.mockResolvedValueOnce([]);
      await registry.executeTool('listExpenses', { category: 'food' });
      expect(expenseService.getAllExpenses).toHaveBeenCalled();
    });
  });

  // ── Income tools ───────────────────────────────────────────────────

  describe('createIncome', () => {
    it('delegates args to incomeService.createIncome', async () => {
      incomeService.createIncome.mockResolvedValueOnce({ id: 1 } as never);
      const result = await registry.executeTool('createIncome', {
        amount: 5000,
        source: 'salary',
        description: 'monthly',
        date: '2025-01-01',
      });
      expect(result.success).toBe(true);
      expect(incomeService.createIncome).toHaveBeenCalledWith({
        amount: 5000,
        source: 'salary',
        description: 'monthly',
        date: '2025-01-01',
      });
    });

    it('converts date "today" to ISO string', async () => {
      const before = Date.now();
      incomeService.createIncome.mockResolvedValueOnce({ id: 1 } as never);

      await registry.executeTool('createIncome', {
        amount: 100,
        source: 'freelance',
        description: 'project',
        date: 'today',
      });

      const calledDate = (incomeService.createIncome.mock.calls[0] as any)[0].date;
      const dateVal = new Date(calledDate).getTime();
      expect(dateVal).toBeGreaterThanOrEqual(before);
      expect(dateVal).toBeLessThanOrEqual(Date.now() + 1000);
    });
  });

  describe('listIncome', () => {
    it('delegates to incomeService.getAllIncome', async () => {
      incomeService.getAllIncome.mockResolvedValueOnce([]);
      const result = await registry.executeTool('listIncome', {});
      expect(result.success).toBe(true);
      expect(incomeService.getAllIncome).toHaveBeenCalled();
    });
  });

  // ── Search tools ───────────────────────────────────────────────────

  describe('searchTransactions', () => {
    it('delegates query to expenseService.searchExpenses', async () => {
      expenseService.searchExpenses.mockResolvedValueOnce([]);
      const result = await registry.executeTool('searchTransactions', { query: 'grocery' });
      expect(result.success).toBe(true);
      expect(expenseService.searchExpenses).toHaveBeenCalledWith('grocery');
    });
  });

  // ── Report tools ───────────────────────────────────────────────────

  describe('calculateTotal', () => {
    it('routes type "expenses" to expenseService.getTotalExpenses', async () => {
      expenseService.getTotalExpenses.mockResolvedValueOnce(1000);
      const result = await registry.executeTool('calculateTotal', {
        type: 'expenses',
        startDate: '2025-01-01',
        endDate: '2025-12-31',
      });
      expect(result.success).toBe(true);
      expect(expenseService.getTotalExpenses).toHaveBeenCalledWith(
        expect.any(Date),
        expect.any(Date),
      );
    });

    it('routes type "income" to incomeService.getTotalIncome', async () => {
      incomeService.getTotalIncome.mockResolvedValueOnce(5000);
      const result = await registry.executeTool('calculateTotal', {
        type: 'income',
      });
      expect(result.success).toBe(true);
      expect(incomeService.getTotalIncome).toHaveBeenCalledWith(undefined, undefined);
    });

    it('returns error for invalid type', async () => {
      const result = await registry.executeTool('calculateTotal', { type: 'invalid' });
      expect(result.success).toBe(false);
      expect(result.error).toBe('نوع نامعتبر');
    });
  });

  describe('comparePeriods', () => {
    it('converts 4 date strings to Dates and delegates', async () => {
      const fakeResult = {
        period1: { startDate: '2025-01-01', endDate: '2025-06-30', totalExpenses: 100 },
        period2: { startDate: '2025-07-01', endDate: '2025-12-31', totalExpenses: 200 },
        expenseDifference: -100,
      };
      expenseService.comparePeriods.mockResolvedValueOnce(fakeResult as never);
      const result = await registry.executeTool('comparePeriods', {
        period1Start: '2025-01-01',
        period1End: '2025-06-30',
        period2Start: '2025-07-01',
        period2End: '2025-12-31',
      });
      expect(result.success).toBe(true);
      expect(expenseService.comparePeriods).toHaveBeenCalledWith(
        new Date('2025-01-01'),
        new Date('2025-06-30'),
        new Date('2025-07-01'),
        new Date('2025-12-31'),
      );
    });
  });

  // ── Analysis tools ─────────────────────────────────────────────────

  describe('findHighestExpenseCategory', () => {
    it('delegates to expenseService.getHighestExpenseCategory', async () => {
      const fakeResult = { category: 'food', totalAmount: 80000, count: 12 };
      expenseService.getHighestExpenseCategory.mockResolvedValueOnce(fakeResult as never);
      const result = await registry.executeTool('findHighestExpenseCategory', {});
      expect(result.success).toBe(true);
      expect(expenseService.getHighestExpenseCategory).toHaveBeenCalled();
    });
  });

  // ── Budget tools ───────────────────────────────────────────────────

  describe('createBudget', () => {
    it('delegates args to budgetService.createBudget', async () => {
      budgetService.createBudget.mockResolvedValueOnce({ id: 1 } as never);
      const result = await registry.executeTool('createBudget', {
        category: 'food',
        amount: 500,
        period: 'monthly',
        startDate: '2025-01-01',
        endDate: '2025-01-31',
      });
      expect(result.success).toBe(true);
      expect(budgetService.createBudget).toHaveBeenCalledWith({
        category: 'food',
        amount: 500,
        period: 'monthly',
        startDate: '2025-01-01',
        endDate: '2025-01-31',
      });
    });
  });

  describe('showRemainingBudget', () => {
    it('delegates to budgetService.getRemainingBudget', async () => {
      budgetService.getRemainingBudget.mockResolvedValueOnce(150000);
      const result = await registry.executeTool('showRemainingBudget', {});
      expect(result.success).toBe(true);
      expect(budgetService.getRemainingBudget).toHaveBeenCalled();
    });
  });
});
