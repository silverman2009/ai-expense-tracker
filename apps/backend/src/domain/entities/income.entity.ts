/**
 * Income Entity
 *
 * Responsibility: Represents the core Income domain object.
 * Encapsulates business rules and invariants for income transactions.
 *
 * Dependencies: None (pure domain object)
 *
 * Usage: Created by application services, persisted via repositories.
 */
export class Income {
  constructor(
    public readonly id: number | null,
    public amount: number,
    public source: string,
    public description: string,
    public date: Date,
    public readonly createdAt: Date = new Date(),
    public updatedAt: Date = new Date()
  ) {
    this.validate();
  }

  /**
   * Validates the income invariants.
   * @throws Error if validation fails
   */
  private validate(): void {
    if (this.amount <= 0) {
      throw new Error('مبلغ درآمد باید بزرگتر از صفر باشد');
    }
    if (!this.source || this.source.trim().length === 0) {
      throw new Error('منبع درآمد الزامی است');
    }
    if (!this.description || this.description.trim().length === 0) {
      throw new Error('توضیحات درآمد الزامی است');
    }
    if (!this.date) {
      throw new Error('تاریخ درآمد الزامی است');
    }
  }

  /**
   * Converts entity to a plain object for serialization.
   */
  toJSON() {
    return {
      id: this.id,
      amount: this.amount,
      source: this.source,
      description: this.description,
      date: this.date.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  /**
   * Creates an Income entity from a database row.
   */
  static fromRow(row: {
    id: number;
    amount: number;
    source: string;
    description: string;
    date: string;
    created_at: string;
    updated_at: string;
  }): Income {
    return new Income(
      row.id,
      row.amount,
      row.source,
      row.description,
      new Date(row.date),
      new Date(row.created_at),
      new Date(row.updated_at)
    );
  }
}
