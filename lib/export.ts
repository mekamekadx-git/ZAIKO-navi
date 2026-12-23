import { PROJECT_STATUSES, SewingProject } from '@/types/project';
import {
  calculateKpiSummary,
  calculateProjectMetrics,
  formatDateSlash,
  formatMonthLabel,
} from './storage';

const escapeCsvField = (value: string | number): string => {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Windows版Excelで文字化けしないUTF-8 BOM付きCSV文字列を生成
 */
export function buildProjectsCsv(projects: SewingProject[]): string {
  const headers = [
    '案件ID',
    '受注日',
    '納品予定日',
    '入金予定日',
    '取引先名',
    '品番・品名',
    '枚数',
    '単価(円)',
    '売上金額(円)',
    '生地・資材費(円)',
    '外注加工費(円)',
    '社内工賃目安(円)',
    '原価合計(円)',
    '粗利益(円)',
    '粗利率(%)',
    'ステータス',
    'メモ・備考',
  ];

  const rows = projects.map((project) => {
    const m = calculateProjectMetrics(project);
    return [
      project.id,
      formatDateSlash(project.orderDate),
      formatDateSlash(project.deliveryDate),
      formatDateSlash(project.paymentDate),
      project.clientName,
      project.productName,
      project.quantity,
      project.unitPrice,
      m.sales,
      project.materialCost,
      project.outsourceCost,
      project.laborCost,
      m.totalCost,
      m.grossProfit,
      m.grossMarginRate.toFixed(1),
      project.status,
      project.notes,
    ].map(escapeCsvField);
  });

  const csvBody = [
    headers.map(escapeCsvField).join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\r\n');

  // UTF-8 BOMを先頭に付与（Windows版Excelの文字化け防止）
  return `\uFEFF${csvBody}`;
}

/**
 * BOM付きCSVをダウンロード
 */
export function downloadProjectsCsv(
  projects: SewingProject[],
  selectedMonth: string
): void {
  const csvContent = buildProjectsCsv(projects);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const suffix = selectedMonth === 'ALL' ? '全期間' : selectedMonth;
  const filename = `NUI-FLOW_案件一覧_${suffix}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 月次経営振り返り用のAI分析テキストを生成
 */
export function buildAiAnalysisPrompt(
  targetProjects: SewingProject[],
  allProjects: SewingProject[],
  selectedMonth: string
): string {
  const periodLabel = formatMonthLabel(selectedMonth);
  const kpi = calculateKpiSummary(targetProjects, allProjects);

  const materialRatio =
    kpi.totalSales > 0 ? ((kpi.totalMaterialCost / kpi.totalSales) * 100).toFixed(1) : '0.0';
  const outsourceRatio =
    kpi.totalSales > 0 ? ((kpi.totalOutsourceCost / kpi.totalSales) * 100).toFixed(1) : '0.0';
  const laborRatio =
    kpi.totalSales > 0 ? ((kpi.totalLaborCost / kpi.totalSales) * 100).toFixed(1) : '0.0';

  // ステータス別集計
  const statusLines = PROJECT_STATUSES.map((status) => {
    const list = targetProjects.filter((p) => p.status === status);
    const sales = list.reduce((sum, p) => sum + calculateProjectMetrics(p).sales, 0);
    return `  - ${status}: ${list.length}件 / ${sales.toLocaleString('ja-JP')}円`;
  }).join('\n');

  // 取引先別集計
  const clientMap = new Map<
    string,
    { count: number; sales: number; grossProfit: number; quantity: number }
  >();
  for (const project of targetProjects) {
    const m = calculateProjectMetrics(project);
    const key = project.clientName || '未設定';
    const current = clientMap.get(key) || {
      count: 0,
      sales: 0,
      grossProfit: 0,
      quantity: 0,
    };
    current.count += 1;
    current.sales += m.sales;
    current.grossProfit += m.grossProfit;
    current.quantity += project.quantity;
    clientMap.set(key, current);
  }

  const clientLines = Array.from(clientMap.entries())
    .sort((a, b) => b[1].sales - a[1].sales)
    .map(([client, stat]) => {
      const rate = stat.sales > 0 ? ((stat.grossProfit / stat.sales) * 100).toFixed(1) : '0.0';
      return `  - ${client}: ${stat.count}件(${stat.quantity}枚) / 売上 ${stat.sales.toLocaleString('ja-JP')}円 / 粗利 ${stat.grossProfit.toLocaleString('ja-JP')}円 (粗利率 ${rate}%)`;
    })
    .join('\n');

  // 案件別明細
  const detailLines = targetProjects
    .map((p) => {
      const m = calculateProjectMetrics(p);
      const notePart = p.notes ? ` / 備考: ${p.notes}` : '';
      return `  - [${p.id}] ${p.clientName}｜${p.productName} (${p.quantity}枚×${p.unitPrice.toLocaleString('ja-JP')}円＝売上${m.sales.toLocaleString('ja-JP')}円)｜原価計${m.totalCost.toLocaleString('ja-JP')}円(資材${p.materialCost.toLocaleString('ja-JP')}/外注${p.outsourceCost.toLocaleString('ja-JP')}/工賃${p.laborCost.toLocaleString('ja-JP')})｜粗利${m.grossProfit.toLocaleString('ja-JP')}円(${m.grossMarginRate.toFixed(1)}%)｜${p.status}｜納品${formatDateSlash(p.deliveryDate)}・入金${formatDateSlash(p.paymentDate)}${notePart}`;
    })
    .join('\n');

  // 未入金（請求済）の明細（全期間）
  const unpaidProjects = allProjects.filter((p) => p.status === '請求済');
  const unpaidLines =
    unpaidProjects.length > 0
      ? unpaidProjects
          .map((p) => {
            const m = calculateProjectMetrics(p);
            return `  - [${p.id}] ${p.clientName}｜${p.productName}｜${m.sales.toLocaleString('ja-JP')}円｜入金予定日: ${formatDateSlash(p.paymentDate)}`;
          })
          .join('\n')
      : '  - 該当なし（すべて回収済または請求前）';

  return `あなたは縫製工場・アパレル製造業に精通した経営コンサルタントです。
以下の「NUI-FLOW」月次実績データをもとに、今月の経営振り返りと来月の改善アクションを具体的に提案してください。

========================================
■ 対象期間：${periodLabel}（${kpi.projectCount}件）
========================================
【1. 業績サマリー】
・売上合計：${kpi.totalSales.toLocaleString('ja-JP')}円
・原価合計：${kpi.totalCost.toLocaleString('ja-JP')}円
  - 生地・資材費：${kpi.totalMaterialCost.toLocaleString('ja-JP')}円（対売上 ${materialRatio}%）
  - 外注加工費　：${kpi.totalOutsourceCost.toLocaleString('ja-JP')}円（対売上 ${outsourceRatio}%）
  - 社内工賃目安：${kpi.totalLaborCost.toLocaleString('ja-JP')}円（対売上 ${laborRatio}%）
・粗利益合計：${kpi.totalGrossProfit.toLocaleString('ja-JP')}円
・平均粗利率：${kpi.averageMarginRate.toFixed(1)}%
・未入金残高（請求済・全期間）：${kpi.unpaidBalance.toLocaleString('ja-JP')}円（${kpi.unpaidCount}件）

【2. ステータス別状況（対象期間）】
${statusLines || '  - データなし'}

【3. 取引先別集計（対象期間）】
${clientLines || '  - データなし'}

【4. 案件別明細（対象期間）】
${detailLines || '  - データなし'}

【5. 未入金（請求済）案件一覧（全期間）】
${unpaidLines}

========================================
■ 分析・提案してほしい項目
========================================
1. 粗利率・収益性の評価（高粗利案件と低粗利案件の要因分析）
2. 原価バランス（資材費・外注費・社内工賃）の改善ポイント
3. 資金繰り・未入金回収の注意点とチェック事項
4. 取引先別の単価交渉・リピート受注に向けた来月の具体アクション（3つ）`;
}

/**
 * テキストをクリップボードへコピー（HTTP環境でも動くフォールバック付き）
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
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
