import { useState, useEffect, useRef } from 'react';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ScanLine,
  Upload,
  Loader2,
  Sparkles,
  KeyRound,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../data/mockData';
import CategoryIcon from './CategoryIcon';

const QUICK_AMOUNTS = [100, 500, 1000, 5000];
const GEMINI_KEY_STORAGE = 'zentflow_gemini_key_v1';

/**
 * Resize and compress slip image on canvas so mobile photos stay small (<400KB)
 * and never exceed Vercel Function's 4.5 MB request body cap.
 */
function compressImageFile(file, maxDim = 1400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        resolve({
          base64,
          mimeType: 'image/jpeg',
          previewUrl: dataUrl,
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function TransactionModal({
  isOpen,
  initialType = 'expense',
  editingTx = null,
  defaultDate = '2026-12-10',
  highlightSlip = false,
  onClose,
  onSave,
}) {
  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState('promptpay');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  // Slip scanning states
  const [slipPreview, setSlipPreview] = useState('');
  const [lastCompressed, setLastCompressed] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState(null); // { kind: 'success' | 'error' | 'need_key', text: string }
  const [customApiKey, setCustomApiKey] = useState(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [keyInput, setKeyInput] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTx) {
      setType(editingTx.type);
      setTitle(editingTx.title);
      setAmount(String(editingTx.amount));
      setCategory(editingTx.category);
      setDate(editingTx.date);
      setPaymentMethod(editingTx.paymentMethod || 'promptpay');
      setNote(editingTx.note || '');
    } else {
      const nextType = initialType || 'expense';
      setType(nextType);
      setTitle('');
      setAmount('');
      setCategory(nextType === 'income' ? 'salary' : 'food');
      setDate(defaultDate);
      setPaymentMethod('promptpay');
      setNote('');
    }
    setError('');
    setSlipPreview('');
    setLastCompressed(null);
    setScanning(false);
    setScanStatus(null);
  }, [isOpen, initialType, editingTx, defaultDate]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType) => {
    setType(nextType);
    const valid = (nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).some(
      (c) => c.id === category
    );
    if (!valid) {
      setCategory(nextType === 'income' ? 'salary' : 'food');
    }
  };

  const handleAddQuickAmount = (val) => {
    const current = parseFloat(amount) || 0;
    setAmount(String(current + val));
    if (error) setError('');
  };

  const runSlipScan = async (compressed, overrideKey = '') => {
    setScanning(true);
    setScanStatus(null);
    setError('');

    const keyToUse = (overrideKey || customApiKey || '').trim();

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (keyToUse) {
        headers['x-gemini-api-key'] = keyToUse;
      }

      const res = await fetch('/api/parse-slip', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageBase64: compressed.base64,
          mimeType: compressed.mimeType,
          todayIso: defaultDate,
        }),
      });

      const payload = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (payload.error === 'MISSING_API_KEY') {
          setScanStatus({
            kind: 'need_key',
            text: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ — สามารถใส่ API Key ฟรีจาก Google AI Studio ด้านล่างเพื่อใช้งานได้ทันที',
          });
          return;
        }
        throw new Error(payload.message || 'ไม่สามารถอ่านสลิปได้');
      }

      const data = payload.data;
      if (data) {
        setType(data.type);
        setAmount(data.amount > 0 ? String(data.amount) : '');
        setTitle(data.title || '');
        setCategory(data.category || (data.type === 'income' ? 'other_income' : 'other_expense'));
        setDate(data.date || defaultDate);
        setPaymentMethod(data.paymentMethod || 'promptpay');
        setNote(data.note || '');
        setScanStatus({
          kind: 'success',
          text: 'อ่านข้อมูลจากสลิปสำเร็จ! กรุณาตรวจสอบความถูกต้องก่อนกดบันทึก',
        });
      }
    } catch (err) {
      setScanStatus({
        kind: 'error',
        text: err.message || 'เกิดข้อผิดพลาดในการอ่านสลิป',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleFileSelected = async (file) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setSlipPreview(compressed.previewUrl);
      setLastCompressed(compressed);
      await runSlipScan(compressed);
    } catch (err) {
      setScanStatus({
        kind: 'error',
        text: err.message || 'ไม่สามารถประมวลผลรูปภาพได้',
      });
    }
  };

  const handleSaveCustomKey = async () => {
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } catch {
      // ignore
    }
    setCustomApiKey(trimmed);
    setKeyInput('');
    if (lastCompressed) {
      await runSlipScan(lastCompressed, trimmed);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim()) {
      setError('กรุณาระบุชื่อรายการ');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setError('กรุณาระบุจำนวนเงินที่มากกว่า 0');
      return;
    }

    onSave({
      id: editingTx ? editingTx.id : `tx-${Date.now()}`,
      type,
      title: title.trim(),
      amount: numericAmount,
      category,
      date: date || defaultDate,
      paymentMethod,
      note: note.trim(),
    });
    onClose();
  };

  const isIncome = type === 'income';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingTx ? 'แก้ไขรายการธุรกรรม' : 'บันทึกรายรับ / รายจ่าย'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              แนบสลิปให้ AI อ่านตัวเลขให้อัตโนมัติ หรือกรอกเองได้ทันที
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* AI Slip Upload Box */}
          {!editingTx && (
            <div
              className={`rounded-2xl border-2 border-dashed p-3.5 transition-all ${
                highlightSlip
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                  : 'border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-500/5 hover:border-indigo-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelected(f);
                  e.target.value = '';
                }}
              />

              <div className="flex items-center gap-3">
                {slipPreview ? (
                  <img
                    src={slipPreview}
                    alt="ตัวอย่างสลิป"
                    className="w-14 h-16 object-cover rounded-xl border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <ScanLine className="w-6 h-6" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                      แนบสลิปโอนเงิน (AI กรอกให้อัตโนมัติ)
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    รองรับ K PLUS, SCB, Krungthai, กรุงเทพ, กรุงศรี และพร้อมเพย์
                  </p>
                </div>

                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold shadow-xs shrink-0 transition-colors cursor-pointer"
                >
                  {scanning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>กำลังอ่าน...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{slipPreview ? 'เปลี่ยนรูป' : 'เลือกรูปสลิป'}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Status Feedback */}
              {scanStatus && scanStatus.kind === 'success' && (
                <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/20">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{scanStatus.text}</span>
                </div>
              )}

              {scanStatus && scanStatus.kind === 'error' && (
                <div className="mt-3 flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/20">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{scanStatus.text}</span>
                </div>
              )}

              {scanStatus && scanStatus.kind === 'need_key' && (
                <div className="mt-3 space-y-2.5 bg-amber-50 dark:bg-amber-500/10 p-3 rounded-xl border border-amber-200 dark:border-amber-500/25">
                  <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                    <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">{scanStatus.text}</p>
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 underline font-medium mt-1 hover:text-amber-900 dark:hover:text-amber-200"
                      >
                        ขอ API Key ฟรีที่ Google AI Studio
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      placeholder="วาง Gemini API Key (AIza...)"
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCustomKey}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      บันทึกและสแกน
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Segmented Type Selector */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/90">
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                isIncome
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              รายรับ (Income)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                !isIncome
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              รายจ่าย (Expense)
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              จำนวนเงิน (บาท)
            </label>
            <div className="relative">
              <span
                className={`absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold ${
                  isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                ฿
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-3 text-2xl font-bold tabular-nums rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Quick Amount Chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddQuickAmount(val)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300 transition-colors cursor-pointer tabular-nums"
                >
                  +฿{val.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Title Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              ชื่อรายการ
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder={
                isIncome
                  ? 'เช่น เงินเดือน, ค่าออกแบบโปรเจกต์, เงินปันผล'
                  : 'เช่น กาแฟ, ค่าอาหารกลางวัน, ค่าเดินทาง'
              }
              className="w-full px-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
            />
          </div>

          {/* Category Grid */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              หมวดหมู่
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500'
                        : 'border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${cat.color}18`,
                        color: cat.color,
                      }}
                    >
                      <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                วันที่
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ช่องทางชำระเงิน
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              หมายเหตุเพิ่มเติม (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="รายละเอียดเพิ่มเติม..."
              className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/20">
              {error}
            </p>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl text-white shadow-lg transition-all cursor-pointer ${
                isIncome
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                  : 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20'
              }`}
            >
              <Check className="w-4 h-4" />
              {editingTx ? 'บันทึกการแก้ไข' : isIncome ? 'บันทึกรายรับ' : 'บันทึกรายจ่าย'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
