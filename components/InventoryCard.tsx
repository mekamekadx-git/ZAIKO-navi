'use client';

import React from 'react';
import {
  MapPin,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Minus,
  Plus,
  ClipboardCheck,
  Clock,
  Pencil,
  Trash2,
  StickyNote,
} from 'lucide-react';
import { InventoryItem, StockStatus } from '@/types/inventory';
import {
  calculateItemValuation,
  formatYen,
  getStockStatus,
} from '@/lib/storage';
import { FeatureBadge } from './FeatureBadge';

interface InventoryCardProps {
  item: InventoryItem;
  onQuickOutbound: (code: string, amount: number) => void;
  onOpenInbound: (item: InventoryItem) => void;
  onOpenStocktake: (item: InventoryItem) => void;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}

const STATUS_CONFIG: Record<
  StockStatus,
  {
    badge: string;
    cardBorder: string;
    stockNumberColor: string;
    stockPanelBg: string;
    icon: React.ReactNode;
  }
> = {
  欠品: {
    badge: 'bg-red-600 text-white border-2 border-red-700 shadow-sm',
    cardBorder: 'border-red-400 ring-2 ring-red-500/15',
    stockNumberColor: 'text-red-700',
    stockPanelBg: 'bg-red-50/80 border-red-200',
    icon: <AlertOctagon className="w-4 h-4 shrink-0" />,
  },
  要発注: {
    badge: 'bg-orange-600 text-white border-2 border-orange-700 shadow-sm',
    cardBorder: 'border-orange-400 ring-1 ring-orange-500/15',
    stockNumberColor: 'text-orange-700',
    stockPanelBg: 'bg-orange-50/70 border-orange-200',
    icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
  },
  適正: {
    badge: 'bg-emerald-50 text-[#166534] border-2 border-emerald-600',
    cardBorder: 'border-slate-200/95',
    stockNumberColor: 'text-[#166534]',
    stockPanelBg: 'bg-emerald-50/40 border-emerald-200/70',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
  },
};

export function InventoryCard({
  item,
  onQuickOutbound,
  onOpenInbound,
  onOpenStocktake,
  onEdit,
  onDelete,
}: InventoryCardProps) {
  const status = getStockStatus(item);
  const st = STATUS_CONFIG[status];
  const valuation = calculateItemValuation(item);
  const isCautionNote = /間違い|注意|引火|割れ|早め|厳禁/.test(item.notes);

  return (
    <article
      className={`bg-white rounded-2xl border-2 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col ${st.cardBorder}`}
    >
      {/* 最上段（一番目立つ位置）：保管棚番 ＆ 識別特徴カラーバッジ */}
      <div className="bg-slate-50/90 border-b-2 border-slate-200/80 px-4 py-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* 保管棚番（特大ロケーション看板） */}
          <div className="inline-flex items-center gap-2 bg-[#166534] text-white px-3.5 py-2 rounded-xl shadow-sm">
            <MapPin className="w-5 h-5 text-emerald-200 shrink-0 stroke-[2.5]" />
            <span className="text-base sm:text-lg font-black tracking-wide leading-none">
              {item.shelf}
            </span>
          </div>

          {/* 在庫ステータス自動判定バッジ */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold ${st.badge}`}
          >
            {st.icon}
            <span>{status}</span>
          </span>
        </div>

        {/* 識別特徴カラーバッジ（青・赤・緑・黄・グレー自動色分け） */}
        <div>
          <FeatureBadge feature={item.feature} size="lg" />
        </div>
      </div>

      {/* 中段：部品コード・品名・在庫数・備考 */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs sm:text-sm font-mono font-extrabold bg-slate-800 text-white tracking-wider">
                  {item.code}
                </span>
                {item.stocktakeAt && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-[#166534] border border-emerald-300">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    棚卸し確認済
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug break-words">
                {item.name}
              </h3>
            </div>

            {/* 編集・削除ボタン（下段の入出庫大型ボタンと離して誤タップを防止） */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`${item.code} を編集`}
                title="品目情報を編集"
                className="w-10 h-10 rounded-xl text-slate-500 hover:text-[#166534] hover:bg-emerald-50 active:bg-emerald-100 flex items-center justify-center transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                aria-label={`${item.code} を削除`}
                title="品目を削除"
                className="w-10 h-10 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 active:bg-red-100 flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 現在庫・安全在庫・評価額パネル */}
          <div
            className={`mt-3 rounded-xl border p-3.5 grid grid-cols-2 gap-3 items-center ${st.stockPanelBg}`}
          >
            <div>
              <div className="text-xs font-bold text-slate-600">現在庫</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span
                  className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums leading-none ${st.stockNumberColor}`}
                >
                  {item.stock.toLocaleString('ja-JP')}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  / 安全在庫 {item.safetyStock.toLocaleString('ja-JP')}
                </span>
              </div>
            </div>

            <div className="border-l border-slate-300/70 pl-3">
              <div className="text-xs font-bold text-slate-600">
                単価 {formatYen(item.unitPrice)}
              </div>
              <div className="text-xs text-slate-500 mt-1">在庫評価額</div>
              <div className="text-base sm:text-lg font-extrabold text-slate-900 tabular-nums">
                {formatYen(valuation)}
              </div>
            </div>
          </div>

          {/* 備考・取り間違い注意バナー */}
          {item.notes && (
            <div
              className={`mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold border ${
                isCautionNote
                  ? 'bg-amber-50 text-amber-950 border-amber-400'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {isCautionNote ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 stroke-[2.4]" />
              ) : (
                <StickyNote className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              )}
              <span className="break-words">{item.notes}</span>
            </div>
          )}
        </div>

        {/* 軍手・立ち作業対応 ワンタップ大型操作ボタン群 */}
        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-3 gap-2">
            {/* -1 出庫 */}
            <button
              type="button"
              disabled={item.stock < 1}
              onClick={() => onQuickOutbound(item.code, 1)}
              className={`min-h-[52px] px-2 py-2.5 rounded-xl font-extrabold text-sm sm:text-base border-2 flex items-center justify-center gap-1 transition-all ${
                item.stock < 1
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : 'bg-white text-slate-900 border-slate-300 hover:border-red-500 hover:bg-red-50/50 active:scale-95 shadow-sm'
              }`}
            >
              <Minus className="w-4 h-4 text-red-600 shrink-0 stroke-[2.8]" />
              <span>1 出庫</span>
            </button>

            {/* -10 出庫 */}
            <button
              type="button"
              disabled={item.stock < 10}
              onClick={() => onQuickOutbound(item.code, 10)}
              className={`min-h-[52px] px-2 py-2.5 rounded-xl font-extrabold text-sm sm:text-base border-2 flex items-center justify-center gap-1 transition-all ${
                item.stock < 10
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : 'bg-white text-slate-900 border-slate-300 hover:border-red-500 hover:bg-red-50/50 active:scale-95 shadow-sm'
              }`}
            >
              <Minus className="w-4 h-4 text-red-600 shrink-0 stroke-[2.8]" />
              <span>10 出庫</span>
            </button>

            {/* + 入庫（数量指定） */}
            <button
              type="button"
              onClick={() => onOpenInbound(item)}
              className="min-h-[52px] px-2 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-sm sm:text-base border-2 border-[#166534] shadow-sm flex items-center justify-center gap-1 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4 shrink-0 stroke-[2.8]" />
              <span>入庫</span>
            </button>
          </div>

          {/* 棚卸し確定（実棚数を直接入力して確認済みにする） */}
          <button
            type="button"
            onClick={() => onOpenStocktake(item)}
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 text-[#166534] border-2 border-[#166534]/35 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <ClipboardCheck className="w-4 h-4 shrink-0 stroke-[2.4]" />
            <span>棚卸し確定（実棚数を入力して確認済にする）</span>
          </button>
        </div>
      </div>

      {/* フッター：最終更新日時・担当者名（＆棚卸し履歴） */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] sm:text-xs text-slate-600">
        <span className="inline-flex items-center gap-1 font-medium">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          最終更新:{' '}
          <strong className="text-slate-800 font-bold tabular-nums">
            {item.updatedAt || '未記録'}
          </strong>
          {item.updatedBy && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-800 font-bold">
              {item.updatedBy}
            </span>
          )}
        </span>

        {item.stocktakeAt && (
          <span className="text-[#166534] font-bold tabular-nums">
            棚卸確認: {item.stocktakeAt}
            {item.stocktakeBy ? `（${item.stocktakeBy}）` : ''}
          </span>
        )}
      </div>
    </article>
  );
}
