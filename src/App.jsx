import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Minus,
  Sun,
  Moon,
  Menu,
  Calendar,
  CheckCircle2,
  SlidersHorizontal,
  ScanLine,
  AlertTriangle,
  Cloud,
  LogIn,
  UserPlus,
  Loader2,
} from 'lucide-react';
import {
  INITIAL_TRANSACTIONS,
  formatCurrency,
} from './data/mockData';
import Sidebar from './components/Sidebar';
import SummaryCards from './components/SummaryCards';
import CashFlowChart from './components/CashFlowChart';
import CategoryBreakdown from './components/CategoryBreakdown';
import TransactionList from './components/TransactionList';
import TransactionModal from './components/TransactionModal';
import AuthModal from './components/AuthModal';

const STORAGE_KEY = 'zentflow_transactions_v2';
const THEME_KEY = 'zentflow_theme_v1';
const BUDGET_KEY = 'zentflow_budget_v1';
const DEFAULT_MONTHLY_BUDGET = 40000;

function getTodayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const TODAY_ISO = getTodayLocalISO();
const DEFAULT_MONTH = TODAY_ISO.slice(0, 7);

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function formatMonthLabel(ym) {
  if (ym === 'all') return 'ทุกเดือน (ทั้งหมด)';
  const [y, m] = ym.split('-');
  const monthIdx = Number(m) - 1;
  const thaiYear = Number(y) + 543;
  return `${THAI_MONTHS_FULL[monthIdx] || m} ${thaiYear}`;
}

function readLocalTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export default function App() {
  const [transactions, setTransactions] = useState(() => readLocalTransactions());

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(BUDGET_KEY));
      return saved > 0 ? saved : DEFAULT_MONTHLY_BUDGET;
    } catch {
      return DEFAULT_MONTHLY_BUDGET;
    }
  });

  // Cloud Auth state
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMonth, setSelectedMonth] = useState(DEFAULT_MONTH);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('expense');
  const [editingTx, setEditingTx] = useState(null);
  const [highlightSlip, setHighlightSlip] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(monthlyBudget));

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Load cloud data for logged-in user (and migrate any localStorage items seamlessly)
  const syncFromCloud = useCallback(
    async (user, { migrateLocal = false } = {}) => {
      const localItems = migrateLocal ? readLocalTransactions() : [];

      if (localItems.length > 0) {
        const importRes = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ importItems: localItems }),
        });
        if (importRes.ok) {
          const importData = await importRes.json();
          setTransactions(importData.transactions || []);
          try {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(BUDGET_KEY);
          } catch {
            // ignore
          }
          if (user?.monthlyBudget) setMonthlyBudget(user.monthlyBudget);
          showToast(`ซิงก์สำเร็จ! ย้ายข้อมูลเดิม ${localItems.length} รายการขึ้น Cloud แล้ว`);
          return;
        }
      }

      const res = await fetch('/api/transactions');
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
        if (data.monthlyBudget) setMonthlyBudget(data.monthlyBudget);
        try {
          localStorage.removeItem(BUDGET_KEY);
        } catch {
          // ignore
        }
      }
    },
    [showToast]
  );

  // Check session on initial mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth');
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.user) {
          setCurrentUser(data.user);
          await syncFromCloud(data.user, { migrateLocal: true });
        }
      } catch {
        // offline or local dev without API
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [syncFromCloud]);

  // Persist to localStorage only when using guest/local mode
  useEffect(() => {
    if (authChecking || currentUser) return;
    try {
      if (transactions.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
      }
    } catch {
      // ignore
    }
  }, [transactions, currentUser, authChecking]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Persist budget to localStorage only when using guest/local mode
  useEffect(() => {
    if (authChecking || currentUser) return;
    try {
      if (monthlyBudget === DEFAULT_MONTHLY_BUDGET) {
        localStorage.removeItem(BUDGET_KEY);
      } else {
        localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
      }
    } catch {
      // ignore
    }
  }, [monthlyBudget, currentUser, authChecking]);

  const availableMonths = useMemo(() => {
    const set = new Set([DEFAULT_MONTH]);
    for (const tx of transactions) {
      if (tx.date && tx.date.length >= 7) {
        set.add(tx.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((tx) => tx.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const tx of periodTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpense += tx.amount;
        expenseCount += 1;
      }
    }

    let incomeDeltaPct = null;
    let expenseDeltaPct = null;

    if (selectedMonth !== 'all') {
      const [y, m] = selectedMonth.split('-').map(Number);
      const prevDate = new Date(y, m - 2, 1);
      const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      const prevTx = transactions.filter((t) => t.date.startsWith(prevKey));
      if (prevTx.length > 0) {
        const prevIncome = prevTx
          .filter((t) => t.type === 'income')
          .reduce((s, t) => s + t.amount, 0);
        const prevExpense = prevTx
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + t.amount, 0);

        if (prevIncome > 0) {
          incomeDeltaPct = ((totalIncome - prevIncome) / prevIncome) * 100;
        }
        if (prevExpense > 0) {
          expenseDeltaPct = ((totalExpense - prevExpense) / prevExpense) * 100;
        }
      }
    }

    return {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      incomeCount,
      expenseCount,
      incomeDeltaPct,
      expenseDeltaPct,
    };
  }, [periodTransactions, transactions, selectedMonth]);

  const handleOpenAuth = (mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = async (user) => {
    const localCount = readLocalTransactions().length;
    setCurrentUser(user);
    await syncFromCloud(user, { migrateLocal: true });
    if (localCount === 0) {
      showToast(`ยินดีต้อนรับ ${user.name}! เชื่อมต่อฐานข้อมูล Cloud แล้ว`);
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      if (!res.ok) {
        throw new Error('LOGOUT_FAILED');
      }
    } catch {
      showToast('ออกจากระบบไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
      return;
    }

    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(BUDGET_KEY);
    } catch {
      // ignore
    }

    setCurrentUser(null);
    setTransactions([]);
    setMonthlyBudget(DEFAULT_MONTHLY_BUDGET);
    setBudgetDraft(String(DEFAULT_MONTHLY_BUDGET));
    setEditingBudget(false);
    setEditingTx(null);
    setModalOpen(false);
    setConfirmClearOpen(false);
    setSelectedMonth(DEFAULT_MONTH);
    setActiveTab('overview');
    showToast('ออกจากระบบแล้ว');
  };

  const handleOpenAdd = (type = 'expense', { slip = false } = {}) => {
    setEditingTx(null);
    setModalType(type);
    setHighlightSlip(slip);
    setModalOpen(true);
  };

  const handleEditTx = (tx) => {
    setEditingTx(tx);
    setModalType(tx.type);
    setHighlightSlip(false);
    setModalOpen(true);
  };

  const handleSaveTx = async (savedTx) => {
    setTransactions((prev) => {
      const exists = prev.some((t) => t.id === savedTx.id);
      if (exists) {
        return prev.map((t) => (t.id === savedTx.id ? savedTx : t));
      }
      return [savedTx, ...prev];
    });

    const txMonth = savedTx.date.slice(0, 7);
    if (selectedMonth !== 'all' && selectedMonth !== txMonth) {
      setSelectedMonth(txMonth);
    }

    if (currentUser) {
      try {
        const res = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(savedTx),
        });
        if (!res.ok) throw new Error('บันทึกไม่สำเร็จ');
      } catch {
        showToast('เกิดข้อผิดพลาดในการซิงก์ขึ้น Cloud กรุณาลองใหม่');
        return;
      }
    }

    showToast(
      editingTx
        ? `อัปเดตรายการ "${savedTx.title}" เรียบร้อยแล้ว`
        : `เพิ่ม${savedTx.type === 'income' ? 'รายรับ' : 'รายจ่าย'} ${formatCurrency(savedTx.amount)} เรียบร้อยแล้ว`
    );
  };

  const handleDeleteTx = async (id) => {
    const target = transactions.find((t) => t.id === id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));

    if (currentUser) {
      try {
        await fetch(`/api/transactions?id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      } catch {
        showToast('ไม่สามารถลบออกจาก Cloud ได้');
        return;
      }
    }

    if (target) {
      showToast(`ลบรายการ "${target.title}" แล้ว`);
    }
  };

  const handleLoadSample = async () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setSelectedMonth('2026-12');
    if (currentUser) {
      try {
        await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ importItems: INITIAL_TRANSACTIONS }),
        });
      } catch {
        // ignore
      }
    }
    showToast('โหลดข้อมูลตัวอย่างเรียบร้อยแล้ว');
  };

  const handleRequestClearAll = () => {
    setConfirmClearOpen(true);
  };

  const handleConfirmClearAll = async () => {
    setTransactions([]);
    setSelectedMonth(DEFAULT_MONTH);
    setConfirmClearOpen(false);

    if (currentUser) {
      try {
        await fetch('/api/transactions?all=1', { method: 'DELETE' });
      } catch {
        showToast('ไม่สามารถล้างข้อมูลบน Cloud ได้');
        return;
      }
    } else {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }

    showToast('ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว (เริ่มต้นที่ ฿0.00)');
  };

  const handleBudgetSave = async (e) => {
    e.preventDefault();
    const val = parseFloat(budgetDraft);
    if (val > 0) {
      setMonthlyBudget(val);
      setEditingBudget(false);
      if (currentUser) {
        try {
          await fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ monthlyBudget: val }),
          });
        } catch {
          // ignore
        }
      }
      showToast(`ตั้งงบประมาณรายเดือนเป็น ${formatCurrency(val)} แล้ว`);
    }
  };

  const chartMonth = selectedMonth === 'all' ? DEFAULT_MONTH : selectedMonth;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        netBalance={summary.netBalance}
        hasTransactions={transactions.length > 0}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onQuickAdd={handleOpenAdd}
        onLoadSample={handleLoadSample}
        onClearAll={handleRequestClearAll}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-slate-50/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                aria-label="เปิดเมนู"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {activeTab === 'overview' && 'ภาพรวมรายรับ-รายจ่าย'}
                    {activeTab === 'transactions' && 'รายการธุรกรรมทั้งหมด'}
                    {activeTab === 'analytics' && 'วิเคราะห์กระแสเงินสด'}
                  </h2>
                  {authChecking ? (
                    <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" />
                  ) : currentUser ? (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/20">
                      <Cloud className="w-3 h-3" />
                      Cloud Sync
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ติดตามสถานะการเงินและจัดการงบประมาณอย่างเป็นระบบ
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="pl-8 pr-3 py-2 text-xs sm:text-sm font-medium rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
                >
                  {availableMonths.map((ym) => (
                    <option key={ym} value={ym}>
                      {formatMonthLabel(ym)}
                    </option>
                  ))}
                  <option value="all">ทุกเดือน (ทั้งหมด)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                title={darkMode ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
                className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => handleOpenAdd('expense', { slip: true })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-indigo-600/20 transition-all cursor-pointer active:scale-[0.98]"
              >
                <ScanLine className="w-4 h-4" />
                <span>แนบสลิป</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenAdd('income')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-all cursor-pointer active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มรายรับ</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenAdd('expense')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-rose-600/20 transition-all cursor-pointer active:scale-[0.98]"
              >
                <Minus className="w-4 h-4" />
                <span>เพิ่มรายจ่าย</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Cloud Sync Banner when not signed in */}
          {!authChecking && !currentUser && (
            <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-violet-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-violet-950/40 px-5 py-3.5 border border-indigo-200/80 dark:border-indigo-500/25 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs sm:text-sm">
                <div className="w-9 h-9 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Cloud className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    เข้าสู่ระบบเพื่อซิงก์ข้อมูลข้ามมือถือและคอมพิวเตอร์
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    ตอนนี้บันทึกไว้เฉพาะในเครื่องนี้ — สมัครหรือเข้าสู่ระบบเพื่อเก็บข้อมูลบน Neon Cloud ฟรีไม่หาย
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAuth('login')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('register')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  สมัครสมาชิก
                </button>
              </div>
            </div>
          )}

          <SummaryCards
            totalIncome={summary.totalIncome}
            totalExpense={summary.totalExpense}
            netBalance={summary.netBalance}
            incomeCount={summary.incomeCount}
            expenseCount={summary.expenseCount}
            monthlyBudget={monthlyBudget}
            onQuickAdd={handleOpenAdd}
            incomeDeltaPct={summary.incomeDeltaPct}
            expenseDeltaPct={summary.expenseDeltaPct}
          />

          <div className="rounded-2xl bg-white dark:bg-slate-900/90 px-5 py-3.5 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
              <span>
                เป้าหมายงบรายจ่ายต่อเดือน:{' '}
                <strong className="text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(monthlyBudget)}
                </strong>
              </span>
            </div>

            {editingBudget ? (
              <form onSubmit={handleBudgetSave} className="flex items-center gap-2">
                <input
                  type="number"
                  min="100"
                  step="500"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  className="w-32 px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                >
                  บันทึก
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBudget(false)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  ยกเลิก
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBudgetDraft(String(monthlyBudget));
                  setEditingBudget(true);
                }}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                ปรับเป้าหมายงบประมาณ
              </button>
            )}
          </div>

          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-7">
                  <CashFlowChart
                    transactions={transactions}
                    selectedMonth={chartMonth}
                  />
                </div>
                <div className="xl:col-span-5">
                  <CategoryBreakdown transactions={periodTransactions} />
                </div>
              </div>

              <TransactionList
                transactions={periodTransactions}
                onEdit={handleEditTx}
                onDelete={handleDeleteTx}
                onOpenAdd={handleOpenAdd}
                limit={8}
                onViewAll={() => setActiveTab('transactions')}
              />
            </>
          )}

          {activeTab === 'transactions' && (
            <TransactionList
              title={`รายการธุรกรรม (${formatMonthLabel(selectedMonth)})`}
              transactions={periodTransactions}
              onEdit={handleEditTx}
              onDelete={handleDeleteTx}
              onOpenAdd={handleOpenAdd}
            />
          )}

          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <CashFlowChart
                transactions={transactions}
                selectedMonth={chartMonth}
              />
              <CategoryBreakdown transactions={periodTransactions} />
            </div>
          )}
        </main>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        initialType={modalType}
        editingTx={editingTx}
        highlightSlip={highlightSlip}
        defaultDate={
          selectedMonth === 'all' || selectedMonth === DEFAULT_MONTH
            ? TODAY_ISO
            : `${selectedMonth}-01`
        }
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTx}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        localCount={readLocalTransactions().length}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  ยืนยันการล้างข้อมูลทั้งหมด?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  รายการธุรกรรมทั้งหมด{' '}
                  <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                    {transactions.length} รายการ
                  </strong>{' '}
                  {currentUser ? 'ในบัญชี Cloud นี้' : 'ในเครื่องนี้'}จะถูกลบถาวร และยอดคงเหลือจะกลับเป็น ฿0.00 ไม่สามารถกู้คืนได้
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-sm shadow-rose-600/20 transition-colors cursor-pointer"
              >
                ยืนยัน ล้างข้อมูลจริง
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white text-xs sm:text-sm font-medium shadow-xl border border-slate-700/80">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
