import { Income } from '../domain/entities/income.entity.js';

describe('Income Entity', () => {
  const validDate = new Date('2026-02-01T00:00:00.000Z');

  describe('construction & validation', () => {
    it('creates a valid income with all properties', () => {
      const income = new Income(1, 5000000, 'حقوق', 'حقوق ماهانه', validDate);

      expect(income.id).toBe(1);
      expect(income.amount).toBe(5000000);
      expect(income.source).toBe('حقوق');
      expect(income.description).toBe('حقوق ماهانه');
      expect(income.date).toBe(validDate);
      expect(income.createdAt).toBeInstanceOf(Date);
      expect(income.updatedAt).toBeInstanceOf(Date);
    });

    it('allows a null id (not yet persisted)', () => {
      const income = new Income(null, 100, 'پاداش', 'توضیح', validDate);
      expect(income.id).toBeNull();
    });

    it('throws when amount is zero', () => {
      expect(() => new Income(1, 0, 'حقوق', 'توضیح', validDate)).toThrow(
        'مبلغ درآمد باید بزرگتر از صفر باشد'
      );
    });

    it('throws when amount is negative', () => {
      expect(() => new Income(1, -5, 'حقوق', 'توضیح', validDate)).toThrow(
        'مبلغ درآمد باید بزرگتر از صفر باشد'
      );
    });

    it('throws when source is empty', () => {
      expect(() => new Income(1, 100, '', 'توضیح', validDate)).toThrow(
        'منبع درآمد الزامی است'
      );
    });

    it('throws when source is only whitespace', () => {
      expect(() => new Income(1, 100, '  ', 'توضیح', validDate)).toThrow(
        'منبع درآمد الزامی است'
      );
    });

    it('throws when description is empty', () => {
      expect(() => new Income(1, 100, 'حقوق', '', validDate)).toThrow(
        'توضیحات درآمد الزامی است'
      );
    });

    it('throws when description is only whitespace', () => {
      expect(() => new Income(1, 100, 'حقوق', '   ', validDate)).toThrow(
        'توضیحات درآمد الزامی است'
      );
    });
  });

  describe('toJSON()', () => {
    it('serializes to a plain object with ISO date strings', () => {
      const income = new Income(
        9,
        1000,
        'فروش',
        'فروش محصول',
        new Date('2026-02-01T00:00:00.000Z'),
        new Date('2026-02-01T01:00:00.000Z'),
        new Date('2026-02-01T02:00:00.000Z')
      );

      expect(income.toJSON()).toEqual({
        id: 9,
        amount: 1000,
        source: 'فروش',
        description: 'فروش محصول',
        date: '2026-02-01T00:00:00.000Z',
        createdAt: '2026-02-01T01:00:00.000Z',
        updatedAt: '2026-02-01T02:00:00.000Z',
      });
    });
  });

  describe('fromRow()', () => {
    it('builds an income from a snake_case database row', () => {
      const row = {
        id: 3,
        amount: 750,
        source: 'حقوق',
        description: 'حقوق فروردین',
        date: '2026-02-01T00:00:00.000Z',
        created_at: '2026-02-01T01:00:00.000Z',
        updated_at: '2026-02-01T02:00:00.000Z',
      };

      const income = Income.fromRow(row);
      expect(income.id).toBe(3);
      expect(income.amount).toBe(750);
      expect(income.source).toBe('حقوق');
      expect(income.date).toEqual(new Date('2026-02-01T00:00:00.000Z'));
      expect(income.createdAt).toEqual(new Date('2026-02-01T01:00:00.000Z'));
    });
  });
});
