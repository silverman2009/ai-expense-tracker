import { jest } from '@jest/globals';
import { ExpenseService } from '../application/services/expense.service.js';
import { Expense } from '../domain/entities/expense.entity.js';
import type { IExpenseRepository } from '../domain/repositories/expense.repository.js';

/**
 * Builds a mock expense repository with jest.fn() stubs for every method of the
 * IExpenseRepository interface. Keeps each test focused on service behavior.
 */
function createMockRepo(): jest.Mocked<IExpenseRepository> {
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
  amount: 50000,
  category: 'غذا',
  description: 'ناهار',
  date: '2026-01-15T10:00:00.000Z',
};

describe('ExpenseService', () => {
  let repo: jest.Mocked<IExpenseRepository>;
  let service: ExpenseService;

  beforeEach(() => {
    repo = createMockRepo();
    service = new ExpenseService(repo);
  });

  describe('createExpense()', () => {
    it('constructs an Expense and delegates to repo.create', async () => {
      const persisted = new Expense(1, 50000, 'غذا', 'ناهار', new Date(baseDto.date));
      repo.create.mockResolvedValue(persisted);

      const result = await service.createExpense(baseDto);

      expect(repo.create).toHaveBeenCalledTimes(1);
      const [entity] = repo.create.mock.calls[0];
      expect(entity).toBeInstanceOf(Expense);
      expect(entity.amount).toBe(50000);
      expect(entity.category).toBe('غذا');
      expect(entity.id).toBeNull(); // not yet persisted when handed to repo
      expect(result).toBe(persisted);
    });
  });

  describe('getExpenseById()', () => {
    it('delegates to repo.findById', async () => {
      const expense = new Expense(3, 100, 'سفر', 'x', new Date());
      repo.findById.mockResolvedValue(expense);

      const result = await service.getExpenseById(3);
      expect(repo.findById).toHaveBeenCalledWith(3);
      expect(result).toBe(expense);
    });

    it('returns null when not found', async () => {
      repo.findById.mockResolvedValue(null);
      expect(await service.getExpenseById(99)).toBeNull();
    });
  });

  describe('getAllExpenses()', () => {
    it('returns the repository list', async () => {
      const list = [new Expense(1, 100, 'غذا', 'a', new Date())];
      repo.findAll.mockResolvedValue(list);
      expect(await service.getAllExpenses()).toBe(list);
    });
  });

  describe('updateExpense()', () => {
    it('returns null when the expense does not exist', async () => {
      repo.findById.mockResolvedValue(null);
      const result = await service.updateExpense(5, { amount: 200 });
      expect(result).toBeNull();
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('updates fields on the existing entity and persists it', async () => {
      const existing = new Expense(5, 100, 'غذا', 'قدیمی', new Date('2026-01-01T00:00:00.000Z'));
      const updated = new Expense(5, 200, 'سفر', 'جدید', new Date('2026-02-01T00:00:00.000Z'));
      repo.findById.mockResolvedValue(existing);
      repo.update.mockResolvedValue(updated);

      const result = await service.updateExpense(5, {
        amount: 200,
        category: 'سفر',
        description: 'جدید',
        date: '2026-02-01T00:00:00.000Z',
      });

      expect(repo.update).toHaveBeenCalledWith(5, existing);
      expect(existing.amount).toBe(200);
      expect(existing.category).toBe('سفر');
      expect(existing.description).toBe('جدید');
      expect(result).toBe(updated);
    });
  });

  describe('deleteExpense()', () => {
    it('delegates to repo.delete', async () => {
      repo.delete.mockResolvedValue(true);
      expect(await service.deleteExpense(7)).toBe(true);
      expect(repo.delete).toHaveBeenCalledWith(7);
    });
  });

  describe('searchExpenses()', () => {
    it('delegates to repo.search', async () => {
      const list = [new Expense(1, 100, 'غذا', 'a', new Date())];
      repo.search.mockResolvedValue(list);
      expect(await service.searchExpenses('ناهار')).toBe(list);
      expect(repo.search).toHaveBeenCalledWith('ناهار');
    });
  });

  describe('getTotalExpenses()', () => {
    it('uses repo.getTotalByDateRange when both bounds are provided', async () => {
      const start = new Date('2026-01-01T00:00:00.000Z');
      const end = new Date('2026-01-31T00:00:00.000Z');
      repo.getTotalByDateRange.mockResolvedValue(1234);

      const total = await service.getTotalExpenses(start, end);

      expect(repo.getTotalByDateRange).toHaveBeenCalledWith(start, end);
      expect(total).toBe(1234);
      expect(repo.findAll).not.toHaveBeenCalled();
    });

    it('falls back to summing findAll() when no date range is given', async () => {
      repo.findAll.mockResolvedValue([
        new Expense(1, 100, 'غذا', 'a', new Date()),
        new Expense(2, 250, 'سفر', 'b', new Date()),
        new Expense(3, 50, 'خرید', 'c', new Date()),
      ]);

      const total = await service.getTotalExpenses();
      expect(total).toBe(400);
      expect(repo.getTotalByDateRange).not.toHaveBeenCalled();
    });
  });

  describe('getCategoryTotals()', () => {
    it('delegates to repo.getCategoryTotals', async () => {
      const totals = [{ category: 'غذا', totalAmount: 1000, count: 3 }];
      repo.getCategoryTotals.mockResolvedValue(totals);
      expect(await service.getCategoryTotals()).toBe(totals);
    });
  });

  describe('getHighestExpenseCategory()', () => {
    it('returns the first category when totals exist', async () => {
      const totals = [
        { category: 'غذا', totalAmount: 5000, count: 5 },
        { category: 'سفر', totalAmount: 2000, count: 2 },
      ];
      repo.getCategoryTotals.mockResolvedValue(totals);

      expect(await service.getHighestExpenseCategory()).toEqual(totals[0]);
    });

    it('returns null when there are no expenses', async () => {
      repo.getCategoryTotals.mockResolvedValue([]);
      expect(await service.getHighestExpenseCategory()).toBeNull();
    });
  });

  describe('comparePeriods()', () => {
    it('returns totals and the difference between two periods', async () => {
      const p1Start = new Date('2026-01-01T00:00:00.000Z');
      const p1End = new Date('2026-01-31T00:00:00.000Z');
      const p2Start = new Date('2026-02-01T00:00:00.000Z');
      const p2End = new Date('2026-02-28T00:00:00.000Z');

      repo.getTotalByDateRange
        .mockResolvedValueOnce(1000) // period1
        .mockResolvedValueOnce(300); // period2

      const result = await service.comparePeriods(p1Start, p1End, p2Start, p2End);

      expect(repo.getTotalByDateRange).toHaveBeenNthCalledWith(1, p1Start, p1End);
      expect(repo.getTotalByDateRange).toHaveBeenNthCalledWith(2, p2Start, p2End);
      expect(result).toEqual({
        period1: {
          startDate: p1Start.toISOString(),
          endDate: p1End.toISOString(),
          totalExpenses: 1000,
        },
        period2: {
          startDate: p2Start.toISOString(),
          endDate: p2End.toISOString(),
          totalExpenses: 300,
        },
        expenseDifference: 700,
      });
    });
  });
});
