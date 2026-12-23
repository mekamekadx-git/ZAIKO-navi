'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Sparkles } from 'lucide-react';
import { copyTextToClipboard } from '@/lib/export';

interface AiReportModalProps {
  isOpen: boolean;
  reportText: string;
  onClose: () => void;
  onCopied: () => void;
}

export function AiReportModal({
  isOpen,
  reportText,
  onClose,
  onCopied,
}: AiReportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(reportText);
    if (ok) {
      setCopied(true);
      onCopied();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-report-title"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="bg-[#166534] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-emerald-200 shrink-0" />
            <div>
              <h2 id="ai-report-title" className="text-base sm:text-lg font-extrabold">
                社内AI発注・分析プロンプト（Copilot / Workspace対応）
              </h2>
              <p className="text-xs text-emerald-100">
                Microsoft Copilot・Google Workspace Gemini・ChatGPT等にそのまま貼り付けできます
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

        <div className="p-4 overflow-y-auto flex-1 bg-slate-50">
          <pre className="whitespace-pre-wrap break-words font-sans text-xs sm:text-sm text-slate-800 bg-white border border-slate-200 rounded-xl p-4 leading-relaxed select-all">
            {reportText}
          </pre>
        </div>

        <div className="p-4 bg-white border-t border-slate-200 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-300 text-slate-700 font-extrabold text-sm hover:bg-slate-50"
          >
            閉じる
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex-[2] min-h-[48px] rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                コピーしました
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                プロンプトと現在庫データをコピー
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
