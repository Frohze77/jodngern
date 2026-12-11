import { useState, useMemo } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  ArrowUpDown,
  Receipt,
  Plus,
  Download,
} from 'lucide-react';
import { exportTransactionsCsv } from '../utils/exportCsv';
import {
  formatCurrency,
  formatThaiDate,
  getCategoryById,
  PAYMENT_METHODS,
  ALL_CATEGORIES,
} from '../data/mockData';
import CategoryIcon from './CategoryIcon';

export default function TransactionList({
  transactions,
  onEdit,
  onDelete,
  onOpenAdd,
  title = 'รายการธุรกรรมล่าสุด',
  limit,
  onViewAll,
  exportLabel = 'all',
  onExported,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc'); // 'date-desc' | 'amount-desc'

  const filteredAll = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const cat = getCategoryById(tx.category);
        const match =
          tx.title.toLowerCase().includes(q) ||
          (tx.note && tx.note.toLowerCase().includes(q)) ||
          cat.label.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
    });

    return list;
  }, [transactions, search, typeFilter, categoryFilter, sortBy]);

  const filtered = useMemo(
    () => (limit ? filteredAll.slice(0, limit) : filteredAll),
    [filteredAll, limit]
  );

  const handleExportCsv = () => {
    if (exportTransactionsCsv(filteredAll, exportLabel)) {
      onExported?.(filteredAll.length);
    }
  };

  const getPaymentLabel = (id) =>
    PAYMENT_METHODS.find((m) => m.id === id)?.label || 'โอนธนาคาร';

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
              <Receipt className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                แสดง {filtered.length} จาก {transactions.length} รายการ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onViewAll && transactions.length > (limit || 0) && (
              <button
                type="button"
                onClick={onViewAll}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 px-3 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors cursor-pointer"
              >
                ดูทั้งหมด →
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredAll.length === 0}
              title="ส่งออกรายการเป็นไฟล์ CSV (เปิดใน Excel / Google Sheets ได้)"
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ส่งออก CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAdd('expense')}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มรายการ
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อรายการ, หมวดหมู่, หรือหมายเหตุ..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Type Filter */}
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium">
              {[
                { key: 'all', label: 'ทั้งหมด' },
                { key: 'income', label: 'รายรับ' },
                { key: 'expense', label: 'รายจ่าย' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    typeFilter === tab.key
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Category Dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
            >
              <option value="all">ทุกหมวดหมู่</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            {/* Sort Toggle */}
            <button
              type="button"
              onClick={() =>
                setSortBy((s) => (s === 'date-desc' ? 'amount-desc' : 'date-desc'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="สลับการเรียงลำดับ"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortBy === 'date-desc' ? 'ล่าสุด' : 'ยอดสูงสุด'}
            </button>
          </div>
        </div>
      </div>

      {/* Transaction Rows */}
      {filtered.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Receipt className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            ไม่พบรายการธุรกรรมที่ตรงกับเงื่อนไข
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            ลองปรับตัวกรองหรือกดปุ่มเพิ่มรายรับ/รายจ่ายด้านบนได้เลย
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {filtered.map((tx) => {
            const cat = getCategoryById(tx.category);
            const isIncome = tx.type === 'income';
            return (
              <div
                key={tx.id}
                className="group px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: `${cat.color}14`,
                      borderColor: `${cat.color}30`,
                      color: cat.color,
                    }}
                  >
                    <CategoryIcon name={cat.icon} className="w-4.5 h-4.5" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {tx.title}
                      </p>
                      {tx.note && (
                        <span className="hidden lg:inline-block text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[180px]">
                          • {tx.note}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {cat.label}
                      </span>
                      <span>•</span>
                      <span>{formatThaiDate(tx.date)}</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                        {getPaymentLabel(tx.paymentMethod)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p
                      className={`text-sm sm:text-base font-bold tabular-nums ${
                        isIncome
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </p>
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      title="แก้ไข"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      title="ลบรายการ"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
