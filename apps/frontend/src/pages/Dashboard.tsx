import { useEffect, useState } from 'react';
import { Receipt, TrendingUp, Wallet, ArrowUpRight } from 'lucide-react';
import { getDashboardSummary } from '../lib/api';

function formatToman(amount: number): string {
  return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
}

export default function Dashboard() {
  const [data, setData] = useState<{
    totalExpenses: number;
    totalIncome: number;
    remainingBudget: number;
    highestExpenseCategory: { category: string; totalAmount: number; count: number } | null;
    recentTransactions: Array<Record<string, unknown>>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardSummary()
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const cards = [
    {
      title: 'مجموع هزینه‌ها',
      value: formatToman(data?.totalExpenses || 0),
      icon: Receipt,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20',
    },
    {
      title: 'مجموع درآمدها',
      value: formatToman(data?.totalIncome || 0),
      icon: TrendingUp,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 dark:bg-green-900/20',
    },
    {
      title: 'بودجه باقی‌مانده',
      value: formatToman(data?.remainingBudget || 0),
      icon: Wallet,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
    },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">داشبورد</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border dark:border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{card.title}</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${card.bg}`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {data?.highestExpenseCategory && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <ArrowUpRight className="w-5 h-5 text-red-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">بیشترین هزینه</h3>
          </div>
          <p className="text-gray-700 dark:text-gray-300">
            دسته‌بندی <span className="font-bold">{data.highestExpenseCategory.category}</span> با{' '}
            {formatToman(data.highestExpenseCategory.totalAmount)} در {data.highestExpenseCategory.count} تراکنش
          </p>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">تراکنش‌های اخیر</h3>
        </div>
        <div className="divide-y dark:divide-gray-700">
          {data?.recentTransactions.length === 0 && (
            <p className="p-4 text-gray-500 dark:text-gray-400 text-center">تراکنشی یافت نشد</p>
          )}
          {data?.recentTransactions.map((tx) => (
            <div key={(tx.id as number)} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  {(tx.description as string) || (tx.source as string) || (tx.category as string)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {new Date(tx.date as string).toLocaleDateString('fa-IR')}
                </p>
              </div>
              <span
                className={`font-bold ${
                  tx.type === 'expense'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-green-600 dark:text-green-400'
                }`}
              >
                {tx.type === 'expense' ? '-' : '+'}
                {formatToman(tx.amount as number)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
