'use client';

import React, { useState } from 'react';
import { X, Upload, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { InventoryItem } from '@/types/inventory';
import { CsvImportMode } from '@/lib/export';

interface CsvImportModalProps {
  isOpen: boolean;
  fileName: string;
  importedItems: InventoryItem[];
  currentItems: InventoryItem[];
  onClose: () => void;
  onConfirmImport: (mode: CsvImportMode) => void;
}

export function CsvImportModal({
  isOpen,
  fileName,
  importedItems,
  currentItems,
  onClose,
  onConfirmImport,
}: CsvImportModalProps) {
  const [mode, setMode] = useState<CsvImportMode>('merge');

  if (!isOpen) return null;

  const currentCodes = new Set(currentItems.map((i) => i.code));
  const matchingCount = importedItems.filter((i) =>
    currentCodes.has(i.code)
  ).length;
  const newCount = importedItems.length - matchingCount;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="bg-white w-full sm:max-w-xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="bg-[#166534] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-emerald-200" />
            <div>
              <h2 id="csv-import-title" className="text-base sm:text-lg font-extrabold">
                CSV取込（一括更新の確認）
              </h2>
              <p className="text-xs text-emerald-100 truncate max-w-[260px] sm:max-w-sm">
                ファイル: {fileName}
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

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-sm text-slate-800">
            <div className="font-extrabold text-[#166534]">
              {importedItems.length}品目のデータを検出しました
            </div>
            <div className="text-xs text-slate-600 mt-1">
              既存コードの一致（更新対象）：<strong>{matchingCount}件</strong> ／
              新規コード（追加対象）：<strong>{newCount}件</strong>
            </div>
          </div>

          {/* 反映方式の選択 */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-slate-700">
              反映方法を選択してください
            </div>
            <button
              type="button"
              onClick={() => setMode('merge')}
              className={`w-full text-left p-3.5 rounded-xl border-2 transition-all ${
                mode === 'merge'
                  ? 'border-[#166534] bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-sm font-extrabold text-slate-900">
                既存データと統合して一括更新（推奨）
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                同じ部品コードはCSVの値で上書きし、新しい部品コードは追加します（CSVに無い既存品目は残します）。
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('replace')}
              className={`w-full text-left p-3.5 rounded-xl border-2 transition-all ${
                mode === 'replace'
                  ? 'border-[#166534] bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-sm font-extrabold text-slate-900">
                CSVの内容で全件入れ替え
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                スプレッドシート側で不要品目の削除も行った場合はこちらを選択してください（全{importedItems.length}品目になります）。
              </div>
            </button>
          </div>

          {/* 先頭プレビュー */}
          <div>
            <div className="text-xs font-extrabold text-slate-700 mb-1.5">
              読み込み内容プレビュー（先頭5件）
            </div>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50 text-xs">
              {importedItems.slice(0, 5).map((item) => (
                <div
                  key={item.code}
                  className="px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-slate-900 mr-1.5">
                      {item.code}
                    </span>
                    <span className="font-bold text-slate-800">{item.name}</span>
                    <span className="text-slate-500 ml-1.5">({item.shelf})</span>
                  </div>
                  <span className="font-extrabold text-[#166534] shrink-0 tabular-nums">
                    在庫 {item.stock}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 bg-white border-t border-slate-200 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-300 text-slate-700 font-extrabold text-sm hover:bg-slate-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={() => onConfirmImport(mode)}
            className="flex-[2] min-h-[48px] rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
          >
            <Upload className="w-4 h-4" />
            <span>画面に一括反映する</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          </button>
        </div>
      </div>
    </div>
  );
}
