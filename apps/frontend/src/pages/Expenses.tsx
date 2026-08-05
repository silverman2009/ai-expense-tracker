import { useEffect, useState } from 'react';
import { Plus, /* Pencil, */ Trash2, Search } from 'lucide-react';
import { getExpenses, createExpense, deleteExpense, searchExpenses } from '../lib/api';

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

function formatToman(amount: number): string {
  return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
}

export default function Expenses() {
  const [expenses, setExpenses] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ amount: '', category: '', description: '', date: '' });

  const load = () => {
    setLoading(true);
    getExpenses().then((res) => { setExpenses(res.data || []); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleSearch = () => {
    if (!search.trim()) { load(); return; }
    searchExpenses(search).then((res) => setExpenses(res.data || []));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createExpense({
      amount: Number(formData.amount),
      category: formData.category,
      description: formData.description,
      date: formData.date || new Date().toISOString().split('T')[0],
    });
    setFormData({ amount: '', category: '', description: '', date: '' });
    setShowForm(false);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('آیا از حذف این هزینه اطمینان دارید؟')) return;
    await deleteExpense(id);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">هزینه‌ها</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          هزینه جدید
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو..."
          className="flex-1 px-4 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        />
        <button onClick={handleSearch} className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600">
          <Search className="w-5 h-5" />
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-4 rounded-xl border dark:border-gray-700 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input required type="number" placeholder="مبلغ (تومان)" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} className="px-4 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
            <select
              required
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="px-4 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none"
            >
              <option value="">انتخاب دسته‌بندی</option>
              {EXPENSE_CATEGORIES.map((cat: string) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input required placeholder="توضیحات" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="px-4 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
            <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="px-4 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">ذخیره</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600">انصراف</button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>
        ) : expenses.length === 0 ? (
          <p className="p-8 text-gray-500 dark:text-gray-400 text-center">هزینه‌ای یافت نشد</p>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400">مبلغ</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400">دسته‌بندی</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400">توضیحات</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400">تاریخ</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400"></th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {expenses.map((exp) => (
                <tr key={exp.id as number} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3 font-medium text-red-600 dark:text-red-400">{formatToman(exp.amount as number)}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exp.category as string}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exp.description as string}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm">{new Date(exp.date as string).toLocaleDateString('fa-IR')}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleDelete(exp.id as number)} className="p-1 text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
