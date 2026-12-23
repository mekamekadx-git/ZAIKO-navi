import {
  MonthlyKpiSummary,
  PROJECT_STATUSES,
  ProjectMetrics,
  ProjectStatus,
  SewingProject,
} from '@/types/project';

export const STORAGE_KEY = 'nui_flow_projects_v1';

/**
 * 初回起動時（localStorageが空のとき）に自動読み込みするサンプルデータ4件
 */
export const INITIAL_SAMPLE_PROJECTS: SewingProject[] = [
  {
    id: '2026-1201',
    orderDate: '2026-12-02',
    deliveryDate: '2026-12-15',
    paymentDate: '2027-01-31',
    clientName: 'Aアパレル',
    productName: 'オックスフォードシャツ',
    quantity: 150,
    unitPrice: 2800,
    materialCost: 95000,
    outsourceCost: 30000,
    laborCost: 120000,
    status: '請求済',
    notes: '繰返発注あり',
  },
  {
    id: '2026-1202',
    orderDate: '2026-12-05',
    deliveryDate: '2026-12-20',
    paymentDate: '2027-01-31',
    clientName: 'B商事',
    productName: 'キャンバス大型トート',
    quantity: 300,
    unitPrice: 1200,
    materialCost: 84000,
    outsourceCost: 45000,
    laborCost: 90000,
    status: '請求済',
    notes: 'プリント外注',
  },
  {
    id: '2026-1203',
    orderDate: '2026-12-10',
    deliveryDate: '2026-12-26',
    paymentDate: '2027-02-28',
    clientName: 'Cブランド',
    productName: 'ワークジャケット',
    quantity: 80,
    unitPrice: 5500,
    materialCost: 132000,
    outsourceCost: 40000,
    laborCost: 112000,
    status: '生産中',
    notes: '資材追加+1万',
  },
  {
    id: '2026-1204',
    orderDate: '2026-12-14',
    deliveryDate: '2027-01-10',
    paymentDate: '2027-02-28',
    clientName: 'Aアパレル',
    productName: 'イージーパンツ',
    quantity: 200,
    unitPrice: 2400,
    materialCost: 110000,
    outsourceCost: 20000,
    laborCost: 140000,
    status: '資材手配',
    notes: '1月第2週納品',
  },
];

const isValidStatus = (status: unknown): status is ProjectStatus => {
  return typeof status === 'string' && PROJECT_STATUSES.includes(status as ProjectStatus);
};

const toSafeNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

const sanitizeProject = (raw: unknown): SewingProject | null => {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const id = typeof item.id === 'string' ? item.id.trim() : '';
  if (!id) return null;

  return {
    id,
    orderDate: typeof item.orderDate === 'string' ? item.orderDate : '',
    deliveryDate: typeof item.deliveryDate === 'string' ? item.deliveryDate : '',
    paymentDate: typeof item.paymentDate === 'string' ? item.paymentDate : '',
    clientName: typeof item.clientName === 'string' ? item.clientName : '',
    productName: typeof item.productName === 'string' ? item.productName : '',
    quantity: toSafeNumber(item.quantity),
    unitPrice: toSafeNumber(item.unitPrice),
    materialCost: toSafeNumber(item.materialCost),
    outsourceCost: toSafeNumber(item.outsourceCost),
    laborCost: toSafeNumber(item.laborCost),
    status: isValidStatus(item.status) ? item.status : '資材手配',
    notes: typeof item.notes === 'string' ? item.notes : '',
  };
};

/**
 * localStorageから案件一覧を読み込む。
 * 初回起動時（キー未保存または空）のみサンプルデータ4件を自動ロード＆保存する。
 */
export function loadProjectsFromStorage(): SewingProject[] {
  if (typeof window === 'undefined') {
    return INITIAL_SAMPLE_PROJECTS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.trim() === '') {
      const defaults = INITIAL_SAMPLE_PROJECTS.map((p) => ({ ...p }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const defaults = INITIAL_SAMPLE_PROJECTS.map((p) => ({ ...p }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }

    return parsed
      .map(sanitizeProject)
      .filter((item): item is SewingProject => item !== null);
  } catch {
    const defaults = INITIAL_SAMPLE_PROJECTS.map((p) => ({ ...p }));
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
    } catch {
      // ignore quota error
    }
    return defaults;
  }
}

export function saveProjectsToStorage(projects: SewingProject[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (error) {
    console.error('localStorageへの保存に失敗しました:', error);
  }
}

export function resetToSampleProjects(): SewingProject[] {
  const defaults = INITIAL_SAMPLE_PROJECTS.map((p) => ({ ...p }));
  saveProjectsToStorage(defaults);
  return defaults;
}

/**
 * 1案件の売上・原価合計・粗利益・粗利率を計算
 */
export function calculateProjectMetrics(
  project: Pick<
    SewingProject,
    'quantity' | 'unitPrice' | 'materialCost' | 'outsourceCost' | 'laborCost'
  >
): ProjectMetrics {
  const quantity = toSafeNumber(project.quantity);
  const unitPrice = toSafeNumber(project.unitPrice);
  const materialCost = toSafeNumber(project.materialCost);
  const outsourceCost = toSafeNumber(project.outsourceCost);
  const laborCost = toSafeNumber(project.laborCost);

  const sales = quantity * unitPrice;
  const totalCost = materialCost + outsourceCost + laborCost;
  const grossProfit = sales - totalCost;
  const grossMarginRate = sales > 0 ? (grossProfit / sales) * 100 : 0;

  return {
    sales,
    totalCost,
    grossProfit,
    grossMarginRate,
  };
}

/**
 * 案件IDを自動採番（例: 2026-1205）
 * 受注日の YYYY-MM をベースに既存最大連番 + 1 を付与する
 */
export function generateNextProjectId(
  projects: SewingProject[],
  orderDate: string
): string {
  const match = /^(\d{4})-(\d{2})/.exec(orderDate);
  const now = new Date();
  const year = match ? match[1] : String(now.getFullYear());
  const month = match ? match[2] : String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `${year}-${month}`;

  let maxSeq = 0;
  for (const project of projects) {
    if (project.id.startsWith(prefix)) {
      const suffix = project.id.slice(prefix.length);
      const seq = parseInt(suffix, 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(2, '0')}`;
}

/**
 * 対象月のKPIおよび全期間の未入金残高を集計
 */
export function calculateKpiSummary(
  targetProjects: SewingProject[],
  allProjects: SewingProject[]
): MonthlyKpiSummary {
  let totalSales = 0;
  let totalCost = 0;
  let totalMaterialCost = 0;
  let totalOutsourceCost = 0;
  let totalLaborCost = 0;
  let totalGrossProfit = 0;
  let paidAmount = 0;
  let paidCount = 0;

  for (const project of targetProjects) {
    const metrics = calculateProjectMetrics(project);
    totalSales += metrics.sales;
    totalCost += metrics.totalCost;
    totalMaterialCost += toSafeNumber(project.materialCost);
    totalOutsourceCost += toSafeNumber(project.outsourceCost);
    totalLaborCost += toSafeNumber(project.laborCost);
    totalGrossProfit += metrics.grossProfit;
    if (project.status === '入金完了') {
      paidAmount += metrics.sales;
      paidCount += 1;
    }
  }

  let unpaidBalance = 0;
  let unpaidCount = 0;
  for (const project of allProjects) {
    if (project.status === '請求済') {
      const metrics = calculateProjectMetrics(project);
      unpaidBalance += metrics.sales;
      unpaidCount += 1;
    }
  }

  const averageMarginRate = totalSales > 0 ? (totalGrossProfit / totalSales) * 100 : 0;

  return {
    projectCount: targetProjects.length,
    totalSales,
    totalCost,
    totalMaterialCost,
    totalOutsourceCost,
    totalLaborCost,
    totalGrossProfit,
    averageMarginRate,
    unpaidBalance,
    unpaidCount,
    paidAmount,
    paidCount,
  };
}

/**
 * 金額を日本円表記へフォーマット
 */
export function formatYen(amount: number): string {
  return `¥${Math.round(amount).toLocaleString('ja-JP')}`;
}

/**
 * 日付 YYYY-MM-DD を YYYY/MM/DD へフォーマット
 */
export function formatDateSlash(dateStr: string): string {
  if (!dateStr) return '-';
  return dateStr.replace(/-/g, '/');
}

/**
 * 日付 YYYY-MM-DD を短縮表示 (MM/DD または YYYY/MM/DD)
 */
export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[0]}/${parts[1]}/${parts[2]}`;
}

/**
 * 月キー YYYY-MM を日本語表記へ変換
 */
export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'ALL') return '全期間';
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  return `${match[1]}年${parseInt(match[2], 10)}月`;
}

/**
 * 今日のYYYY-MM-DDを取得
 */
export function getTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 今日のYYYY-MMを取得
 */
export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * 基準日から指定日数後の日付(YYYY-MM-DD)を返す
 */
export function addDays(dateStr: string, days: number): string {
  const date = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) return getTodayString();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 指定日の翌月末日(YYYY-MM-DD)を返す（入金予定日のデフォルト用）
 */
export function getNextMonthEnd(dateStr: string): string {
  const date = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) return getTodayString();
  const nextMonthEnd = new Date(date.getFullYear(), date.getMonth() + 2, 0);
  const y = nextMonthEnd.getFullYear();
  const m = String(nextMonthEnd.getMonth() + 1).padStart(2, '0');
  const d = String(nextMonthEnd.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 月キーを前後に1ヶ月移動
 */
export function shiftMonthKey(monthKey: string, delta: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  const now = new Date();
  const year = match ? parseInt(match[1], 10) : now.getFullYear();
  const month = match ? parseInt(match[2], 10) - 1 : now.getMonth();
  const shifted = new Date(year, month + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}
