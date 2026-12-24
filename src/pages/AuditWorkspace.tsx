import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Download,
  MapPin,
  Printer,
} from 'lucide-react';
import sbmRatesJson from '../data/sbm-rates.json';
import { AuditTable, type FilterKey } from '../components/AuditTable';
import { CitationDrawer } from '../components/CitationDrawer';

const BudgetComparisonChart = lazy(() =>
  import('../components/BudgetComparisonChart').then((mod) => ({
    default: mod.BudgetComparisonChart,
  })),
);
import {
  HashChainPanel,
  TamperAlertBanner,
} from '../components/HashChainPanel';
import { KpiStrip } from '../components/KpiStrip';
import { PrintReport } from '../components/PrintReport';
import { exportCounterProposalCsv } from '../lib/core/csv-codec';
import { verifyChain } from '../lib/core/hash-chain';
import { calculateFairnessScore } from '../lib/core/integrity-score';
import { auditRabItems } from '../lib/core/sbm-checker';
import type {
  AuditedRabItem,
  ChainVerificationResult,
  SbmRate,
} from '../lib/core/types';
import type { ProjectState, UserRole } from '../lib/storage/demo-store';

const sbmRates = sbmRatesJson as SbmRate[];

interface AuditWorkspaceProps {
  projects: ProjectState[];
  activeProject: ProjectState;
  activeRole: UserRole;
  showGuides: boolean;
  isBusy: boolean;
  onSelectProject: (projectId: string) => void;
  onSwitchToVerifikator: () => void;
  onApproveItem: (itemId: string, catatan: string) => Promise<void>;
  onApproveAllWajar: (itemIds: string[]) => Promise<void>;
  onAdjustItemToSbm: (
    itemId: string,
    sbmMax: number,
    catatan: string,
  ) => Promise<void>;
  onRequestClarification: (itemId: string, catatan: string) => Promise<void>;
  onSimulateTamper: (itemId: string) => void;
  onRestoreIntegrity: () => void;
}

export function AuditWorkspace({
  projects,
  activeProject,
  activeRole,
  showGuides,
  isBusy,
  onSelectProject,
  onSwitchToVerifikator,
  onApproveItem,
  onApproveAllWajar,
  onAdjustItemToSbm,
  onRequestClarification,
  onSimulateTamper,
  onRestoreIntegrity,
}: AuditWorkspaceProps) {
  const [tableFilter, setTableFilter] = useState<FilterKey>('ALL');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setChartReady(true), 120);
    return () => window.clearTimeout(timer);
  }, []);

  const [chainVerification, setChainVerification] =
    useState<ChainVerificationResult>({
      valid: true,
      brokenAtIndex: null,
      reason: null,
      expectedHash: null,
      actualHash: null,
      tamperedItemDiffs: [],
    });

  useEffect(() => {
    let cancelled = false;
    verifyChain(
      activeProject.chain,
      activeProject.project.items,
      activeProject.baselineItems,
    ).then((result) => {
      if (!cancelled) {
        setChainVerification(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeProject]);

  const summary = useMemo(
    () => auditRabItems(activeProject.project.items, sbmRates),
    [activeProject.project.items],
  );

  const fairness = useMemo(
    () =>
      calculateFairnessScore(summary, {
        hashChainValid: chainVerification.valid,
      }),
    [summary, chainVerification.valid],
  );

  const selectedItem: AuditedRabItem | null = useMemo(
    () => summary.items.find((i) => i.id === selectedItemId) ?? null,
    [summary.items, selectedItemId],
  );

  const pendingWajarIds = useMemo(
    () =>
      summary.items
        .filter(
          (item) =>
            item.flag === 'WAJAR' && item.statusVerifikasi !== 'DISETUJUI',
        )
        .map((item) => item.id),
    [summary.items],
  );

  const handleDownloadCounterProposal = () => {
    const csv = exportCounterProposalCsv(summary);
    const slug = activeProject.project.id.replace(/[^a-z0-9-]+/gi, '-');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `counter-proposal-${slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleKpiFilter = (filter: FilterKey) => {
    setTableFilter(filter);
    scrollToSection('audit-table-section');
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-5 print:hidden">
        {/* Prominent red tamper alert banner at the top of /audit */}
        <TamperAlertBanner
          verification={chainVerification}
          onRestore={onRestoreIntegrity}
          onInspectChain={() => scrollToSection('hash-chain-section')}
        />

        {/* Project selector HStack + Header */}
        <section className="glass-panel rounded-2xl p-5 space-y-4">
          {/* HStack: Pilih Proyek RAB | dropdown | action buttons */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 pb-4 border-b border-(--border-subtle)">
            <label
              htmlFor="project-switcher"
              className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary) whitespace-nowrap shrink-0"
            >
              Pilih Proyek RAB:
            </label>
            <select
              id="project-switcher"
              name="project-switcher"
              value={activeProject.project.id}
              onChange={(e) => {
                setSelectedItemId(null);
                setTableFilter('ALL');
                onSelectProject(e.target.value);
              }}
              className="flex-1 min-w-0 min-h-11 rounded-xl border border-(--border-subtle) bg-(--bg-ground) px-3 py-2 text-sm font-semibold text-(--ink-primary) focus:outline-2 focus:outline-(--accent)"
            >
              {projects.map((entry) => (
                <option key={entry.project.id} value={entry.project.id}>
                  {entry.project.nama}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCounterProposal}
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) transition-colors"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Counter-Proposal CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) transition-colors"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cetak Berita Acara</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-(--accent)">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                {activeProject.project.sumberDana} · TA{' '}
                <span className="font-mono-num">
                  {activeProject.project.tahunAnggaran}
                </span>
              </span>
              <span className="text-(--border-strong)" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1 text-(--ink-secondary)">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {activeProject.project.lokasi}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-(--ink-primary)">
              {activeProject.project.nama}
            </h1>

            <p className="text-sm text-(--ink-secondary) max-w-3xl">
              {activeProject.project.deskripsi}
            </p>
          </div>
        </section>

        <KpiStrip
          summary={summary}
          fairness={fairness}
          hashChainValid={chainVerification.valid}
          onSelectFilter={handleKpiFilter}
          onInspectChain={() => scrollToSection('hash-chain-section')}
        />

        {/* Always-visible Rincian RAB + Jejak SHA-256 (quick scroll from KPIs) */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              {chartReady ? (
                <Suspense
                  fallback={
                    <div
                      className="glass-panel rounded-2xl p-5 h-80 animate-pulse"
                      aria-busy="true"
                      aria-label="Memuat grafik perbandingan anggaran"
                    />
                  }
                >
                  <BudgetComparisonChart byCategory={summary.byCategory} />
                </Suspense>
              ) : (
                <div
                  className="glass-panel rounded-2xl p-5 h-80 animate-pulse"
                  aria-busy="true"
                  aria-label="Memuat grafik perbandingan anggaran"
                />
              )}
            </div>

            <section
              aria-labelledby="fairness-factors-heading"
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <h2
                  id="fairness-factors-heading"
                  className="text-base font-bold text-(--ink-primary)"
                >
                  Rincian Skor Kewajaran
                </h2>
                {showGuides && (
                  <p className="text-xs text-(--ink-secondary) mt-0.5">
                    Perhitungan deterministik terbuka tanpa kotak hitam AI.
                  </p>
                )}

                <ul className="mt-4 space-y-2.5">
                  {fairness.factors.map((factor) => (
                    <li
                      key={factor.code}
                      className="flex items-start justify-between gap-3 text-xs border-b border-(--border-subtle) pb-2 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="font-semibold text-(--ink-primary)">
                          {factor.label}
                        </p>
                        <p className="text-(--ink-secondary) mt-0.5">
                          {factor.detail}
                        </p>
                      </div>
                      <span
                        className="font-mono-num font-bold shrink-0"
                        style={{
                          color:
                            factor.delta < 0
                              ? 'var(--badge-markup-fg)'
                              : 'var(--accent)',
                        }}
                      >
                        {factor.delta > 0 ? `+${factor.delta}` : factor.delta}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-(--border-subtle) flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary)">
                  Skor Akhir
                </span>
                <span className="font-mono-num text-lg font-extrabold text-(--ink-primary)">
                  {fairness.skorKewajaran} / 100
                </span>
              </div>
            </section>
          </div>

          <div id="audit-table-section" className="scroll-mt-20">
            <AuditTable
              items={summary.items}
              activeRole={activeRole}
              showGuides={showGuides}
              isBusy={isBusy}
              activeFilter={tableFilter}
              onFilterChange={setTableFilter}
              onSelectItem={(item) => setSelectedItemId(item.id)}
              pendingWajarCount={pendingWajarIds.length}
              onApproveAllWajar={() => onApproveAllWajar(pendingWajarIds)}
              onQuickApprove={(item) => {
                void onApproveItem(item.id, item.catatanVerifikator ?? '');
              }}
              onQuickAdjustToSbm={(item) => {
                if (item.sbmMax !== null) {
                  void onAdjustItemToSbm(
                    item.id,
                    item.sbmMax,
                    item.catatanVerifikator ?? '',
                  );
                }
              }}
            />
          </div>

          <div id="hash-chain-section" className="scroll-mt-20">
            <HashChainPanel
              chain={activeProject.chain}
              items={activeProject.project.items}
              verification={chainVerification}
              onSimulateTamper={onSimulateTamper}
              onRestoreIntegrity={onRestoreIntegrity}
            />
          </div>
        </div>

        <CitationDrawer
          item={selectedItem}
          activeRole={activeRole}
          isBusy={isBusy}
          onClose={() => setSelectedItemId(null)}
          onSwitchToVerifikator={onSwitchToVerifikator}
          onApprove={onApproveItem}
          onAdjustToSbm={onAdjustItemToSbm}
          onRequestClarification={onRequestClarification}
        />
      </div>

      {/* Printable Berita Acara Verifikasi RAB (@media print only) */}
      <PrintReport
        project={activeProject.project}
        summary={summary}
        fairness={fairness}
        chain={activeProject.chain}
        verification={chainVerification}
      />
    </>
  );
}
