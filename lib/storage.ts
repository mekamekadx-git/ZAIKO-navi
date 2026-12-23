import {
  FeatureBadgeTone,
  InventoryItem,
  StockStatus,
  ZaikoKpiSummary,
} from '@/types/inventory';

/**
 * 【絶対厳守】データ保存先キー（このキーのみをlocalStorageで使用）
 */
export const STORAGE_KEY = 'zaiko_navi_items_v1';

/**
 * 初回起動時（localStorageが空のとき）のみ自動読み込みするサンプルデータ5件
 */
export const INITIAL_SAMPLE_ITEMS: InventoryItem[] = [
  {
    code: 'PT-101',
    name: '六角穴付ボルト M6×15',
    shelf: 'A-1棚 上段',
    feature: '青シール箱・ステンレス',
    stock: 45,
    safetyStock: 50,
    unitPrice: 18,
    notes: '要発注ライン割れ',
    updatedAt: '2026/12/23 08:30',
    updatedBy: 'サトウ',
    stocktakeAt: '',
    stocktakeBy: '',
  },
  {
    code: 'PT-102',
    name: '六角穴付ボルト M6×20',
    shelf: 'A-1棚 下段',
    feature: '赤シール箱・黒染め',
    stock: 180,
    safetyStock: 50,
    unitPrice: 20,
    notes: 'PT-101と取り間違い注意',
    updatedAt: '2026/12/23 08:35',
    updatedBy: 'サトウ',
    stocktakeAt: '',
    stocktakeBy: '',
  },
  {
    code: 'PT-205',
    name: 'ナイロンワッシャー 6mm',
    shelf: 'B-2棚 中段',
    feature: '透明ケース・白色',
    stock: 320,
    safetyStock: 100,
    unitPrice: 5,
    notes: '袋単位（100個入）',
    updatedAt: '2026/12/22 16:40',
    updatedBy: 'タナカ',
    stocktakeAt: '',
    stocktakeBy: '',
  },
  {
    code: 'MT-310',
    name: '切削油ハイカット 4L缶',
    shelf: 'C-1棚 床置',
    feature: '緑ラベル・引火注意',
    stock: 2,
    safetyStock: 3,
    unitPrice: 3800,
    notes: '納期3日かかるため早め発注',
    updatedAt: '2026/12/23 09:10',
    updatedBy: 'スズキ',
    stocktakeAt: '',
    stocktakeBy: '',
  },
  {
    code: 'PK-402',
    name: '出荷用緩衝材ロール 50m',
    shelf: 'D-3棚 横',
    feature: '黄色バンド巻',
    stock: 6,
    safetyStock: 4,
    unitPrice: 1450,
    notes: '梱包作業場兼用',
    updatedAt: '2026/12/22 17:15',
    updatedBy: '現場タブレット',
    stocktakeAt: '',
    stocktakeBy: '',
  },
];

export const toSafeNonNegativeInt = (value: unknown): number => {
  if (typeof value === 'string') {
    const cleaned = value.replace(/[,，\s円個]/g, '');
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
};

export const sanitizeInventoryItem = (raw: unknown): InventoryItem | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const code = typeof obj.code === 'string' ? obj.code.trim() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!code || !name) return null;

  return {
    code,
    name,
    shelf: typeof obj.shelf === 'string' ? obj.shelf.trim() : '未設定',
    feature: typeof obj.feature === 'string' ? obj.feature.trim() : '指定なし',
    stock: toSafeNonNegativeInt(obj.stock),
    safetyStock: toSafeNonNegativeInt(obj.safetyStock),
    unitPrice: toSafeNonNegativeInt(obj.unitPrice),
    notes: typeof obj.notes === 'string' ? obj.notes.trim() : '',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt.trim() : '',
    updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy.trim() : '',
    stocktakeAt:
      typeof obj.stocktakeAt === 'string' ? obj.stocktakeAt.trim() : '',
    stocktakeBy:
      typeof obj.stocktakeBy === 'string' ? obj.stocktakeBy.trim() : '',
  };
};

/**
 * localStorage（zaiko_navi_items_v1）から在庫品目一覧を読み込む。
 * 初回起動時（キー未保存または空文字）のみサンプルデータ5件を自動ロード＆保存する。
 */
export function loadItemsFromStorage(): InventoryItem[] {
  if (typeof window === 'undefined') {
    return INITIAL_SAMPLE_ITEMS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.trim() === '') {
      const defaults = INITIAL_SAMPLE_ITEMS.map((item) => ({ ...item }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const defaults = INITIAL_SAMPLE_ITEMS.map((item) => ({ ...item }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }

    return parsed
      .map(sanitizeInventoryItem)
      .filter((item): item is InventoryItem => item !== null);
  } catch {
    const defaults = INITIAL_SAMPLE_ITEMS.map((item) => ({ ...item }));
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
    } catch {
      // ignore quota error
    }
    return defaults;
  }
}

/**
 * 在庫品目一覧をlocalStorage（zaiko_navi_items_v1）のみに保存する
 */
export function saveItemsToStorage(items: InventoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error('localStorageへの保存に失敗しました:', error);
  }
}

/**
 * 初期サンプルデータ5件へリセットして保存する
 */
export function resetToSampleItems(): InventoryItem[] {
  const defaults = INITIAL_SAMPLE_ITEMS.map((item) => ({ ...item }));
  saveItemsToStorage(defaults);
  return defaults;
}

/**
 * 在庫ステータスの自動判定
 * - 現在庫 === 0 → 欠品
 * - 現在庫 <= 安全在庫 → 要発注
 * - 現在庫 > 安全在庫 → 適正
 */
export function getStockStatus(
  item: Pick<InventoryItem, 'stock' | 'safetyStock'>
): StockStatus {
  if (item.stock <= 0) return '欠品';
  if (item.stock <= item.safetyStock) return '要発注';
  return '適正';
}

/**
 * 要発注または欠品かどうかを判定
 */
export function isAlertItem(
  item: Pick<InventoryItem, 'stock' | 'safetyStock'>
): boolean {
  return item.stock <= item.safetyStock;
}

/**
 * 識別特徴テキストからバッジの色分けを判定
 * 青シール＝青バッジ、赤シール＝赤バッジ、緑ラベル＝緑バッジ、黄色バンド＝黄バッジ、透明/白＝グレーバッジ
 */
export function getFeatureBadgeTone(feature: string): FeatureBadgeTone {
  const text = feature || '';
  if (/青|ブルー|水色|紺/.test(text)) return 'blue';
  if (/赤|レッド|朱|ピンク/.test(text)) return 'red';
  if (/緑|グリーン/.test(text)) return 'green';
  if (/黄|イエロー|オレンジ|橙/.test(text)) return 'yellow';
  if (/透明|白|クリア|ホワイト|灰|グレー/.test(text)) return 'gray';
  return 'gray';
}

/**
 * 1品目の在庫評価額（現在庫 × 単価）
 */
export function calculateItemValuation(
  item: Pick<InventoryItem, 'stock' | 'unitPrice'>
): number {
  return toSafeNonNegativeInt(item.stock) * toSafeNonNegativeInt(item.unitPrice);
}

/**
 * 画面上部KPIサマリーの集計
 */
export function calculateZaikoKpi(items: InventoryItem[]): ZaikoKpiSummary {
  let alertCount = 0;
  let outOfStockCount = 0;
  let healthyCount = 0;
  let totalValuation = 0;
  let stocktakeDoneCount = 0;

  for (const item of items) {
    const status = getStockStatus(item);
    if (status === '欠品') {
      alertCount += 1;
      outOfStockCount += 1;
    } else if (status === '要発注') {
      alertCount += 1;
    } else {
      healthyCount += 1;
    }
    totalValuation += calculateItemValuation(item);
    if (item.stocktakeAt) {
      stocktakeDoneCount += 1;
    }
  }

  return {
    totalItems: items.length,
    alertCount,
    outOfStockCount,
    healthyCount,
    totalValuation,
    stocktakeDoneCount,
  };
}

/**
 * 現在日時を「YYYY/MM/DD HH:mm」形式で返す（最終更新日時・棚卸し記録用）
 */
export function getNowTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${d} ${hh}:${mm}`;
}

/**
 * ファイル名用の日付文字列（YYYYMMDD_HHmm）
 */
export function getFileTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}_${hh}${mm}`;
}

/**
 * 日本円フォーマット（例: ¥22,310）
 */
export function formatYen(amount: number): string {
  return `¥${Math.round(amount).toLocaleString('ja-JP')}`;
}

/**
 * 次の部品コード候補を生成（例: PT-206）
 */
export function suggestNextItemCode(items: InventoryItem[]): string {
  let maxPt = 100;
  for (const item of items) {
    const m = /^PT-(\d+)$/i.exec(item.code.trim());
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxPt) {
        maxPt = n;
      }
    }
  }
  return `PT-${maxPt + 1}`;
}
