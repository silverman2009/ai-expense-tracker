import { Request, Response } from 'express';
import { ExpenseService } from '../../application/services/expense.service.js';

/**
 * Expense Controller
 *
 * Responsibility: Handles HTTP requests for expense operations.
 * Translates HTTP requests to service calls and formats responses.
 *
 * Dependencies: ExpenseService (injected)
 *
 * Usage: Registered with Express routes.
 */
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const expense = await this.expenseService.createExpense(req.body);
      res.status(201).json({ success: true, data: expense.toJSON() });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const expenses = await this.expenseService.getAllExpenses();
      res.json({ success: true, data: expenses.map((e) => e.toJSON()) });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const expense = await this.expenseService.getExpenseById(Number(req.params.id));
      if (!expense) {
        res.status(404).json({ success: false, error: 'هزینه یافت نشد' });
        return;
      }
      res.json({ success: true, data: expense.toJSON() });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const expense = await this.expenseService.updateExpense(Number(req.params.id), req.body);
      if (!expense) {
        res.status(404).json({ success: false, error: 'هزینه یافت نشد' });
        return;
      }
      res.json({ success: true, data: expense.toJSON() });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const deleted = await this.expenseService.deleteExpense(Number(req.params.id));
      if (!deleted) {
        res.status(404).json({ success: false, error: 'هزینه یافت نشد' });
        return;
      }
      res.json({ success: true, message: 'هزینه با موفقیت حذف شد' });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  search = async (req: Request, res: Response): Promise<void> => {
    try {
      const query = req.query.q as string;
      if (!query) {
        res.status(400).json({ success: false, error: 'عبارت جستجو الزامی است' });
        return;
      }
      const expenses = await this.expenseService.searchExpenses(query);
      res.json({ success: true, data: expenses.map((e) => e.toJSON()) });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  getCategoryTotals = async (_req: Request, res: Response): Promise<void> => {
    try {
      const totals = await this.expenseService.getCategoryTotals();
      res.json({ success: true, data: totals });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };

  comparePeriods = async (req: Request, res: Response): Promise<void> => {
    try {
      const { period1Start, period1End, period2Start, period2End } = req.body;
      const comparison = await this.expenseService.comparePeriods(
        new Date(period1Start),
        new Date(period1End),
        new Date(period2Start),
        new Date(period2End)
      );
      res.json({ success: true, data: comparison });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'خطای نامشخص',
      });
    }
  };
}
