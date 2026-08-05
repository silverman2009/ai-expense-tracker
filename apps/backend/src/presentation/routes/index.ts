import { Router } from 'express';
import { ExpenseController } from '../controllers/expense.controller.js';
import { IncomeController } from '../controllers/income.controller.js';
import { BudgetController } from '../controllers/budget.controller.js';
import { AIController } from '../controllers/ai.controller.js';
import { DashboardController } from '../controllers/dashboard.controller.js';

export function createRoutes(
  expenseController: ExpenseController,
  incomeController: IncomeController,
  budgetController: BudgetController,
  aiController: AIController,
  dashboardController: DashboardController
): Router {
  const router = Router();

  // Dashboard
  router.get('/dashboard', dashboardController.getSummary);

  // Expenses
  router.get('/expenses', expenseController.getAll);
  router.get('/expenses/search', expenseController.search);
  router.get('/expenses/categories', expenseController.getCategoryTotals);
  router.post('/expenses', expenseController.create);
  router.get('/expenses/:id', expenseController.getById);
  router.put('/expenses/:id', expenseController.update);
  router.delete('/expenses/:id', expenseController.delete);
  router.post('/expenses/compare', expenseController.comparePeriods);

  // Income
  router.get('/income', incomeController.getAll);
  router.post('/income', incomeController.create);
  router.delete('/income/:id', incomeController.delete);

  // Budgets
  router.get('/budgets', budgetController.getAll);
  router.post('/budgets', budgetController.create);
  router.put('/budgets/:id', budgetController.update);
  router.delete('/budgets/:id', budgetController.delete);
  router.get('/budgets/remaining', budgetController.getRemaining);

  // AI
  router.post('/ai/chat', aiController.chat);
  router.post('/ai/test-connection', aiController.testConnection);
  router.post('/ai/models', aiController.getModels);
  router.get('/ai/config', aiController.getConfig);
  router.put('/ai/config', aiController.saveConfig);

  return router;
}
