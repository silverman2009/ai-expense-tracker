/**
 * Budget Entity
 *
 * Responsibility: Represents the core Budget domain object.
 * Encapsulates business rules and invariants for budget allocations.
 *
 * Dependencies: None (pure domain object)
 *
 * Usage: Created by application services, persisted via repositories.
 */
export type BudgetPeriod = 'monthly' | 'weekly' | 'yearly';

export class Budget {
  constructor(
    public readonly id: number | null,
    public category: string,
    public amount: number,
    public period: BudgetPeriod,
    public startDate: Date,
    public endDate: Date,
    public readonly createdAt: Date = new Date(),
    public updatedAt: Date = new Date()
  ) {
    this.validate();
  }

  /**
   * Validates the budget invariants.
   * @throws Error if validation fails
   */
  private validate(): void {
    if (this.amount <= 0) {
      throw new Error('مبلغ بودجه باید بزرگتر از صفر باشد');
    }
    if (!this.category || this.category.trim().length === 0) {
      throw new Error('دسته‌بندی بودجه الزامی است');
    }
    if (!this.period || !['monthly', 'weekly', 'yearly'].includes(this.period)) {
      throw new Error('دوره بودجه نامعتبر است');
    }
    if (!this.startDate || !this.endDate) {
      throw new Error('تاریخ شروع و پایان بودجه الزامی است');
    }
    if (this.startDate > this.endDate) {
      throw new Error('تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد');
    }
  }

  /**
   * Converts entity to a plain object for serialization.
   */
  toJSON() {
    return {
      id: this.id,
      category: this.category,
      amount: this.amount,
      period: this.period,
      startDate: this.startDate.toISOString(),
      endDate: this.endDate.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  /**
   * Creates a Budget entity from a database row.
   */
  static fromRow(row: {
    id: number;
    category: string;
    amount: number;
    period: string;
    start_date: string;
    end_date: string;
    created_at: string;
    updated_at: string;
  }): Budget {
    return new Budget(
      row.id,
      row.category,
      row.amount,
      row.period as BudgetPeriod,
      new Date(row.start_date),
      new Date(row.end_date),
      new Date(row.created_at),
      new Date(row.updated_at)
    );
  }
}
