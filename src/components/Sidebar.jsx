import { useState } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  Sparkles,
  Database,
  Trash2,
  Plus,
  Settings2,
  ChevronDown,
  LogIn,
  LogOut,
  Cloud,
  UserCog,
} from 'lucide-react';
import { formatCurrency } from '../data/mockData';

const NAV_ITEMS = [
  { id: 'overview', label: 'ภาพรวมแดชบอร์ด', icon: LayoutDashboard },
  { id: 'transactions', label: 'รายการทั้งหมด', icon: ArrowLeftRight },
  { id: 'planning', label: 'งบ & รายการประจำ', icon: Target },
  { id: 'analytics', label: 'วิเคราะห์การเงิน', icon: PieChart },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  netBalance,
  hasTransactions,
  planningBadgeCount = 0,
  currentUser,
  onOpenAuth,
  onOpenAccountSettings,
  onLogout,
  onQuickAdd,
  onLoadSample,
  onClearAll,
  mobileOpen,
  onCloseMobile,
}) {
  const [showDataTools, setShowDataTools] = useState(false);

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between p-5 transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                JodNgern
              </h1>
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                จดเงิน • Smart Finance
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onQuickAdd('expense');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            บันทึกรายการใหม่
          </button>

          <nav className="space-y-1">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              เมนูหลัก
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon
                    className={`w-4.5 h-4.5 ${
                      active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="flex-1 text-left truncate">{item.label}</span>
                  {item.id === 'planning' && planningBadgeCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 tabular-nums">
                      {planningBadgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              กระเป๋าเงินหลัก (เดือนที่เลือก)
            </p>
            <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {formatCurrency(netBalance)}
            </p>

            {currentUser ? (
              <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">ซิงก์ Cloud ({currentUser.name})</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAccountSettings?.();
                      onCloseMobile();
                    }}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    <UserCog className="w-3.5 h-3.5" />
                    บัญชี
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      onCloseMobile();
                    }}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    ออก
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  เก็บในเครื่องนี้ (ยังไม่ซิงก์)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth('login');
                    onCloseMobile();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  เข้าสู่ระบบ / สมัคร
                </button>
              </div>
            )}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowDataTools((prev) => !prev)}
              aria-expanded={showDataTools}
              className="w-full flex items-center justify-between py-2 px-3 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5" />
                จัดการข้อมูลขั้นสูง
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showDataTools ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showDataTools && (
              <div className="mt-2 grid grid-cols-1 gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={() => {
                    onLoadSample();
                    setShowDataTools(false);
                    onCloseMobile();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700 transition-colors cursor-pointer"
                  title="โหลดข้อมูลตัวอย่างเพื่อดูกราฟ"
                >
                  <Database className="w-3.5 h-3.5" />
                  โหลดข้อมูลตัวอย่าง
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setShowDataTools(false);
                    onCloseMobile();
                  }}
                  disabled={!hasTransactions}
                  className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50/90 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="ล้างรายการทั้งหมดเพื่อเริ่มที่ ฿0.00"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  ล้างข้อมูลทั้งหมด
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
