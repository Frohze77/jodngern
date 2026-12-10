export const EXPENSE_CATEGORIES = [
  { id: 'food', label: 'อาหาร & เครื่องดื่ม', icon: 'Utensils', color: '#F97316', bgLight: 'bg-orange-50 text-orange-600 border-orange-200/60', bgDark: 'dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/20' },
  { id: 'housing', label: 'ที่พัก & บิล', icon: 'Home', color: '#6366F1', bgLight: 'bg-indigo-50 text-indigo-600 border-indigo-200/60', bgDark: 'dark:bg-indigo-500/15 dark:text-indigo-400 dark:border-indigo-500/20' },
  { id: 'transport', label: 'เดินทาง', icon: 'Car', color: '#0EA5E9', bgLight: 'bg-sky-50 text-sky-600 border-sky-200/60', bgDark: 'dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/20' },
  { id: 'shopping', label: 'ช้อปปิ้ง', icon: 'ShoppingBag', color: '#EC4899', bgLight: 'bg-pink-50 text-pink-600 border-pink-200/60', bgDark: 'dark:bg-pink-500/15 dark:text-pink-400 dark:border-pink-500/20' },
  { id: 'health', label: 'สุขภาพ', icon: 'HeartPulse', color: '#10B981', bgLight: 'bg-emerald-50 text-emerald-600 border-emerald-200/60', bgDark: 'dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20' },
  { id: 'entertainment', label: 'บันเทิง & สมาชิก', icon: 'Sparkles', color: '#8B5CF6', bgLight: 'bg-violet-50 text-violet-600 border-violet-200/60', bgDark: 'dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/20' },
  { id: 'other_expense', label: 'อื่นๆ', icon: 'MoreHorizontal', color: '#64748B', bgLight: 'bg-slate-100 text-slate-600 border-slate-200/60', bgDark: 'dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/20' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', label: 'เงินเดือน', icon: 'Briefcase', color: '#10B981', bgLight: 'bg-emerald-50 text-emerald-600 border-emerald-200/60', bgDark: 'dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20' },
  { id: 'freelance', label: 'ฟรีแลนซ์ / โปรเจกต์', icon: 'Laptop', color: '#06B6D4', bgLight: 'bg-cyan-50 text-cyan-600 border-cyan-200/60', bgDark: 'dark:bg-cyan-500/15 dark:text-cyan-400 dark:border-cyan-500/20' },
  { id: 'investment', label: 'ลงทุน / ปันผล', icon: 'TrendingUp', color: '#6366F1', bgLight: 'bg-indigo-50 text-indigo-600 border-indigo-200/60', bgDark: 'dark:bg-indigo-500/15 dark:text-indigo-400 dark:border-indigo-500/20' },
  { id: 'business', label: 'ขายสินค้า / ธุรกิจ', icon: 'Store', color: '#F59E0B', bgLight: 'bg-amber-50 text-amber-600 border-amber-200/60', bgDark: 'dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20' },
  { id: 'bonus', label: 'โบนัส / รางวัล', icon: 'Gift', color: '#EC4899', bgLight: 'bg-pink-50 text-pink-600 border-pink-200/60', bgDark: 'dark:bg-pink-500/15 dark:text-pink-400 dark:border-pink-500/20' },
  { id: 'other_income', label: 'รายรับอื่นๆ', icon: 'Wallet', color: '#64748B', bgLight: 'bg-slate-100 text-slate-600 border-slate-200/60', bgDark: 'dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/20' },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export const PAYMENT_METHODS = [
  { id: 'promptpay', label: 'PromptPay' },
  { id: 'bank', label: 'โอนธนาคาร' },
  { id: 'credit', label: 'บัตรเครดิต' },
  { id: 'cash', label: 'เงินสด' },
];

export function getCategoryById(id) {
  return ALL_CATEGORIES.find((c) => c.id === id) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
}

export function formatCurrency(amount, { compact = false, showSign = false } = {}) {
  const absVal = Math.abs(amount);
  const sign = showSign ? (amount >= 0 ? '+' : '-') : amount < 0 ? '-' : '';

  if (compact) {
    if (absVal >= 1_000_000) {
      return `${sign}฿${(absVal / 1_000_000).toFixed(1)}M`;
    }
    if (absVal >= 1_000) {
      return `${sign}฿${(absVal / 1_000).toFixed(absVal >= 10_000 ? 0 : 1)}k`;
    }
  }

  return `${sign}฿${absVal.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatThaiDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const INITIAL_TRANSACTIONS = [
  // December 2026
  {
    id: 'tx-101',
    type: 'income',
    title: 'เงินเดือนประจำเดือน ธ.ค.',
    amount: 52000,
    category: 'salary',
    date: '2026-12-01',
    paymentMethod: 'bank',
    note: 'โอนเข้าบัญชีหลัก',
  },
  {
    id: 'tx-102',
    type: 'expense',
    title: 'ค่าเช่าคอนโด + ส่วนกลาง',
    amount: 13500,
    category: 'housing',
    date: '2026-12-02',
    paymentMethod: 'bank',
    note: 'ชำระประจำเดือน',
  },
  {
    id: 'tx-103',
    type: 'expense',
    title: 'ค่าน้ำ-ค่าไฟ-อินเทอร์เน็ต',
    amount: 2450,
    category: 'housing',
    date: '2026-12-03',
    paymentMethod: 'promptpay',
    note: 'MEA + AIS Fibre',
  },
  {
    id: 'tx-104',
    type: 'income',
    title: 'ค่าออกแบบ UI/UX โปรเจกต์ Fintech',
    amount: 18500,
    category: 'freelance',
    date: '2026-12-04',
    paymentMethod: 'bank',
    note: 'งวดสุดท้าย',
  },
  {
    id: 'tx-105',
    type: 'expense',
    title: 'ซูเปอร์มาร์เก็ต & ของใช้เข้าบ้าน',
    amount: 1890,
    category: 'food',
    date: '2026-12-05',
    paymentMethod: 'credit',
    note: 'Tops Market',
  },
  {
    id: 'tx-106',
    type: 'expense',
    title: 'เติมน้ำมัน + ค่าทางด่วน',
    amount: 1450,
    category: 'transport',
    date: '2026-12-06',
    paymentMethod: 'credit',
    note: 'Easy Pass + PTT',
  },
  {
    id: 'tx-107',
    type: 'expense',
    title: 'ดินเนอร์ร้านอาหารญี่ปุ่น',
    amount: 1680,
    category: 'food',
    date: '2026-12-07',
    paymentMethod: 'promptpay',
    note: 'สังสรรค์กับเพื่อน',
  },
  {
    id: 'tx-108',
    type: 'income',
    title: 'เงินปันผลกองทุนรวม',
    amount: 3420,
    category: 'investment',
    date: '2026-12-07',
    paymentMethod: 'bank',
    note: 'RMF / Dividend',
  },
  {
    id: 'tx-109',
    type: 'expense',
    title: 'สมาชิกฟิตเนส & วิตามิน',
    amount: 2290,
    category: 'health',
    date: '2026-12-08',
    paymentMethod: 'credit',
    note: 'Fitness First',
  },
  {
    id: 'tx-110',
    type: 'expense',
    title: 'ค่ากาแฟ Specialty & ขนมปัง',
    amount: 245,
    category: 'food',
    date: '2026-12-09',
    paymentMethod: 'promptpay',
    note: 'Iced Latte',
  },
  {
    id: 'tx-111',
    type: 'expense',
    title: 'ซื้อหูฟังไร้สาย & เคสมือถือ',
    amount: 3890,
    category: 'shopping',
    date: '2026-12-09',
    paymentMethod: 'credit',
    note: 'ผ่อน 0% / โปร 12.12 ล่วงหน้า',
  },
  {
    id: 'tx-112',
    type: 'expense',
    title: 'ค่าสมาชิก Netflix, Spotify & iCloud',
    amount: 649,
    category: 'entertainment',
    date: '2026-12-08',
    paymentMethod: 'credit',
    note: 'Auto-renew รายเดือน',
  },

  // Previous months for 6-month trend comparison
  {
    id: 'tx-201',
    type: 'income',
    title: 'เงินเดือน พ.ย.',
    amount: 52000,
    category: 'salary',
    date: '2026-11-01',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-202',
    type: 'income',
    title: 'งานฟรีแลนซ์ Landing Page',
    amount: 14000,
    category: 'freelance',
    date: '2026-11-18',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-203',
    type: 'expense',
    title: 'ค่าที่พัก & ค่าใช้จ่าย พ.ย.',
    amount: 31200,
    category: 'housing',
    date: '2026-11-05',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-204',
    type: 'expense',
    title: 'ค่าอาหารและช้อปปิ้ง พ.ย.',
    amount: 12800,
    category: 'food',
    date: '2026-11-22',
    paymentMethod: 'credit',
    note: '',
  },
  {
    id: 'tx-301',
    type: 'income',
    title: 'เงินเดือน ต.ค.',
    amount: 52000,
    category: 'salary',
    date: '2026-10-01',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-302',
    type: 'income',
    title: 'โบนัสไตรมาส',
    amount: 12500,
    category: 'bonus',
    date: '2026-10-25',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-303',
    type: 'expense',
    title: 'ค่าใช้จ่ายรวม ต.ค.',
    amount: 38400,
    category: 'housing',
    date: '2026-10-12',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-401',
    type: 'income',
    title: 'เงินเดือน ก.ย.',
    amount: 50000,
    category: 'salary',
    date: '2026-09-01',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-402',
    type: 'income',
    title: 'ขายของออนไลน์',
    amount: 8200,
    category: 'business',
    date: '2026-09-14',
    paymentMethod: 'promptpay',
    note: '',
  },
  {
    id: 'tx-403',
    type: 'expense',
    title: 'ค่าใช้จ่ายรวม ก.ย.',
    amount: 34900,
    category: 'food',
    date: '2026-09-10',
    paymentMethod: 'credit',
    note: '',
  },
  {
    id: 'tx-501',
    type: 'income',
    title: 'เงินเดือน ส.ค.',
    amount: 50000,
    category: 'salary',
    date: '2026-08-01',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-502',
    type: 'expense',
    title: 'ค่าใช้จ่ายรวม ส.ค.',
    amount: 41500,
    category: 'shopping',
    date: '2026-08-19',
    paymentMethod: 'credit',
    note: '',
  },
  {
    id: 'tx-601',
    type: 'income',
    title: 'เงินเดือน ก.ค.',
    amount: 50000,
    category: 'salary',
    date: '2026-07-01',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-602',
    type: 'income',
    title: 'เงินปันผล ก.ค.',
    amount: 4800,
    category: 'investment',
    date: '2026-07-20',
    paymentMethod: 'bank',
    note: '',
  },
  {
    id: 'tx-603',
    type: 'expense',
    title: 'ค่าใช้จ่ายรวม ก.ค.',
    amount: 33600,
    category: 'housing',
    date: '2026-07-15',
    paymentMethod: 'bank',
    note: '',
  },
];
