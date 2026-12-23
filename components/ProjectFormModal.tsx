'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Calculator, Building2, Save } from 'lucide-react';
import {
  PROJECT_STATUSES,
  ProjectStatus,
  SewingProject,
} from '@/types/project';
import {
  addDays,
  calculateProjectMetrics,
  formatYen,
  generateNextProjectId,
  getNextMonthEnd,
  getTodayString,
} from '@/lib/storage';

interface ProjectFormModalProps {
  isOpen: boolean;
  editingProject: SewingProject | null;
  allProjects: SewingProject[];
  existingClients: string[];
  onClose: () => void;
  onSave: (project: SewingProject, originalId?: string) => void;
}

interface FormState {
  id: string;
  orderDate: string;
  deliveryDate: string;
  paymentDate: string;
  clientName: string;
  productName: string;
  quantity: string;
  unitPrice: string;
  materialCost: string;
  outsourceCost: string;
  laborCost: string;
  status: ProjectStatus;
  notes: string;
}

const parseNum = (val: string): number => {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function ProjectFormModal({
  isOpen,
  editingProject,
  allProjects,
  existingClients,
  onClose,
  onSave,
}: ProjectFormModalProps) {
  const [form, setForm] = useState<FormState>({
    id: '',
    orderDate: '',
    deliveryDate: '',
    paymentDate: '',
    clientName: '',
    productName: '',
    quantity: '',
    unitPrice: '',
    materialCost: '',
    outsourceCost: '',
    laborCost: '',
    status: '資材手配',
    notes: '',
  });
  const [idManuallyEdited, setIdManuallyEdited] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (editingProject) {
      setForm({
        id: editingProject.id,
        orderDate: editingProject.orderDate,
        deliveryDate: editingProject.deliveryDate,
        paymentDate: editingProject.paymentDate,
        clientName: editingProject.clientName,
        productName: editingProject.productName,
        quantity: String(editingProject.quantity),
        unitPrice: String(editingProject.unitPrice),
        materialCost: String(editingProject.materialCost),
        outsourceCost: String(editingProject.outsourceCost),
        laborCost: String(editingProject.laborCost),
        status: editingProject.status,
        notes: editingProject.notes,
      });
      setIdManuallyEdited(true);
    } else {
      const today = getTodayString();
      const nextId = generateNextProjectId(allProjects, today);
      setForm({
        id: nextId,
        orderDate: today,
        deliveryDate: addDays(today, 14),
        paymentDate: getNextMonthEnd(today),
        clientName: '',
        productName: '',
        quantity: '',
        unitPrice: '',
        materialCost: '',
        outsourceCost: '',
        laborCost: '',
        status: '資材手配',
        notes: '',
      });
      setIdManuallyEdited(false);
    }
  }, [isOpen, editingProject, allProjects]);

  const liveMetrics = useMemo(() => {
    return calculateProjectMetrics({
      quantity: parseNum(form.quantity),
      unitPrice: parseNum(form.unitPrice),
      materialCost: parseNum(form.materialCost),
      outsourceCost: parseNum(form.outsourceCost),
      laborCost: parseNum(form.laborCost),
    });
  }, [
    form.quantity,
    form.unitPrice,
    form.materialCost,
    form.outsourceCost,
    form.laborCost,
  ]);

  if (!isOpen) return null;

  const handleOrderDateChange = (newOrderDate: string) => {
    setForm((prev) => {
      const updated = { ...prev, orderDate: newOrderDate };
      if (!editingProject && !idManuallyEdited && newOrderDate) {
        updated.id = generateNextProjectId(allProjects, newOrderDate);
      }
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedId = form.id.trim();
    const trimmedClient = form.clientName.trim();
    const trimmedProduct = form.productName.trim();

    if (!trimmedId) {
      setErrorMsg('案件IDを入力してください。');
      return;
    }
    if (!trimmedClient) {
      setErrorMsg('取引先名を選択または入力してください。');
      return;
    }
    if (!trimmedProduct) {
      setErrorMsg('品番・品名を入力してください。');
      return;
    }

    const duplicate = allProjects.some(
      (p) => p.id === trimmedId && p.id !== editingProject?.id
    );
    if (duplicate) {
      setErrorMsg(`案件ID「${trimmedId}」はすでに登録されています。`);
      return;
    }

    const savedProject: SewingProject = {
      id: trimmedId,
      orderDate: form.orderDate || getTodayString(),
      deliveryDate: form.deliveryDate,
      paymentDate: form.paymentDate,
      clientName: trimmedClient,
      productName: trimmedProduct,
      quantity: parseNum(form.quantity),
      unitPrice: parseNum(form.unitPrice),
      materialCost: parseNum(form.materialCost),
      outsourceCost: parseNum(form.outsourceCost),
      laborCost: parseNum(form.laborCost),
      status: form.status,
      notes: form.notes.trim(),
    };

    onSave(savedProject, editingProject?.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-title"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[94vh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* ヘッダー */}
        <div className="bg-[#1e3a8a] text-white px-4 sm:px-6 py-3.5 flex items-center justify-between shrink-0">
          <div>
            <h2 id="project-form-title" className="text-base sm:text-lg font-bold">
              {editingProject ? `案件を編集（${editingProject.id}）` : '新規縫製案件の登録'}
            </h2>
            <p className="text-xs text-blue-200">
              数量・単価・原価を入力すると粗利と粗利率を自動計算します
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-2 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* リアルタイム粗利プレビュー（常時表示） */}
        <div className="bg-slate-900 text-white px-4 sm:px-6 py-3 grid grid-cols-3 gap-2 border-b border-slate-800 shrink-0">
          <div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Calculator className="w-3 h-3" />
              売上金額
            </div>
            <div className="text-base sm:text-lg font-bold tabular-nums">
              {formatYen(liveMetrics.sales)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">原価合計</div>
            <div className="text-base sm:text-lg font-bold text-slate-200 tabular-nums">
              {formatYen(liveMetrics.totalCost)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">粗利益 / 粗利率</div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span
                className={`text-base sm:text-lg font-bold tabular-nums ${
                  liveMetrics.grossProfit < 0
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              >
                {formatYen(liveMetrics.grossProfit)}
              </span>
              <span
                className={`text-xs font-bold px-1.5 py-0.5 rounded tabular-nums ${
                  liveMetrics.grossProfit < 0
                    ? 'bg-rose-500/20 text-rose-300'
                    : liveMetrics.grossMarginRate >= 35
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {liveMetrics.grossMarginRate.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* フォーム本体 */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-3.5 py-2.5 rounded-lg">
              {errorMsg}
            </div>
          )}

          {/* 案件ID & 受注日 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                案件ID（自動採番）<span className="text-rose-600 ml-0.5">*</span>
              </label>
              <input
                type="text"
                value={form.id}
                onChange={(e) => {
                  setIdManuallyEdited(true);
                  setForm((prev) => ({ ...prev, id: e.target.value }));
                }}
                placeholder="例: 2026-1205"
                className="nui-input font-mono font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                受注日
              </label>
              <input
                type="date"
                value={form.orderDate}
                onChange={(e) => handleOrderDateChange(e.target.value)}
                className="nui-input"
              />
            </div>
          </div>

          {/* 納品予定日 & 入金予定日 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                納品予定日
              </label>
              <input
                type="date"
                value={form.deliveryDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, deliveryDate: e.target.value }))
                }
                className="nui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                入金予定日
              </label>
              <input
                type="date"
                value={form.paymentDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, paymentDate: e.target.value }))
                }
                className="nui-input"
              />
            </div>
          </div>

          {/* 取引先名（過去候補ワンタップ選択＋新規入力） */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              取引先名（ワンタップ選択 または 新規入力）
              <span className="text-rose-600 ml-0.5">*</span>
            </label>
            {existingClients.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {existingClients.map((client) => {
                  const selected = form.clientName.trim() === client;
                  return (
                    <button
                      key={client}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, clientName: client }))
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                        selected
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-300'
                      }`}
                    >
                      <Building2 className="w-3 h-3" />
                      {client}
                    </button>
                  );
                })}
              </div>
            )}
            <input
              type="text"
              value={form.clientName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, clientName: e.target.value }))
              }
              placeholder="新しい取引先名を入力（例: Dファッション）"
              className="nui-input"
              required
            />
          </div>

          {/* 品番・品名 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              品番・品名<span className="text-rose-600 ml-0.5">*</span>
            </label>
            <input
              type="text"
              value={form.productName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, productName: e.target.value }))
              }
              placeholder="例: オックスフォードシャツ / JK-204"
              className="nui-input"
              required
            />
          </div>

          {/* 売上計算（枚数 × 単価） */}
          <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5 space-y-3">
            <div className="text-xs font-bold text-[#1e3a8a]">
              売上計算（枚数 × 単価 ＝ {formatYen(liveMetrics.sales)}）
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  枚数（枚）
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.quantity}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, quantity: e.target.value }))
                  }
                  placeholder="0"
                  className="nui-input text-right font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  単価（円）
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.unitPrice}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, unitPrice: e.target.value }))
                  }
                  placeholder="0"
                  className="nui-input text-right font-semibold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* 原価3項目 */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-3">
            <div className="text-xs font-bold text-slate-700">
              原価内訳（合計 {formatYen(liveMetrics.totalCost)}）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  原価①：生地・資材費（円）
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.materialCost}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      materialCost: e.target.value,
                    }))
                  }
                  placeholder="0"
                  className="nui-input text-right font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  原価②：外注加工費（円）
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.outsourceCost}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      outsourceCost: e.target.value,
                    }))
                  }
                  placeholder="0"
                  className="nui-input text-right font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  原価③：社内工賃目安（円）
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.laborCost}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, laborCost: e.target.value }))
                  }
                  placeholder="0"
                  className="nui-input text-right font-semibold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* ステータス */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ステータス
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {PROJECT_STATUSES.map((status) => {
                const active = form.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, status }))}
                    className={`min-h-[42px] px-2 py-2 rounded-lg text-xs font-bold border transition-all active:scale-95 ${
                      active
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* メモ・備考 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              メモ・備考
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="例: 繰返発注あり / プリント外注 / 資材追加+1万"
              className="nui-input resize-none"
            />
          </div>

          {/* フッターボタン */}
          <div className="pt-2 flex items-center gap-2.5 sticky bottom-0 bg-white pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 active:scale-[0.99] transition-all"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="flex-[2] min-h-[46px] rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
            >
              <Save className="w-4 h-4" />
              {editingProject ? '変更を保存する' : 'この内容で登録する'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
