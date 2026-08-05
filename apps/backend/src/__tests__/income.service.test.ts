import { jest } from '@jest/globals';
import { IncomeService } from '../application/services/income.service.js';
import { Income } from '../domain/entities/income.entity.js';
import type { IIncomeRepository } from '../domain/repositories/income.repository.js';

function createMockRepo(): jest.Mocked<IIncomeRepository> {
  return {
    create: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    findByDateRange: jest.fn(),
    getTotalByDateRange: jest.fn(),
  };
}

const baseDto = {
  amount: 5000000,
  source: 'حقوق',
  description: 'حقوق ماهانه',
  date: '2026-01-31T00:00:00.000Z',
};

describe('IncomeService', () => {
  let repo: jest.Mocked<IIncomeRepository>;
  let service: IncomeService;

  beforeEach(() => {
    repo = createMockRepo();
    service = new IncomeService(repo);
  });

  describe('createIncome()', () => {
    it('constructs an Income and delegates to repo.create', async () => {
      const persisted = new Income(1, 5000000, 'حقوق', 'حقوق ماهانه', new Date(baseDto.date));
      repo.create.mockResolvedValue(persisted);

      const result = await service.createIncome(baseDto);

      expect(repo.create).toHaveBeenCalledTimes(1);
      const [entity] = repo.create.mock.calls[0];
      expect(entity).toBeInstanceOf(Income);
      expect(entity.amount).toBe(5000000);
      expect(entity.source).toBe('حقوق');
      expect(entity.id).toBeNull(); // not yet persisted when handed to repo
      expect(result).toBe(persisted);
    });
  });

  describe('getAllIncome()', () => {
    it('returns the repository list', async () => {
      const list = [new Income(1, 100, 'فروش', 'a', new Date())];
      repo.findAll.mockResolvedValue(list);
      expect(await service.getAllIncome()).toBe(list);
    });
  });

  describe('getTotalIncome()', () => {
    it('uses repo.getTotalByDateRange when both bounds are provided', async () => {
      const start = new Date('2026-01-01T00:00:00.000Z');
      const end = new Date('2026-01-31T00:00:00.000Z');
      repo.getTotalByDateRange.mockResolvedValue(9000);

      const total = await service.getTotalIncome(start, end);

      expect(repo.getTotalByDateRange).toHaveBeenCalledWith(start, end);
      expect(total).toBe(9000);
      expect(repo.findAll).not.toHaveBeenCalled();
    });

    it('falls back to summing findAll() when no date range is given', async () => {
      repo.findAll.mockResolvedValue([
        new Income(1, 1000, 'فروش', 'a', new Date()),
        new Income(2, 500, 'پاداش', 'b', new Date()),
      ]);

      const total = await service.getTotalIncome();
      expect(total).toBe(1500);
      expect(repo.getTotalByDateRange).not.toHaveBeenCalled();
    });
  });
});
