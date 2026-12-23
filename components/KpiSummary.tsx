'use client';

import React from 'react';
import { TrendingUp, Wallet, AlertCircle } from 'lucide-react';
import { MonthlyKpiSummary } from '@/types/project';
import { formatMonthLabel, formatYen } from '@/lib/storage';

interface KpiSummaryProps {
  summary: MonthlyKpiSummary;
  selectedMonth: string;
  isCurrentMonth: boolean;
  onClickUnpaid: () => void;
  unpaidFilterActive: boolean;
}

export function KpiSummary({
  summary,
  selectedMonth,
  isCurrentMonth,
  onClickUnpaid,
  unpaidFilterActive,
}: KpiSummaryProps) {
  const periodTitle =
    selectedMonth === 'ALL'
      ? '全期間'
      : isCurrentMonth
      ? '今月'
      : formatMonthLabel(selectedMonth);

  const marginBadgeStyle =
    summary.averageMarginRate >= 35
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : summary.averageMarginRate >= 20
      ? 'bg-navy-50 text-navy-800 border-navy-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <section aria-label="KPIサマリー" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {/* 1. 今月の売上合計 */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-[#1e3a8a]" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-slate-500 tracking-wide">
            {periodTitle}の売上合計
          </span>
          <span className="w-7 h-7 rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a] flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </span>
        </div>
        <div className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight tabular-nums">
          {formatYen(summary.totalSales)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span>対象案件：{summary.projectCount}件</span>
          <span className="tabular-nums">原価計 {formatYen(summary.totalCost)}</span>
        </div>
      </div>

      {/* 2. 今月の粗利益合計（および平均粗利率%） */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-600" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-slate-500 tracking-wide">
            {periodTitle}の粗利益合計
          </span>
          <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-2 flex-wrap">
          <span
            className={`text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums ${
              summary.totalGrossProfit < 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {formatYen(summary.totalGrossProfit)}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border tabular-nums ${marginBadgeStyle}`}
          >
            平均粗利率 {summary.averageMarginRate.toFixed(1)}%
          </span>
        </div>
        <div className="mt-1.5 text-xs text-slate-500 flex items-center gap-2 flex-wrap tabular-nums">
          <span>資材 {formatYen(summary.totalMaterialCost)}</span>
          <span className="text-slate-300">/</span>
          <span>外注 {formatYen(summary.totalOutsourceCost)}</span>
          <span className="text-slate-300">/</span>
          <span>工賃 {formatYen(summary.totalLaborCost)}</span>
        </div>
      </div>

      {/* 3. 未入金残高（ステータスが「請求済」の合計金額） */}
      <button
        type="button"
        onClick={onClickUnpaid}
        className={`text-left bg-white rounded-xl border shadow-sm p-4 relative overflow-hidden transition-all active:scale-[0.99] ${
          unpaidFilterActive
            ? 'border-rose-500 ring-2 ring-rose-500/20'
            : 'border-slate-200/90 hover:border-rose-300'
        }`}
      >
        <div className="absolute top-0 left-0 w-1 h-full bg-rose-600" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-slate-500 tracking-wide">
            未入金残高（請求済）
          </span>
          <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-4 h-4" />
          </span>
        </div>
        <div className="text-2xl sm:text-[26px] font-bold text-rose-700 tracking-tight tabular-nums">
          {formatYen(summary.unpaidBalance)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            請求済：{summary.unpaidCount}件（全期間）
          </span>
          <span className="text-rose-600 font-semibold">
            {unpaidFilterActive ? '絞込中' : 'タップで絞込 →'}
          </span>
        </div>
      </button>
    </section>
  );
}
