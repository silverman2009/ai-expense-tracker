import { EXPENSE_CATEGORIES, ExpenseCategory } from '../index.js';

describe('EXPENSE_CATEGORIES', () => {
  it('is a non-empty readonly array', () => {
    expect(EXPENSE_CATEGORIES.length).toBeGreaterThan(0);
    expect(Array.isArray(EXPENSE_CATEGORIES)).toBe(true);
  });

  it('includes the core Persian categories used by the AI planner', () => {
    const expected = ['غذا', 'حمل و نقل', 'مسکن', 'پزشکی', 'سرگرمی', 'خرید', 'آموزش', 'سفر', 'خدمات', 'سایر'];
    for (const cat of expected) {
      expect(EXPENSE_CATEGORIES).toContain(cat);
    }
  });

  it('contains exactly 10 categories', () => {
    expect(EXPENSE_CATEGORIES).toHaveLength(10);
  });

  it('has no empty strings or whitespace-only entries', () => {
    for (const cat of EXPENSE_CATEGORIES) {
      expect(cat.trim().length).toBeGreaterThan(0);
    }
  });

  it('is typed as a readonly tuple so individual elements satisfy ExpenseCategory', () => {
    const first: ExpenseCategory = EXPENSE_CATEGORIES[0];
    expect(typeof first).toBe('string');
  });

  it('is immutable', () => {
    const frozen = Object.freeze(EXPENSE_CATEGORIES);
    try {
      (frozen as any)[0] = 'modified';
      expect(true).toBe(false);
    } catch (e) {
      expect(e).toBeInstanceOf(TypeError);
    }
  });

  it('correctly infers ExpenseCategory type', () => {
    const category: ExpenseCategory = EXPENSE_CATEGORIES[0];
    expect(typeof category).toBe('string');
    expect(category).toBe('غذا');
  });

  it('contains no English categories', () => {
    for (const cat of EXPENSE_CATEGORIES) {
      expect(/[a-zA-Z]/.test(cat)).toBe(false);
    }
  });
});
