# 🎮 薩摩・冒険者ログ

鹿児島県の現場作業者が、スマホ一台・指一本で日報入力を完了し、自身の労働価値を「聖なる利益」として可視化するPWAアプリケーション。

## 🚀 特徴

- **親指100%設計** - すべての重要操作を画面下部の親指ゾーンに配置
- **ドラクエ風UI** - 現場のモチベーションを上げるRPG風デザイン
- **鹿児島弁変換** - 特記事項を自動的に鹿児島弁に変換
- **聖なる利益計算** - 確定粗利 - 移動コスト - ガソリン代
- **PWA対応** - オフラインでも動作、ホーム画面に追加可能
- **リアルタイムKPI** - 入力と同時に集計表示

## 🛠️ 技術スタック

- **Next.js 14** (App Router)
- **TypeScript** - 型安全な実装
- **Tailwind CSS** - モダンなスタイリング
- **Chart.js** - グラフ表示
- **PWA** - Service Worker + Manifest
- **LocalStorage** - データ永続化

## 📁 プロジェクト構成

```
kagoshima-adventure-log/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # ルートレイアウト
│   ├── page.tsx           # メインページ
│   └── globals.css        # グローバルスタイル
├── components/            # UIコンポーネント
├── hooks/                 # カスタムフック
│   └── useRecords.ts      # データ管理フック
├── utils/                 # ユーティリティ
│   └── logic.ts           # ビジネスロジック
├── types/                 # 型定義
│   └── index.ts           # 主要な型
├── public/                # 静的ファイル
│   ├── manifest.json      # PWAマニフェスト
│   └── sw.js              # Service Worker
├── audio/                 # 音声ファイル
│   └── bgm.mp3            # BGM
└── package.json           # 依存関係
```

## 🎯 主要機能

### 1. データ入力
- 案件数入力（LINE受付、LINE診断、電話受付、電話相談、現地診断）
- 時間入力（作業時間、移動時間、事務時間）
- 財務入力（社外売上、確定粗利）
- 特記事項（鹿児島弁に自動変換）

### 2. KPI表示
- 本日の案件数
- 時間単価
- 総売上
- 聖なる利益

### 3. 冒険ログ
- 鹿児島弁変換された日報
- RPG風の冒険記録
- 聖なる利益の表示

### 4. PWA機能
- オフライン対応
- ホーム画面追加
- 全画面表示
- プッシュ通知

## 📱 使い方

### インストール
1. ブラウザでアプリを開く
2. 「共有」→「ホーム画面に追加」
3. ホーム画面のアイコンから起動

### 操作
1. **拠点選択** - 鹿児島市、北薩、南薩、鹿屋大隅から選択
2. **案件入力** - 各種案件数を入力
3. **時間入力** - 作業、移動、事務時間を入力
4. **財務入力** - 売上と粗利を入力
5. **特記事項** - 今日の出来事を入力
6. **保存** - 親指ゾーンの保存ボタンをタップ

## 🧮 計算ロジック

### 真の時間単価
```
外部売上 ÷ (作業時間 + 移動時間 + 事務時間)
```

### 店舗創出価値
```
移動時間 × 設定単価
```

### 聖なる利益
```
確定粗利 - 移動コスト - ガソリン代
```

### ガソリン代
```
(移動時間 × 平均速度 ÷ 燃費) × ガソリン価格
```

## 🎮 ゲーミフィケーション要素

- **鹿児島弁変換** - 50以上の単語を自動変換
- **レベルアップ音** - 保存時に効果音再生
- **聖なる利益** - RPG風の利益表示
- **冒険記録** - ドラクエ風の日報表示

## 📊 データ構造

### Record（レコード）
```typescript
{
  id: string;
  date: string;
  site: string;
  counts: {
    lineReceive: number;
    lineDiag: number;
    phoneReceive: number;
    phoneAdvice: number;
    onsite: number;
  };
  finance: {
    salesCount: number;
    externalSales: number;
    grossProfit: number;
    clientPayment: number;
  };
  time: {
    work: number;
    travel: number;
    admin: number;
  };
  notes: string;
}
```

### Settings（設定）
```typescript
{
  company: number;              // 会社分配率
  customer: number;              // 顧客分配率
  movePerHour: number;          // 移動単価/時
  gasPrice: number;              // ガソリン価格/L
  fuelEfficiency: number;        // 燃費 km/L
  unitLineReceive: number;       // LINE受付単価
  unitLineDiag: number;          // LINE診断単価
  unitPhoneReceive: number;     // 電話受付単価
  unitPhoneAdvice: number;       // 電話相談単価
  unitOnsite: number;            // 現地診断単価
  targetMonthlyGross: number;    // 月間目標粗利
}
```

## 🚀 開発

### 環境構築
```bash
# 依存関係インストール
npm install

# 開発サーバー起動
npm run dev

# ビルド
npm run build

# 本番環境起動
npm run start
```

### 技術仕様
- **Node.js** 18+
- **Next.js** 14
- **TypeScript** 5
- **Tailwind CSS** 3

## 🎨 デザインシステム

### カラー
- **メインカラー**: #eab308 (鹿児島ゴールド)
- **背景カラー**: #0f172a (ダークネイビー)
- **テキストカラー**: #ffffff (白)

### フォント
- **見出し**: Press Start 2P (レトロゲーム風)
- **本文**: Noto Sans JP (日本語対応)

### UIコンポーネント
- **親指ゾーン**: 画面下部120px
- **ボタン**: 最小60px (手袋対応)
- **カード**: RPG風の装飾
- **アニメーション**: パルス、フロート効果

## 🔧 拡張機能

### 今後の追加予定
- [ ] グラフ表示（価値分配、時間単価推移）
- [ ] 月間集計レポート
- [ ] データエクスポート（CSV/JSON）
- [ ] クラウド同期
- [ ] 多言語対応
- [ ] 印刷機能

## 📄 ライセンス

MIT License

## 🤝 貢献

バグ報告や機能要望はIssueにて受け付けています。

---

**現場の3秒を救うDXツール** - 鹿児島の現場で働くすべての人々へ
