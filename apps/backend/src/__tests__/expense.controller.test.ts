import { jest } from '@jest/globals';
import { ExpenseController } from '../presentation/controllers/expense.controller.js';
import { Expense } from '../domain/entities/expense.entity.js';
import type { ExpenseService } from '../application/services/expense.service.js';

/**
 * Helpers to build lightweight Express-like request / response stubs.
 */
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

function makeExpense(id = 1) {
  return new Expense(id, 500, 'غذا', 'توضیح', new Date('2026-01-01T00:00:00.000Z'));
}

function createMockService(): jest.Mocked<ExpenseService> {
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

describe('ExpenseController', () => {
  let service: jest.Mocked<ExpenseService>;
  let controller: ExpenseController;

  beforeEach(() => {
    service = createMockService();
    controller = new ExpenseController(service);
  });

  describe('create()', () => {
    it('returns 201 with the created expense', async () => {
      const expense = makeExpense();
      service.createExpense.mockResolvedValue(expense);

      const req = mockReq({ body: { amount: 500, category: 'غذا', description: 'توضیح', date: '2026-01-01T00:00:00.000Z' } });
      const res = mockRes();
      await controller.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: expense.toJSON() });
    });

    it('returns 400 when the service throws', async () => {
      service.createExpense.mockRejectedValue(new Error('مبلغ نامعتبر'));
      const res = mockRes();
      await controller.create(mockReq(), res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, error: 'مبلغ نامعتبر' })
      );
    });
  });

  describe('getAll()', () => {
    it('returns all expenses', async () => {
      const list = [makeExpense()];
      service.getAllExpenses.mockResolvedValue(list);

      const res = mockRes();
      await controller.getAll(mockReq(), res);

      expect(res.json).toHaveBeenCalledWith({ success: true, data: list.map((e) => e.toJSON()) });
    });

    it('returns 500 on unexpected error', async () => {
      service.getAllExpenses.mockRejectedValue(new Error('db down'));
      const res = mockRes();
      await controller.getAll(mockReq(), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('getById()', () => {
    it('returns 200 with the expense', async () => {
      service.getExpenseById.mockResolvedValue(makeExpense(3));
      const res = mockRes();
      await controller.getById(mockReq({ params: { id: '3' } }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: expect.objectContaining({ id: 3 }) });
    });

    it('returns 404 when not found', async () => {
      service.getExpenseById.mockResolvedValue(null);
      const res = mockRes();
      await controller.getById(mockReq({ params: { id: '99' } }), res);
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('update()', () => {
    it('returns 200 with the updated expense', async () => {
      const updated = makeExpense(1);
      service.updateExpense.mockResolvedValue(updated);
      const res = mockRes();
      await controller.update(
        mockReq({ params: { id: '1' }, body: { amount: 200 } }),
        res
      );
      expect(res.json).toHaveBeenCalledWith({ success: true, data: updated.toJSON() });
    });

    it('returns 404 when the expense does not exist', async () => {
      service.updateExpense.mockResolvedValue(null);
      const res = mockRes();
      await controller.update(
        mockReq({ params: { id: '5' }, body: { amount: 200 } }),
        res
      );
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('delete()', () => {
    it('returns success message when deleted', async () => {
      service.deleteExpense.mockResolvedValue(true);
      const res = mockRes();
      await controller.delete(mockReq({ params: { id: '1' } }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, message: 'هزینه با موفقیت حذف شد' });
    });

    it('returns 404 when nothing was deleted', async () => {
      service.deleteExpense.mockResolvedValue(false);
      const res = mockRes();
      await controller.delete(mockReq({ params: { id: '99' } }), res);
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('search()', () => {
    it('returns 400 when the query parameter is missing', async () => {
      const res = mockRes();
      await controller.search(mockReq({ query: {} }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('returns matching expenses for a valid query', async () => {
      const list = [makeExpense()];
      service.searchExpenses.mockResolvedValue(list);
      const res = mockRes();
      await controller.search(mockReq({ query: { q: 'غذا' } }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: list.map((e) => e.toJSON()) });
    });
  });

  describe('getCategoryTotals()', () => {
    it('returns the category breakdown', async () => {
      const totals = [{ category: 'غذا', totalAmount: 1000, count: 2 }];
      service.getCategoryTotals.mockResolvedValue(totals);
      const res = mockRes();
      await controller.getCategoryTotals(mockReq(), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: totals });
    });
  });

  describe('comparePeriods()', () => {
    it('returns the comparison result', async () => {
      const result = {
        period1: { startDate: '2026-01-01', endDate: '2026-01-31', totalExpenses: 100 },
        period2: { startDate: '2026-02-01', endDate: '2026-02-28', totalExpenses: 50 },
        expenseDifference: 50,
      };
      service.comparePeriods.mockResolvedValue(result as never);
      const res = mockRes();
      await controller.comparePeriods(
        mockReq({
          body: {
            period1Start: '2026-01-01',
            period1End: '2026-01-31',
            period2Start: '2026-02-01',
            period2End: '2026-02-28',
          },
        }),
        res
      );
      expect(res.json).toHaveBeenCalledWith({ success: true, data: result });
    });
  });
});
