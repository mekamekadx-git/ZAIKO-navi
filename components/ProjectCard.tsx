'use client';

import React from 'react';
import {
  Calendar,
  Building2,
  Pencil,
  Trash2,
  StickyNote,
  Package,
} from 'lucide-react';
import {
  PROJECT_STATUSES,
  ProjectStatus,
  SewingProject,
} from '@/types/project';
import {
  calculateProjectMetrics,
  formatDateShort,
  formatYen,
} from '@/lib/storage';

interface ProjectCardProps {
  project: SewingProject;
  onStatusChange: (id: string, nextStatus: ProjectStatus) => void;
  onEdit: (project: SewingProject) => void;
  onDelete: (project: SewingProject) => void;
}

const STATUS_ACTIVE_STYLE: Record<ProjectStatus, string> = {
  資材手配: 'bg-amber-600 text-white border-amber-600 shadow-sm',
  生産中: 'bg-sky-600 text-white border-sky-600 shadow-sm',
  請求済: 'bg-rose-600 text-white border-rose-600 shadow-sm',
  入金完了: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
};

const STATUS_BADGE_STYLE: Record<ProjectStatus, string> = {
  資材手配: 'bg-amber-50 text-amber-800 border-amber-200',
  生産中: 'bg-sky-50 text-sky-800 border-sky-200',
  請求済: 'bg-rose-50 text-rose-700 border-rose-200',
  入金完了: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function ProjectCard({
  project,
  onStatusChange,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const metrics = calculateProjectMetrics(project);

  const marginColor =
    metrics.grossProfit < 0
      ? 'text-rose-600 bg-rose-50 border-rose-200'
      : metrics.grossMarginRate >= 40
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : metrics.grossMarginRate >= 25
      ? 'text-[#1e3a8a] bg-blue-50 border-blue-200'
      : 'text-amber-800 bg-amber-50 border-amber-200';

  return (
    <article className="bg-white rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* 上段：ID・取引先・品名・操作ボタン */}
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-[#1e3a8a] text-white tracking-wider">
                {project.id}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold border ${
                  STATUS_BADGE_STYLE[project.status]
                }`}
              >
                {project.status}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {project.clientName}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug break-words">
              {project.productName}
            </h3>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(project)}
              aria-label={`${project.id} を編集`}
              className="p-2.5 rounded-lg text-slate-500 hover:text-[#1e3a8a] hover:bg-slate-100 active:bg-slate-200 transition-colors"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(project)}
              aria-label={`${project.id} を削除`}
              className="p-2.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:bg-rose-100 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 中段：売上・粗利・粗利率 */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 bg-slate-50 rounded-lg p-3 border border-slate-100">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Package className="w-3 h-3 text-slate-400" />
              売上金額（{project.quantity.toLocaleString('ja-JP')}枚 ×{' '}
              {formatYen(project.unitPrice)}）
            </div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums mt-0.5">
              {formatYen(metrics.sales)}
            </div>
          </div>

          <div className="border-l border-slate-200 pl-2.5">
            <div className="text-[11px] font-semibold text-slate-500">
              粗利益 / 粗利率
            </div>
            <div className="flex items-baseline gap-1.5 flex-wrap mt-0.5">
              <span
                className={`text-lg sm:text-xl font-bold tabular-nums ${
                  metrics.grossProfit < 0 ? 'text-rose-600' : 'text-[#1e3a8a]'
                }`}
              >
                {formatYen(metrics.grossProfit)}
              </span>
              <span
                className={`text-xs font-bold px-1.5 py-0.5 rounded border tabular-nums ${marginColor}`}
              >
                {metrics.grossMarginRate.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* 原価内訳 */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
          <div className="bg-slate-50/80 rounded-md px-1.5 py-1.5 border border-slate-100">
            <div className="text-[10px] text-slate-500 font-medium">資材費</div>
            <div className="text-xs font-semibold text-slate-700 tabular-nums">
              {formatYen(project.materialCost)}
            </div>
          </div>
          <div className="bg-slate-50/80 rounded-md px-1.5 py-1.5 border border-slate-100">
            <div className="text-[10px] text-slate-500 font-medium">外注費</div>
            <div className="text-xs font-semibold text-slate-700 tabular-nums">
              {formatYen(project.outsourceCost)}
            </div>
          </div>
          <div className="bg-slate-50/80 rounded-md px-1.5 py-1.5 border border-slate-100">
            <div className="text-[10px] text-slate-500 font-medium">工賃目安</div>
            <div className="text-xs font-semibold text-slate-700 tabular-nums">
              {formatYen(project.laborCost)}
            </div>
          </div>
          <div className="bg-slate-100/80 rounded-md px-1.5 py-1.5 border border-slate-200/70">
            <div className="text-[10px] text-slate-600 font-semibold">原価計</div>
            <div className="text-xs font-bold text-slate-900 tabular-nums">
              {formatYen(metrics.totalCost)}
            </div>
          </div>
        </div>

        {/* 日程＆メモ */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            受注 {formatDateShort(project.orderDate)}
          </span>
          <span className="tabular-nums">
            納品 <strong className="text-slate-700 font-semibold">{formatDateShort(project.deliveryDate)}</strong>
          </span>
          <span className="tabular-nums">
            入金{' '}
            <strong
              className={`font-semibold ${
                project.status === '請求済' ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              {formatDateShort(project.paymentDate)}
            </strong>
          </span>
        </div>

        {project.notes && (
          <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600 bg-amber-50/60 border border-amber-100 rounded-md px-2.5 py-1.5">
            <StickyNote className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span className="break-words">{project.notes}</span>
          </div>
        )}
      </div>

      {/* 下段：1タップステータス切替バー */}
      <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-100">
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="ステータス切替">
          {PROJECT_STATUSES.map((status) => {
            const isActive = project.status === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  if (!isActive) {
                    onStatusChange(project.id, status);
                  }
                }}
                aria-pressed={isActive}
                className={`min-h-[38px] px-1.5 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 ${
                  isActive
                    ? STATUS_ACTIVE_STYLE[status]
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
