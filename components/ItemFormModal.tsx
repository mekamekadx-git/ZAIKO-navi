'use client';

import React, { useEffect, useState } from 'react';
import { X, Save, MapPin } from 'lucide-react';
import { InventoryItem, OperatorName } from '@/types/inventory';
import {
  formatYen,
  getNowTimestamp,
  suggestNextItemCode,
  toSafeNonNegativeInt,
} from '@/lib/storage';
import { FeatureBadge } from './FeatureBadge';

interface ItemFormModalProps {
  isOpen: boolean;
  editingItem: InventoryItem | null;
  allItems: InventoryItem[];
  operator: OperatorName;
  onClose: () => void;
  onSave: (item: InventoryItem, originalCode?: string) => void;
}

const SHELF_SUGGESTIONS = [
  'A-1棚 上段',
  'A-1棚 下段',
  'B-2棚 中段',
  'C-1棚 床置',
  'D-3棚 横',
];

const FEATURE_SUGGESTIONS = [
  '青シール箱・ステンレス',
  '赤シール箱・黒染め',
  '緑ラベル・引火注意',
  '黄色バンド巻',
  '透明ケース・白色',
];

export function ItemFormModal({
  isOpen,
  editingItem,
  allItems,
  operator,
  onClose,
  onSave,
}: ItemFormModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [shelf, setShelf] = useState('');
  const [feature, setFeature] = useState('');
  const [stock, setStock] = useState('0');
  const [safetyStock, setSafetyStock] = useState('10');
  const [unitPrice, setUnitPrice] = useState('0');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (editingItem) {
      setCode(editingItem.code);
      setName(editingItem.name);
      setShelf(editingItem.shelf);
      setFeature(editingItem.feature);
      setStock(String(editingItem.stock));
      setSafetyStock(String(editingItem.safetyStock));
      setUnitPrice(String(editingItem.unitPrice));
      setNotes(editingItem.notes);
    } else {
      setCode(suggestNextItemCode(allItems));
      setName('');
      setShelf('A-1棚 上段');
      setFeature('青シール箱');
      setStock('0');
      setSafetyStock('10');
      setUnitPrice('0');
      setNotes('');
    }
  }, [isOpen, editingItem, allItems]);

  if (!isOpen) return null;

  const liveValuation =
    toSafeNonNegativeInt(stock) * toSafeNonNegativeInt(unitPrice);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedCode = code.trim();
    const trimmedName = name.trim();
    const trimmedShelf = shelf.trim();
    const trimmedFeature = feature.trim();

    if (!trimmedCode) {
      setErrorMsg('部品コードを入力してください。');
      return;
    }
    if (!trimmedName) {
      setErrorMsg('品名を入力してください。');
      return;
    }
    if (!trimmedShelf) {
      setErrorMsg('保管棚番を入力してください。');
      return;
    }

    const duplicate = allItems.some(
      (item) =>
        item.code.toLowerCase() === trimmedCode.toLowerCase() &&
        item.code !== editingItem?.code
    );
    if (duplicate) {
      setErrorMsg(`部品コード「${trimmedCode}」はすでに登録されています。`);
      return;
    }

    const now = getNowTimestamp();
    const saved: InventoryItem = {
      code: trimmedCode,
      name: trimmedName,
      shelf: trimmedShelf,
      feature: trimmedFeature || '指定なし',
      stock: toSafeNonNegativeInt(stock),
      safetyStock: toSafeNonNegativeInt(safetyStock),
      unitPrice: toSafeNonNegativeInt(unitPrice),
      notes: notes.trim(),
      updatedAt: now,
      updatedBy: operator,
      stocktakeAt: editingItem?.stocktakeAt || '',
      stocktakeBy: editingItem?.stocktakeBy || '',
    };

    onSave(saved, editingItem?.code);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-form-title"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[94vh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* ヘッダー */}
        <div className="bg-[#166534] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 id="item-form-title" className="text-base sm:text-lg font-extrabold">
              {editingItem
                ? `部品情報を編集（${editingItem.code}）`
                : '新規部品・資材の登録'}
            </h2>
            <p className="text-xs text-emerald-100">
              保管棚番と識別特徴（シールの色・箱の特徴）を入れると取り間違いを防止できます
            </p>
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

        {/* カード表示プレビュー */}
        <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 bg-[#166534] text-white px-2.5 py-1 rounded-lg text-xs sm:text-sm font-black">
              <MapPin className="w-3.5 h-3.5 text-emerald-200" />
              {shelf || '棚番未入力'}
            </span>
            <FeatureBadge feature={feature || '識別特徴プレビュー'} size="md" />
          </div>
          <div className="text-xs text-slate-300 font-bold tabular-nums">
            評価額 {formatYen(liveValuation)}
          </div>
        </div>

        {/* フォーム本体 */}
        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto flex-1 p-5 space-y-4"
        >
          {errorMsg && (
            <div className="bg-red-50 border-2 border-red-300 text-red-800 text-sm font-bold px-3.5 py-2.5 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                部品コード<span className="text-red-600 ml-0.5">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="例: PT-103"
                className="zaiko-input font-mono font-bold"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                品名<span className="text-red-600 ml-0.5">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: 六角穴付ボルト M6×25"
                className="zaiko-input font-bold"
                required
              />
            </div>
          </div>

          {/* 保管棚番 */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              保管棚番（ワンタップ候補 または 自由入力）
              <span className="text-red-600 ml-0.5">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {SHELF_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setShelf(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    shelf === s
                      ? 'bg-[#166534] text-white border-[#166534]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={shelf}
              onChange={(e) => setShelf(e.target.value)}
              placeholder="例: A-1棚 上段"
              className="zaiko-input font-bold"
              required
            />
          </div>

          {/* 識別特徴（色分けルール案内付き） */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              識別特徴バッジ（青・赤・緑・黄・透明/白 の文字で自動色分け）
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {FEATURE_SUGGESTIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFeature(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    feature === f
                      ? 'bg-[#166534] text-white border-[#166534]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={feature}
              onChange={(e) => setFeature(e.target.value)}
              placeholder="例: 青シール箱・ステンレス"
              className="zaiko-input"
            />
          </div>

          {/* 在庫数・安全在庫・単価 */}
          <div className="grid grid-cols-3 gap-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl p-3.5">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                現在庫
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="zaiko-input text-right font-extrabold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                安全在庫（発注点）
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={safetyStock}
                onChange={(e) => setSafetyStock(e.target.value)}
                className="zaiko-input text-right font-extrabold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                単価（円）
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="zaiko-input text-right font-extrabold tabular-nums"
              />
            </div>
          </div>

          {/* 備考 */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              備考（取り間違い注意点・発注ロット・納期目安など）
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例: PT-101と取り間違い注意 / 納期3日かかるため早め発注"
              className="zaiko-input resize-none"
            />
          </div>

          <div className="pt-2 flex items-center gap-2.5 sticky bottom-0 bg-white pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[50px] rounded-xl border-2 border-slate-300 text-slate-700 font-extrabold text-sm hover:bg-slate-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="flex-[2] min-h-[50px] rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              <Save className="w-4 h-4" />
              {editingItem ? '変更を保存する' : 'この部品を登録する'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
