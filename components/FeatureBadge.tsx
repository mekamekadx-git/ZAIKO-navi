'use client';

import React from 'react';
import { Tag } from 'lucide-react';
import { FeatureBadgeTone } from '@/types/inventory';
import { getFeatureBadgeTone } from '@/lib/storage';

interface FeatureBadgeProps {
  feature: string;
  size?: 'md' | 'lg';
}

const TONE_STYLES: Record<
  FeatureBadgeTone,
  { wrapper: string; dot: string; icon: string }
> = {
  blue: {
    wrapper: 'bg-blue-100 text-blue-950 border-2 border-blue-600 shadow-sm',
    dot: 'bg-blue-600 ring-2 ring-white',
    icon: 'text-blue-700',
  },
  red: {
    wrapper: 'bg-red-100 text-red-950 border-2 border-red-600 shadow-sm',
    dot: 'bg-red-600 ring-2 ring-white',
    icon: 'text-red-700',
  },
  green: {
    wrapper:
      'bg-emerald-100 text-emerald-950 border-2 border-emerald-600 shadow-sm',
    dot: 'bg-emerald-600 ring-2 ring-white',
    icon: 'text-emerald-700',
  },
  yellow: {
    wrapper: 'bg-amber-100 text-amber-950 border-2 border-amber-500 shadow-sm',
    dot: 'bg-amber-400 ring-2 ring-amber-700/40',
    icon: 'text-amber-800',
  },
  gray: {
    wrapper: 'bg-slate-100 text-slate-900 border-2 border-slate-400 shadow-sm',
    dot: 'bg-white border-2 border-slate-500',
    icon: 'text-slate-600',
  },
};

export function FeatureBadge({ feature, size = 'lg' }: FeatureBadgeProps) {
  const tone = getFeatureBadgeTone(feature);
  const style = TONE_STYLES[tone];

  const sizeClass =
    size === 'lg'
      ? 'px-3.5 py-2 text-sm sm:text-base font-extrabold rounded-xl gap-2'
      : 'px-2.5 py-1.5 text-xs sm:text-sm font-bold rounded-lg gap-1.5';

  const dotSize = size === 'lg' ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5';

  return (
    <span
      className={`inline-flex items-center ${sizeClass} ${style.wrapper} leading-snug`}
      title={`識別特徴: ${feature}`}
    >
      <span className={`rounded-full shrink-0 ${dotSize} ${style.dot}`} />
      <Tag className={`w-4 h-4 shrink-0 ${style.icon}`} />
      <span className="break-words">{feature || '特徴未設定'}</span>
    </span>
  );
}
