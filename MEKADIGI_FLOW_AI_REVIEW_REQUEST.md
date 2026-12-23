# MEKADIGI-FLOW コードレビュー依頼

## プロジェクト概要
MEKADIGI-FLOWは、鹿児島地域のDX推進を支援する収益可視化ツールです。LINE診断、電話診断、現地診断の3種類のサービス提供時間とコストを計算し、店舗創出価値と顧客創出価値をリアルタイムで可視化します。

## 技術スタック
- **フレームワーク**: Next.js 14 (App Router)
- **言語**: TypeScript
- **スタイリング**: Tailwind CSS
- **状態管理**: React Hooks (useState, useEffect)
- **データ保存**: localStorage
- **フォント**: Press Start 2P (ドットフォント)

## 主要ファイル構成
```
app/kagoshima/
├── page.tsx                 # メインダッシュボード
├── monthly/
│   └── page.tsx            # 月報画面
└── components/
    └── DashboardHeader.tsx  # ヘッダーコンポーネント

lib/
├── kagoshimaCalculator.ts   # 月間データ集計ロジック
└── calculator.ts           # 汎用計算ロジック
```

## 核心ロジック

### 価値計算式
```typescript
// 店舗創出価値
(事務時間 + LINE時間 + 電話時間 + 現地時間*0.5) × 店舗レパレート

// 顧客創出価値  
(LINE時間 + 電話時間 + 現地時間*1.0) × 顧客価値単価
```

### データ構造
```typescript
interface WorkRecord {
  date: string;
  phone: number;        // LINE診断件数
  video: number;        // 電話診断件数  
  visit: number;        // 現地診断件数
  paperwork: number;    // 事務処理時間(分)
  travelDistance: number; // 移動距離(km)
}

interface RateSettings {
  phoneLine: number;    // LINE診断単価
  videoDiag: number;    // 電話診断単価
  fieldVisit: number;   // 現地診断単価
  laborRate: number;    // 店舗レパレート(円/h)
  customerRate: number; // 顧客価値単価(円/h)
  phoneTime: number;    // LINE診断時間/件
  videoTime: number;    // 電話診断時間/件
  visitTime: number;    // 現地診断時間/件
}
```

## 主要機能

### 1. 日報機能 (app/kagoshima/page.tsx)
- 日付選択と日付ごとのデータ管理
- 3種類の診断件数入力（+/-ボタン）
- 事務処理時間と移動距離のスライダー入力
- リアルタイム価値計算と表示
- localStorageによるデータ永続化

### 2. 月報機能 (app/kagoshima/monthly/page.tsx)
- 月間データの集計と表示
- 店舗創出価値・顧客創出価値の合計
- 各診断種別の月間件数
- データ存在日数の表示

### 3. 設定機能
- 単価・レート設定の変更
- 想定時間設定の調整
- localStorageによる設定永続化

## デザインシステム

### カラーテーマ
- **背景**: 紺色グラデーション (`from-purple-900 via-blue-900 to-indigo-900`)
- **アクセント**: 黄色 (`#eab308`)
- **テキスト**: 白 (`#ffffff`)
- **ボタン**: 赤(`#dc2626`)・緑(`#16a34a`)

### フォント
- **数値・見出し**: Press Start 2P (ドットフォント)
- **サイズ**: レスポンシブ対応

### UIコンポーネント
- **診断カード**: 中央揃え、アイコンと文字サイズ同期
- **スライダー**: 黄色メカニカルデザイン、スマホ操作用大きいつまみ
- **カレンダー**: showPicker()による即座の日付選択

## 技術的特徴

### パフォーマンス最適化
- 月間データ計算のdebounce実装（100ms遅延）
- 重複実行の排除
- Optional Chainingによる安全なプロパティアクセス

### エラーハンドリング
- 全計算ロジックでの早期リターン
- localStorageアクセスのtry-catch
- データ破損時の安全なデフォルト値

### レスポンシブ対応
- モバイルファースト設計
- タッチ操作の最適化
- フレキシブルなグリッドレイアウト

## 最近の修正点

### パフォーマンス改善
1. 月間データ計算の重複実行を排除
2. debounceによるUI応答性向上
3. useEffectの依存配列最適化

### State管理の安定化
1. selectedDateの初期値確定
2. 計算ロジックの防御的プログラミング
3. エラー時の安全なフォールバック

## レビュー依頼ポイント

### 1. アーキテクチャ
- コンポーネントの責務分離は適切か
- State管理の設計は妥当か
- ファイル構成の合理性

### 2. パフォーマンス
- debounce実装の最適性
- 不要な再レンダリングの有無
- localStorageアクセスの効率性

### 3. コード品質
- TypeScriptの型安全性
- エラーハンドリングの網羅性
- コードの可読性・保守性

### 4. UX/UI
- レスポンシブデザインの妥当性
- インタラクションの直感性
- アクセシビリティ配慮

### 5. セキュリティ
- localStorage使用の安全性
- XSS対策の必要性
- データ検証の十分性

## 特に注目してほしい点

1. **月間データ計算ロジック** (`lib/kagoshimaCalculator.ts`)
   - localStorageスキャンの効率性
   - 計算精度とパフォーマンスのバランス

2. **State管理** (`app/kagoshima/page.tsx`)
   - 複数Stateの連携
   - useEffectの適切な使用

3. **パフォーマンス最適化**
   - debounce実装の効果
   - さらなる改善の余地

## 確認環境
- Node.js: 最新版
- Next.js: 14.0.0
- ブラウザ: Chrome/Firefox/Safari最新版

## 要望
- コードの品質向上に関する具体的な提案
- パフォーマンス改善の追加案
- ベストプラクティスからの逸脱箇所
- 将来的な拡張性に関する助言

以上、よろしくお願いいたします。
