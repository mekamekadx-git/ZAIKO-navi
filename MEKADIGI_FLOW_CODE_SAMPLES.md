# MEKADIGI-FLOW 主要コードサンプル

## 1. メインダッシュボード (app/kagoshima/page.tsx)

### State管理
```typescript
const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
const [counters, setCounters] = useState({ phone: 0, video: 0, visit: 0, paperwork: 0 });
const [distance, setDistance] = useState<number>(0);
const [rates, setRates] = useState<RateSettings>(DEFAULT_KAGOSHIMA_RATES);
const [monthlyData, setMonthlyData] = useState<MonthlyData | null>(null);
```

### 価値計算ロジック
```typescript
const calculateStoreValue = () => {
  if (!selectedDate) return 0;
  
  const paperworkMinutes = counters?.paperwork || 0;
  const phoneMinutes = (counters?.phone || 0) * (rates?.phoneTime || 0);
  const videoMinutes = (counters?.video || 0) * (rates?.videoTime || 0);
  const visitMinutesForStore = (counters?.visit || 0) * (rates?.visitTime || 0) * 0.5;
  
  const totalMinutes = paperworkMinutes + phoneMinutes + videoMinutes + visitMinutesForStore;
  const hours = totalMinutes / 60;
  const laborRate = rates?.laborRate || 0;
  
  return Math.floor((hours || 0) * laborRate);
};

const calculateCustomerValue = () => {
  if (!selectedDate) return 0;
  
  const phoneTime = (counters?.phone || 0) * (rates?.phoneTime || 0);
  const videoTime = (counters?.video || 0) * (rates?.videoTime || 0);
  const visitTime = (counters?.visit || 0) * (rates?.visitTime || 0);
  
  const totalMinutes = phoneTime + videoTime + visitTime;
  const hours = totalMinutes / 60;
  const customerRate = rates?.customerRate || 0;
  
  return Math.floor((hours || 0) * customerRate);
};
```

### パフォーマンス最適化 (Debounce)
```typescript
useEffect(() => {
  const timeoutId = setTimeout(() => {
    calculateCurrentMonthlyData();
  }, 100); // 100ms遅延で実行

  return () => clearTimeout(timeoutId);
}, [selectedDate, rates]);
```

### データ保存
```typescript
const saveRecord = () => {
  const storageKey = `mekadigi_data_${selectedDate}`;
  const newRecord = {
    date: selectedDate,
    phone: counters?.phone || 0,
    video: counters?.video || 0,
    visit: counters?.visit || 0,
    paperwork: counters?.paperwork || 0,
    travelDistance: distance || 0,
    timestamp: Date.now()
  };
  
  localStorage?.setItem(storageKey, JSON.stringify(newRecord));
};
```

## 2. 月間データ集計 (lib/kagoshimaCalculator.ts)

### 主要集計関数
```typescript
export const calculateMonthlyData = (
  year: number, 
  month: number, 
  rates: RateSettings
): MonthlyData => {
  const monthlyData: MonthlyData = {
    totalStoreValue: 0,
    totalCustomerValue: 0,
    totalStoreTime: 0,
    totalCustomerTime: 0,
    totalPhoneCount: 0,
    totalVideoCount: 0,
    totalVisitCount: 0,
    totalPaperwork: 0,
    totalDistance: 0,
    dayCount: 0
  };
  
  const endDate = new Date(year, month, 0);
  
  for (let day = 1; day <= endDate.getDate(); day++) {
    const date = new Date(year, month - 1, day);
    const dateStr = date.toISOString().slice(0, 10);
    const storageKey = `mekadigi_data_${dateStr}`;
    
    const savedData = localStorage?.getItem(storageKey);
    if (savedData && savedData !== '{}') {
      const parsedData: DailyRecord = JSON.parse(savedData);
      
      monthlyData.totalPhoneCount += parsedData?.phone || 0;
      monthlyData.totalVideoCount += parsedData?.video || 0;
      monthlyData.totalVisitCount += parsedData?.visit || 0;
      monthlyData.totalPaperwork += parsedData?.paperwork || 0;
      monthlyData.totalDistance += parsedData?.travelDistance || 0;
      monthlyData.dayCount++;
      
      const dailyStoreValue = calculateDailyStoreValue(parsedData, rates);
      const dailyCustomerValue = calculateDailyCustomerValue(parsedData, rates);
      
      monthlyData.totalStoreValue += dailyStoreValue;
      monthlyData.totalCustomerValue += dailyCustomerValue;
    }
  }
  
  return monthlyData;
};
```

### 日別価値計算
```typescript
const calculateDailyStoreValue = (record: DailyRecord, rates: RateSettings): number => {
  const paperworkMinutes = record?.paperwork || 0;
  const phoneMinutes = (record?.phone || 0) * (rates?.phoneTime || 0);
  const videoMinutes = (record?.video || 0) * (rates?.videoTime || 0);
  const visitMinutesForStore = (record?.visit || 0) * (rates?.visitTime || 0) * 0.5;
  
  const totalMinutes = paperworkMinutes + phoneMinutes + videoMinutes + visitMinutesForStore;
  const hours = totalMinutes / 60;
  const laborRate = rates?.laborRate || 0;
  
  return Math.floor((hours || 0) * laborRate);
};
```

## 3. UIコンポーネント

### 診断カード
```typescript
<div className="bg-black/50 rounded-lg p-6 border border-yellow-400/30 flex flex-col justify-center items-center">
  <div className="flex items-center justify-center gap-x-2 mb-4">
    <div className="w-5 h-5 flex items-center justify-center">
      <LineIcon size={20} />
    </div>
    <p className="text-lg font-bold text-white" style={{ fontFamily: '"Press Start 2P", cursive', fontSize: '1.125rem' }}>
      LINE診断
    </p>
  </div>
  <div className="flex items-center gap-4">
    <button onClick={() => updateCounter('phone', -1)} className="bg-red-600 hover:bg-red-500 text-white font-bold py-4 px-6 rounded-lg text-2xl">
      -
    </button>
    <div className="text-5xl font-bold text-yellow-400 w-20 text-center">
      {counters?.phone || 0}
    </div>
    <button onClick={() => updateCounter('phone', 1)} className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-6 rounded-lg text-2xl">
      +
    </button>
  </div>
</div>
```

### スライダー
```typescript
<input 
  type="range" 
  min="0" 
  max="240" 
  step="5"
  value={counters?.paperwork || 0} 
  onChange={(e) => {
    const value = parseInt(e.target.value);
    setCounters(prev => ({ ...prev, paperwork: isNaN(value) ? 0 : value }));
  }} 
  className="w-full h-3 bg-yellow-900/50 rounded-lg appearance-none cursor-pointer slider-thumb"
  style={{
    background: `linear-gradient(to right, #eab308 0%, #eab308 ${((counters?.paperwork || 0) / 240) * 100}%, #1e293b ${((counters?.paperwork || 0) / 240) * 100}%, #1e293b 100%)`
  }}
/>
```

### カレンダー
```typescript
<input 
  type="date" 
  value={selectedDate} 
  onChange={(e) => handleDateChange(e.target.value)} 
  onClick={(e) => e.currentTarget.showPicker()}
  suppressHydrationWarning
  className="bg-black/70 text-yellow-400 border border-yellow-400/50 rounded p-2 font-bold cursor-pointer" 
  style={{ fontFamily: '"Press Start 2P", cursive', fontSize: '1.2em' }}
/>
```

## 4. 型定義

### 主要インターフェース
```typescript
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

interface MonthlyData {
  totalStoreValue: number;
  totalCustomerValue: number;
  totalStoreTime: number;
  totalCustomerTime: number;
  totalPhoneCount: number;
  totalVideoCount: number;
  totalVisitCount: number;
  totalPaperwork: number;
  totalDistance: number;
  dayCount: number;
}
```

## 5. エラーハンドリング

### 安全なデータ読み込み
```typescript
const loadDataForDate = (date: string) => {
  try {
    const storageKey = `mekadigi_data_${date}`;
    const savedData = localStorage?.getItem(storageKey);
    
    if (savedData && savedData !== '{}') {
      const parsedData = JSON.parse(savedData);
      if (parsedData && typeof parsedData === 'object') {
        setCounters({
          phone: parsedData?.phone || 0,
          video: parsedData?.video || 0,
          visit: parsedData?.visit || 0,
          paperwork: parsedData?.paperwork || 0
        });
        setDistance(parsedData?.distance || 0);
        return;
      }
    }
    
    // データが存在しない場合は初期状態にリセット
    setCounters({ phone: 0, video: 0, visit: 0, paperwork: 0 });
    setDistance(0);
  } catch (error) {
    console.warn('日付データの読み込みに失敗しました:', error);
    setCounters({ phone: 0, video: 0, visit: 0, paperwork: 0 });
    setDistance(0);
  }
};
```

### 計算ロジックの防御的プログラミング
```typescript
const calculateDailyProfitValue = () => {
  if (!selectedDate) {
    return 0; // 早期リターン
  }
  
  const record: WorkRecord = {
    date: selectedDate,
    phone: counters?.phone || 0,
    video: counters?.video || 0,
    visit: counters?.visit || 0,
    travelDistance: distance || 0,
    site: '設定なし',
    paperwork: counters?.paperwork || 0
  };
  const result = calculateKagoshimaProfit(record, rates);
  return result?.selfProfit || 0;
};
```

## 6. CSSスタイル

### グラデーション背景
```css
bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900
```

### 黄色アクセント
```css
text-yellow-400
border-yellow-400/50
bg-yellow-400 hover:bg-yellow-300
```

### ドットフォント
```css
style={{ fontFamily: '"Press Start 2P", cursive' }}
```

これらのコードサンプルを参考に、全体のアーキテクチャと実装品質を評価してください。
