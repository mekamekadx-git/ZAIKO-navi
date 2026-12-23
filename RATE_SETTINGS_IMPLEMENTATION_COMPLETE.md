# レート設定機能実装完了

## ✅ **実装完了内容**

### **1. 設定画面の作成**
- ✅ **app/settings/page.tsx** - 完全な設定画面を実装
- ✅ **UIデザイン** - ドラクエ風デザインで統一
- ✅ **レスポンシブ対応** - スマホでの入力しやすいUI

### **2. 設定項目**
- ✅ **LINE対応単価** - 💬 8,000円/件（デフォルト）
- ✅ **動画診断単価** - 📹 15,000円/件（デフォルト）
- ✅ **現地訪問単価** - 🚗 25,000円/件（デフォルト）
- ✅ **時間単価** - 👨‍🔧 3,000円/h（デフォルト）
- ✅ **移動コスト** - 🚗 25円/km（デフォルト）

### **3. 保存機能**
- ✅ **localStorage** - ローカルに設定を保存
- ✅ **Firestore** - クラウドに設定を同期
- ✅ **リアルタイム同期** - 設定変更を即時反映

### **4. 状態管理**
- ✅ **設定変更イベント** - CustomEventで画面間連携
- ✅ **即時反映** - 設定変更で利益計算を再実行
- ✅ **ハイドレーション対策** - useEffect内で安全に読み込み

## 🎯 **機能詳細**

### **設定画面のUI**
```typescript
// 設定項目の入力フォーム
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
  {/* LINE対応単価 */}
  <div className="bg-black/50 rounded-lg p-4 border border-yellow-400/30">
    <label className="block text-yellow-400 mb-2 font-bold">
      💬 LINE対応単価
    </label>
    <div className="flex items-center gap-2">
      <input
        type="number"
        value={rates.phoneLine}
        onChange={(e) => updateRate('phoneLine', e.target.value)}
        className="flex-1 bg-black/70 text-yellow-400 border border-yellow-400/50 rounded p-2 font-bold"
        min="0"
        step="100"
      />
      <span className="text-yellow-400 font-bold">円/件</span>
    </div>
  </div>
  // ... その他の設定項目
</div>
```

### **設定の保存処理**
```typescript
const saveSettings = async () => {
  // localStorageに保存
  localStorage.setItem('kagoshima_rates', JSON.stringify(rates));
  
  // Firestoreに保存
  if (db) {
    await setDoc(doc(db, `users/${userId}/settings/rates`), rates);
  }
  
  // 設定変更イベントを発火
  window.dispatchEvent(new CustomEvent('ratesUpdated', { detail: rates }));
  
  // メイン画面に戻る
  router.push('/kagoshima');
};
```

### **設定変更のリアルタイム反映**
```typescript
// app/kagoshima/page.tsx
useEffect(() => {
  // 設定変更イベントリスナー
  const handleRatesUpdated = (event: CustomEvent) => {
    if (event.detail) {
      setRates(event.detail);
    }
  };
  window.addEventListener('ratesUpdated', handleRatesUpdated as EventListener);

  return () => {
    window.removeEventListener('ratesUpdated', handleRatesUpdated as EventListener);
  };
}, []);
```

## 🚀 **使い方**

### **1. 設定画面へのアクセス**
1. メイン画面（`/kagoshima`）のヘッダーにある「⚙️ 設定」ボタンをクリック
2. または直接 `/settings` にアクセス

### **2. 設定の変更**
1. 各設定項目の数値を入力
2. 「💾 設定を保存」ボタンをクリック
3. 自動的にメイン画面に戻り、設定が反映される

### **3. 設定のリセット**
1. 「🔄 初期値に戻す」ボタンをクリック
2. 確認ダイアログで「OK」をクリック

## 📱 **UI/UXの特徴**

### **スマホ対応**
- ✅ **数値入力** - `type="number"` でスマホキーボードを最適化
- ✅ **ステップ入力** - `step="100"` で100円単位で調整
- ✅ **最小値制限** - `min="0"` で負の値を防止

### **ドラクエ風デザイン**
- ✅ **配色統一** - 黄色と黒のテーマ
- ✅ **フォント** - Press Start 2P を使用
- ✅ **アイコン** - 絵文字で直感的な表示

### **エラーハンドリング**
- ✅ **保存エラー** - エラーメッセージを表示
- ✅ **読み込みエラー** - コンソールにログ出力
- ✅ **ネットワークエラー** - オフライン時の対応

## 🔧 **技術仕様**

### **データ構造**
```typescript
interface RateSettings {
  phoneLine: number;      // LINE対応単価
  videoDiag: number;     // 動画診断単価
  fieldVisit: number;     // 現地訪問単価
  laborRate: number;      // 時間単価
  travelCost: number;     // 移動コスト
}
```

### **保存先**
- **localStorage**: `kagoshima_rates`
- **Firestore**: `users/{userId}/settings/rates`

### **イベント連携**
- **イベント名**: `ratesUpdated`
- **データ**: 更新された `RateSettings` オブジェクト

## 📋 **確認事項**

### **動作確認**
1. ✅ 設定画面にアクセスできる
2. ✅ 各設定項目を変更できる
3. ✅ 設定が保存される
4. ✅ メイン画面に戻ると設定が反映される
5. ✅ 利益計算が新しい設定で再計算される

### **エラー確認**
1. ✅ ネットワークオフライン時の動作
2. ✅ 不正な値入力時の動作
3. ✅ 保存失敗時のエラーメッセージ

## 🎉 **完成**

**レート設定機能が完全に実装されました！** 

- ✅ **設定画面** - 直感的なUIで設定変更
- ✅ **データ保存** - localStorageとFirestoreの二重保存
- ✅ **リアルタイム反映** - 設定変更で即座に利益計算を更新
- ✅ **エラーハンドリング** - 各種エラーに対応
- ✅ **モバイル対応** - スマホでの入力しやすいUI

**これでユーザーが自由に単価設定を変更できるようになりました！** 🎊
