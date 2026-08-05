import { jest } from '@jest/globals';
import { IncomeController } from '../presentation/controllers/income.controller.js';
import { Income } from '../domain/entities/income.entity.js';
import type { IncomeService } from '../application/services/income.service.js';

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

function createMockService(): jest.Mocked<IncomeService> {
  return {
    createIncome: jest.fn(),
    getAllIncome: jest.fn(),
    getTotalIncome: jest.fn(),
  } as unknown as jest.Mocked<IncomeService>;
}

describe('IncomeController', () => {
  let service: jest.Mocked<IncomeService>;
  let controller: IncomeController;

  beforeEach(() => {
    service = createMockService();
    controller = new IncomeController(service);
  });

  describe('create()', () => {
    it('returns 201 with the created income', async () => {
      const income = new Income(1, 5000, 'حقوق', 'حقوق فروردین', new Date());
      service.createIncome.mockResolvedValue(income);

      const req = mockReq({ body: { amount: 5000, source: 'حقوق', description: 'حقوق فروردین', date: '2026-01-01' } });
      const res = mockRes();
      await controller.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: income.toJSON() });
    });

    it('returns 400 when the service throws', async () => {
      service.createIncome.mockRejectedValue(new Error('مبلغ نامعتبر'));
      const res = mockRes();
      await controller.create(mockReq(), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('getAll()', () => {
    it('returns all income records', async () => {
      const list = [
        new Income(1, 100, 'فروش', 'a', new Date()),
        new Income(2, 200, 'پاداش', 'b', new Date()),
      ];
      service.getAllIncome.mockResolvedValue(list);

      const res = mockRes();
      await controller.getAll(mockReq(), res);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: list.map((i) => i.toJSON()),
      });
    });

    it('returns 500 on unexpected error', async () => {
      service.getAllIncome.mockRejectedValue(new Error('db down'));
      const res = mockRes();
      await controller.getAll(mockReq(), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
