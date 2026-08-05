import { Budget } from '../../domain/entities/budget.entity.js';
import { IBudgetRepository } from '../../domain/repositories/budget.repository.js';
import { IExpenseRepository } from '../../domain/repositories/expense.repository.js';
import type { CreateBudgetDto, UpdateBudgetDto } from '@et/shared';

/**
 * Budget Service
 *
 * Responsibility: Orchestrates budget-related business operations.
 * Calculates remaining budget by comparing with actual expenses.
 */
export class BudgetService {
  constructor(
    private readonly budgetRepo: IBudgetRepository,
    private readonly expenseRepo: IExpenseRepository
  ) {}

  async createBudget(dto: CreateBudgetDto): Promise<Budget> {
    const budget = new Budget(
      null,
      dto.category,
      dto.amount,
      dto.period,
      new Date(dto.startDate),
      new Date(dto.endDate)
    );
    return this.budgetRepo.create(budget);
  }

  async getAllBudgets(): Promise<Budget[]> {
    return this.budgetRepo.findAll();
  }

  async getTotalBudget(): Promise<number> {
    return this.budgetRepo.getTotalBudget();
  }

  async updateBudget(id: number, dto: UpdateBudgetDto): Promise<Budget> {
    const existing = await this.budgetRepo.findById(id);
    if (!existing) throw new Error('بودجه یافت نشد');
    const budget = new Budget(
      id,
      dto.category ?? existing.category,
      dto.amount ?? existing.amount,
      dto.period ?? existing.period,
      dto.startDate ? new Date(dto.startDate) : existing.startDate,
      dto.endDate ? new Date(dto.endDate) : existing.endDate
    );
    return this.budgetRepo.update(id, budget);
  }

  async deleteBudget(id: number): Promise<void> {
    const existing = await this.budgetRepo.findById(id);
    if (!existing) throw new Error('بودجه یافت نشد');
    await this.budgetRepo.delete(id);
  }

  async getRemainingBudget(): Promise<number> {
    const totalBudget = await this.budgetRepo.getTotalBudget();
    const expenses = await this.expenseRepo.findAll();
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    return totalBudget - totalExpenses;
  }

  async getRemainingBudgetByCategory(): Promise<Record<string, number>> {
    const budgets = await this.budgetRepo.findAll();
    const categoryTotals = await this.expenseRepo.getCategoryTotals();

    // Sum budget amounts per category
    const budgetByCategory: Record<string, number> = {};
    for (const budget of budgets) {
      budgetByCategory[budget.category] = (budgetByCategory[budget.category] ?? 0) + budget.amount;
    }

    // Build remaining per category
    const result: Record<string, number> = {};
    for (const category of Object.keys(budgetByCategory)) {
      const expenseTotal = categoryTotals.find((ct) => ct.category === category)?.totalAmount ?? 0;
      result[category] = budgetByCategory[category] - expenseTotal;
    }
    return result;
  }
}
