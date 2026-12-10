import { useState, useMemo } from 'react';
import { PieChart } from 'lucide-react';
import { formatCurrency, getCategoryById } from '../data/mockData';
import CategoryIcon from './CategoryIcon';

export default function CategoryBreakdown({ transactions }) {
  const [viewType, setViewType] = useState('expense'); // 'expense' | 'income'
  const [hoveredCat, setHoveredCat] = useState(null);

  const { items, total } = useMemo(() => {
    const filtered = transactions.filter((t) => t.type === viewType);
    const totalsMap = {};
    let sum = 0;

    for (const tx of filtered) {
      totalsMap[tx.category] = (totalsMap[tx.category] || 0) + tx.amount;
      sum += tx.amount;
    }

    const sorted = Object.entries(totalsMap)
      .map(([catId, amount]) => {
        const meta = getCategoryById(catId);
        return {
          ...meta,
          amount,
          pct: sum > 0 ? (amount / sum) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { items: sorted, total: sum };
  }, [transactions, viewType]);

  // SVG Donut Geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let offset = 0;
    return items.map((item) => {
      const length = (item.pct / 100) * circumference;
      const seg = {
        ...item,
        dashArray: `${Math.max(0, length - 2)} ${circumference}`,
        dashOffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [items, circumference]);

  const activeItem = items.find((i) => i.id === hoveredCat) || null;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <PieChart className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              สัดส่วนหมวดหมู่
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              วิเคราะห์ตามประเภทการใช้จ่าย
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => setViewType('expense')}
            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              viewType === 'expense'
                ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            รายจ่าย
          </button>
          <button
            type="button"
            onClick={() => setViewType('income')}
            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              viewType === 'income'
                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            รายรับ
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-center text-slate-400 dark:text-slate-500">
          <PieChart className="w-10 h-10 mb-2 opacity-40" />
          <p className="text-sm">ยังไม่มีข้อมูล{viewType === 'expense' ? 'รายจ่าย' : 'รายรับ'}ในเดือนนี้</p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center gap-6 flex-1">
          {/* Donut Chart */}
          <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                strokeWidth="16"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.id}
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={hoveredCat === seg.id ? 20 : 16}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="round"
                  onMouseEnter={() => setHoveredCat(seg.id)}
                  onMouseLeave={() => setHoveredCat(null)}
                  className="transition-all duration-300 cursor-pointer"
                  style={{
                    opacity: hoveredCat && hoveredCat !== seg.id ? 0.35 : 1,
                  }}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate max-w-[92px]">
                {activeItem ? activeItem.label : viewType === 'expense' ? 'รายจ่ายรวม' : 'รายรับรวม'}
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatCurrency(activeItem ? activeItem.amount : total, { compact: true })}
              </span>
              {activeItem && (
                <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {activeItem.pct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Category List */}
          <div className="w-full flex-1 space-y-2.5 max-h-[210px] overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={item.id}
                onMouseEnter={() => setHoveredCat(item.id)}
                onMouseLeave={() => setHoveredCat(null)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  hoveredCat === item.id
                    ? 'bg-slate-50 dark:bg-slate-800/70'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${item.color}18`,
                        color: item.color,
                      }}
                    >
                      <CategoryIcon name={item.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(item.amount)}
                    </span>
                    <span className="text-[11px] text-slate-400 w-9 text-right">
                      {item.pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
