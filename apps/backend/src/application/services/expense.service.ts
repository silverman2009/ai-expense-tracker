import { Expense } from '../../domain/entities/expense.entity.js';
import { IExpenseRepository } from '../../domain/repositories/expense.repository.js';
import type { CreateExpenseDto, UpdateExpenseDto } from '@et/shared';

/**
 * Expense Service
 *
 * Responsibility: Orchestrates expense-related business operations.
 * Acts as the application layer between controllers and domain/repositories.
 *
 * Dependencies: IExpenseRepository (injected)
 *
 * Usage: Instantiated in the composition root and used by ExpenseController.
 */
export class ExpenseService {
  constructor(private readonly expenseRepo: IExpenseRepository) {}

  async createExpense(dto: CreateExpenseDto): Promise<Expense> {
    const expense = new Expense(
      null,
      dto.amount,
      dto.category,
      dto.description,
      new Date(dto.date)
    );
    return this.expenseRepo.create(expense);
  }

  async getExpenseById(id: number): Promise<Expense | null> {
    return this.expenseRepo.findById(id);
  }

  async getAllExpenses(): Promise<Expense[]> {
    return this.expenseRepo.findAll();
  }

  async updateExpense(id: number, dto: UpdateExpenseDto): Promise<Expense | null> {
    const existing = await this.expenseRepo.findById(id);
    if (!existing) return null;

    existing.update({
      amount: dto.amount,
      category: dto.category,
      description: dto.description,
      date: dto.date ? new Date(dto.date) : undefined,
    });

    return this.expenseRepo.update(id, existing);
  }

  async deleteExpense(id: number): Promise<boolean> {
    return this.expenseRepo.delete(id);
  }

  async searchExpenses(query: string): Promise<Expense[]> {
    return this.expenseRepo.search(query);
  }

  async getTotalExpenses(startDate?: Date, endDate?: Date): Promise<number> {
    if (startDate && endDate) {
      return this.expenseRepo.getTotalByDateRange(startDate, endDate);
    }
    const all = await this.expenseRepo.findAll();
    return all.reduce((sum, e) => sum + e.amount, 0);
  }

  async getCategoryTotals(): Promise<{ category: string; totalAmount: number; count: number }[]> {
    return this.expenseRepo.getCategoryTotals();
  }

  async getTotalByCategory(category: string): Promise<number> {
    const all = await this.expenseRepo.findAll();
    return all
      .filter(e => e.category.toLowerCase() === category.toLowerCase())
      .reduce((sum, e) => sum + e.amount, 0);
  }

  async getHighestExpenseCategory(): Promise<{ category: string; totalAmount: number; count: number } | null> {
    const totals = await this.expenseRepo.getCategoryTotals();
    return totals.length > 0 ? totals[0] : null;
  }

  async comparePeriods(
    period1Start: Date,
    period1End: Date,
    period2Start: Date,
    period2End: Date
  ): Promise<{
    period1: { startDate: string; endDate: string; totalExpenses: number };
    period2: { startDate: string; endDate: string; totalExpenses: number };
    expenseDifference: number;
  }> {
    const total1 = await this.expenseRepo.getTotalByDateRange(period1Start, period1End);
    const total2 = await this.expenseRepo.getTotalByDateRange(period2Start, period2End);

    return {
      period1: {
        startDate: period1Start.toISOString(),
        endDate: period1End.toISOString(),
        totalExpenses: total1,
      },
      period2: {
        startDate: period2Start.toISOString(),
        endDate: period2End.toISOString(),
        totalExpenses: total2,
      },
      expenseDifference: total1 - total2,
    };
  }
}
