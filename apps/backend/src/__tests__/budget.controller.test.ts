import { jest } from '@jest/globals';
import { BudgetController } from '../presentation/controllers/budget.controller.js';
import { Budget } from '../domain/entities/budget.entity.js';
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

function createMockService(): jest.Mocked<BudgetService> {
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

describe('BudgetController', () => {
  let service: jest.Mocked<BudgetService>;
  let controller: BudgetController;

  beforeEach(() => {
    service = createMockService();
    controller = new BudgetController(service);
  });

  describe('create()', () => {
    it('returns 201 with the created budget', async () => {
      const budget = new Budget(1, 'غذا', 1000000, 'monthly', new Date(), new Date());
      service.createBudget.mockResolvedValue(budget);

      const req = mockReq({
        body: { category: 'غذا', amount: 1000000, period: 'monthly', startDate: '2026-01-01', endDate: '2026-01-31' },
      });
      const res = mockRes();
      await controller.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: budget.toJSON() });
    });

    it('returns 400 when the service throws', async () => {
      service.createBudget.mockRejectedValue(new Error('خطا'));
      const res = mockRes();
      await controller.create(mockReq(), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('getAll()', () => {
    it('returns all budgets', async () => {
      const list = [new Budget(1, 'غذا', 100, 'monthly', new Date(), new Date())];
      service.getAllBudgets.mockResolvedValue(list);
      const res = mockRes();
      await controller.getAll(mockReq(), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: list.map((b) => b.toJSON()) });
    });

    it('returns 500 on unexpected error', async () => {
      service.getAllBudgets.mockRejectedValue(new Error('db down'));
      const res = mockRes();
      await controller.getAll(mockReq(), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('update()', () => {
    it('returns 200 with the updated budget', async () => {
      const budget = new Budget(1, 'غذا', 200, 'weekly', new Date(), new Date());
      service.updateBudget.mockResolvedValue(budget);
      const res = mockRes();
      await controller.update(
        mockReq({ params: { id: '1' }, body: { amount: 200 } }),
        res
      );
      expect(res.json).toHaveBeenCalledWith({ success: true, data: budget.toJSON() });
    });

    it('returns 400 when the service throws (e.g. not found)', async () => {
      service.updateBudget.mockRejectedValue(new Error('بودجه یافت نشد'));
      const res = mockRes();
      await controller.update(
        mockReq({ params: { id: '9' }, body: {} }),
        res
      );
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('delete()', () => {
    it('returns success message on deletion', async () => {
      service.deleteBudget.mockResolvedValue(undefined);
      const res = mockRes();
      await controller.delete(mockReq({ params: { id: '1' } }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, message: 'بودجه با موفقیت حذف شد' });
    });

    it('returns 400 when the service throws', async () => {
      service.deleteBudget.mockRejectedValue(new Error('بودجه یافت نشد'));
      const res = mockRes();
      await controller.delete(mockReq({ params: { id: '9' } }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('getRemaining()', () => {
    it('returns remaining budget by category', async () => {
      service.getRemainingBudgetByCategory.mockResolvedValue({ غذا: 800, سفر: 500 });
      const res = mockRes();
      await controller.getRemaining(mockReq(), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: { غذا: 800, سفر: 500 } });
    });

    it('returns 500 on unexpected error', async () => {
      service.getRemainingBudgetByCategory.mockRejectedValue(new Error('db down'));
      const res = mockRes();
      await controller.getRemaining(mockReq(), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
