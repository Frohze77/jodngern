import { useState, useMemo } from 'react';
import { Target, SlidersHorizontal, AlertTriangle, Check, X } from 'lucide-react';
import { EXPENSE_CATEGORIES, formatCurrency } from '../data/mockData';
import CategoryIcon from './CategoryIcon';

export default function CategoryBudgetsPanel({
  transactions = [],
  categoryBudgets = {},
  onSaveBudgets,
  compact = false,
}) {
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState({});

  const spentByCategory = useMemo(() => {
    const map = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] || 0) + Number(tx.amount || 0);
      }
    }
    return map;
  }, [transactions]);

  const configuredCategories = useMemo(
    () => EXPENSE_CATEGORIES.filter((c) => Number(categoryBudgets[c.id]) > 0),
    [categoryBudgets]
  );

  const openEditor = () => {
    const next = {};
    for (const cat of EXPENSE_CATEGORIES) {
      next[cat.id] = categoryBudgets[cat.id] ? String(categoryBudgets[cat.id]) : '';
    }
    setDrafts(next);
    setEditing(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const val = parseFloat(drafts[cat.id]);
      if (Number.isFinite(val) && val > 0) {
        cleaned[cat.id] = Math.round(val * 100) / 100;
      }
    }
    onSaveBudgets(cleaned);
    setEditing(false);
  };

  const itemsToDisplay = compact ? configuredCategories : EXPENSE_CATEGORIES;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Target className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              งบประมาณแยกตามหมวดหมู่
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              คุมรายจ่ายแต่ละหมวด พร้อมแถบแจ้งเตือนเมื่อใช้เกิน 80%
            </p>
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={openEditor}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {configuredCategories.length > 0 ? 'ปรับงบรายหมวด' : 'ตั้งงบรายหมวด'}
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {EXPENSE_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70"
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {cat.label}
                  </label>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    ใช้เดือนนี้ {formatCurrency(spentByCategory[cat.id] || 0)}
                  </p>
                </div>
                <div className="relative w-28 shrink-0">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    ฿
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    placeholder="ไม่จำกัด"
                    value={drafts[cat.id] ?? ''}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [cat.id]: e.target.value }))
                    }
                    className="w-full pl-6 pr-2 py-1.5 text-xs font-semibold tabular-nums rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              ยกเลิก
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              บันทึกงบแยกหมวด
            </button>
          </div>
        </form>
      ) : configuredCategories.length === 0 ? (
        <div className="py-8 px-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            ยังไม่ได้ตั้งเพดานงบแยกตามหมวดหมู่
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ลองตั้งงบ เช่น ค่าอาหาร ฿6,000 หรือ ช้อปปิ้ง ฿3,000 เพื่อให้ระบบช่วยเตือนเวลาใกล้เกินงบ
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {itemsToDisplay.map((cat) => {
            const limit = Number(categoryBudgets[cat.id]) || 0;
            const spent = spentByCategory[cat.id] || 0;
            if (compact && limit <= 0) return null;

            const pct = limit > 0 ? (spent / limit) * 100 : 0;
            const cappedPct = Math.min(100, pct);
            const isOver = limit > 0 && spent > limit;
            const isWarn = limit > 0 && !isOver && pct >= 80;

            return (
              <div
                key={cat.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isOver
                    ? 'bg-rose-50/60 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30'
                    : isWarn
                      ? 'bg-amber-50/60 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'
                      : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {cat.label}
                    </span>
                  </div>

                  {isOver ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 shrink-0 tabular-nums">
                      <AlertTriangle className="w-3 h-3" />
                      เกิน {formatCurrency(spent - limit, { compact: true })}
                    </span>
                  ) : isWarn ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0 tabular-nums">
                      ใกล้เต็ม {pct.toFixed(0)}%
                    </span>
                  ) : limit > 0 ? (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {pct.toFixed(0)}%
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">ไม่จำกัดงบ</span>
                  )}
                </div>

                {limit > 0 ? (
                  <>
                    <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-700/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isOver
                            ? 'bg-rose-500'
                            : isWarn
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${cappedPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] mt-1.5 tabular-nums">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        ใช้ไป {formatCurrency(spent)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        งบ {formatCurrency(limit)}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    ใช้เดือนนี้ {formatCurrency(spent)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
