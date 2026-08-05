/**
 * Expense Entity
 *
 * Responsibility: Represents the core Expense domain object.
 * Encapsulates business rules and invariants for expenses.
 *
 * Dependencies: None (pure domain object)
 *
 * Usage: Created by application services, persisted via repositories.
 */
export class Expense {
  constructor(
    public readonly id: number | null,
    public amount: number,
    public category: string,
    public description: string,
    public date: Date,
    public readonly createdAt: Date = new Date(),
    public updatedAt: Date = new Date()
  ) {
    this.validate();
  }

  /**
   * Validates the expense invariants.
   * @throws Error if validation fails
   */
  private validate(): void {
    if (this.amount <= 0) {
      throw new Error('مبلغ هزینه باید بزرگتر از صفر باشد');
    }
    if (!this.category || this.category.trim().length === 0) {
      throw new Error('دسته‌بندی هزینه الزامی است');
    }
    if (!this.description || this.description.trim().length === 0) {
      throw new Error('توضیحات هزینه الزامی است');
    }
    if (!this.date) {
      throw new Error('تاریخ هزینه الزامی است');
    }
  }

  /**
   * Updates expense properties and refreshes updatedAt timestamp.
   */
  update(props: Partial<Pick<Expense, 'amount' | 'category' | 'description' | 'date'>>): void {
    if (props.amount !== undefined) this.amount = props.amount;
    if (props.category !== undefined) this.category = props.category;
    if (props.description !== undefined) this.description = props.description;
    if (props.date !== undefined) this.date = props.date;
    this.updatedAt = new Date();
    this.validate();
  }

  /**
   * Converts entity to a plain object for serialization.
   */
  toJSON() {
    return {
      id: this.id,
      amount: this.amount,
      category: this.category,
      description: this.description,
      date: this.date.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  /**
   * Creates an Expense entity from a database row or DTO.
   */
  static fromRow(row: {
    id: number;
    amount: number;
    category: string;
    description: string;
    date: string;
    created_at: string;
    updated_at: string;
  }): Expense {
    return new Expense(
      row.id,
      row.amount,
      row.category,
      row.description,
      new Date(row.date),
      new Date(row.created_at),
      new Date(row.updated_at)
    );
  }
}
