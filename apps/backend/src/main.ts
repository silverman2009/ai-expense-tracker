import express from 'express';
import cors from 'cors';
import { DatabaseConnection } from './infrastructure/database/connection.js';
import { runMigrations } from './infrastructure/database/migrate.js';
import { SqliteExpenseRepository } from './infrastructure/repositories/expense.sqlite.repository.js';
import { SqliteIncomeRepository } from './infrastructure/repositories/income.sqlite.repository.js';
import { SqliteBudgetRepository } from './infrastructure/repositories/budget.sqlite.repository.js';
import { ExpenseService } from './application/services/expense.service.js';
import { IncomeService } from './application/services/income.service.js';
import { BudgetService } from './application/services/budget.service.js';
import { AIService } from './application/services/ai.service.js';
import { SqliteAIConfigRepository } from './infrastructure/repositories/ai-config.sqlite.repository.js';
import { ToolRegistry } from './application/services/tool-registry.service.js';
import { ExpenseController } from './presentation/controllers/expense.controller.js';
import { IncomeController } from './presentation/controllers/income.controller.js';
import { BudgetController } from './presentation/controllers/budget.controller.js';
import { AIController } from './presentation/controllers/ai.controller.js';
import { DashboardController } from './presentation/controllers/dashboard.controller.js';
import { createRoutes } from './presentation/routes/index.js';

/**
 * Application Composition Root
 *
 * Responsibility: Wires all dependencies together using manual dependency injection.
 * Creates the database connection, repositories, services, controllers, and routes.
 *
 * Architecture:
 * - Infrastructure layer: Database, Repositories
 * - Application layer: Services, ToolRegistry
 * - Presentation layer: Controllers, Routes
 */
async function bootstrap(): Promise<void> {
  // Initialize database
  const db = DatabaseConnection.getInstance();
  await runMigrations();

  // Repositories (Infrastructure)
  const expenseRepository = new SqliteExpenseRepository(db);
  const incomeRepository = new SqliteIncomeRepository(db);
  const budgetRepository = new SqliteBudgetRepository(db);

  // Services (Application)
  const expenseService = new ExpenseService(expenseRepository);
  const incomeService = new IncomeService(incomeRepository);
  const budgetService = new BudgetService(budgetRepository, expenseRepository);
  const toolRegistry = new ToolRegistry(expenseService, incomeService, budgetService);
  const aiConfigRepository = new SqliteAIConfigRepository(db);
  const aiService = new AIService(toolRegistry, aiConfigRepository);
  await aiService.loadConfig();

  // Controllers (Presentation)
  const expenseController = new ExpenseController(expenseService);
  const incomeController = new IncomeController(incomeService);
  const budgetController = new BudgetController(budgetService);
  const aiController = new AIController(aiService);
  const dashboardController = new DashboardController(expenseService, incomeService, budgetService);

  // Express app
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Routes
  const apiRouter = createRoutes(
    expenseController,
    incomeController,
    budgetController,
    aiController,
    dashboardController
  );
  app.use('/api', apiRouter);

  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

bootstrap();
