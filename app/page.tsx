'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Download,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Search,
  Scissors,
  HardDrive,
  RotateCcw,
  Eye,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  PROJECT_STATUSES,
  ProjectStatus,
  SewingProject,
} from '@/types/project';
import {
  calculateKpiSummary,
  formatMonthLabel,
  getCurrentMonthKey,
  loadProjectsFromStorage,
  resetToSampleProjects,
  saveProjectsToStorage,
  shiftMonthKey,
} from '@/lib/storage';
import {
  buildAiAnalysisPrompt,
  copyTextToClipboard,
  downloadProjectsCsv,
} from '@/lib/export';
import { KpiSummary } from '@/components/KpiSummary';
import { ProjectCard } from '@/components/ProjectCard';
import { ProjectFormModal } from '@/components/ProjectFormModal';
import { AiReportModal } from '@/components/AiReportModal';

type StatusFilter = 'ALL' | ProjectStatus;

export default function NuiFlowPage() {
  const [projects, setProjects] = useState<SewingProject[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<SewingProject | null>(
    null
  );
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // 初回マウント時にlocalStorage（nui_flow_projects_v1）から読み込み
  useEffect(() => {
    const loaded = loadProjectsFromStorage();
    setProjects(loaded);

    const currentMonth = getCurrentMonthKey();
    const hasCurrentMonth = loaded.some((p) =>
      p.orderDate.startsWith(currentMonth)
    );
    if (!hasCurrentMonth && loaded.length > 0) {
      const months = loaded
        .map((p) => p.orderDate.slice(0, 7))
        .filter((m) => /^\d{4}-\d{2}$/.test(m))
        .sort();
      if (months.length > 0) {
        setSelectedMonth(months[months.length - 1]);
      }
    }
    setIsLoaded(true);
  }, []);

  // 状態変更をlocalStorageへ永続化
  const persistProjects = useCallback((nextProjects: SewingProject[]) => {
    setProjects(nextProjects);
    saveProjectsToStorage(nextProjects);
  }, []);

  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  const isCurrentMonth = selectedMonth === currentMonthKey;

  // 選択中の月の案件一覧（受注日ベース、ALLなら全件）
  const monthProjects = useMemo(() => {
    if (selectedMonth === 'ALL') return projects;
    return projects.filter((p) => p.orderDate.startsWith(selectedMonth));
  }, [projects, selectedMonth]);

  // KPIサマリー（売上・粗利は選択月、未入金残高は全期間の「請求済」合計）
  const kpiSummary = useMemo(
    () => calculateKpiSummary(monthProjects, projects),
    [monthProjects, projects]
  );

  // 過去取引先リスト（ワンタップ選択用）
  const existingClients = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      const name = p.clientName.trim();
      if (name) set.add(name);
    }
    return Array.from(set);
  }, [projects]);

  // ステータス別件数（選択期間内）
  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: monthProjects.length,
      資材手配: 0,
      生産中: 0,
      請求済: 0,
      入金完了: 0,
    };
    for (const p of monthProjects) {
      counts[p.status] += 1;
    }
    return counts;
  }, [monthProjects]);

  // フィルタ＆検索適用後の表示一覧
  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthProjects
      .filter((p) => {
        if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.id.toLowerCase().includes(q) ||
          p.clientName.toLowerCase().includes(q) ||
          p.productName.toLowerCase().includes(q) ||
          p.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.orderDate !== b.orderDate) {
          return b.orderDate.localeCompare(a.orderDate);
        }
        return b.id.localeCompare(a.id);
      });
  }, [monthProjects, statusFilter, searchQuery]);

  // AI分析プロンプトテキスト
  const aiReportText = useMemo(
    () => buildAiAnalysisPrompt(monthProjects, projects, selectedMonth),
    [monthProjects, projects, selectedMonth]
  );

  // 1タップステータス変更
  const handleStatusChange = useCallback(
    (id: string, nextStatus: ProjectStatus) => {
      const updated = projects.map((p) =>
        p.id === id ? { ...p, status: nextStatus } : p
      );
      persistProjects(updated);
      showToast(`${id} を「${nextStatus}」に変更しました`);
    },
    [projects, persistProjects, showToast]
  );

  // 新規登録・編集保存
  const handleSaveProject = useCallback(
    (saved: SewingProject, originalId?: string) => {
      if (originalId) {
        const updated = projects.map((p) =>
          p.id === originalId ? saved : p
        );
        persistProjects(updated);
        showToast(`案件 ${saved.id} を更新しました`);
      } else {
        const updated = [saved, ...projects];
        persistProjects(updated);
        // 新規登録した案件の月を表示対象に合わせてすぐ確認できるようにする
        const savedMonth = saved.orderDate.slice(0, 7);
        if (
          selectedMonth !== 'ALL' &&
          /^\d{4}-\d{2}$/.test(savedMonth) &&
          savedMonth !== selectedMonth
        ) {
          setSelectedMonth(savedMonth);
        }
        showToast(`案件 ${saved.id} を登録しました`);
      }
      setIsFormOpen(false);
      setEditingProject(null);
    },
    [projects, persistProjects, selectedMonth, showToast]
  );

  // 案件削除
  const handleDeleteProject = useCallback(
    (target: SewingProject) => {
      const confirmed = window.confirm(
        `案件「${target.id}：${target.productName}（${target.clientName}）」を削除しますか？\nこの操作は取り消せません。`
      );
      if (!confirmed) return;
      const updated = projects.filter((p) => p.id !== target.id);
      persistProjects(updated);
      showToast(`案件 ${target.id} を削除しました`);
    },
    [projects, persistProjects, showToast]
  );

  // CSV出力
  const handleDownloadCsv = useCallback(() => {
    if (monthProjects.length === 0) {
      showToast('出力対象の案件がありません');
      return;
    }
    downloadProjectsCsv(monthProjects, selectedMonth);
    showToast(
      `Excel対応CSV（${monthProjects.length}件）をダウンロードしました`
    );
  }, [monthProjects, selectedMonth, showToast]);

  // AI分析テキストワンタップコピー
  const handleCopyAiReport = useCallback(async () => {
    const ok = await copyTextToClipboard(aiReportText);
    if (ok) {
      showToast('AI分析用テキストをコピーしました（ChatGPT等に貼付可能）');
    } else {
      setIsAiModalOpen(true);
      showToast('プレビューから手動コピーしてください');
    }
  }, [aiReportText, showToast]);

  // 未入金カードタップで請求済（全期間）へワンタップ絞込
  const handleClickUnpaidKpi = useCallback(() => {
    if (statusFilter === '請求済' && selectedMonth === 'ALL') {
      setStatusFilter('ALL');
      setSelectedMonth(currentMonthKey);
    } else {
      setSelectedMonth('ALL');
      setStatusFilter('請求済');
    }
  }, [statusFilter, selectedMonth, currentMonthKey]);

  // サンプルデータへ戻す（確認付き）
  const handleResetSample = useCallback(() => {
    const confirmed = window.confirm(
      '現在のデータを初期サンプル4件にリセットしますか？\n登録・編集した内容は上書きされます。'
    );
    if (!confirmed) return;
    const defaults = resetToSampleProjects();
    setProjects(defaults);
    setSelectedMonth('2026-12');
    setStatusFilter('ALL');
    setSearchQuery('');
    showToast('初期サンプルデータ4件に戻しました');
  }, [showToast]);

  const openCreateModal = () => {
    setEditingProject(null);
    setIsFormOpen(true);
  };

  const openEditModal = (project: SewingProject) => {
    setEditingProject(project);
    setIsFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 sm:pb-12">
      {/* ヘッダー */}
      <header className="sticky top-0 z-30 bg-[#1e3a8a] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-none">
                  NUI-FLOW
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-blue-100">
                  <HardDrive className="w-3 h-3" />
                  端末内保存・維持費0円
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-blue-200 truncate mt-0.5">
                縫製案件 粗利＆入出金管理
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="hidden sm:inline-flex items-center gap-1.5 bg-white text-[#1e3a8a] hover:bg-blue-50 font-bold text-sm px-4 py-2 rounded-xl shadow-sm active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            新規案件登録
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3.5 sm:px-4 pt-4 space-y-4">
        {/* 対象月セレクター */}
        <section className="bg-white rounded-xl border border-slate-200/90 shadow-sm px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSelectedMonth((prev) =>
                  prev === 'ALL'
                    ? shiftMonthKey(currentMonthKey, -1)
                    : shiftMonthKey(prev, -1)
                )
              }
              aria-label="前月へ"
              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 active:scale-95 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="px-2.5 text-center min-w-[120px]">
              <div className="text-sm sm:text-base font-bold text-slate-900">
                {formatMonthLabel(selectedMonth)}
              </div>
              {isCurrentMonth && (
                <div className="text-[10px] font-bold text-[#1e3a8a]">
                  今月（受注日ベース）
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setSelectedMonth((prev) =>
                  prev === 'ALL'
                    ? shiftMonthKey(currentMonthKey, 1)
                    : shiftMonthKey(prev, 1)
                )
              }
              aria-label="翌月へ"
              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 active:scale-95 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={() => setSelectedMonth(currentMonthKey)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all"
              >
                今月へ
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setSelectedMonth((prev) =>
                  prev === 'ALL' ? currentMonthKey : 'ALL'
                )
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 ${
                selectedMonth === 'ALL'
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              全期間表示
            </button>
          </div>
        </section>

        {/* KPIサマリー */}
        <KpiSummary
          summary={kpiSummary}
          selectedMonth={selectedMonth}
          isCurrentMonth={isCurrentMonth}
          onClickUnpaid={handleClickUnpaidKpi}
          unpaidFilterActive={statusFilter === '請求済' && selectedMonth === 'ALL'}
        />

        {/* アクションバー（出力・新規登録） */}
        <section className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#1e3a8a]/40 hover:bg-blue-50/40 text-slate-800 font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <Download className="w-4 h-4 text-[#1e3a8a] shrink-0" />
            <span>Excel用CSV出力</span>
          </button>

          <div className="flex items-stretch gap-1.5">
            <button
              type="button"
              onClick={handleCopyAiReport}
              className="flex-1 min-h-[44px] px-3 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <Sparkles className="w-4 h-4 text-blue-200 shrink-0" />
              <span>AI分析コピー</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              aria-label="AI分析テキストをプレビュー"
              title="AI分析テキストの内容を確認"
              className="min-h-[44px] w-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center shadow-sm active:scale-95 transition-all shrink-0"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* 絞り込み＆検索 */}
        <section className="space-y-2.5">
          {/* ステータス絞り込みピル */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-0.5 px-0.5">
            {(['ALL', ...PROJECT_STATUSES] as StatusFilter[]).map((st) => {
              const active = statusFilter === st;
              const label = st === 'ALL' ? 'すべて' : st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                    active
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {statusCounts[st]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 検索バー */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="取引先・品番・品名・案件ID・メモで検索..."
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="検索をクリア"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* 案件一覧 */}
        <section aria-label="案件一覧" className="space-y-3">
          {!isLoaded ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              読み込み中...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-600">
                該当する縫製案件がありません
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {(statusFilter !== 'ALL' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    絞り込みを解除
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-[#172554]"
                >
                  <Plus className="w-4 h-4" />
                  新規案件を登録する
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onStatusChange={handleStatusChange}
                  onEdit={openEditModal}
                  onDelete={handleDeleteProject}
                />
              ))}
            </div>
          )}
        </section>

        {/* フッター（端末内完結の明記＆サンプルリセット） */}
        <footer className="pt-4 pb-2 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-slate-400" />
            <span>
              データはこの端末のブラウザ（localStorage）のみに保存されます。外部サーバーへの送信は行いません。
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetSample}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-[#1e3a8a] font-semibold px-2 py-1 rounded hover:bg-slate-200/60 transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            サンプルデータに戻す
          </button>
        </footer>
      </main>

      {/* スマホ用 固定フローティング新規登録ボタン */}
      <button
        type="button"
        onClick={openCreateModal}
        aria-label="新規案件を登録"
        className="sm:hidden fixed right-4 bottom-5 z-30 bg-[#1e3a8a] hover:bg-[#172554] text-white font-bold text-sm px-4 py-3.5 rounded-full shadow-lg shadow-blue-950/30 flex items-center gap-1.5 active:scale-95 transition-all"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
        <span>新規登録</span>
      </button>

      {/* トースト通知 */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-20 sm:bottom-6 z-50 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 max-w-[92vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* 登録・編集モーダル */}
      <ProjectFormModal
        isOpen={isFormOpen}
        editingProject={editingProject}
        allProjects={projects}
        existingClients={existingClients}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
      />

      {/* AI分析テキスト確認モーダル */}
      <AiReportModal
        isOpen={isAiModalOpen}
        reportText={aiReportText}
        onClose={() => setIsAiModalOpen(false)}
        onCopied={() =>
          showToast('AI分析用テキストをコピーしました（ChatGPT等に貼付可能）')
        }
      />
    </div>
  );
}
