import { useState } from 'react';
import {
  Repeat,
  Plus,
  CheckCircle2,
  Play,
  Pause,
  Trash2,
  Pencil,
  CalendarClock,
  Check,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  getCategoryById,
} from '../data/mockData';
import CategoryIcon from './CategoryIcon';

const EMPTY_FORM = {
  id: null,
  type: 'expense',
  title: '',
  amount: '',
  category: 'housing',
  dayOfMonth: '1',
  paymentMethod: 'bank',
  note: '',
  active: true,
};

export default function RecurringPanel({
  recurringItems = [],
  targetMonth,
  monthLabel,
  onSaveItem,
  onDeleteItem,
  onToggleActive,
  onApplyItem,
  onApplyAllDue,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const dueItems = recurringItems.filter(
    (item) => item.active && item.lastAppliedMonth !== targetMonth
  );

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      type: item.type,
      title: item.title,
      amount: String(item.amount),
      category: item.category,
      dayOfMonth: String(item.dayOfMonth || 1),
      paymentMethod: item.paymentMethod || 'bank',
      note: item.note || '',
      active: item.active !== false,
      lastAppliedMonth: item.lastAppliedMonth || '',
    });
    setError('');
    setFormOpen(true);
  };

  const handleTypeChange = (nextType) => {
    const valid = (nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).some(
      (c) => c.id === form.category
    );
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: valid ? prev.category : nextType === 'income' ? 'salary' : 'housing',
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(form.amount);
    const day = Math.min(31, Math.max(1, parseInt(form.dayOfMonth, 10) || 1));

    if (!form.title.trim()) {
      setError('กรุณาระบุชื่อรายการประจำ');
      return;
    }
    if (!(numericAmount > 0)) {
      setError('กรุณาระบุจำนวนเงินที่มากกว่า 0');
      return;
    }

    onSaveItem({
      id: form.id || `rec-${Date.now()}`,
      type: form.type,
      title: form.title.trim(),
      amount: numericAmount,
      category: form.category,
      dayOfMonth: day,
      paymentMethod: form.paymentMethod,
      note: form.note.trim(),
      active: form.active,
      lastAppliedMonth: form.lastAppliedMonth || '',
    });

    setFormOpen(false);
    setForm(EMPTY_FORM);
    setError('');
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Repeat className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              รายการประจำรายเดือน (Recurring)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ตั้งเงินเดือน ค่าหอ ค่าเน็ต หรือค่าสมาชิกไว้ครั้งเดียว แล้วกดบันทึกเข้าแต่ละเดือนได้ทันที
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dueItems.length > 0 && (
            <button
              type="button"
              onClick={() => onApplyAllDue(targetMonth)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              บันทึกเข้า {monthLabel} ทั้งหมด ({dueItems.length})
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            เพิ่มรายการประจำ
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {form.id ? 'แก้ไขรายการประจำ' : 'เพิ่มรายการประจำใหม่'}
            </p>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-900 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  form.type === 'expense'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                รายจ่าย
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  form.type === 'income'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                รายรับ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                ชื่อรายการ
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="เช่น ค่าเช่าห้อง, เงินเดือน, Netflix"
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                จำนวนเงิน (บาท)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                placeholder="0.00"
                className="w-full px-3 py-2 text-xs font-semibold tabular-nums rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                ทุกวันที่ของเดือน (1–31)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={form.dayOfMonth}
                onChange={(e) => setForm((p) => ({ ...p, dayOfMonth: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-semibold tabular-nums rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                หมวดหมู่
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                ช่องทาง
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                หมายเหตุ (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="เช่น หักบัญชีอัตโนมัติ"
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              ยกเลิก
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              บันทึกรายการประจำ
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {recurringItems.length === 0 ? (
        <div className="py-8 px-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            ยังไม่มีรายการประจำรายเดือน
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            กด &quot;เพิ่มรายการประจำ&quot; เพื่อตั้งค่าเงินเดือน ค่าห้อง ค่าอินเทอร์เน็ต หรือค่าสมาชิกต่างๆ
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {recurringItems.map((item) => {
            const cat = getCategoryById(item.category);
            const isIncome = item.type === 'income';
            const appliedThisMonth = item.lastAppliedMonth === targetMonth;

            return (
              <div
                key={item.id}
                className={`py-3.5 flex flex-wrap items-center justify-between gap-3 ${
                  item.active ? '' : 'opacity-60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      {!item.active && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                          พักชั่วคราว
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cat.label} • ทุกวันที่ {item.dayOfMonth} ของเดือน
                      {item.note ? ` • ${item.note}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      isIncome
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(item.amount)}
                  </span>

                  {appliedThisMonth ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/20">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ลงแล้ว
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!item.active}
                      onClick={() => onApplyItem(item, targetMonth)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 disabled:opacity-40 cursor-pointer"
                    >
                      บันทึกเข้าเดือนนี้
                    </button>
                  )}

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onToggleActive(item)}
                      title={item.active ? 'พักชั่วคราว' : 'เปิดใช้งาน'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/15 cursor-pointer"
                    >
                      {item.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      title="แก้ไข"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      title="ลบ"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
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
