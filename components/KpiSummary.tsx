'use client';

import React from 'react';
import { PackageCheck, AlertTriangle, Coins } from 'lucide-react';
import { ZaikoKpiSummary } from '@/types/inventory';
import { formatYen } from '@/lib/storage';

interface KpiSummaryProps {
  summary: ZaikoKpiSummary;
  activeTab: string;
  sortByValuation: boolean;
  onClickAllItems: () => void;
  onClickAlertItems: () => void;
  onClickValuation: () => void;
}

export function KpiSummary({
  summary,
  activeTab,
  sortByValuation,
  onClickAllItems,
  onClickAlertItems,
  onClickValuation,
}: KpiSummaryProps) {
  const isAllActive = activeTab === 'ALL' && !sortByValuation;
  const isAlertActive = activeTab === 'ALERT';
  const hasAlerts = summary.alertCount > 0;

  return (
    <section
      aria-label="在庫KPIサマリー"
      className="grid grid-cols-1 sm:grid-cols-3 gap-3"
    >
      {/* 1. 登録品目数 */}
      <button
        type="button"
        onClick={onClickAllItems}
        className={`text-left bg-white rounded-2xl border-2 shadow-sm p-4 relative overflow-hidden transition-all active:scale-[0.99] ${
          isAllActive
            ? 'border-[#166534] ring-2 ring-[#166534]/20'
            : 'border-slate-200/90 hover:border-[#166534]/50'
        }`}
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-[#166534]" />
        <div className="flex items-center justify-between mb-1.5 pl-1">
          <span className="text-xs sm:text-sm font-bold text-slate-600">
            登録品目数
          </span>
          <span className="w-8 h-8 rounded-xl bg-[#166534]/10 text-[#166534] flex items-center justify-center">
            <PackageCheck className="w-4 h-4 stroke-[2.2]" />
          </span>
        </div>
        <div className="pl-1 flex items-baseline gap-1.5">
          <span className="text-xs font-bold text-slate-500">全</span>
          <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
            {summary.totalItems}
          </span>
          <span className="text-sm font-bold text-slate-600">品目</span>
        </div>
        <div className="mt-2 pl-1 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            適正 {summary.healthyCount}件 / 棚卸済 {summary.stocktakeDoneCount}件
          </span>
          <span className="text-[#166534] font-bold">
            {isAllActive ? '全件表示中' : 'タップで全表示 →'}
          </span>
        </div>
      </button>

      {/* 2. 要発注・警告（現在庫 <= 安全在庫） */}
      <button
        type="button"
        onClick={onClickAlertItems}
        className={`text-left rounded-2xl border-2 shadow-sm p-4 relative overflow-hidden transition-all active:scale-[0.99] ${
          isAlertActive
            ? 'bg-red-50 border-red-600 ring-2 ring-red-600/25'
            : hasAlerts
            ? 'bg-red-50/70 border-red-300 hover:border-red-500'
            : 'bg-white border-slate-200/90 hover:border-red-300'
        }`}
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-red-600" />
        <div className="flex items-center justify-between mb-1.5 pl-1">
          <span className="text-xs sm:text-sm font-extrabold text-red-800">
            要発注・警告（安全在庫以下）
          </span>
          <span className="w-8 h-8 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 stroke-[2.4]" />
          </span>
        </div>
        <div className="pl-1 flex items-baseline gap-2 flex-wrap">
          <span
            className={`text-2xl sm:text-3xl font-black tracking-tight tabular-nums ${
              hasAlerts ? 'text-red-700' : 'text-slate-700'
            }`}
          >
            {summary.alertCount}
          </span>
          <span className="text-sm font-extrabold text-red-800">品目</span>
          {summary.outOfStockCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-red-600 text-white">
              うち欠品 {summary.outOfStockCount}件
            </span>
          )}
        </div>
        <div className="mt-2 pl-1 flex items-center justify-between text-xs">
          <span className="text-red-800/80 font-medium">
            {hasAlerts ? '早めの手配が必要です' : 'すべて安全在庫以上'}
          </span>
          <span className="text-red-700 font-extrabold">
            {isAlertActive ? '要発注のみ絞込中' : 'タップで絞込 →'}
          </span>
        </div>
      </button>

      {/* 3. 在庫評価額合計（現在庫 × 単価） */}
      <button
        type="button"
        onClick={onClickValuation}
        className={`text-left bg-white rounded-2xl border-2 shadow-sm p-4 relative overflow-hidden transition-all active:scale-[0.99] ${
          sortByValuation
            ? 'border-[#166534] ring-2 ring-[#166534]/20'
            : 'border-slate-200/90 hover:border-[#166534]/50'
        }`}
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-600" />
        <div className="flex items-center justify-between mb-1.5 pl-1">
          <span className="text-xs sm:text-sm font-bold text-slate-600">
            在庫評価額合計
          </span>
          <span className="w-8 h-8 rounded-xl bg-emerald-50 text-[#166534] flex items-center justify-center">
            <Coins className="w-4 h-4 stroke-[2.2]" />
          </span>
        </div>
        <div className="pl-1 text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
          {formatYen(summary.totalValuation)}
        </div>
        <div className="mt-2 pl-1 flex items-center justify-between text-xs">
          <span className="text-slate-500">現在庫 × 単価 の合計金額</span>
          <span className="text-[#166534] font-bold">
            {sortByValuation ? '金額順で表示中' : 'タップで金額順 →'}
          </span>
        </div>
      </button>
    </section>
  );
}
