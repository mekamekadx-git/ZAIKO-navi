import { InventoryItem, OperatorName } from '@/types/inventory';
import {
  calculateItemValuation,
  calculateZaikoKpi,
  getFileTimestamp,
  getNowTimestamp,
  getStockStatus,
  toSafeNonNegativeInt,
} from './storage';

const escapeCsvField = (value: string | number): string => {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * スプレッドシート／Excel両対応のUTF-8 BOM付きCSV文字列を生成
 */
export function buildInventoryCsv(items: InventoryItem[]): string {
  const headers = [
    '部品コード',
    '品名',
    '保管棚番',
    '識別特徴',
    '現在庫',
    '安全在庫',
    '在庫ステータス',
    '単価(円)',
    '在庫評価額(円)',
    '備考',
    '最終更新日時',
    '最終更新者',
    '棚卸し確認日時',
    '棚卸し確認者',
  ];

  const rows = items.map((item) => {
    const status = getStockStatus(item);
    const valuation = calculateItemValuation(item);
    return [
      item.code,
      item.name,
      item.shelf,
      item.feature,
      item.stock,
      item.safetyStock,
      status,
      item.unitPrice,
      valuation,
      item.notes,
      item.updatedAt,
      item.updatedBy,
      item.stocktakeAt,
      item.stocktakeBy,
    ].map(escapeCsvField);
  });

  const csvBody = [
    headers.map(escapeCsvField).join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\r\n');

  // Windows版Excel・Googleスプレッドシート双方で文字化けしないUTF-8 BOMを先頭に付与
  return `\uFEFF${csvBody}`;
}

/**
 * BOM付きUTF-8 CSVファイルをダウンロード
 */
export function downloadInventoryCsv(items: InventoryItem[]): void {
  const csvContent = buildInventoryCsv(items);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `ZAIKO-navi_製造2課_在庫一覧_${getFileTimestamp()}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * ArrayBufferからUTF-8（BOM対応）またはShift_JISを自動判別してデコード
 * WindowsのExcelで編集・上書き保存されたShift_JIS形式のCSVも文字化けせず読み込める
 */
export function decodeCsvArrayBuffer(buffer: ArrayBuffer): string {
  try {
    const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
    const decoded = utf8Decoder.decode(buffer);
    return decoded.replace(/^\uFEFF/, '');
  } catch {
    try {
      const sjisDecoder = new TextDecoder('shift-jis');
      return sjisDecoder.decode(buffer).replace(/^\uFEFF/, '');
    } catch {
      const fallbackDecoder = new TextDecoder('utf-8');
      return fallbackDecoder.decode(buffer).replace(/^\uFEFF/, '');
    }
  }
}

/**
 * RFC4180準拠のCSV文字列パーサー（ダブルクォート内のカンマ・改行に対応）
 */
export function parseCsvRows(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

export interface CsvParseResult {
  items: InventoryItem[];
  skippedRows: number;
  error?: string;
}

const normalizeHeader = (header: string): string =>
  header
    .replace(/[\s　()（）]/g, '')
    .toLowerCase();

/**
 * CSVテキストを解析してInventoryItem配列に変換
 */
export function parseInventoryCsv(
  csvText: string,
  operator: OperatorName
): CsvParseResult {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return {
      items: [],
      skippedRows: 0,
      error: 'CSVファイルにデータが含まれていません。',
    };
  }

  const firstRowNorm = rows[0].map(normalizeHeader);
  const hasHeader = firstRowNorm.some((h) =>
    /部品コード|コード|品番|品名|保管棚番|棚番|現在庫|^code$|^name$/.test(h)
  );

  const findCol = (patterns: RegExp[], fallbackIdx: number): number => {
    if (!hasHeader) return fallbackIdx;
    for (const pattern of patterns) {
      const idx = firstRowNorm.findIndex((h) => pattern.test(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colCode = findCol([/^部品コード$/, /コード|品番|型番|^code$/], 0);
  const colName = findCol([/^品名$/, /部品名|商品名|名称|^name$/], 1);
  const colShelf = findCol([/^保管棚番$/, /棚番|保管場所|ロケーション|^棚$|^shelf$/], 2);
  const colFeature = findCol([/^識別特徴$/, /特徴|識別|外観|シール|^feature$/], 3);
  const colStock = findCol([/^現在庫$/, /^現在庫数$|^在庫数$|^在庫$|実棚|^stock$/], 4);
  const colSafety = findCol([/^安全在庫$/, /安全在庫数|発注点|基準在庫|^safetystock$/], 5);
  const colPrice = findCol([/^単価円$/, /^単価$/, /価格|仕入単価|^unitprice$/], 7);
  const colNotes = findCol([/^備考$/, /メモ|注意|^notes$/], 9);
  const colUpdatedAt = findCol([/最終更新日時|更新日時|^updatedat$/], 10);
  const colUpdatedBy = findCol([/最終更新者|更新者|^担当者$|^updatedby$/], 11);
  const colStocktakeAt = findCol([/棚卸し確認日時|棚卸日時|^stocktakeat$/], 12);
  const colStocktakeBy = findCol([/棚卸し確認者|棚卸担当|^stocktakeby$/], 13);

  // ヘッダーなし8列シンプルCSV (コード,品名,棚番,識別特徴,現在庫,安全在庫,単価,備考) のフォールバック補正
  const effectivePriceCol =
    !hasHeader && rows[0].length <= 8 ? 6 : colPrice;
  const effectiveNotesCol =
    !hasHeader && rows[0].length <= 8 ? 7 : colNotes;

  if (colCode === -1 || colName === -1) {
    return {
      items: [],
      skippedRows: 0,
      error:
        '「部品コード」または「品名」の列が見つかりません。本アプリから出力したCSV形式をご使用ください。',
    };
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const now = getNowTimestamp();
  const parsedMap = new Map<string, InventoryItem>();
  let skippedRows = 0;

  for (const r of dataRows) {
    const code = (r[colCode] ?? '').trim();
    const name = (r[colName] ?? '').trim();
    if (!code || !name) {
      skippedRows += 1;
      continue;
    }

    const shelf = colShelf >= 0 && r[colShelf] ? r[colShelf].trim() : '未設定';
    const feature =
      colFeature >= 0 && r[colFeature] ? r[colFeature].trim() : '指定なし';
    const stock = colStock >= 0 ? toSafeNonNegativeInt(r[colStock]) : 0;
    const safetyStock = colSafety >= 0 ? toSafeNonNegativeInt(r[colSafety]) : 0;
    const unitPrice =
      effectivePriceCol >= 0 ? toSafeNonNegativeInt(r[effectivePriceCol]) : 0;
    const notes =
      effectiveNotesCol >= 0 && r[effectiveNotesCol]
        ? r[effectiveNotesCol].trim()
        : '';
    const updatedAt =
      colUpdatedAt >= 0 && r[colUpdatedAt] ? r[colUpdatedAt].trim() : now;
    const updatedBy =
      colUpdatedBy >= 0 && r[colUpdatedBy] ? r[colUpdatedBy].trim() : operator;
    const stocktakeAt =
      colStocktakeAt >= 0 && r[colStocktakeAt] ? r[colStocktakeAt].trim() : '';
    const stocktakeBy =
      colStocktakeBy >= 0 && r[colStocktakeBy] ? r[colStocktakeBy].trim() : '';

    parsedMap.set(code, {
      code,
      name,
      shelf,
      feature,
      stock,
      safetyStock,
      unitPrice,
      notes,
      updatedAt,
      updatedBy,
      stocktakeAt,
      stocktakeBy,
    });
  }

  const items = Array.from(parsedMap.values());
  if (items.length === 0) {
    return {
      items: [],
      skippedRows,
      error: '有効な部品データ行が見つかりませんでした。',
    };
  }

  return { items, skippedRows };
}

export type CsvImportMode = 'merge' | 'replace';

/**
 * 取り込んだCSV品目リストを既存データへ反映
 * - merge: 同じ部品コードはCSV側で更新、新規コードは末尾へ追加（既存の他品目は保持）
 * - replace: CSVに含まれる品目で全件置き換え
 */
export function applyImportedCsvItems(
  currentItems: InventoryItem[],
  importedItems: InventoryItem[],
  mode: CsvImportMode,
  operator: OperatorName
): { nextItems: InventoryItem[]; updatedCount: number; addedCount: number } {
  const now = getNowTimestamp();

  if (mode === 'replace') {
    const currentMap = new Map(currentItems.map((i) => [i.code, i]));
    let updatedCount = 0;
    let addedCount = 0;
    const nextItems = importedItems.map((imp) => {
      const prev = currentMap.get(imp.code);
      if (prev) {
        updatedCount += 1;
        const changed =
          prev.stock !== imp.stock ||
          prev.safetyStock !== imp.safetyStock ||
          prev.unitPrice !== imp.unitPrice ||
          prev.shelf !== imp.shelf ||
          prev.feature !== imp.feature ||
          prev.name !== imp.name ||
          prev.notes !== imp.notes;
        return changed
          ? { ...imp, updatedAt: now, updatedBy: operator }
          : {
              ...imp,
              updatedAt: imp.updatedAt || prev.updatedAt || now,
              updatedBy: imp.updatedBy || prev.updatedBy || operator,
              stocktakeAt: imp.stocktakeAt || prev.stocktakeAt,
              stocktakeBy: imp.stocktakeBy || prev.stocktakeBy,
            };
      }
      addedCount += 1;
      return { ...imp, updatedAt: now, updatedBy: operator };
    });

    return { nextItems, updatedCount, addedCount };
  }

  // merge mode
  const importedMap = new Map(importedItems.map((i) => [i.code, i]));
  const seenCodes = new Set<string>();
  let updatedCount = 0;
  let addedCount = 0;

  const mergedExisting = currentItems.map((curr) => {
    const imp = importedMap.get(curr.code);
    if (!imp) return curr;
    seenCodes.add(curr.code);
    updatedCount += 1;

    const changed =
      curr.stock !== imp.stock ||
      curr.safetyStock !== imp.safetyStock ||
      curr.unitPrice !== imp.unitPrice ||
      curr.shelf !== imp.shelf ||
      curr.feature !== imp.feature ||
      curr.name !== imp.name ||
      curr.notes !== imp.notes;

    return {
      ...imp,
      updatedAt: changed ? now : imp.updatedAt || curr.updatedAt || now,
      updatedBy: changed ? operator : imp.updatedBy || curr.updatedBy || operator,
      stocktakeAt: imp.stocktakeAt || curr.stocktakeAt,
      stocktakeBy: imp.stocktakeBy || curr.stocktakeBy,
    };
  });

  const newlyAdded: InventoryItem[] = [];
  for (const imp of importedItems) {
    if (!seenCodes.has(imp.code)) {
      addedCount += 1;
      newlyAdded.push({
        ...imp,
        updatedAt: now,
        updatedBy: operator,
      });
    }
  }

  return {
    nextItems: [...mergedExisting, ...newlyAdded],
    updatedCount,
    addedCount,
  };
}

/**
 * 社内AI発注・分析コピー用テキストを生成（Copilot / Google Workspace対応）
 */
export function buildAiOrderAnalysisPrompt(
  items: InventoryItem[],
  operator: OperatorName
): string {
  const kpi = calculateZaikoKpi(items);
  const now = getNowTimestamp();

  const alertItems = items.filter((item) => getStockStatus(item) !== '適正');
  const alertLines =
    alertItems.length > 0
      ? alertItems
          .map((item) => {
            const status = getStockStatus(item);
            const shortage = Math.max(0, item.safetyStock - item.stock);
            const noteText = item.notes ? item.notes : '特になし';
            return `- [${status}] ${item.code}｜${item.name}｜保管棚番: ${item.shelf}｜識別特徴: ${item.feature}｜現在庫: ${item.stock}（安全在庫: ${item.safetyStock} / 不足: ${shortage}）｜単価: ${item.unitPrice.toLocaleString('ja-JP')}円｜備考: ${noteText}`;
          })
          .join('\n')
      : '- 現在、要発注・欠品品目はありません（全品目が安全在庫を上回っています）';

  const allItemLines =
    items.length > 0
      ? items
          .map((item, index) => {
            const status = getStockStatus(item);
            const valuation = calculateItemValuation(item);
            const noteText = item.notes ? item.notes : '-';
            const updateInfo = item.updatedAt
              ? `${item.updatedAt}（${item.updatedBy || '未記録'}）`
              : '未記録';
            return `${index + 1}) ${item.code} | ${item.name} | 保管棚番: ${item.shelf} | 識別特徴: ${item.feature} | ステータス: ${status} | 現在庫: ${item.stock} | 安全在庫: ${item.safetyStock} | 単価: ${item.unitPrice.toLocaleString('ja-JP')}円 | 評価額: ${valuation.toLocaleString('ja-JP')}円 | 備考: ${noteText} | 最終更新: ${updateInfo}`;
          })
          .join('\n')
      : '（登録品目なし）';

  return `あなたは製造業（部品加工・組立現場）の優秀な生産管理・資材購買アドバイザーです。
以下の現在庫データをもとに、製造2課向けの「発注リストおよび在庫改善レポート」を作成してください。
1. 今すぐ発注すべき「要発注・欠品品目」の優先度付き発注リスト（品目・棚番・現在庫・安全在庫・推奨発注数・備考の納期注意点）
2. 似た型番や隣接棚（A-1棚など）における「取り間違いリスク」への現場対策アドバイス
3. 在庫金額の偏りや安全在庫設定の見直しポイント3つ

========================================
■ 製造2課 現在庫サマリー（出力日時: ${now} / 出力担当: ${operator}）
========================================
・登録品目数：全${kpi.totalItems}品目
・要発注・警告：${kpi.alertCount}品目（うち欠品 ${kpi.outOfStockCount}品目）
・在庫評価額合計：¥${kpi.totalValuation.toLocaleString('ja-JP')}

■ 要発注・欠品品目ピックアップ（${alertItems.length}件）
${alertLines}

■ 全品目の明細データ（全${items.length}件）
${allItemLines}`;
}

/**
 * クリップボードへコピー（ローカルHTTP環境やfile://環境でも動作するフォールバック付き）
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof window !== 'undefined' &&
    window.isSecureContext
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
