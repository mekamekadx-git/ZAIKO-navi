'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Boxes,
  Plus,
  Download,
  Upload,
  Sparkles,
  Search,
  HardDrive,
  RotateCcw,
  Eye,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  InventoryItem,
  OperatorName,
  PRESET_SHELF_TABS,
} from '@/types/inventory';
import {
  STORAGE_KEY,
  calculateItemValuation,
  calculateZaikoKpi,
  getNowTimestamp,
  getStockStatus,
  isAlertItem,
  loadItemsFromStorage,
  resetToSampleItems,
  saveItemsToStorage,
} from '@/lib/storage';
import {
  CsvImportMode,
  applyImportedCsvItems,
  buildAiOrderAnalysisPrompt,
  copyTextToClipboard,
  decodeCsvArrayBuffer,
  downloadInventoryCsv,
  parseInventoryCsv,
} from '@/lib/export';
import { KpiSummary } from '@/components/KpiSummary';
import { OperatorBar } from '@/components/OperatorBar';
import { InventoryCard } from '@/components/InventoryCard';
import {
  StockActionModal,
  StockActionType,
} from '@/components/StockActionModal';
import { ItemFormModal } from '@/components/ItemFormModal';
import { CsvImportModal } from '@/components/CsvImportModal';
import { AiReportModal } from '@/components/AiReportModal';

type FilterTab = 'ALL' | 'ALERT' | string;

export default function ZaikoNaviPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // 操作担当者（ワンタップ切替）
  const [selectedOperator, setSelectedOperator] =
    useState<OperatorName>('サトウ');

  // 検索・絞り込み・ソート状態
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortByValuation, setSortByValuation] = useState(false);

  // 入庫／棚卸しモーダル状態
  const [stockModalState, setStockModalState] = useState<{
    isOpen: boolean;
    actionType: StockActionType;
    item: InventoryItem | null;
  }>({
    isOpen: false,
    actionType: 'inbound',
    item: null,
  });

  // 品目登録・編集モーダル状態
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // CSV取込モーダル状態
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvImportState, setCsvImportState] = useState<{
    isOpen: boolean;
    fileName: string;
    parsedItems: InventoryItem[];
  }>({
    isOpen: false,
    fileName: '',
    parsedItems: [],
  });

  // AI分析プレビューモーダル状態
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // トースト通知
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'warning' = 'success') => {
      setToast({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // 初回マウント時にlocalStorage（zaiko_navi_items_v1）から読み込み
  useEffect(() => {
    const loaded = loadItemsFromStorage();
    setItems(loaded);
    setIsLoaded(true);
  }, []);

  // localStorage（zaiko_navi_items_v1）への永続化
  const persistItems = useCallback((nextItems: InventoryItem[]) => {
    setItems(nextItems);
    saveItemsToStorage(nextItems);
  }, []);

  // KPIサマリー集計
  const kpiSummary = useMemo(() => calculateZaikoKpi(items), [items]);

  // 棚タブ一覧（基本の A-1棚 / B-2棚 / C-1棚 / D-3棚 に加え、独自追加された棚エリアも対応）
  const shelfTabs = useMemo(() => {
    const list: string[] = [...PRESET_SHELF_TABS];
    for (const item of items) {
      const prefix = item.shelf.split(/[\s　]+/)[0]?.trim();
      if (prefix && !list.some((t) => item.shelf.includes(t)) && !list.includes(prefix)) {
        list.push(prefix);
      }
    }
    return list;
  }, [items]);

  // タブ別件数
  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: items.length,
      ALERT: items.filter(isAlertItem).length,
    };
    for (const shelfKey of shelfTabs) {
      counts[shelfKey] = items.filter((item) =>
        item.shelf.includes(shelfKey)
      ).length;
    }
    return counts;
  }, [items, shelfTabs]);

  // 検索・タブ絞り込み・並び替え適用後の品目リスト
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (activeTab === 'ALERT' && !isAlertItem(item)) return false;
      if (
        activeTab !== 'ALL' &&
        activeTab !== 'ALERT' &&
        !item.shelf.includes(activeTab)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.shelf.toLowerCase().includes(q) ||
        item.feature.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });

    if (sortByValuation) {
      return [...list].sort(
        (a, b) => calculateItemValuation(b) - calculateItemValuation(a)
      );
    }
    return list;
  }, [items, activeTab, searchQuery, sortByValuation]);

  // 社内AI発注・分析コピー用プロンプト
  const aiPromptText = useMemo(
    () => buildAiOrderAnalysisPrompt(items, selectedOperator),
    [items, selectedOperator]
  );

  // ワンタップ出庫（-1 出庫 / -10 出庫）
  const handleQuickOutbound = useCallback(
    (code: string, amount: number) => {
      const target = items.find((i) => i.code === code);
      if (!target) return;
      if (target.stock < amount) {
        showToast(
          `${target.code} の現在庫（${target.stock}）が不足しています`,
          'warning'
        );
        return;
      }

      const nextStock = Math.max(0, target.stock - amount);
      const now = getNowTimestamp();
      const updated = items.map((i) =>
        i.code === code
          ? {
              ...i,
              stock: nextStock,
              updatedAt: now,
              updatedBy: selectedOperator,
            }
          : i
      );
      persistItems(updated);

      const nextStatus = getStockStatus({
        stock: nextStock,
        safetyStock: target.safetyStock,
      });
      if (nextStatus === '欠品') {
        showToast(
          `${target.code} を -${amount} 出庫（残0：欠品！発注してください／担当:${selectedOperator}）`,
          'warning'
        );
      } else if (nextStatus === '要発注') {
        showToast(
          `${target.code} を -${amount} 出庫 → 残${nextStock}（要発注ライン以下／担当:${selectedOperator}）`,
          'warning'
        );
      } else {
        showToast(
          `${target.code} を -${amount} 出庫しました（現在庫:${nextStock}／担当:${selectedOperator}）`
        );
      }
    },
    [items, selectedOperator, persistItems, showToast]
  );

  // + 入庫（数量指定）確定
  const handleConfirmInbound = useCallback(
    (code: string, addQuantity: number) => {
      const target = items.find((i) => i.code === code);
      if (!target) return;

      const nextStock = target.stock + addQuantity;
      const now = getNowTimestamp();
      const updated = items.map((i) =>
        i.code === code
          ? {
              ...i,
              stock: nextStock,
              updatedAt: now,
              updatedBy: selectedOperator,
            }
          : i
      );
      persistItems(updated);
      setStockModalState((prev) => ({ ...prev, isOpen: false, item: null }));
      showToast(
        `${target.code} に +${addQuantity} 入庫しました（現在庫:${nextStock}／担当:${selectedOperator}）`
      );
    },
    [items, selectedOperator, persistItems, showToast]
  );

  // 棚卸し確定（実棚数を直接入力して確認済みにする）
  const handleConfirmStocktake = useCallback(
    (code: string, actualStock: number) => {
      const target = items.find((i) => i.code === code);
      if (!target) return;

      const diff = actualStock - target.stock;
      const diffLabel = diff === 0 ? '差異なし' : `差異 ${diff > 0 ? `+${diff}` : diff}`;
      const now = getNowTimestamp();

      const updated = items.map((i) =>
        i.code === code
          ? {
              ...i,
              stock: actualStock,
              updatedAt: now,
              updatedBy: selectedOperator,
              stocktakeAt: now,
              stocktakeBy: selectedOperator,
            }
          : i
      );
      persistItems(updated);
      setStockModalState((prev) => ({ ...prev, isOpen: false, item: null }));
      showToast(
        `${target.code} の棚卸しを確定しました（実棚:${actualStock}・${diffLabel}／担当:${selectedOperator}）`
      );
    },
    [items, selectedOperator, persistItems, showToast]
  );

  // 品目の新規登録・編集保存
  const handleSaveItem = useCallback(
    (saved: InventoryItem, originalCode?: string) => {
      if (originalCode) {
        const updated = items.map((i) =>
          i.code === originalCode ? saved : i
        );
        persistItems(updated);
        showToast(
          `${saved.code}（${saved.name}）を更新しました（担当:${selectedOperator}）`
        );
      } else {
        const updated = [saved, ...items];
        persistItems(updated);
        showToast(
          `新規部品 ${saved.code}（${saved.name}）を登録しました（担当:${selectedOperator}）`
        );
      }
      setIsFormOpen(false);
      setEditingItem(null);
    },
    [items, persistItems, selectedOperator, showToast]
  );

  // 品目の削除
  const handleDeleteItem = useCallback(
    (target: InventoryItem) => {
      const confirmed = window.confirm(
        `部品「${target.code}：${target.name}（${target.shelf}）」を削除しますか？\nこの操作は取り消せません。`
      );
      if (!confirmed) return;
      const updated = items.filter((i) => i.code !== target.code);
      persistItems(updated);
      showToast(`${target.code} を削除しました`);
    },
    [items, persistItems, showToast]
  );

  // 1. スプレッドシート／Excel用CSV出力（BOM付きUTF-8）
  const handleExportCsv = useCallback(() => {
    if (items.length === 0) {
      showToast('出力対象の品目がありません', 'warning');
      return;
    }
    downloadInventoryCsv(items);
    showToast(
      `スプレッドシート／Excel用CSV（全${items.length}品目・BOM付きUTF-8）を出力しました`
    );
  }, [items, showToast]);

  // 2. CSV取込（ファイル選択ハンドラ）
  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      try {
        const buffer = await file.arrayBuffer();
        const csvText = decodeCsvArrayBuffer(buffer);
        const result = parseInventoryCsv(csvText, selectedOperator);

        if (result.error) {
          showToast(result.error, 'warning');
          return;
        }

        setCsvImportState({
          isOpen: true,
          fileName: file.name,
          parsedItems: result.items,
        });
      } catch {
        showToast('CSVファイルの読み込みに失敗しました', 'warning');
      }
    },
    [selectedOperator, showToast]
  );

  // CSV取込の確定反映
  const handleConfirmCsvImport = useCallback(
    (mode: CsvImportMode) => {
      const { nextItems, updatedCount, addedCount } = applyImportedCsvItems(
        items,
        csvImportState.parsedItems,
        mode,
        selectedOperator
      );
      persistItems(nextItems);
      setCsvImportState({ isOpen: false, fileName: '', parsedItems: [] });
      showToast(
        `CSV取込完了：更新${updatedCount}件・新規追加${addedCount}件を反映しました（担当:${selectedOperator}）`
      );
    },
    [items, csvImportState.parsedItems, selectedOperator, persistItems, showToast]
  );

  // 3. 社内AI発注・分析コピー（Copilot / Workspace対応）
  const handleCopyAiPrompt = useCallback(async () => {
    const ok = await copyTextToClipboard(aiPromptText);
    if (ok) {
      showToast(
        '社内AI発注・分析プロンプトと現在庫データをコピーしました（Copilot / Workspaceに貼付可能）'
      );
    } else {
      setIsAiModalOpen(true);
      showToast('プレビュー画面からコピーしてください', 'warning');
    }
  }, [aiPromptText, showToast]);

  // KPIカードタップ連動
  const handleKpiClickAll = useCallback(() => {
    setActiveTab('ALL');
    setSortByValuation(false);
  }, []);

  const handleKpiClickAlert = useCallback(() => {
    setSortByValuation(false);
    setActiveTab((prev) => (prev === 'ALERT' ? 'ALL' : 'ALERT'));
  }, []);

  const handleKpiClickValuation = useCallback(() => {
    setSortByValuation((prev) => {
      const next = !prev;
      if (next && activeTab !== 'ALL') {
        setActiveTab('ALL');
      }
      return next;
    });
  }, [activeTab]);

  // サンプルデータ5件に戻す
  const handleResetSample = useCallback(() => {
    const confirmed = window.confirm(
      '現在の在庫データを初回サンプルデータ5件に戻しますか？\n登録・変更した内容は初期状態にリセットされます。'
    );
    if (!confirmed) return;
    const defaults = resetToSampleItems();
    setItems(defaults);
    setActiveTab('ALL');
    setSearchQuery('');
    setSortByValuation(false);
    showToast('初回サンプルデータ5件に戻しました');
  }, [showToast]);

  return (
    <div className="min-h-screen bg-[#eef3ef] text-slate-900 pb-24 sm:pb-12">
      {/* ヘッダー（フォレストグリーン #166534 基調） */}
      <header className="sticky top-0 z-30 bg-[#166534] text-white shadow-md border-b border-[#14532d]">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
              <Boxes className="w-6 h-6 text-emerald-100 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight leading-none">
                  ZAIKO-navi
                </h1>
                <span className="text-xs sm:text-sm font-extrabold text-emerald-100">
                  製造2課 取り間違い防止＆在庫ナビ
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 text-emerald-50">
                  <HardDrive className="w-3 h-3" />
                  端末内保存・維持費0円
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-emerald-200 truncate mt-1 font-medium">
                取り間違い防止・棚卸し効率化・課内共有
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setIsFormOpen(true);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 bg-white text-[#166534] hover:bg-emerald-50 font-extrabold text-sm px-4 py-2.5 rounded-xl shadow-sm active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.8]" />
            新規部品登録
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3.5 sm:px-5 pt-4 space-y-4">
        {/* 操作担当者バー（ワンタップ切替） */}
        <OperatorBar
          selectedOperator={selectedOperator}
          onSelectOperator={(op) => {
            setSelectedOperator(op);
            showToast(`操作担当者を「${op}」に切り替えました`);
          }}
        />

        {/* KPIサマリー（3枚・タップで絞り込み連動） */}
        <KpiSummary
          summary={kpiSummary}
          activeTab={activeTab}
          sortByValuation={sortByValuation}
          onClickAllItems={handleKpiClickAll}
          onClickAlertItems={handleKpiClickAlert}
          onClickValuation={handleKpiClickValuation}
        />

        {/* 出力・スプレッドシート連携・社内AI発注分析バー */}
        <section
          aria-label="データ連携・AI分析"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          {/* 1. スプレッドシート／Excel用CSV出力（BOM付きUTF-8） */}
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-200 hover:border-[#166534] hover:bg-emerald-50/50 text-slate-800 font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <Download className="w-4 h-4 text-[#166534] shrink-0 stroke-[2.4]" />
            <span>スプレッドシート／Excel用CSV出力</span>
          </button>

          {/* 2. CSV取込（一括更新） */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-200 hover:border-[#166534] hover:bg-emerald-50/50 text-slate-800 font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Upload className="w-4 h-4 text-[#166534] shrink-0 stroke-[2.4]" />
              <span>CSV取込（一括更新）</span>
            </button>
          </div>

          {/* 3. 社内AI発注・分析コピー（Copilot / Workspace対応） */}
          <div className="flex items-stretch gap-1.5">
            <button
              type="button"
              onClick={handleCopyAiPrompt}
              className="flex-1 min-h-[48px] px-3 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <Sparkles className="w-4 h-4 text-emerald-200 shrink-0" />
              <span>社内AI発注・分析コピー</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              aria-label="社内AI発注・分析プロンプトをプレビュー"
              title="プロンプト内容を確認"
              className="min-h-[48px] w-12 rounded-xl bg-white border-2 border-slate-200 hover:border-[#166534] hover:bg-emerald-50 text-slate-700 flex items-center justify-center shadow-sm active:scale-95 transition-all shrink-0"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* 検索＆ワンタップ絞り込みタブ */}
        <section
          aria-label="検索と棚番絞り込み"
          className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3.5 space-y-3"
        >
          {/* リアルタイム検索バー */}
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="部品コード・品名・棚番・識別特徴（青シール等）で検索..."
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-11 pr-10 py-3 text-sm sm:text-base font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="検索文字をクリア"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* ワンタップ絞り込みタブ：すべて / 要発注・欠品のみ / A-1棚 / B-2棚 / C-1棚 / D-3棚 */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 -mx-0.5 px-0.5"
            role="tablist"
            aria-label="保管棚・ステータス絞り込み"
          >
            {/* すべて */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ALL'}
              onClick={() => setActiveTab('ALL')}
              className={`shrink-0 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-all active:scale-95 ${
                activeTab === 'ALL'
                  ? 'bg-[#166534] text-white border-[#166534] shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#166534]/40'
              }`}
            >
              <span>すべて</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                  activeTab === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {tabCounts.ALL ?? 0}
              </span>
            </button>

            {/* 要発注・欠品のみ */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ALERT'}
              onClick={() => setActiveTab('ALERT')}
              className={`shrink-0 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-all active:scale-95 ${
                activeTab === 'ALERT'
                  ? 'bg-red-600 text-white border-red-600 shadow-sm'
                  : (tabCounts.ALERT ?? 0) > 0
                  ? 'bg-red-50 text-red-800 border-red-300 hover:border-red-500'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-red-300'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>要発注・欠品のみ</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                  activeTab === 'ALERT'
                    ? 'bg-white/25 text-white'
                    : (tabCounts.ALERT ?? 0) > 0
                    ? 'bg-red-200/80 text-red-900'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {tabCounts.ALERT ?? 0}
              </span>
            </button>

            {/* 棚別タブ（A-1棚 / B-2棚 / C-1棚 / D-3棚 ...） */}
            {shelfTabs.map((shelfKey) => {
              const active = activeTab === shelfKey;
              return (
                <button
                  key={shelfKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(shelfKey)}
                  className={`shrink-0 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-all active:scale-95 ${
                    active
                      ? 'bg-[#166534] text-white border-[#166534] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#166534]/40'
                  }`}
                >
                  <span>{shelfKey}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {tabCounts[shelfKey] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 取り間違い防止 部品カード一覧 */}
        <section aria-label="部品在庫カード一覧" className="space-y-3">
          {!isLoaded ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-bold text-slate-500">
              在庫データを読み込み中...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center space-y-3">
              <p className="text-base font-extrabold text-slate-700">
                条件に一致する部品・資材がありません
              </p>
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                {(activeTab !== 'ALL' || searchQuery || sortByValuation) && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('ALL');
                      setSearchQuery('');
                      setSortByValuation(false);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-slate-300 text-xs sm:text-sm font-extrabold text-slate-700 hover:bg-slate-50"
                  >
                    絞り込み・検索を解除
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setIsFormOpen(true);
                  }}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#166534] text-white text-xs sm:text-sm font-extrabold hover:bg-[#14532d]"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  新規部品を登録する
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredItems.map((item) => (
                <InventoryCard
                  key={item.code}
                  item={item}
                  onQuickOutbound={handleQuickOutbound}
                  onOpenInbound={(target) =>
                    setStockModalState({
                      isOpen: true,
                      actionType: 'inbound',
                      item: target,
                    })
                  }
                  onOpenStocktake={(target) =>
                    setStockModalState({
                      isOpen: true,
                      actionType: 'stocktake',
                      item: target,
                    })
                  }
                  onEdit={(target) => {
                    setEditingItem(target);
                    setIsFormOpen(true);
                  }}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          )}
        </section>

        {/* フッター（端末内完結の明示 ＆ サンプルデータに戻すボタン） */}
        <footer className="pt-5 pb-3 border-t border-slate-300/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 text-center sm:text-left">
            <HardDrive className="w-4 h-4 text-[#166534] shrink-0" />
            <span>
              データはこの端末のブラウザ（localStorage：
              <code className="font-mono font-bold text-slate-700 mx-0.5">
                {STORAGE_KEY}
              </code>
              ）のみに保存されます。ログイン不要・維持費0円・外部送信なし。
            </span>
          </div>

          <button
            type="button"
            onClick={handleResetSample}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-slate-600 hover:text-[#166534] font-extrabold px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:border-[#166534]/50 hover:bg-emerald-50/50 transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            サンプルデータに戻す
          </button>
        </footer>
      </main>

      {/* スマホ・タブレット縦持ち用 固定フローティング新規登録ボタン */}
      <button
        type="button"
        onClick={() => {
          setEditingItem(null);
          setIsFormOpen(true);
        }}
        aria-label="新規部品を登録"
        className="sm:hidden fixed right-4 bottom-5 z-30 bg-[#166534] hover:bg-[#14532d] text-white font-extrabold text-sm px-4 py-3.5 rounded-full shadow-lg shadow-emerald-950/30 flex items-center gap-1.5 active:scale-95 transition-all"
      >
        <Plus className="w-5 h-5 stroke-[2.8]" />
        <span>新規部品</span>
      </button>

      {/* トースト通知 */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 bottom-20 sm:bottom-6 z-50 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 max-w-[92vw] ${
            toast.tone === 'warning' ? 'bg-red-800' : 'bg-slate-900'
          }`}
        >
          {toast.tone === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span className="leading-snug">{toast.message}</span>
        </div>
      )}

      {/* + 入庫（数量指定） ＆ 棚卸し確定モーダル */}
      <StockActionModal
        isOpen={stockModalState.isOpen}
        actionType={stockModalState.actionType}
        item={stockModalState.item}
        operator={selectedOperator}
        onClose={() =>
          setStockModalState((prev) => ({ ...prev, isOpen: false, item: null }))
        }
        onConfirmInbound={handleConfirmInbound}
        onConfirmStocktake={handleConfirmStocktake}
      />

      {/* 新規部品登録・編集モーダル */}
      <ItemFormModal
        isOpen={isFormOpen}
        editingItem={editingItem}
        allItems={items}
        operator={selectedOperator}
        onClose={() => {
          setIsFormOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
      />

      {/* CSV取込確認モーダル */}
      <CsvImportModal
        isOpen={csvImportState.isOpen}
        fileName={csvImportState.fileName}
        importedItems={csvImportState.parsedItems}
        currentItems={items}
        onClose={() =>
          setCsvImportState({ isOpen: false, fileName: '', parsedItems: [] })
        }
        onConfirmImport={handleConfirmCsvImport}
      />

      {/* 社内AI発注・分析プロンプト確認モーダル */}
      <AiReportModal
        isOpen={isAiModalOpen}
        reportText={aiPromptText}
        onClose={() => setIsAiModalOpen(false)}
        onCopied={() =>
          showToast(
            '社内AI発注・分析プロンプトと現在庫データをコピーしました（Copilot / Workspaceに貼付可能）'
          )
        }
      />
    </div>
  );
}
