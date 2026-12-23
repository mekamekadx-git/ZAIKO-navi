'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  ClipboardCheck,
  MapPin,
  UserCheck,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { InventoryItem, OperatorName } from '@/types/inventory';
import { getStockStatus, toSafeNonNegativeInt } from '@/lib/storage';
import { FeatureBadge } from './FeatureBadge';

export type StockActionType = 'inbound' | 'stocktake';

interface StockActionModalProps {
  isOpen: boolean;
  actionType: StockActionType;
  item: InventoryItem | null;
  operator: OperatorName;
  onClose: () => void;
  onConfirmInbound: (code: string, addQuantity: number) => void;
  onConfirmStocktake: (code: string, actualStock: number) => void;
}

const INBOUND_PRESETS = [1, 5, 10, 50, 100];
const STOCKTAKE_DELTAS = [-10, -1, 1, 10];

export function StockActionModal({
  isOpen,
  actionType,
  item,
  operator,
  onClose,
  onConfirmInbound,
  onConfirmStocktake,
}: StockActionModalProps) {
  const [inputValue, setInputValue] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!isOpen || !item) return;
    setErrorMsg('');
    if (actionType === 'inbound') {
      setInputValue('10');
    } else {
      setInputValue(String(item.stock));
    }
  }, [isOpen, actionType, item]);

  if (!isOpen || !item) return null;

  const parsedNum = toSafeNonNegativeInt(inputValue);
  const nextStock =
    actionType === 'inbound' ? item.stock + parsedNum : parsedNum;
  const stockDiff = nextStock - item.stock;
  const nextStatus = getStockStatus({
    stock: nextStock,
    safetyStock: item.safetyStock,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (actionType === 'inbound') {
      if (parsedNum <= 0) {
        setErrorMsg('1以上の入庫数を指定してください。');
        return;
      }
      onConfirmInbound(item.code, parsedNum);
    } else {
      if (inputValue.trim() === '' || Number(inputValue) < 0) {
        setErrorMsg('0以上の実棚数を入力してください。');
        return;
      }
      onConfirmStocktake(item.code, parsedNum);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-action-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* モーダルヘッダー */}
        <div className="bg-[#166534] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {actionType === 'inbound' ? (
              <Plus className="w-6 h-6 text-emerald-200 stroke-[2.6]" />
            ) : (
              <ClipboardCheck className="w-6 h-6 text-emerald-200 stroke-[2.4]" />
            )}
            <div>
              <h2 id="stock-action-title" className="text-base sm:text-lg font-extrabold">
                {actionType === 'inbound'
                  ? '+ 入庫（数量指定）'
                  : '棚卸し確定（実棚数の直接入力）'}
              </h2>
              <p className="text-xs text-emerald-100 flex items-center gap-1 mt-0.5">
                <UserCheck className="w-3.5 h-3.5" />
                記録担当者：{operator}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="w-10 h-10 rounded-xl text-emerald-100 hover:text-white hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 取り間違い二重防止：対象部品の棚番・識別特徴を大きく再掲 */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-[#166534] text-white px-3 py-1.5 rounded-lg text-sm font-black">
              <MapPin className="w-4 h-4 text-emerald-200" />
              {item.shelf}
            </span>
            <FeatureBadge feature={item.feature} size="md" />
          </div>
          <div>
            <span className="inline-block font-mono text-xs font-extrabold bg-slate-800 text-white px-2 py-0.5 rounded mr-2">
              {item.code}
            </span>
            <span className="text-base font-extrabold text-slate-900">
              {item.name}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="bg-red-50 border-2 border-red-300 text-red-800 text-sm font-bold px-3.5 py-2.5 rounded-xl">
              {errorMsg}
            </div>
          )}

          {actionType === 'inbound' ? (
            <div className="space-y-3">
              <label className="block text-sm font-extrabold text-slate-800">
                入庫する数量を選択または入力してください
              </label>

              {/* 軍手対応クイック加算ボタン */}
              <div className="grid grid-cols-5 gap-2">
                {INBOUND_PRESETS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() =>
                      setInputValue((prev) =>
                        String(toSafeNonNegativeInt(prev) + num)
                      )
                    }
                    className="min-h-[48px] rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#166534] border-2 border-[#166534]/30 font-extrabold text-sm sm:text-base active:scale-95 transition-all"
                  >
                    +{num}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="zaiko-input text-2xl font-black text-right tabular-nums"
                  placeholder="入庫数を入力"
                  required
                />
                <button
                  type="button"
                  onClick={() => setInputValue('0')}
                  className="min-h-[52px] px-3.5 rounded-xl border-2 border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs shrink-0 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  クリア
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-sm font-extrabold text-slate-800">
                棚を実際に数えた「実棚数」を入力してください
              </label>

              {/* 微調整ボタン（軍手で数え直した時に押しやすい） */}
              <div className="grid grid-cols-4 gap-2">
                {STOCKTAKE_DELTAS.map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() =>
                      setInputValue((prev) =>
                        String(Math.max(0, toSafeNonNegativeInt(prev) + delta))
                      )
                    }
                    className="min-h-[48px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border-2 border-slate-300 font-extrabold text-sm sm:text-base active:scale-95 transition-all"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="zaiko-input text-2xl font-black text-right tabular-nums"
                  placeholder="実棚数を入力"
                  required
                />
                <button
                  type="button"
                  onClick={() => setInputValue(String(item.stock))}
                  className="min-h-[52px] px-3 rounded-xl border-2 border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs shrink-0"
                >
                  帳簿数に戻す
                </button>
              </div>
            </div>
          )}

          {/* 反映前後の在庫変化プレビュー */}
          <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">現在の帳簿在庫</div>
              <div className="text-xl font-extrabold tabular-nums">
                {item.stock.toLocaleString('ja-JP')}
              </div>
            </div>

            <ArrowRight className="w-5 h-5 text-emerald-400 shrink-0" />

            <div className="text-right">
              <div className="text-xs text-slate-400">
                {actionType === 'inbound' ? '入庫後の在庫' : '確定後の実棚在庫'}
                {actionType === 'stocktake' && (
                  <span
                    className={`ml-1.5 font-bold ${
                      stockDiff === 0
                        ? 'text-emerald-300'
                        : stockDiff > 0
                        ? 'text-sky-300'
                        : 'text-amber-300'
                    }`}
                  >
                    （差異 {stockDiff > 0 ? `+${stockDiff}` : stockDiff}）
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-end gap-2">
                <span className="text-2xl font-black text-emerald-400 tabular-nums">
                  {nextStock.toLocaleString('ja-JP')}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/15">
                  {nextStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[50px] rounded-xl border-2 border-slate-300 text-slate-700 font-extrabold text-sm hover:bg-slate-50 active:scale-[0.99]"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="flex-[2] min-h-[50px] rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              {actionType === 'inbound' ? (
                <>
                  <Plus className="w-5 h-5 stroke-[2.6]" />
                  +{parsedNum.toLocaleString('ja-JP')} 入庫を確定する
                </>
              ) : (
                <>
                  <ClipboardCheck className="w-5 h-5 stroke-[2.4]" />
                  実棚数 {parsedNum.toLocaleString('ja-JP')} で棚卸し確定
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
