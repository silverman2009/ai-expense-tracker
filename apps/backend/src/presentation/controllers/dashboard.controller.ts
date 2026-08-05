import { Request, Response } from 'express';
import { ExpenseService } from '../../application/services/expense.service.js';
import { IncomeService } from '../../application/services/income.service.js';
import { BudgetService } from '../../application/services/budget.service.js';

export class DashboardController {
  constructor(
    private readonly expenseService: ExpenseService,
    private readonly incomeService: IncomeService,
    private readonly budgetService: BudgetService
  ) {}

  getSummary = async (_req: Request, res: Response): Promise<void> => {
    try {
      const totalExpenses = await this.expenseService.getTotalExpenses();
      const totalIncome = await this.incomeService.getTotalIncome();
      const remainingBudget = await this.budgetService.getRemainingBudget();
      const highestExpenseCategory = await this.expenseService.getHighestExpenseCategory();

      const expenses = await this.expenseService.getAllExpenses();
      const income = await this.incomeService.getAllIncome();

      // Combine and sort by date for recent transactions
      const recentTransactions = [
        ...expenses.map((e) => ({ ...e.toJSON(), type: 'expense' as const })),
        ...income.map((i) => ({ ...i.toJSON(), type: 'income' as const })),
      ]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5);

      res.json({
        success: true,
        data: {
          totalExpenses,
          totalIncome,
          remainingBudget,
          highestExpenseCategory,
          recentTransactions,
        },
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };
}
