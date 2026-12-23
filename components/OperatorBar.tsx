'use client';

import React from 'react';
import { UserCheck, Tablet, User } from 'lucide-react';
import { OPERATORS, OperatorName } from '@/types/inventory';

interface OperatorBarProps {
  selectedOperator: OperatorName;
  onSelectOperator: (operator: OperatorName) => void;
}

export function OperatorBar({
  selectedOperator,
  onSelectOperator,
}: OperatorBarProps) {
  return (
    <section
      aria-label="操作担当者切替"
      className="bg-white rounded-2xl border border-emerald-900/15 shadow-sm px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-8 h-8 rounded-xl bg-[#166534]/10 text-[#166534] flex items-center justify-center">
          <UserCheck className="w-4 h-4 stroke-[2.5]" />
        </span>
        <div>
          <div className="text-xs sm:text-sm font-extrabold text-slate-800">
            操作担当者（ワンタップ切替）
          </div>
          <div className="text-[11px] text-slate-500">
            入出庫・棚卸し操作時に日時と担当者名を自動記録します
          </div>
        </div>
      </div>

      <div
        className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2"
        role="radiogroup"
        aria-label="操作担当者を選択"
      >
        {OPERATORS.map((op) => {
          const active = selectedOperator === op;
          const isTablet = op === '現場タブレット';
          return (
            <button
              key={op}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectOperator(op)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                active
                  ? 'bg-[#166534] text-white border-[#166534] shadow-sm ring-2 ring-[#166534]/20'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#166534]/40 hover:bg-emerald-50/40'
              }`}
            >
              {isTablet ? (
                <Tablet className="w-4 h-4 shrink-0" />
              ) : (
                <User className="w-4 h-4 shrink-0" />
              )}
              <span>{op}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
