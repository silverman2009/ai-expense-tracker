import { jest } from '@jest/globals';
import { BudgetService } from '../application/services/budget.service.js';
import { Budget } from '../domain/entities/budget.entity.js';
import { Expense } from '../domain/entities/expense.entity.js';
import type { IBudgetRepository } from '../domain/repositories/budget.repository.js';
import type { IExpenseRepository } from '../domain/repositories/expense.repository.js';

function createMockBudgetRepo(): jest.Mocked<IBudgetRepository> {
  return {
    create: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    findByCategory: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    getTotalBudget: jest.fn(),
  };
}

function createMockExpenseRepo(): jest.Mocked<IExpenseRepository> {
  return {
    create: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    search: jest.fn(),
    findByDateRange: jest.fn(),
    getTotalByDateRange: jest.fn(),
    getCategoryTotals: jest.fn(),
  };
}

const baseDto = {
  category: 'غذا',
  amount: 1000000,
  period: 'monthly' as const,
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: '2026-01-31T00:00:00.000Z',
};

describe('BudgetService', () => {
  let budgetRepo: jest.Mocked<IBudgetRepository>;
  let expenseRepo: jest.Mocked<IExpenseRepository>;
  let service: BudgetService;

  beforeEach(() => {
    budgetRepo = createMockBudgetRepo();
    expenseRepo = createMockExpenseRepo();
    service = new BudgetService(budgetRepo, expenseRepo);
  });

  describe('createBudget()', () => {
    it('constructs a Budget and delegates to repo.create', async () => {
      const persisted = new Budget(
        1,
        'غذا',
        1000000,
        'monthly',
        new Date(baseDto.startDate),
        new Date(baseDto.endDate)
      );
      budgetRepo.create.mockResolvedValue(persisted);

      const result = await service.createBudget(baseDto);

      const [entity] = budgetRepo.create.mock.calls[0];
      expect(entity).toBeInstanceOf(Budget);
      expect(entity.amount).toBe(1000000);
      expect(entity.category).toBe('غذا');
      expect(entity.period).toBe('monthly');
      expect(entity.id).toBeNull();
      expect(result).toBe(persisted);
    });
  });

  describe('getAllBudgets()', () => {
    it('returns the repository list', async () => {
      const list = [
        new Budget(1, 'غذا', 100, 'monthly', new Date(), new Date()),
      ];
      budgetRepo.findAll.mockResolvedValue(list);
      expect(await service.getAllBudgets()).toBe(list);
    });
  });

  describe('getTotalBudget()', () => {
    it('delegates to repo.getTotalBudget', async () => {
      budgetRepo.getTotalBudget.mockResolvedValue(5000);
      expect(await service.getTotalBudget()).toBe(5000);
    });
  });

  describe('updateBudget()', () => {
    it('throws when the budget does not exist', async () => {
      budgetRepo.findById.mockResolvedValue(null);
      await expect(service.updateBudget(9, { amount: 200 })).rejects.toThrow(
        'بودجه یافت نشد'
      );
      expect(budgetRepo.update).not.toHaveBeenCalled();
    });

    it('merges dto over existing fields and persists', async () => {
      const existing = new Budget(
        9,
        'غذا',
        100,
        'monthly',
        new Date('2026-01-01T00:00:00.000Z'),
        new Date('2026-01-31T00:00:00.000Z')
      );
      const updated = new Budget(
        9,
        'سفر',
        300,
        'weekly',
        new Date('2026-01-01T00:00:00.000Z'),
        new Date('2026-01-07T00:00:00.000Z')
      );
      budgetRepo.findById.mockResolvedValue(existing);
      budgetRepo.update.mockResolvedValue(updated);

      const result = await service.updateBudget(9, {
        category: 'سفر',
        amount: 300,
        period: 'weekly',
        endDate: '2026-01-07T00:00:00.000Z',
      });

      const [id, entity] = budgetRepo.update.mock.calls[0];
      expect(id).toBe(9);
      // provided values override existing
      expect(entity.category).toBe('سفر');
      expect(entity.amount).toBe(300);
      expect(entity.period).toBe('weekly');
      // omitted values fall back to existing
      expect(entity.startDate).toEqual(new Date('2026-01-01T00:00:00.000Z'));
      expect(result).toBe(updated);
    });
  });

  describe('deleteBudget()', () => {
    it('throws when the budget does not exist', async () => {
      budgetRepo.findById.mockResolvedValue(null);
      await expect(service.deleteBudget(9)).rejects.toThrow('بودجه یافت نشد');
      expect(budgetRepo.delete).not.toHaveBeenCalled();
    });

    it('deletes when the budget exists', async () => {
      budgetRepo.findById.mockResolvedValue(
        new Budget(9, 'غذا', 100, 'monthly', new Date(), new Date())
      );
      budgetRepo.delete.mockResolvedValue(undefined);
      await service.deleteBudget(9);
      expect(budgetRepo.delete).toHaveBeenCalledWith(9);
    });
  });

  describe('getRemainingBudget()', () => {
    it('subtracts total expenses from total budget', async () => {
      budgetRepo.getTotalBudget.mockResolvedValue(2000);
      expenseRepo.findAll.mockResolvedValue([
        new Expense(1, 300, 'غذا', 'a', new Date()),
        new Expense(2, 700, 'سفر', 'b', new Date()),
      ]);
      expect(await service.getRemainingBudget()).toBe(1000);
    });
  });

  describe('getRemainingBudgetByCategory()', () => {
    it('aggregates budgets per category and subtracts spending', async () => {
      budgetRepo.findAll.mockResolvedValue([
        // two budgets for the same category should sum
        new Budget(1, 'غذا', 1000, 'monthly', new Date(), new Date()),
        new Budget(2, 'غذا', 500, 'monthly', new Date(), new Date()),
        // a category with no spending
        new Budget(3, 'سفر', 800, 'monthly', new Date(), new Date()),
      ]);
      expenseRepo.getCategoryTotals.mockResolvedValue([
        { category: 'غذا', totalAmount: 700, count: 3 },
      ]);

      const result = await service.getRemainingBudgetByCategory();

      expect(result).toEqual({ غذا: 800, سفر: 800 });
    });

    it('returns empty object when there are no budgets', async () => {
      budgetRepo.findAll.mockResolvedValue([]);
      expenseRepo.getCategoryTotals.mockResolvedValue([]);
      expect(await service.getRemainingBudgetByCategory()).toEqual({});
    });
  });
});
