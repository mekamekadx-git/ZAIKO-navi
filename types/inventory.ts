export const OPERATORS = [
  'サトウ',
  'タナカ',
  'スズキ',
  '現場タブレット',
] as const;

export type OperatorName = (typeof OPERATORS)[number];

export type StockStatus = '欠品' | '要発注' | '適正';

export type FeatureBadgeTone = 'blue' | 'red' | 'green' | 'yellow' | 'gray';

export const PRESET_SHELF_TABS = [
  'A-1棚',
  'B-2棚',
  'C-1棚',
  'D-3棚',
] as const;

export interface InventoryItem {
  /** 部品コード（例: PT-101） */
  code: string;
  /** 品名（例: 六角穴付ボルト M6×15） */
  name: string;
  /** 保管棚番（例: A-1棚 上段） */
  shelf: string;
  /** 識別特徴（例: 青シール箱・ステンレス） */
  feature: string;
  /** 現在庫数 */
  stock: number;
  /** 安全在庫数（発注点） */
  safetyStock: number;
  /** 単価（円） */
  unitPrice: number;
  /** 備考・注意事項 */
  notes: string;
  /** 最終更新日時（YYYY/MM/DD HH:mm） */
  updatedAt: string;
  /** 最終更新担当者名 */
  updatedBy: string;
  /** 最終棚卸し確認日時（未実施時は空文字） */
  stocktakeAt: string;
  /** 最終棚卸し確認担当者名（未実施時は空文字） */
  stocktakeBy: string;
}

export interface ZaikoKpiSummary {
  /** 登録品目数 */
  totalItems: number;
  /** 要発注・警告品目数（現在庫 <= 安全在庫、欠品を含む） */
  alertCount: number;
  /** うち欠品（現在庫 === 0）品目数 */
  outOfStockCount: number;
  /** 適正在庫品目数 */
  healthyCount: number;
  /** 在庫評価額合計（現在庫 × 単価 の合計） */
  totalValuation: number;
  /** 棚卸し確認済み品目数 */
  stocktakeDoneCount: number;
}
