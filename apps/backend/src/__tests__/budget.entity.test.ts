import { Budget, BudgetPeriod } from '../domain/entities/budget.entity.js';

describe('Budget Entity', () => {
  const start = new Date('2026-01-01T00:00:00.000Z');
  const end = new Date('2026-01-31T23:59:59.000Z');

  describe('construction & validation', () => {
    it('creates a valid budget with all properties', () => {
      const budget = new Budget(1, 'غذا', 1000000, 'monthly', start, end);

      expect(budget.id).toBe(1);
      expect(budget.category).toBe('غذا');
      expect(budget.amount).toBe(1000000);
      expect(budget.period).toBe('monthly');
      expect(budget.startDate).toBe(start);
      expect(budget.endDate).toBe(end);
      expect(budget.createdAt).toBeInstanceOf(Date);
      expect(budget.updatedAt).toBeInstanceOf(Date);
    });

    it('accepts all valid periods', () => {
      const periods: BudgetPeriod[] = ['monthly', 'weekly', 'yearly'];
      for (const period of periods) {
        expect(() => new Budget(null, 'غذا', 100, period, start, end)).not.toThrow();
      }
    });

    it('allows a null id (not yet persisted)', () => {
      const budget = new Budget(null, 'غذا', 100, 'monthly', start, end);
      expect(budget.id).toBeNull();
    });

    it('throws when amount is zero', () => {
      expect(() => new Budget(1, 'غذا', 0, 'monthly', start, end)).toThrow(
        'مبلغ بودجه باید بزرگتر از صفر باشد'
      );
    });

    it('throws when amount is negative', () => {
      expect(() => new Budget(1, 'غذا', -1, 'monthly', start, end)).toThrow(
        'مبلغ بودجه باید بزرگتر از صفر باشد'
      );
    });

    it('throws when category is empty', () => {
      expect(() => new Budget(1, '', 100, 'monthly', start, end)).toThrow(
        'دسته‌بندی بودجه الزامی است'
      );
    });

    it('throws when category is only whitespace', () => {
      expect(() => new Budget(1, '   ', 100, 'monthly', start, end)).toThrow(
        'دسته‌بندی بودجه الزامی است'
      );
    });

    it('throws when period is invalid', () => {
      // cast to bypass the union type check; the runtime invariant must still fire
      const invalidPeriod = 'daily' as unknown as BudgetPeriod;
      expect(() => new Budget(1, 'غذا', 100, invalidPeriod, start, end)).toThrow(
        'دوره بودجه نامعتبر است'
      );
    });

    it('throws when startDate is after endDate', () => {
      expect(
        () => new Budget(1, 'غذا', 100, 'monthly', end, start)
      ).toThrow('تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد');
    });
  });

  describe('toJSON()', () => {
    it('serializes to a plain object with ISO date strings', () => {
      const budget = new Budget(
        5,
        'سرگرمی',
        200000,
        'weekly',
        new Date('2026-01-01T00:00:00.000Z'),
        new Date('2026-01-07T00:00:00.000Z'),
        new Date('2026-01-01T01:00:00.000Z'),
        new Date('2026-01-01T02:00:00.000Z')
      );

      expect(budget.toJSON()).toEqual({
        id: 5,
        category: 'سرگرمی',
        amount: 200000,
        period: 'weekly',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-07T00:00:00.000Z',
        createdAt: '2026-01-01T01:00:00.000Z',
        updatedAt: '2026-01-01T02:00:00.000Z',
      });
    });
  });

  describe('fromRow()', () => {
    it('builds a budget from a snake_case database row', () => {
      const row = {
        id: 8,
        category: 'مسکن',
        amount: 500000,
        period: 'yearly',
        start_date: '2026-01-01T00:00:00.000Z',
        end_date: '2026-12-31T00:00:00.000Z',
        created_at: '2026-01-01T01:00:00.000Z',
        updated_at: '2026-01-01T02:00:00.000Z',
      };

      const budget = Budget.fromRow(row);
      expect(budget.id).toBe(8);
      expect(budget.amount).toBe(500000);
      expect(budget.period).toBe('yearly');
      expect(budget.startDate).toEqual(new Date('2026-01-01T00:00:00.000Z'));
      expect(budget.endDate).toEqual(new Date('2026-12-31T00:00:00.000Z'));
    });
  });
});
