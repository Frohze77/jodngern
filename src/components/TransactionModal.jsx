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
  AlertTriangle,
  ExternalLink,
  Layers,
  LogIn,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatThaiDate,
  getCategoryById,
} from '../data/mockData';
import { findDuplicateTransaction } from '../utils/duplicateCheck';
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
          fileName: file.name || 'slip.jpg',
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
  existingTransactions = [],
  isLoggedIn = false,
  onOpenAuth,
  onClose,
  onSave,
  onSaveBatch,
}) {
  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState('promptpay');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  // Slip scanning states (single & batch)
  const [slipPreview, setSlipPreview] = useState('');
  const [lastCompressed, setLastCompressed] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState(null); // { kind: 'success' | 'error' | 'need_key' | 'need_auth', text: string }
  const [duplicateHit, setDuplicateHit] = useState(null);

  // Batch queue state: [{ queueId, fileName, previewUrl, compressed, status, data, error, duplicate, selected }]
  const [batchItems, setBatchItems] = useState([]);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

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
    setDuplicateHit(null);
    setBatchItems([]);
    setBatchProgress({ current: 0, total: 0 });
  }, [isOpen, initialType, editingTx, defaultDate]);

  // Live duplicate check for single-entry form (when not editing)
  useEffect(() => {
    if (!isOpen || editingTx || batchItems.length > 0) {
      setDuplicateHit(null);
      return;
    }
    const numericAmount = parseFloat(amount);
    if (!(numericAmount > 0) || !date) {
      setDuplicateHit(null);
      return;
    }
    const dup = findDuplicateTransaction(
      { type, amount: numericAmount, title, date, note },
      existingTransactions
    );
    setDuplicateHit(dup);
  }, [isOpen, editingTx, batchItems.length, type, amount, title, date, note, existingTransactions]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const isBatchMode = batchItems.length > 0;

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

  const requestSlipParse = async (compressed, overrideKey = '') => {
    const keyToUse = (overrideKey || customApiKey || '').trim();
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
      const err = new Error(payload.message || 'ไม่สามารถอ่านสลิปได้');
      err.code = payload.error || 'PARSE_FAILED';
      throw err;
    }
    return payload.data;
  };

  const runSlipScan = async (compressed, overrideKey = '') => {
    setScanning(true);
    setScanStatus(null);
    setError('');

    try {
      const data = await requestSlipParse(compressed, overrideKey);
      if (data) {
        setType(data.type);
        setAmount(data.amount > 0 ? String(data.amount) : '');
        setTitle(data.title || '');
        setCategory(data.category || (data.type === 'income' ? 'other_income' : 'other_expense'));
        setDate(data.date || defaultDate);
        setPaymentMethod(data.paymentMethod || 'promptpay');
        setNote(data.note || '');

        const dup = findDuplicateTransaction(data, existingTransactions);
        setDuplicateHit(dup);
        setScanStatus({
          kind: 'success',
          text: dup
            ? 'อ่านสลิปสำเร็จ แต่พบว่าคล้ายกับรายการที่มีอยู่แล้ว กรุณาตรวจสอบก่อนบันทึก'
            : 'อ่านข้อมูลจากสลิปสำเร็จ! กรุณาตรวจสอบความถูกต้องก่อนกดบันทึก',
        });
      }
    } catch (err) {
      if (err.code === 'MISSING_API_KEY') {
        setScanStatus({
          kind: 'need_key',
          text: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ — สามารถใส่ API Key ฟรีจาก Google AI Studio ด้านล่างเพื่อใช้งานได้ทันที',
        });
      } else if (err.code === 'AUTH_REQUIRED') {
        setScanStatus({
          kind: 'need_auth',
          text: 'กรุณาเข้าสู่ระบบเพื่อใช้ AI อ่านสลิปฟรีของเซิร์ฟเวอร์ หรือใส่ Gemini API Key ของคุณเองด้านล่าง',
        });
      } else {
        setScanStatus({
          kind: 'error',
          text: err.message || 'เกิดข้อผิดพลาดในการอ่านสลิป',
        });
      }
    } finally {
      setScanning(false);
    }
  };

  const runBatchScan = async (initialQueue, overrideKey = '') => {
    setScanning(true);
    setScanStatus(null);
    setError('');
    setBatchProgress({ current: 0, total: initialQueue.length });

    const seenInBatch = [];
    let authOrKeyStop = null;

    for (let i = 0; i < initialQueue.length; i++) {
      const item = initialQueue[i];
      if (item.status === 'done') {
        if (item.data) seenInBatch.push(item.data);
        continue;
      }

      setBatchProgress({ current: i + 1, total: initialQueue.length });
      setBatchItems((prev) =>
        prev.map((q) => (q.queueId === item.queueId ? { ...q, status: 'scanning', error: '' } : q))
      );

      try {
        const data = await requestSlipParse(item.compressed, overrideKey);
        const dup = findDuplicateTransaction(data, [...existingTransactions, ...seenInBatch]);
        seenInBatch.push({ ...data, id: item.queueId });

        setBatchItems((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? {
                  ...q,
                  status: 'done',
                  data,
                  duplicate: dup,
                  selected: !dup && Number(data?.amount) > 0,
                }
              : q
          )
        );
      } catch (err) {
        if (err.code === 'MISSING_API_KEY' || err.code === 'AUTH_REQUIRED') {
          authOrKeyStop = err.code;
          setBatchItems((prev) =>
            prev.map((q) => (q.queueId === item.queueId ? { ...q, status: 'pending' } : q))
          );
          break;
        }
        setBatchItems((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? { ...q, status: 'error', error: err.message || 'อ่านสลิปไม่สำเร็จ', selected: false }
              : q
          )
        );
      }
    }

    if (authOrKeyStop === 'MISSING_API_KEY') {
      setScanStatus({
        kind: 'need_key',
        text: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ — ใส่ API Key ของคุณด้านล่างเพื่อสแกนต่อได้ทันที',
      });
    } else if (authOrKeyStop === 'AUTH_REQUIRED') {
      setScanStatus({
        kind: 'need_auth',
        text: 'กรุณาเข้าสู่ระบบเพื่อใช้ AI อ่านสลิปฟรี หรือใส่ Gemini API Key ของคุณเองด้านล่าง',
      });
    } else {
      setScanStatus({
        kind: 'success',
        text: `สแกนครบ ${initialQueue.length} สลิปแล้ว ตรวจสอบรายการและกดบันทึกทั้งหมดได้เลย`,
      });
    }

    setScanning(false);
  };

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
    if (files.length === 0) return;

    // Limit batch size to 10 images at a time for responsiveness
    const limited = files.slice(0, 10);

    if (limited.length === 1 && !isBatchMode) {
      try {
        const compressed = await compressImageFile(limited[0]);
        setSlipPreview(compressed.previewUrl);
        setLastCompressed(compressed);
        await runSlipScan(compressed);
      } catch (err) {
        setScanStatus({
          kind: 'error',
          text: err.message || 'ไม่สามารถประมวลผลรูปภาพได้',
        });
      }
      return;
    }

    // Batch mode (2+ images)
    setSlipPreview('');
    setLastCompressed(null);
    const prepared = [];
    for (let i = 0; i < limited.length; i++) {
      try {
        const compressed = await compressImageFile(limited[i]);
        prepared.push({
          queueId: `batch-${Date.now()}-${i}`,
          fileName: compressed.fileName,
          previewUrl: compressed.previewUrl,
          compressed,
          status: 'pending',
          data: null,
          error: '',
          duplicate: null,
          selected: false,
        });
      } catch (err) {
        prepared.push({
          queueId: `batch-${Date.now()}-${i}`,
          fileName: limited[i].name || `รูปที่ ${i + 1}`,
          previewUrl: '',
          compressed: null,
          status: 'error',
          data: null,
          error: err.message || 'อ่านรูปไม่สำเร็จ',
          duplicate: null,
          selected: false,
        });
      }
    }

    setBatchItems(prepared);
    await runBatchScan(prepared);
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
    if (isBatchMode) {
      await runBatchScan(batchItems, trimmed);
    } else if (lastCompressed) {
      await runSlipScan(lastCompressed, trimmed);
    }
  };

  const handleToggleBatchItem = (queueId) => {
    setBatchItems((prev) =>
      prev.map((item) =>
        item.queueId === queueId && item.status === 'done'
          ? { ...item, selected: !item.selected }
          : item
      )
    );
  };

  const handleBatchFieldChange = (queueId, patch) => {
    setBatchItems((prev) =>
      prev.map((item) =>
        item.queueId === queueId && item.data
          ? { ...item, data: { ...item.data, ...patch } }
          : item
      )
    );
  };

  const handleSaveBatchSubmit = () => {
    const chosen = batchItems
      .filter((item) => item.status === 'done' && item.selected && item.data && Number(item.data.amount) > 0)
      .map((item, idx) => ({
        id: `tx-${Date.now()}-${idx}`,
        type: item.data.type === 'income' ? 'income' : 'expense',
        title: String(item.data.title || 'รายการจากสลิป').trim(),
        amount: Number(item.data.amount),
        category: item.data.category || (item.data.type === 'income' ? 'other_income' : 'other_expense'),
        date: item.data.date || defaultDate,
        paymentMethod: item.data.paymentMethod || 'promptpay',
        note: String(item.data.note || '').trim(),
      }));

    if (chosen.length === 0) {
      setError('กรุณาเลือกอย่างน้อย 1 รายการที่ต้องการบันทึก');
      return;
    }

    if (onSaveBatch) {
      onSaveBatch(chosen);
    } else {
      chosen.forEach((tx) => onSave(tx));
    }
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isBatchMode) {
      handleSaveBatchSubmit();
      return;
    }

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
  const selectedBatchCount = batchItems.filter(
    (item) => item.status === 'done' && item.selected
  ).length;
  const duplicateBatchCount = batchItems.filter(
    (item) => item.status === 'done' && item.duplicate
  ).length;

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
              {editingTx
                ? 'แก้ไขรายการธุรกรรม'
                : isBatchMode
                  ? `สแกนสลิปหลายรูป (${batchItems.length} รูป)`
                  : 'บันทึกรายรับ / รายจ่าย'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              แนบสลิป 1 รูปหรือหลายรูปพร้อมกันให้ AI อ่านและเช็กสลิปซ้ำให้อัตโนมัติ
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
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleFilesSelected(e.target.files);
                  }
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
                    {isBatchMode ? <Layers className="w-6 h-6" /> : <ScanLine className="w-6 h-6" />}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                      แนบสลิปโอนเงิน (เลือกหลายรูปพร้อมกันได้)
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    รองรับสูงสุด 10 รูป/ครั้ง • ตรวจสลิปซ้ำให้อัตโนมัติ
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
                      <span>
                        {isBatchMode && batchProgress.total > 0
                          ? `อ่าน ${batchProgress.current}/${batchProgress.total}...`
                          : 'กำลังอ่าน...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{slipPreview || isBatchMode ? 'เลือกรูปใหม่' : 'เลือกรูปสลิป'}</span>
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

              {scanStatus && (scanStatus.kind === 'need_key' || scanStatus.kind === 'need_auth') && (
                <div className="mt-3 space-y-2.5 bg-amber-50 dark:bg-amber-500/10 p-3 rounded-xl border border-amber-200 dark:border-amber-500/25">
                  <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                    <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1.5">
                      <p className="font-semibold">{scanStatus.text}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {scanStatus.kind === 'need_auth' && !isLoggedIn && onOpenAuth && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenAuth('login');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <LogIn className="w-3 h-3" />
                            เข้าสู่ระบบ
                          </button>
                        )}
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 underline font-medium hover:text-amber-900 dark:hover:text-amber-200"
                        >
                          ขอ API Key ฟรีที่ Google AI Studio
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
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

          {/* Duplicate Warning Banner (Single Mode) */}
          {!isBatchMode && duplicateHit && (
            <div className="flex items-start gap-2.5 text-xs bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 px-3.5 py-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="leading-relaxed">
                <p className="font-semibold">คำเตือน: อาจเป็นรายการซ้ำ ({duplicateHit.reason})</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  ตรงกับรายการเดิม: <strong>{duplicateHit.match.title}</strong> (
                  {formatCurrency(duplicateHit.match.amount)} • {formatThaiDate(duplicateHit.match.date)})
                </p>
              </div>
            </div>
          )}

          {/* Batch Queue Review List */}
          {isBatchMode ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  เลือกไว้ {selectedBatchCount} / {batchItems.length} รายการ
                  {duplicateBatchCount > 0 && (
                    <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                      (พบซ้ำ {duplicateBatchCount} รายการ — ยกเลิกติ๊กให้อัตโนมัติ)
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBatchItems([]);
                    setScanStatus(null);
                  }}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
                >
                  กลับไปกรอกทีละรายการ
                </button>
              </div>

              <div className="space-y-2.5">
                {batchItems.map((item) => {
                  const cat = item.data ? getCategoryById(item.data.category) : null;
                  return (
                    <div
                      key={item.queueId}
                      className={`p-3 rounded-2xl border transition-all ${
                        item.duplicate
                          ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/60 dark:bg-amber-500/10'
                          : item.selected
                            ? 'border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-500/10'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          disabled={item.status !== 'done'}
                          onChange={() => handleToggleBatchItem(item.queueId)}
                          className="mt-1.5 w-4 h-4 rounded accent-indigo-600 cursor-pointer disabled:opacity-40"
                        />

                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt={item.fileName}
                            className="w-11 h-14 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-14 rounded-lg bg-slate-200 dark:bg-slate-700 shrink-0" />
                        )}

                        <div className="flex-1 min-w-0 space-y-1.5">
                          {item.status === 'pending' && (
                            <p className="text-xs text-slate-500">รอสแกน ({item.fileName})...</p>
                          )}
                          {item.status === 'scanning' && (
                            <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              กำลังอ่านสลิป {item.fileName}...
                            </div>
                          )}
                          {item.status === 'error' && (
                            <p className="text-xs text-rose-600 dark:text-rose-400">
                              {item.fileName}: {item.error}
                            </p>
                          )}
                          {item.status === 'done' && item.data && (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <input
                                  type="text"
                                  value={item.data.title}
                                  onChange={(e) =>
                                    handleBatchFieldChange(item.queueId, { title: e.target.value })
                                  }
                                  className="flex-1 min-w-0 px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                                />
                                <span
                                  className={`text-xs font-bold tabular-nums shrink-0 ${
                                    item.data.type === 'income'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {item.data.type === 'income' ? '+' : '-'}
                                  {formatCurrency(item.data.amount)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                {cat && <span>{cat.label}</span>}
                                <span>•</span>
                                <span>{formatThaiDate(item.data.date)}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleBatchFieldChange(item.queueId, {
                                      type: item.data.type === 'income' ? 'expense' : 'income',
                                      category:
                                        item.data.type === 'income' ? 'other_expense' : 'other_income',
                                    })
                                  }
                                  className="underline text-indigo-600 dark:text-indigo-400 cursor-pointer"
                                >
                                  สลับเป็น{item.data.type === 'income' ? 'รายจ่าย' : 'รายรับ'}
                                </button>
                              </div>
                              {item.duplicate && (
                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    อาจซ้ำกับ "{item.duplicate.match.title}" ({item.duplicate.reason})
                                  </span>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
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
            </>
          )}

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
            {isBatchMode ? (
              <button
                type="submit"
                disabled={scanning || selectedBatchCount === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                บันทึกที่เลือก ({selectedBatchCount} รายการ)
              </button>
            ) : (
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
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
