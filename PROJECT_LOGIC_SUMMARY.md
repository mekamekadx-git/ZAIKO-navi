# 鹿児島DXダッシュボード - 主要ロジックまとめ

## 📋 プロジェクト概要

鹿児島県を舞台にした現場DX支援ツール。スマホで指一本でサクサク動く「現場最強仕様」を目指したPWAアプリケーション。

## 🏗️ 技術スタック

- **フロントエンド**: HTML5 + Tailwind CSS + Chart.js
- **PWA**: Service Worker + Manifest.json
- **フォント**: Press Start 2P + Noto Sans JP
- **データ保存**: LocalStorage
- **アニメーション**: CSS3 + JavaScript
- **レスポンシブ**: Mobile-First設計

## 🎯 主要機能とロジック

### 1. データ管理システム

#### データ構造
```javascript
// レコードデータ構造
{
  id: "unique_id",
  date: "2026-03-11",
  site: "鹿児島市",
  counts: {
    lineReceive: 0,    // LINE受付
    lineDiag: 0,       // LINE診断
    phoneReceive: 0,    // 電話受付
    phoneAdvice: 0,     // 電話相談
    onsite: 0           // 現地診断
  },
  finance: {
    salesCount: 0,      // 売上件数
    externalSales: 0,    // 社外売上
    grossProfit: 0,     // 確定粗利
    clientPayment: 0     // 先方お支払額
  },
  time: {
    work: 0,    // 作業時間
    travel: 0,  // 移動時間
    admin: 0     // 事務時間
  },
  notes: "特記事項"
}
```

#### 設定データ構造
```javascript
// レート設定
{
  company: 0.3,              // 会社分配率
  customer: 0.7,            // 顧客分配率
  movePerHour: 2000,         // 移動単価/時
  gasPrice: 170,             // ガソリン価格/L
  fuelEfficiency: 10,         // 燃費 km/L
  unitLineReceive: 3000,      // LINE受付単価
  unitLineDiag: 5000,        // LINE診断単価
  unitPhoneReceive: 3000,     // 電話受付単価
  unitPhoneAdvice: 4000,      // 電話相談単価
  unitOnsite: 10000,         // 現地診断単価
  stdLineReceiveMin: 5,       // LINE受付標準時間
  stdLineDiagMin: 10,        // LINE診断標準時間
  stdPhoneReceiveMin: 5,      // 電話受付標準時間
  stdPhoneAdviceMin: 10,      // 電話相談標準時間
  stdOnsiteMin: 60,          // 現地診断標準時間
  targetMonthlyGross: 500000   // 月間目標粗利
}
```

### 2. コアビジネスロジック

#### 案件数計算
```javascript
function totalCases(record) {
  return record.counts.lineReceive + 
         record.counts.lineDiag + 
         record.counts.phoneReceive + 
         record.counts.phoneAdvice + 
         record.counts.onsite;
}
```

#### 拘束時間計算
```javascript
function total拘束時間(record) {
  return record.time.work + record.time.travel + record.time.admin;
}
```

#### 真の時間単価計算
```javascript
function trueHourlyRate(sales, hours) {
  return hours > 0 ? sales / hours : 0;
}
```

#### 店舗創出価値計算
```javascript
function storeCreatedValue(hours, rates) {
  return hours * (rates.movePerHour || 0);
}
```

#### 顧客創出価値計算
```javascript
function customerCreatedValue(cases, rates) {
  return cases * 5000; // 平均単価5000円として計算
}
```

#### 単価からの売上計算
```javascript
function unitSalesFromCounts(counts, rates) {
  return counts.lineReceive * (rates.unitLineReceive || 0) +
         counts.lineDiag * (rates.unitLineDiag || 0) +
         counts.phoneReceive * (rates.unitPhoneReceive || 0) +
         counts.phoneAdvice * (rates.unitPhoneAdvice || 0) +
         counts.onsite * (rates.unitOnsite || 0);
}
```

### 3. データ永続化

#### LocalStorage操作
```javascript
// レコード保存
function saveRecords(records) {
  localStorage.setItem('dx_dashboard_records_v1', JSON.stringify(records));
}

// レコード読み込み
function loadRecords() {
  const data = localStorage.getItem('dx_dashboard_records_v1');
  return data ? JSON.parse(data) : [];
}

// 設定保存
function saveRates(rates) {
  localStorage.setItem('dx_dashboard_rates_v1', JSON.stringify(rates));
}

// 設定読み込み
function loadRates() {
  const data = localStorage.getItem('dx_dashboard_rates_v1');
  return data ? JSON.parse(data) : getDefaultRates();
}
```

### 4. UI更新ロジック

#### KPI更新
```javascript
function updateKPI(selectedDate) {
  const records = loadRecords().filter(r => r.date === selectedDate);
  let totalCases = 0;
  let totalSales = 0;
  let totalHours = 0;
  
  records.forEach(r => {
    totalCases += totalCases(r);
    totalSales += Number(r.finance.externalSales || 0);
    totalHours += total拘束時間(r);
  });
  
  const avgHourlyRate = totalHours > 0 ? totalSales / totalHours : 0;
  
  // DOM更新
  document.getElementById('totalCases').textContent = totalCases;
  document.getElementById('totalSales').textContent = `¥${totalSales.toLocaleString()}`;
  document.getElementById('totalHours').textContent = `${totalHours.toFixed(1)}h`;
  document.getElementById('avgHourlyRate').textContent = `¥${Math.round(avgHourlyRate).toLocaleString()}/h`;
}
```

#### グラフ更新
```javascript
function updateCharts() {
  // 経済価値分配円グラフ
  const { sumGross, custValue, netProfit } = aggregateForDate(selectedDate);
  const pieData = [netProfit, custValue];
  
  chartValueShare.data.datasets[0].data = pieData;
  chartValueShare.update();
  
  // 真の時間単価推移
  const { labels, series } = buildTrueRateSeries();
  chartTrueRate.data.labels = labels;
  chartTrueRate.data.datasets[0].data = series;
  chartTrueRate.update();
}
```

### 5. 特殊機能ロジック

#### 鹿児島弁変換
```javascript
function updateAdventureLog() {
  const notes = document.getElementById('notes').value;
  const site = document.getElementById('inputSite').value;
  const date = document.getElementById('inputDate').value;
  
  // 聖なる利益の計算
  const grossProfit = Number(document.getElementById('grossProfit').value || 0);
  const travelHours = Number(document.getElementById('timeTravel').value || 0);
  const moveCost = travelHours * (rates.movePerHour || 0);
  const gasCost = calculateGasCost();
  const holyProfit = grossProfit - moveCost - gasCost;
  
  // 鹿児島弁変換ルール
  const kagoshimaDialect = {
    'です': 'じゃごんす',
    'ました': 'じゃったごんす',
    'ます': 'ごんす',
    'とても': 'めっちゃ',
    'すごい': 'すごじゃごんす',
    'よい': 'ええごんす',
    'ありがとう': 'おおきに',
    // ... その他変換ルール
  };
  
  // 変換と表示更新
  let convertedNotes = notes;
  Object.entries(kagoshimaDialect).forEach(([standard, dialect]) => {
    const regex = new RegExp(standard, 'g');
    convertedNotes = convertedNotes.replace(regex, dialect);
  });
  
  // 冒険記録の生成と表示
  // ... RPG風のテキスト生成
}
```

#### 月間集計
```javascript
function generateMonthlySummary() {
  const records = loadRecords();
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  
  // 今月のデータをフィルタリング
  const monthlyRecords = records.filter(r => {
    const d = new Date(r.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });
  
  // 集計計算
  let totalGross = 0;
  let totalHours = 0;
  let totalCases = 0;
  const siteStats = {};
  
  monthlyRecords.forEach(r => {
    totalGross += Number(r.finance.grossProfit || 0);
    totalHours += total拘束時間(r);
    totalCases += totalCases(r);
    
    // 拠点別集計
    if (!siteStats[r.site]) {
      siteStats[r.site] = { cases: 0, sales: 0, hours: 0 };
    }
    siteStats[r.site].cases += totalCases(r);
    siteStats[r.site].sales += Number(r.finance.externalSales || 0);
    siteStats[r.site].hours += total拘束時間(r);
  });
  
  // HTML生成と表示
  return `
    <div class="bg-slate-700 rounded-lg p-4">
      <h4 class="text-amber-400 font-semibold mb-3">📊 今月の総括</h4>
      <!-- 集計結果の表示 -->
    </div>
  `;
}
```

#### BGM制御
```javascript
function initBGM() {
  bgmAudio = new Audio('./audio/bgm.mp3');
  bgmAudio.loop = true;
  bgmAudio.volume = 0.3;
  
  // スマホ対応：ユーザーインタラクション後に再生
  document.addEventListener('click', function initAudio() {
    if (bgmAudio && bgmAudio.paused) {
      bgmAudio.play().catch(e => {
        console.log('BGM再生エラー:', e);
        // デモ音声にフォールバック
      });
    }
    document.removeEventListener('click', initAudio);
  }, { once: true });
}

function toggleBGM() {
  if (!bgmAudio) return;
  
  if (bgmAudio.paused) {
    bgmAudio.play();
    isBgmPlaying = true;
    document.getElementById('bgmBtn').textContent = '🔇';
  } else {
    bgmAudio.pause();
    isBgmPlaying = false;
    document.getElementById('bgmBtn').textContent = '🎵';
  }
}
```

### 6. PWA機能

#### Service Workerロジック
```javascript
// sw.js
const CACHE_NAME = 'dx-dashboard-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Noto+Sans+JP:wght@400;700&display=swap',
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

// インストール時のキャッシュ
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// リクエスト時のキャッシュ戦略
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // キャッシュがあれば返す、なければネットワーク要求
        return response || fetch(event.request);
      })
  );
});
```

### 7. レスポンシブ対応

#### スマホUI最適化
```css
/* 親指100%対応 */
@media (max-width: 768px) {
  .thumb-zone {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 120px;
    background: rgba(30, 41, 59, 0.98);
    border-top: 2px solid #fbbf24;
    z-index: 1000;
  }
  
  .action-button {
    min-height: 60px;
    min-width: 80px;
    font-size: 16px;
    margin: 8px;
    border-radius: 12px;
  }
  
  /* タップ遅延対策 */
  * {
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
}
```

## 🎮 ユーザー体験設計

### 現場の3秒を救うUI
- **即時入力**: フォームが常に表示状態
- **スマート補完**: 外部売上の自動計算
- **クイック保存**: 1タップでデータ保存
- **リアルタイムKPI**: 入力と同時に集計表示

### 親指100%設計
- **重要操作を画面下部に配置**
- **大型ボタン（最小60px）**
- **手袋対応のタップ領域**
- **ヌルヌルのスライドアニメーション**

### ゲーミフィケーション要素
- **鹿児島弁AI変換**: 作業の楽しさ
- **RPG風冒険記録**: 達成感の演出
- **ドラクエ風デザイン**: モチベーション維持
- **BGM機能**: 作業雰囲気の向上

## 📊 データフロー

```
ユーザー入力 → フォームデータ収集 → バリデーション → LocalStorage保存
    ↓
リアルタイムKPI更新 → グラフ再描画 → 鹿児島弁変換 → 冒険記録生成
    ↓
月間集計 → AI報告書生成 → PWAキャッシュ → オフライン対応
```

## 🔧 拡張性設計

### モジュール化
- **データ管理**: collectForm, saveRecords, loadRecords
- **計算ロジック**: totalCases, trueHourlyRate, storeCreatedValue
- **UI更新**: updateKPI, updateCharts, renderTable
- **特殊機能**: updateAdventureLog, generateMonthlySummary

### 設定可能性
- **新規案件種別**: countsオブジェクトの拡張
- **追加計算ロジック**: 関数の追加
- **UIカスタマイズ**: CSSクラスの変更
- **PWA機能**: Service Workerの拡張

## 🎯 今後の改善点

1. **データ同期**: クラウド連携機能
2. **AI機能**: より高度な分析と予測
3. **多言語対応**: 英語・中国語版の追加
4. **印刷機能**: レポートのPDF出力
5. **通知機能**: 目標達成時のプッシュ通知

---

*このドキュメントはNotebookLMでの分析とプロジェクト理解を目的として作成されました。*
