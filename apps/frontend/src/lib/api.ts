import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;

// Dashboard
export const getDashboardSummary = () => api.get('/dashboard').then((r) => r.data);

// Expenses
export const getExpenses = () => api.get('/expenses').then((r) => r.data);
export const createExpense = (data: unknown) => api.post('/expenses', data).then((r) => r.data);
export const updateExpense = (id: number, data: unknown) => api.put(`/expenses/${id}`, data).then((r) => r.data);
export const deleteExpense = (id: number) => api.delete(`/expenses/${id}`).then((r) => r.data);
export const searchExpenses = (query: string) => api.get(`/expenses/search?q=${encodeURIComponent(query)}`).then((r) => r.data);
export const getCategoryTotals = () => api.get('/expenses/categories').then((r) => r.data);
export const comparePeriods = (data: unknown) => api.post('/expenses/compare', data).then((r) => r.data);

// Income
export const getIncome = () => api.get('/income').then((r) => r.data);
export const createIncome = (data: unknown) => api.post('/income', data).then((r) => r.data);
export const deleteIncome = (id: number) => api.delete(`/income/${id}`).then((r) => r.data);

// Budgets
export const getBudgets = () => api.get('/budgets').then((r) => r.data);
export const createBudget = (data: unknown) => api.post('/budgets', data).then((r) => r.data);
export const updateBudget = (id: number, data: unknown) => api.put(`/budgets/${id}`, data).then((r) => r.data);
export const deleteBudget = (id: number) => api.delete(`/budgets/${id}`).then((r) => r.data);
export const getRemainingBudget = () => api.get('/budgets/remaining').then((r) => r.data);

// AI
export const chatWithAI = (message: string, history?: { role: 'user' | 'assistant'; content: string }[]) => api.post('/ai/chat', { message, history }).then((r) => r.data);
export const testAIConnection = (config: unknown) => api.post('/ai/test-connection', config).then((r) => r.data);
export const getAIModels = (config: unknown) => api.post('/ai/models', config).then((r) => r.data);
export const getAIConfig = () => api.get('/ai/config').then((r) => r.data);
