import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  BookOpen,
  Building2,
  Download,
  FileSpreadsheet,
  Info,
  Link2,
  MapPin,
  Printer,
} from 'lucide-react';
import sbmRatesJson from '../data/sbm-rates.json';
import { AuditTable } from '../components/AuditTable';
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
import { SbmReferencePanel } from '../components/SbmReferencePanel';
import { exportCounterProposalCsv } from '../lib/core/csv-codec';
import { verifyChain } from '../lib/core/hash-chain';
import { calculateFairnessScore } from '../lib/core/integrity-score';
import { auditRabItems } from '../lib/core/sbm-checker';
import type {
  AuditedRabItem,
  ChainVerificationResult,
  RabCategory,
  SbmRate,
} from '../lib/core/types';
import type { ProjectState, UserRole } from '../lib/storage/demo-store';

const sbmRates = sbmRatesJson as SbmRate[];

type WorkspaceTab = 'rincian' | 'chain' | 'referensi';

const WORKSPACE_TABS: readonly WorkspaceTab[] = [
  'rincian',
  'chain',
  'referensi',
] as const;

interface AuditWorkspaceProps {
  projects: ProjectState[];
  activeProject: ProjectState;
  activeRole: UserRole;
  isBusy: boolean;
  onSelectProject: (projectId: string) => void;
  onSwitchToVerifikator: () => void;
  onApproveItem: (itemId: string, catatan: string) => Promise<void>;
  onAdjustItemToSbm: (
    itemId: string,
    sbmMax: number,
    catatan: string,
  ) => Promise<void>;
  onAdjustAllToSbm: (
    adjustments: ReadonlyArray<{ itemId: string; sbmMax: number }>,
  ) => Promise<void>;
  onRequestClarification: (itemId: string, catatan: string) => Promise<void>;
  onSimulateTamper: (itemId: string) => void;
  onRestoreIntegrity: () => void;
}

export function AuditWorkspace({
  projects,
  activeProject,
  activeRole,
  isBusy,
  onSelectProject,
  onSwitchToVerifikator,
  onApproveItem,
  onAdjustItemToSbm,
  onAdjustAllToSbm,
  onRequestClarification,
  onSimulateTamper,
  onRestoreIntegrity,
}: AuditWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('rincian');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [visibleItemIds, setVisibleItemIds] = useState<string[] | null>(null);
  const [activeCategory, setActiveCategory] = useState<RabCategory | null>(null);
  const tabRefs = useRef<Record<WorkspaceTab, HTMLButtonElement | null>>({
    rincian: null,
    chain: null,
    referensi: null,
  });

  const handleTabListKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const currentIdx = WORKSPACE_TABS.indexOf(activeTab);
      let nextIdx = -1;
      if (e.key === 'ArrowRight') {
        nextIdx = (currentIdx + 1) % WORKSPACE_TABS.length;
      } else if (e.key === 'ArrowLeft') {
        nextIdx =
          (currentIdx - 1 + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = WORKSPACE_TABS.length - 1;
      } else {
        return;
      }
      e.preventDefault();
      const nextTab = WORKSPACE_TABS[nextIdx]!;
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    },
    [activeTab],
  );

  const handleVisibleItemsChange = useCallback((nextIds: string[]) => {
    setVisibleItemIds((prev) => {
      if (
        prev &&
        prev.length === nextIds.length &&
        prev.every((id, idx) => id === nextIds[idx])
      ) {
        return prev;
      }
      return nextIds;
    });
  }, []);
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setChartReady(true), 150);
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

  const drawerItems = useMemo(() => {
    if (!visibleItemIds) return summary.items;
    const byId = new Map(summary.items.map((item) => [item.id, item]));
    return visibleItemIds
      .map((id) => byId.get(id))
      .filter((item): item is AuditedRabItem => item !== undefined);
  }, [summary.items, visibleItemIds]);

  const selectedItemIndex = useMemo(
    () => drawerItems.findIndex((i) => i.id === selectedItemId),
    [drawerItems, selectedItemId],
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

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6 print:hidden">
        {/* Prominent red tamper alert banner at the top of /audit */}
        <TamperAlertBanner
          verification={chainVerification}
          onRestore={onRestoreIntegrity}
          onInspectChain={
            activeTab !== 'chain' ? () => setActiveTab('chain') : undefined
          }
        />

        {/* Project selector & header */}
        <section className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-(--accent)">
                <span className="inline-flex items-center gap-1 rounded-md bg-(--bg-subtle) px-2.5 py-1">
                  {activeProject.project.sumberDana} · TA{' '}
                  <span className="font-mono-num">
                    {activeProject.project.tahunAnggaran}
                  </span>
                </span>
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

              <p className="inline-flex items-center gap-1.5 text-xs text-(--ink-secondary)">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{activeProject.project.instansi}</span>
              </p>
            </div>

            <div className="w-full lg:w-80 shrink-0 space-y-2.5">
              <div>
                <label
                  htmlFor="project-switcher"
                  className="block text-xs font-bold uppercase tracking-wide text-(--ink-secondary) mb-1.5"
                >
                  Pilih Proyek RAB
                </label>
                <select
                  id="project-switcher"
                  name="project-switcher"
                  value={activeProject.project.id}
                  onChange={(e) => {
                    setSelectedItemId(null);
                    setVisibleItemIds(null);
                    setActiveCategory(null);
                    onSelectProject(e.target.value);
                  }}
                  className="w-full min-h-11 rounded-lg border border-(--border-subtle) bg-(--bg-ground) px-3 py-2 text-base sm:text-sm font-semibold text-(--ink-primary) focus:outline-2 focus:outline-(--accent)"
                >
                  {projects.map((entry) => (
                    <option key={entry.project.id} value={entry.project.id}>
                      {entry.project.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCounterProposal}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Counter-Proposal CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) transition-colors"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cetak Berita Acara</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-(--bg-subtle) px-3.5 py-2.5 text-xs text-(--ink-secondary)">
            <Info className="h-4 w-4 shrink-0 text-(--accent) mt-0.5" aria-hidden="true" />
            <span>
              <strong>Batas Bukti Transparan:</strong> Struktur plafon merujuk pada
              PMK SBM Kemenkeu &amp; SHSD Kota Semarang/Jawa Tengah; data proyek ini
              adalah dataset simulasi sintetis tanpa data pribadi (PII) nyata.
            </span>
          </div>
        </section>

        <KpiStrip
          summary={summary}
          fairness={fairness}
          hashChainValid={chainVerification.valid}
        />

        {/* Workspace tabs: Rincian RAB | Jejak SHA-256 | Referensi SBM */}
        <div
          role="tablist"
          aria-label="Tampilan ruang kerja audit"
          onKeyDown={handleTabListKeyDown}
          className="flex items-center gap-1 sm:gap-2 border-b border-(--border-subtle) overflow-x-auto"
        >
          <button
            ref={(el) => {
              tabRefs.current.rincian = el;
            }}
            type="button"
            role="tab"
            id="tab-rincian"
            aria-selected={activeTab === 'rincian'}
            aria-controls="panel-rincian"
            tabIndex={activeTab === 'rincian' ? 0 : -1}
            onClick={() => setActiveTab('rincian')}
            className={`inline-flex items-center gap-2 shrink-0 whitespace-nowrap min-h-11 px-3 sm:px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === 'rincian'
                ? 'border-(--accent) text-(--accent)'
                : 'border-transparent text-(--ink-secondary) hover:text-(--ink-primary)'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Rincian RAB</span>
            <span className="font-mono-num text-xs rounded-full bg-(--bg-subtle) px-2 py-0.5 text-(--ink-secondary)">
              {summary.items.length}
            </span>
          </button>

          <button
            ref={(el) => {
              tabRefs.current.chain = el;
            }}
            type="button"
            role="tab"
            id="tab-chain"
            aria-selected={activeTab === 'chain'}
            aria-controls="panel-chain"
            tabIndex={activeTab === 'chain' ? 0 : -1}
            onClick={() => setActiveTab('chain')}
            className={`inline-flex items-center gap-2 shrink-0 whitespace-nowrap min-h-11 px-3 sm:px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === 'chain'
                ? 'border-(--accent) text-(--accent)'
                : 'border-transparent text-(--ink-secondary) hover:text-(--ink-primary)'
            }`}
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            <span>Jejak SHA-256</span>
            <span
              className="font-mono-num text-xs rounded-full px-2 py-0.5"
              style={
                chainVerification.valid
                  ? {
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--ink-secondary)',
                    }
                  : {
                      backgroundColor: 'var(--badge-markup-bg)',
                      color: 'var(--badge-markup-fg)',
                    }
              }
            >
              {chainVerification.valid
                ? `${activeProject.chain.length} blok`
                : 'TAMPER'}
            </span>
          </button>

          <button
            ref={(el) => {
              tabRefs.current.referensi = el;
            }}
            type="button"
            role="tab"
            id="tab-referensi"
            aria-selected={activeTab === 'referensi'}
            aria-controls="panel-referensi"
            tabIndex={activeTab === 'referensi' ? 0 : -1}
            onClick={() => setActiveTab('referensi')}
            className={`inline-flex items-center gap-2 shrink-0 whitespace-nowrap min-h-11 px-3 sm:px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === 'referensi'
                ? 'border-(--accent) text-(--accent)'
                : 'border-transparent text-(--ink-secondary) hover:text-(--ink-primary)'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Referensi SBM</span>
            <span className="font-mono-num text-xs rounded-full bg-(--bg-subtle) px-2 py-0.5 text-(--ink-secondary)">
              {sbmRates.length}
            </span>
          </button>
        </div>

        {activeTab === 'rincian' ? (
          <div
            id="panel-rincian"
            role="tabpanel"
            aria-labelledby="tab-rincian"
            className="space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                {chartReady ? (
                  <Suspense
                    fallback={
                      <div
                        className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 h-80 animate-pulse"
                        aria-busy="true"
                        aria-label="Memuat grafik perbandingan anggaran"
                      />
                    }
                  >
                    <BudgetComparisonChart
                      byCategory={summary.byCategory}
                      activeCategory={activeCategory}
                      onSelectCategory={setActiveCategory}
                    />
                  </Suspense>
                ) : (
                  <div
                    className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 h-80 animate-pulse"
                    aria-busy="true"
                    aria-label="Memuat grafik perbandingan anggaran"
                  />
                )}
              </div>

              <section
                aria-labelledby="fairness-factors-heading"
                className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <h2
                    id="fairness-factors-heading"
                    className="text-base font-bold text-(--ink-primary)"
                  >
                    Rincian Skor Kewajaran
                  </h2>
                  <p className="text-xs text-(--ink-secondary) mt-0.5">
                    Perhitungan deterministik terbuka tanpa kotak hitam AI.
                  </p>

                  <ul className="mt-4 space-y-2.5">
                    {fairness.factors.map((factor) => (
                      <li
                        key={factor.code}
                        className="flex items-start justify-between gap-3 text-xs border-b border-(--bg-subtle) pb-2 last:border-0 last:pb-0"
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

            <AuditTable
              key={activeProject.project.id}
              items={summary.items}
              activeRole={activeRole}
              activeCategory={activeCategory}
              isBusy={isBusy}
              onSelectItem={(item) => setSelectedItemId(item.id)}
              onVisibleItemsChange={handleVisibleItemsChange}
              onClearCategory={() => setActiveCategory(null)}
              onSwitchToVerifikator={onSwitchToVerifikator}
              onAdjustAllToSbm={onAdjustAllToSbm}
            />
          </div>
        ) : activeTab === 'chain' ? (
          <HashChainPanel
            chain={activeProject.chain}
            items={activeProject.project.items}
            verification={chainVerification}
            onSimulateTamper={onSimulateTamper}
            onRestoreIntegrity={onRestoreIntegrity}
          />
        ) : (
          <SbmReferencePanel rates={sbmRates} />
        )}

        <CitationDrawer
          item={selectedItem}
          activeRole={activeRole}
          isBusy={isBusy}
          itemIndex={selectedItemIndex}
          totalItems={drawerItems.length}
          unfilteredTotalItems={summary.items.length}
          onPrevItem={
            selectedItemIndex > 0
              ? () => setSelectedItemId(drawerItems[selectedItemIndex - 1]!.id)
              : undefined
          }
          onNextItem={
            selectedItemIndex >= 0 && selectedItemIndex < drawerItems.length - 1
              ? () => setSelectedItemId(drawerItems[selectedItemIndex + 1]!.id)
              : undefined
          }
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
