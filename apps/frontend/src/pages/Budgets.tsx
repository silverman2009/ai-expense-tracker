import { useState, useEffect } from 'react';
import { getBudgets, getRemainingBudget, createBudget, updateBudget, deleteBudget } from '../lib/api';

const EXPENSE_CATEGORIES = [
  'غذا',
  'حمل و نقل',
  'مسکن',
  'پزشکی',
  'سرگرمی',
  'خرید',
  'آموزش',
  'سفر',
  'خدمات',
  'سایر',
] as const;

import { Plus, Wallet, ArrowRight, Calendar, RefreshCw, Pencil, Trash2 } from 'lucide-react';

function toToman(amount: number): string {
  return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
}

const labels: Record<string, string> = { monthly: 'ماهانه', weekly: 'هفتگی', yearly: 'سالانه' };

type Period = 'monthly' | 'weekly' | 'yearly';

  interface BudgetItem {
  id: number;
  category: string;
  amount: number;
  period: string;
  startDate: string;
  endDate: string;
}

function calculateEndDate(startDate: string, period: Period): string {
  if (!startDate) return '';
  const d = new Date(startDate);
  switch (period) {
    case 'weekly':
      d.setDate(d.getDate() + 7);
      break;
    case 'monthly':
      d.setMonth(d.getMonth() + 1);
      break;
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1);
      break;
  }
  return d.toISOString().split('T')[0];
}

export default function Budgets() {
  const [budgetList, setBudgetList] = useState<BudgetItem[]>([]);
  const [remaining, setRemaining] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ category: '', amount: '', period: 'monthly' as Period, startDate: new Date().toISOString().split('T')[0], endDate: calculateEndDate(new Date().toISOString().split('T')[0], 'monthly') });

  async function load() {
    setLoading(true);
    const [bd, rd] = await Promise.all([getBudgets(), getRemainingBudget()]);
    setBudgetList(Array.isArray(bd) ? bd : (bd.data || []));
    setRemaining(Array.isArray(rd) ? {} : (rd.data || rd || {}));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = { category: form.category, amount: Number(form.amount), period: form.period, startDate: form.startDate, endDate: form.endDate || form.startDate };
    if (editingId !== null) {
      await updateBudget(editingId, data);
      setEditingId(null);
    } else {
      await createBudget(data);
    }
    setForm({ category: '', amount: '', period: 'monthly', startDate: new Date().toISOString().split('T')[0], endDate: '' });
    setShowForm(false); load();
  }

  function handleEdit(b: BudgetItem) {
    setForm({
      category: b.category,
      amount: String(b.amount),
      period: b.period as Period,
      startDate: b.startDate ? new Date(b.startDate).toISOString().split('T')[0] : '',
      endDate: b.endDate ? new Date(b.endDate).toISOString().split('T')[0] : ''
    });
    setEditingId(b.id);
    setShowForm(true);
  }

  async function handleDelete(id: number) {
    if (!window.confirm('آیا از حذف این بودجه مطمئنید؟')) return;
    await deleteBudget(id);
    load();
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ category: '', amount: '', period: 'monthly', startDate: new Date().toISOString().split('T')[0], endDate: '' });
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">بودجه‌بندی</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">مدیریت بودجه‌ها و وضعیت مصارف</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={load} className="flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors">
            <RefreshCw className="h-4 w-4" /> بروزرسانی
          </button>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-600 transition-colors">
            <Plus className="h-4 w-4" /> تعریف بودجه
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-violet-500"></div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {budgetList.map((b: BudgetItem) => {
            const used = b.amount - (remaining[b.category] ?? 0);
            const pct = Math.min((used / b.amount) * 100, 100);
            const over = used > b.amount;
            return (
              <div key={b.id} className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/30">
                      <Wallet className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">{b.category}</h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{labels[b.period]}</span>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${over ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : pct > 80 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                    {over ? 'بیش از بودجه' : pct > 80 ? 'نزدیک به سقف' : 'در محدوده'}
                  </span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">بودجه:</span>
                    <span className="font-medium text-slate-900 dark:text-white">{toToman(b.amount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">مصرف شده:</span>
                    <span className={`font-medium ${over ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>{toToman(used)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">باقی‌مانده:</span>
                    <span className="font-medium text-slate-900 dark:text-white">{toToman(remaining[b.category] ?? b.amount)}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                    <div className={`h-full rounded-full ${over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-violet-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center">{pct.toFixed(0)}% مصرف شده</p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button onClick={() => handleEdit(b)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors">
                    <Pencil className="h-3.5 w-3.5" /> ویرایش
                  </button>
                  <button onClick={() => handleDelete(b.id)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" /> حذف
                  </button>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1"><Calendar className="h-3 w-3" /><span>{new Date(b.startDate).toLocaleDateString('fa-IR')}</span></div>
                  <ArrowRight className="h-3 w-3" />
                  <div className="flex items-center gap-1"><Calendar className="h-3 w-3" /><span>{new Date(b.endDate).toLocaleDateString('fa-IR')}</span></div>
                </div>
              </div>
            );
          })}
          {budgetList.length === 0 && (
            <div className="col-span-full rounded-2xl bg-white p-12 shadow-sm dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-center">
              <Wallet className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 dark:text-slate-400">هنوز بودجه‌ای تعریف نشده است.</p>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeForm}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{editingId !== null ? 'ویرایش بودجه' : 'تعریف بودجه جدید'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">دسته‌بندی</label>
                <select
                  required
                  value={form.category}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                >
                  <option value="">انتخاب دسته‌بندی</option>
                  {EXPENSE_CATEGORIES.map((cat: string) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">مبلغ بودجه (تومان)</label>
                <input type="number" required min="1" value={form.amount} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, amount: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white" placeholder="مثال: 2000000" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">دوره</label>
                <select
                  value={form.period}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                    const newPeriod = e.target.value as Period;
                    setForm({ ...form, period: newPeriod, endDate: calculateEndDate(form.startDate, newPeriod) });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                >
                  <option value="monthly">ماهانه</option>
                  <option value="weekly">هفتگی</option>
                  <option value="yearly">سالانه</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">تاریخ شروع</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const newStart = e.target.value;
                      setForm({ ...form, startDate: newStart, endDate: calculateEndDate(newStart, form.period) });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">تاریخ پایان</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button type="submit" className="flex-1 rounded-xl bg-violet-600 py-2.5 text-sm font-medium text-white hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-600 transition-colors">{editingId !== null ? 'بروزرسانی' : 'ثبت بودجه'}</button>
                <button type="button" onClick={closeForm} className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors">انصراف</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
