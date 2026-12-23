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
        <div className="bg-[#1e3a8a] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-200" />
            <div>
              <h2 id="ai-report-title" className="text-base font-bold">
                月次経営振り返り用 AI分析テキスト
              </h2>
              <p className="text-xs text-blue-200">
                ChatGPT・Gemini・Claude 等にそのまま貼り付けて分析できます
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-2 rounded-lg text-blue-100 hover:text-white hover:bg-white/10"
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
            className="flex-1 min-h-[44px] rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50"
          >
            閉じる
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex-[2] min-h-[44px] rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                コピーしました
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                全文をコピーする
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
