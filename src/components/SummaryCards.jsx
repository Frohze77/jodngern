import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  Plus,
  Minus,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { formatCurrency } from '../data/mockData';

export default function SummaryCards({
  totalIncome,
  totalExpense,
  netBalance,
  incomeCount,
  expenseCount,
  monthlyBudget,
  onQuickAdd,
  incomeDeltaPct,
  expenseDeltaPct,
}) {
  const savingsRate =
    totalIncome > 0 ? Math.max(0, ((totalIncome - totalExpense) / totalIncome) * 100) : 0;
  const budgetUsedPct = monthlyBudget > 0 ? Math.min(100, (totalExpense / monthlyBudget) * 100) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
      {/* 1. Net Balance Hero Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 dark:from-indigo-600/90 dark:via-slate-900 dark:to-slate-950 p-5 text-white shadow-lg shadow-slate-900/10 dark:shadow-black/30 border border-slate-800/80 dark:border-indigo-500/20">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
        <div className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none" />

        <div className="relative flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              ยอดคงเหลือสุทธิ
            </span>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums">
              {formatCurrency(netBalance)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10">
            <Wallet className="w-5 h-5 text-indigo-200" />
          </div>
        </div>

        <div className="relative mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs">
          <span className="text-slate-300">อัตราการออมเดือนนี้</span>
          <span className="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 tabular-nums">
            <TrendingUp className="w-3 h-3" />
            {savingsRate.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* 2. Total Income Card */}
      <div className="group rounded-2xl bg-white dark:bg-slate-900/90 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-500/30 transition-all duration-200">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              รายรับทั้งหมด
            </span>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
              {formatCurrency(totalIncome)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onQuickAdd('income')}
            title="เพิ่มรายรับด่วน"
            className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-500 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {incomeCount} รายการในเดือนนี้
          </span>
          {incomeDeltaPct !== null ? (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                incomeDeltaPct >= 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
              }`}
            >
              <ArrowUpRight className="w-3 h-3" />
              {incomeDeltaPct >= 0 ? '+' : ''}
              {incomeDeltaPct.toFixed(1)}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <ArrowUpRight className="w-3.5 h-3.5" />
              รายรับ
            </span>
          )}
        </div>
      </div>

      {/* 3. Total Expense Card */}
      <div className="group rounded-2xl bg-white dark:bg-slate-900/90 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-rose-200 dark:hover:border-rose-500/30 transition-all duration-200">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              รายจ่ายทั้งหมด
            </span>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
              {formatCurrency(totalExpense)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onQuickAdd('expense')}
            title="เพิ่มรายจ่ายด่วน"
            className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-600 hover:text-white dark:hover:bg-rose-500 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {expenseCount} รายการในเดือนนี้
          </span>
          {expenseDeltaPct !== null ? (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                expenseDeltaPct <= 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
              }`}
            >
              {expenseDeltaPct <= 0 ? (
                <TrendingDown className="w-3 h-3" />
              ) : (
                <ArrowDownRight className="w-3 h-3" />
              )}
              {expenseDeltaPct >= 0 ? '+' : ''}
              {expenseDeltaPct.toFixed(1)}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
              <ArrowDownRight className="w-3.5 h-3.5" />
              รายจ่าย
            </span>
          )}
        </div>
      </div>

      {/* 4. Monthly Budget Status Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900/90 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all duration-200">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              งบประมาณรายจ่าย
            </span>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
              {formatCurrency(Math.max(0, monthlyBudget - totalExpense))}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <PiggyBank className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-500 dark:text-slate-400">
              ใช้ไปแล้ว {budgetUsedPct.toFixed(0)}%
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
              เป้า {formatCurrency(monthlyBudget, { compact: true })}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                budgetUsedPct > 90
                  ? 'bg-rose-500'
                  : budgetUsedPct > 70
                  ? 'bg-amber-500'
                  : 'bg-indigo-500'
              }`}
              style={{ width: `${budgetUsedPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
