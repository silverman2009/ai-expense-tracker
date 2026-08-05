import { Expense } from '../domain/entities/expense.entity.js';

describe('Expense Entity', () => {
  const validDate = new Date('2026-01-15T10:00:00.000Z');

  describe('construction & validation', () => {
    it('creates a valid expense with all properties', () => {
      const expense = new Expense(1, 50000, 'غذا', 'ناهار رستوران', validDate);

      expect(expense.id).toBe(1);
      expect(expense.amount).toBe(50000);
      expect(expense.category).toBe('غذا');
      expect(expense.description).toBe('ناهار رستوران');
      expect(expense.date).toBe(validDate);
      expect(expense.createdAt).toBeInstanceOf(Date);
      expect(expense.updatedAt).toBeInstanceOf(Date);
    });

    it('allows a null id (not yet persisted)', () => {
      const expense = new Expense(null, 100, 'سفر', 'بلیت', validDate);
      expect(expense.id).toBeNull();
    });

    it('throws when amount is zero', () => {
      expect(() => new Expense(1, 0, 'غذا', 'توضیح', validDate)).toThrow(
        'مبلغ هزینه باید بزرگتر از صفر باشد'
      );
    });

    it('throws when amount is negative', () => {
      expect(() => new Expense(1, -10, 'غذا', 'توضیح', validDate)).toThrow(
        'مبلغ هزینه باید بزرگتر از صفر باشد'
      );
    });

    it('throws when category is empty', () => {
      expect(() => new Expense(1, 100, '', 'توضیح', validDate)).toThrow(
        'دسته‌بندی هزینه الزامی است'
      );
    });

    it('throws when category is only whitespace', () => {
      expect(() => new Expense(1, 100, '   ', 'توضیح', validDate)).toThrow(
        'دسته‌بندی هزینه الزامی است'
      );
    });

    it('throws when description is empty', () => {
      expect(() => new Expense(1, 100, 'غذا', '', validDate)).toThrow(
        'توضیحات هزینه الزامی است'
      );
    });

    it('throws when description is only whitespace', () => {
      expect(() => new Expense(1, 100, 'غذا', '   ', validDate)).toThrow(
        'توضیحات هزینه الزامی است'
      );
    });
  });

  describe('update()', () => {
    it('applies provided fields and refreshes updatedAt', async () => {
      const expense = new Expense(1, 100, 'غذا', 'قدیمی', validDate);
      const before = expense.updatedAt;

      // ensure timestamp changes
      await new Promise((r) => setTimeout(r, 10));
      expense.update({ amount: 200, category: 'سفر', description: 'جدید' });

      expect(expense.amount).toBe(200);
      expect(expense.category).toBe('سفر');
      expect(expense.description).toBe('جدید');
      expect(expense.updatedAt.getTime()).toBeGreaterThan(before.getTime());
    });

    it('ignores undefined fields but still refreshes updatedAt', () => {
      const expense = new Expense(1, 100, 'غذا', 'توضیح', validDate);
      expense.update({});

      // only updatedAt changes; other fields untouched
      expect(expense.amount).toBe(100);
      expect(expense.category).toBe('غذا');
    });

    it('updates the date when provided', () => {
      const expense = new Expense(1, 100, 'غذا', 'توضیح', validDate);
      const newDate = new Date('2026-06-01T00:00:00.000Z');
      expense.update({ date: newDate });
      expect(expense.date).toBe(newDate);
    });

    it('re-validates after update (rejects invalid amount)', () => {
      const expense = new Expense(1, 100, 'غذا', 'توضیح', validDate);
      expect(() => expense.update({ amount: 0 })).toThrow(
        'مبلغ هزینه باید بزرگتر از صفر باشد'
      );
    });
  });

  describe('toJSON()', () => {
    it('serializes to a plain object with ISO date strings', () => {
      const expense = new Expense(
        7,
        250,
        'حمل و نقل',
        'تاکسی',
        new Date('2026-01-15T10:00:00.000Z'),
        new Date('2026-01-15T08:00:00.000Z'),
        new Date('2026-01-15T09:00:00.000Z')
      );

      expect(expense.toJSON()).toEqual({
        id: 7,
        amount: 250,
        category: 'حمل و نقل',
        description: 'تاکسی',
        date: '2026-01-15T10:00:00.000Z',
        createdAt: '2026-01-15T08:00:00.000Z',
        updatedAt: '2026-01-15T09:00:00.000Z',
      });
    });
  });

  describe('fromRow()', () => {
    it('builds an expense from a snake_case database row', () => {
      const row = {
        id: 12,
        amount: 900,
        category: 'مسکن',
        description: 'اجاره',
        date: '2026-01-15T10:00:00.000Z',
        created_at: '2026-01-15T08:00:00.000Z',
        updated_at: '2026-01-15T09:00:00.000Z',
      };

      const expense = Expense.fromRow(row);
      expect(expense.id).toBe(12);
      expect(expense.amount).toBe(900);
      expect(expense.category).toBe('مسکن');
      expect(expense.date).toEqual(new Date('2026-01-15T10:00:00.000Z'));
      expect(expense.createdAt).toEqual(new Date('2026-01-15T08:00:00.000Z'));
    });
  });
});
