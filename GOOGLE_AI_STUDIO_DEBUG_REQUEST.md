# Google AI Studio デバッグ依頼 - MEKADIGI-FLOW ボタン動作不良

## 🚨 緊急事態
ボタン（診断＋/-、スライダー、カレンダー）をクリックしても全く動作しない状態。UI操作が完全に停止しています。

## 📋 現在の症状
- ✅ 日付表示は正常に表示されている
- ❌ LINE/電話/現地診断の＋/ーボタンが反応しない
- ❌ 事務処理時間スライダーが動かない
- ❌ 移動距離スライダーが動かない
- ❌ カレンダーのshowPicker()が動作しない
- ✅ 月報ボタンでの画面遷移は正常

## 🔧 最近の修正履歴
1. **selectedDate初期化**: `useState<string>(new Date().toISOString().slice(0, 10))`
2. **useCallback導入**: `calculateCurrentMonthlyData`をuseCallbackでラップ
3. **debounce最適化**: 依存配列にcounters, distanceを追加、遅延150ms
4. **スライダー統一**: `handleSliderChange`関数で処理を統一
5. **localStorage最適化**: `getMultipleStorageData`ヘルパー関数を追加

## 📁 分析対象ファイル

### 1. app/kagoshima/page.tsx (メインダッシュボード)
```typescript
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { calculateMonthlyData, getCurrentYearMonth, extractYearMonth, MonthlyData } from '../../lib/kagoshimaCalculator';
import { useRouter } from 'next/navigation';

interface WorkRecord {
  date: string;
  phone: number;
  video: number;
  visit: number;
  site: string;
  notes?: string;
  travelDistance?: number;
  paperwork?: number;
}

interface RateSettings {
  phoneLine: number;
  videoDiag: number;
  fieldVisit: number;
  laborRate: number;      
  travelCost: number;     
  phoneTime: number;      
  videoTime: number;      
  visitTime: number;      
  customerRate: number;   
}

const DEFAULT_KAGOSHIMA_RATES: RateSettings = {
  phoneLine: 8000,
  videoDiag: 15000,
  fieldVisit: 25000,
  laborRate: 3000,
  travelCost: 30,
  phoneTime: 10,
  videoTime: 15,
  visitTime: 60,
  customerRate: 3000
};

export default function KagoshimaPage() {
  const router = useRouter();
  const [view, setView] = useState<'dashboard' | 'settings'>('dashboard');
  const [rates, setRates] = useState<RateSettings>(DEFAULT_KAGOSHIMA_RATES);
  const [counters, setCounters] = useState({ phone: 0, video: 0, visit: 0, paperwork: 0 });
  const [distance, setDistance] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [monthlyData, setMonthlyData] = useState<MonthlyData | null>(null);

  // スライダー統一関数
  const handleSliderChange = (type: 'paperwork' | 'distance', valString: string) => {
    const value = parseInt(valString, 10) || 0;
    if (type === 'paperwork') {
      setCounters(prev => ({ ...prev, paperwork: value }));
    } else {
      setDistance(value);
    }
  };

  const updateCounter = (type: keyof typeof counters, value: number) => {
    setCounters(prev => ({
      ...prev,
      [type]: Math.max(0, (prev?.[type] || 0) + value)
    }));
  };

  // 月間データ計算（useCallback化）
  const calculateCurrentMonthlyData = useCallback(() => {
    if (!selectedDate) {
      return;
    }
    
    try {
      const { year, month } = extractYearMonth(selectedDate);
      const data = calculateMonthlyData(year, month, rates);
      setMonthlyData(data);
    } catch (error) {
      console.warn('月間データ計算に失敗しました:', error);
      setMonthlyData(null);
    }
  }, [selectedDate, rates, counters, distance]);

  // debounce実装
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      calculateCurrentMonthlyData();
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [calculateCurrentMonthlyData]);

  // 日付変更ハンドラー
  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    loadDataForDate(newDate);
  };

  // 診断ボタンJSX
  <button onClick={() => updateCounter('phone', 1)} className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-6 rounded-lg text-2xl">+</button>
  
  // スライダーJSX
  <input 
    type="range" 
    value={counters?.paperwork || 0} 
    onChange={(e) => handleSliderChange('paperwork', e.target.value)} 
  />
  
  // カレンダーJSX
  <input 
    type="date" 
    value={selectedDate} 
    onChange={(e) => handleDateChange(e.target.value)} 
    onClick={(e) => e.currentTarget.showPicker()}
  />
}
```

### 2. lib/kagoshimaCalculator.ts (計算ロジック)
```typescript
// localStorage最適化ヘルパー
const getMultipleStorageData = (keys: string[]): Record<string, DailyRecord | null> => {
  const result: Record<string, DailyRecord | null> = {};
  
  keys.forEach(key => {
    try {
      const data = localStorage?.getItem(key);
      if (data && data !== '{}') {
        const parsedData = JSON.parse(data);
        if (parsedData && typeof parsedData === 'object') {
          result[key] = parsedData;
        }
      }
    } catch (error) {
      console.warn(`キー ${key} の解析に失敗:`, error);
      result[key] = null;
    }
  });
  
  return result;
};

export const calculateMonthlyData = (year: number, month: number, rates: RateSettings): MonthlyData => {
  const yearMonth = `${year}-${month.toString().padStart(2, '0')}`;
  const allKeys = [];
  
  for (let day = 1; day <= endDate.getDate(); day++) {
    const date = new Date(year, month - 1, day);
    const dateStr = date.toISOString().slice(0, 10);
    allKeys.push(`mekadigi_data_${dateStr}`);
  }
  
  const allData = getMultipleStorageData(allKeys);
  // ... 集計処理
};
```

## 🎯 分析依頼ポイント

### 1. イベントハンドラーの問題
- **updateCounter関数**: `setCounters`が正しく動作しているか？
- **handleSliderChange関数**: `parseInt`とState更新ロジックに問題ないか？
- **handleDateChange関数**: `setSelectedDate`と`loadDataForDate`の連携は正常か？

### 2. useEffectの副作用
- **debounce**: 150ms遅延がUI操作に影響を与えていないか？
- **useCallback**: 依存配列[counters, distance]が無限ループを引き起こしていないか？
- **calculateCurrentMonthlyData**: 月間データ計算がUIをブロックしていないか？

### 3. State管理の問題
- **countersオブジェクト**: 構造や更新方法に問題ないか？
- **selectedDate**: 初期値や更新タイミングは適切か？
- **distance**: 数値型と更新ロジックは正常か？

### 4. JSXのイベントバインディング
- **onClick**: 関数が正しくバインドされているか？
- **onChange**: イベントオブジェクトの取得は正常か？
- **value**: StateとUIの同期は取れているか？

## 🔍 推測される原因

### 最も可能性の高い原因:
1. **useCallbackの依存配列問題**: [counters, distance]が無限再レンダリングを引き起こしている
2. **debounce遅延**: 150msが長すぎてUI操作のフィードバックが遅れている
3. **月間データ計算の重さ**: localStorageアクセスがUIをブロックしている
4. **State更新の競合**: 複数のStateが同時に更新されて問題が起きている

### 検証すべき項目:
1. コンソールにエラーは出ていないか？
2. React DevToolsでStateの更新は確認できるか？
3. ネットワークタブでリクエストは正常か？
4. メモリ使用量は異常ではないか？

## 🚀 期待される解決策

### 即効的な対策:
1. **useCallbackの依存配列を最小化**: [selectedDate, rates]のみに
2. **debounce遅延を短縮**: 50ms程度に
3. **月間データ計算を非同期化**: setTimeoutやrequestAnimationFrameで
4. **State更新をデバッグ**: console.logを追加して追跡

### 根本的な対策:
1. **Context APIの導入**: State管理を中央集約
2. **useReducerの使用**: 複雑なState更新を整理
3. **メモ化の最適化**: React.memoやuseMemoで再レンダリングを制御

## 📊 現在の開発環境
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- 開発サーバー: npm run dev

## 🆘 緊急度
**最高緊急** - ユーザーが基本的な操作ができない状態のため、即時解決が必要

---

以上の情報を基に、ボタンが動作しない根本原因を特定し、具体的な解決策を提案してください。特に、useCallbackの依存配列とdebounceの設定がUI操作にどのような影響を与えているかを重点的に分析してください。
