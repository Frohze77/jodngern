import { useState, useMemo, useEffect, useRef } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatCurrency } from '../data/mockData';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export default function CashFlowChart({ transactions, selectedMonth }) {
  const [mode, setMode] = useState('monthly'); // 'monthly' | 'daily'
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [pinnedIdx, setPinnedIdx] = useState(null);
  const chartContainerRef = useRef(null);

  useEffect(() => {
    setPinnedIdx(null);
    setHoveredIdx(null);
  }, [mode, selectedMonth]);

  useEffect(() => {
    if (pinnedIdx === null) return;
    const handleOutside = (e) => {
      if (chartContainerRef.current && !chartContainerRef.current.contains(e.target)) {
        setPinnedIdx(null);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [pinnedIdx]);

  const activeIdx = pinnedIdx !== null ? pinnedIdx : hoveredIdx;

  const chartData = useMemo(() => {
    if (mode === 'monthly') {
      // Build 6 months ending at selectedMonth (or current 2026-12)
      const [yStr, mStr] = (selectedMonth || '2026-12').split('-');
      const endYear = Number(yStr);
      const endMonth = Number(mStr) - 1; // 0-indexed

      const buckets = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(endYear, endMonth - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = `${THAI_MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear() + 543).slice(-2)}`;
        buckets.push({ key, label, income: 0, expense: 0 });
      }

      const map = Object.fromEntries(buckets.map((b) => [b.key, b]));
      for (const tx of transactions) {
        const key = tx.date.slice(0, 7);
        if (map[key]) {
          if (tx.type === 'income') map[key].income += tx.amount;
          else map[key].expense += tx.amount;
        }
      }
      return buckets;
    }

    // Daily mode: group into 6-day / 5-day spans or active days in selectedMonth
    const monthTx = transactions.filter((t) => t.date.startsWith(selectedMonth));
    const [yStr, mStr] = selectedMonth.split('-');
    const daysInMonth = new Date(Number(yStr), Number(mStr), 0).getDate();

    // Group into 6 periods across the month so bars remain crisp and readable
    const spans = [
      { label: '1-5', start: 1, end: 5 },
      { label: '6-10', start: 6, end: 10 },
      { label: '11-15', start: 11, end: 15 },
      { label: '16-20', start: 16, end: 20 },
      { label: '21-25', start: 21, end: 25 },
      { label: `26-${daysInMonth}`, start: 26, end: daysInMonth },
    ].map((s) => ({ ...s, income: 0, expense: 0 }));

    for (const tx of monthTx) {
      const day = Number(tx.date.slice(8, 10));
      const span = spans.find((s) => day >= s.start && day <= s.end);
      if (span) {
        if (tx.type === 'income') span.income += tx.amount;
        else span.expense += tx.amount;
      }
    }
    return spans;
  }, [transactions, selectedMonth, mode]);

  const maxVal = useMemo(() => {
    const rawMax = Math.max(
      1000,
      ...chartData.flatMap((d) => [d.income, d.expense])
    );
    // Nice rounded ceiling
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil(rawMax / (magnitude / 2)) * (magnitude / 2);
  }, [chartData]);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r));

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <BarChart3 className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              กระแสเงินสด (Cash Flow)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              เปรียบเทียบรายรับและรายจ่าย
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Legend */}
          <div className="hidden sm:flex items-center gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              รายรับ
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              รายจ่าย
            </span>
          </div>

          {/* Mode Toggle */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode('monthly')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'monthly'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              6 เดือน
            </button>
            <button
              type="button"
              onClick={() => setMode('daily')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'daily'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              ช่วงวันในเดือน
            </button>
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div
        ref={chartContainerRef}
        className="relative flex-1 min-h-[250px] flex flex-col justify-end"
      >
        <div className="relative h-[220px] flex items-end pl-12 pr-2">
          {/* Y-Axis Gridlines */}
          <div className="absolute inset-0 left-12 flex flex-col justify-between pointer-events-none">
            {[...ticks].reverse().map((tick, idx) => (
              <div key={idx} className="relative flex items-center w-full">
                <span className="absolute -left-12 w-10 text-right text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  {tick === 0 ? '฿0' : formatCurrency(tick, { compact: true })}
                </span>
                <div className="w-full border-b border-dashed border-slate-200/80 dark:border-slate-800" />
              </div>
            ))}
          </div>

          {/* Grouped Bars */}
          <div className="relative z-10 w-full h-full flex items-end justify-around gap-2 sm:gap-4 pt-2">
            {chartData.map((item, idx) => {
              const incomeH = Math.max(item.income > 0 ? 4 : 0, (item.income / maxVal) * 100);
              const expenseH = Math.max(item.expense > 0 ? 4 : 0, (item.expense / maxVal) * 100);
              const isActive = activeIdx === idx;
              const net = item.income - item.expense;
              const tooltipPosClass =
                idx === 0
                  ? 'left-0'
                  : idx === chartData.length - 1
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2';

              return (
                <div
                  key={item.label}
                  role="button"
                  tabIndex={0}
                  aria-label={`${mode === 'daily' ? `วันที่ ${item.label}` : item.label}: รายรับ ${formatCurrency(item.income)}, รายจ่าย ${formatCurrency(item.expense)}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setPinnedIdx((prev) => (prev === idx ? null : idx))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPinnedIdx((prev) => (prev === idx ? null : idx));
                    }
                  }}
                  className="relative flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus:outline-none"
                >
                  {/* Hover / Tap Backdrop */}
                  <div
                    className={`absolute inset-y-0 -inset-x-1 rounded-xl transition-colors ${
                      isActive ? 'bg-slate-100/80 dark:bg-slate-800/50' : ''
                    }`}
                  />

                  {/* Tooltip */}
                  {isActive && (
                    <div
                      className={`absolute -top-2 ${tooltipPosClass} -translate-y-full z-30 w-44 p-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white shadow-xl border border-slate-700/80 text-xs pointer-events-none`}
                    >
                      <p className="font-semibold text-slate-200 mb-1.5 border-b border-slate-700/80 pb-1">
                        {mode === 'daily' ? `วันที่ ${item.label}` : item.label}
                      </p>
                      <div className="space-y-1 tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-emerald-400">รายรับ</span>
                          <span className="font-medium">{formatCurrency(item.income)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-rose-400">รายจ่าย</span>
                          <span className="font-medium">{formatCurrency(item.expense)}</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-slate-700/80">
                          <span className="text-slate-400">สุทธิ</span>
                          <span
                            className={`font-semibold ${
                              net >= 0 ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {formatCurrency(net, { showSign: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Pair of Bars */}
                  <div className="relative z-10 w-full h-full flex items-end justify-center gap-1 sm:gap-1.5 px-1">
                    <div
                      className="w-3 sm:w-4 md:w-5 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-500 group-hover:brightness-110"
                      style={{ height: `${incomeH}%` }}
                    />
                    <div
                      className="w-3 sm:w-4 md:w-5 rounded-t-md bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-500 group-hover:brightness-110"
                      style={{ height: `${expenseH}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* X-Axis Labels */}
        <div className="pl-12 pr-2 flex items-center justify-around gap-2 sm:gap-4 mt-2.5">
          {chartData.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setPinnedIdx((prev) => (prev === idx ? null : idx))}
              className={`flex-1 text-center text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                activeIdx === idx
                  ? 'text-slate-900 dark:text-white font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="sm:hidden text-[10px] text-slate-400 dark:text-slate-500 text-center mt-2">
          แตะที่แท่งกราฟเพื่อดูยอดรายละเอียด
        </p>
      </div>
    </div>
  );
}
