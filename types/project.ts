export type ProjectStatus = '資材手配' | '生産中' | '請求済' | '入金完了';

export const PROJECT_STATUSES: ProjectStatus[] = [
  '資材手配',
  '生産中',
  '請求済',
  '入金完了',
];

export interface SewingProject {
  /** 案件ID（自動採番 例: 2026-1205） */
  id: string;
  /** 受注日 (YYYY-MM-DD) */
  orderDate: string;
  /** 納品予定日 (YYYY-MM-DD) */
  deliveryDate: string;
  /** 入金予定日 (YYYY-MM-DD) */
  paymentDate: string;
  /** 取引先名 */
  clientName: string;
  /** 品番・品名 */
  productName: string;
  /** 枚数 */
  quantity: number;
  /** 単価（円） */
  unitPrice: number;
  /** 原価①：生地・資材費（円） */
  materialCost: number;
  /** 原価②：外注加工費（円） */
  outsourceCost: number;
  /** 原価③：社内工賃目安（円） */
  laborCost: number;
  /** ステータス */
  status: ProjectStatus;
  /** メモ・備考 */
  notes: string;
}

export interface ProjectMetrics {
  sales: number;
  totalCost: number;
  grossProfit: number;
  grossMarginRate: number;
}

export interface MonthlyKpiSummary {
  projectCount: number;
  totalSales: number;
  totalCost: number;
  totalMaterialCost: number;
  totalOutsourceCost: number;
  totalLaborCost: number;
  totalGrossProfit: number;
  averageMarginRate: number;
  unpaidBalance: number;
  unpaidCount: number;
  paidAmount: number;
  paidCount: number;
}
