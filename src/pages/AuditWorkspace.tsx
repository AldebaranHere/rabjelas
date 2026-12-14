import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Link2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import sbmRatesJson from '../data/sbm-rates.json';
import { AuditTable } from '../components/AuditTable';
import { BudgetComparisonChart } from '../components/BudgetComparisonChart';
import { CitationDrawer } from '../components/CitationDrawer';
import { KpiStrip } from '../components/KpiStrip';
import { verifyChain } from '../lib/core/hash-chain';
import { calculateFairnessScore } from '../lib/core/integrity-score';
import { auditRabItems } from '../lib/core/sbm-checker';
import type {
  AuditedRabItem,
  ChainVerificationResult,
  SbmRate,
} from '../lib/core/types';
import {
  formatTimestampId,
  truncateHash,
} from '../lib/format';
import type { ProjectState, UserRole } from '../lib/storage/demo-store';

const sbmRates = sbmRatesJson as SbmRate[];

type WorkspaceTab = 'rincian' | 'chain';

interface AuditWorkspaceProps {
  projects: ProjectState[];
  activeProject: ProjectState;
  activeRole: UserRole;
  isBusy: boolean;
  statusMessage: string | null;
  onSelectProject: (projectId: string) => void;
  onSwitchToVerifikator: () => void;
  onApproveItem: (itemId: string, catatan: string) => Promise<void>;
  onAdjustItemToSbm: (
    itemId: string,
    sbmMax: number,
    catatan: string,
  ) => Promise<void>;
  onRequestClarification: (itemId: string, catatan: string) => Promise<void>;
}

export function AuditWorkspace({
  projects,
  activeProject,
  activeRole,
  isBusy,
  statusMessage,
  onSelectProject,
  onSwitchToVerifikator,
  onApproveItem,
  onAdjustItemToSbm,
  onRequestClarification,
}: AuditWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('rincian');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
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

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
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

          <div className="w-full lg:w-72 shrink-0">
            <label
              htmlFor="project-switcher"
              className="block text-xs font-bold uppercase tracking-wide text-(--ink-secondary) mb-1.5"
            >
              Pilih Proyek RAB Demo
            </label>
            <select
              id="project-switcher"
              value={activeProject.project.id}
              onChange={(e) => {
                setSelectedItemId(null);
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

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--badge-wajar-bg)',
            color: 'var(--badge-wajar-fg)',
            borderColor: 'var(--badge-wajar-fg)',
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      <KpiStrip
        summary={summary}
        fairness={fairness}
        hashChainValid={chainVerification.valid}
      />

      {/* Workspace tabs: Rincian RAB | Jejak SHA-256 */}
      <div
        role="tablist"
        aria-label="Tampilan ruang kerja audit"
        className="flex items-center gap-2 border-b border-(--border-subtle)"
      >
        <button
          type="button"
          role="tab"
          id="tab-rincian"
          aria-selected={activeTab === 'rincian'}
          aria-controls="panel-rincian"
          onClick={() => setActiveTab('rincian')}
          className={`inline-flex items-center gap-2 min-h-11 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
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
          type="button"
          role="tab"
          id="tab-chain"
          aria-selected={activeTab === 'chain'}
          aria-controls="panel-chain"
          onClick={() => setActiveTab('chain')}
          className={`inline-flex items-center gap-2 min-h-11 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
            activeTab === 'chain'
              ? 'border-(--accent) text-(--accent)'
              : 'border-transparent text-(--ink-secondary) hover:text-(--ink-primary)'
          }`}
        >
          <Link2 className="h-4 w-4" aria-hidden="true" />
          <span>Jejak SHA-256</span>
          <span className="font-mono-num text-xs rounded-full bg-(--bg-subtle) px-2 py-0.5 text-(--ink-secondary)">
            {activeProject.chain.length} blok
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
              <BudgetComparisonChart byCategory={summary.byCategory} />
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
            items={summary.items}
            activeRole={activeRole}
            onSelectItem={(item) => setSelectedItemId(item.id)}
          />
        </div>
      ) : (
        <section
          id="panel-chain"
          role="tabpanel"
          aria-labelledby="tab-chain"
          className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-(--ink-primary)">
                Rantai Audit Kriptografi SHA-256
              </h2>
              <p className="text-xs text-(--ink-secondary) mt-0.5">
                Setiap tindakan Verifikator menyegel snapshot RAB ke dalam blok baru
                yang terikat dengan hash blok sebelumnya.
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: chainVerification.valid
                  ? 'var(--badge-wajar-bg)'
                  : 'var(--badge-markup-bg)',
                color: chainVerification.valid
                  ? 'var(--badge-wajar-fg)'
                  : 'var(--badge-markup-fg)',
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {chainVerification.valid
                  ? 'Rantai Terverifikasi Utuh'
                  : 'Integritas Terputus'}
              </span>
            </span>
          </div>

          <ol className="space-y-3">
            {activeProject.chain.map((block) => (
              <li
                key={block.hash}
                className="rounded-xl border border-(--border-subtle) bg-(--bg-ground) p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-(--accent) text-white">
                      Blok #{block.index}
                    </span>
                    <span className="text-xs font-bold text-(--ink-primary)">
                      {block.action}
                    </span>
                    <span className="text-xs text-(--ink-secondary)">
                      · {block.actorRole}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs text-(--ink-secondary)">
                    {formatTimestampId(block.timestamp)}
                  </span>
                </div>

                <p className="text-sm text-(--ink-primary)">{block.summary}</p>

                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-(--border-subtle) text-[11px] font-mono-num">
                  <div>
                    <dt className="text-(--ink-secondary)">Hash Blok</dt>
                    <dd className="text-(--ink-primary) font-semibold" title={block.hash}>
                      {truncateHash(block.hash, 10)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-(--ink-secondary)">Prev Hash</dt>
                    <dd className="text-(--ink-secondary)" title={block.prevHash}>
                      {truncateHash(block.prevHash, 10)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-(--ink-secondary)">Snapshot Digest</dt>
                    <dd
                      className="text-(--accent) font-semibold"
                      title={block.snapshotDigest}
                    >
                      {truncateHash(block.snapshotDigest, 10)}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        </section>
      )}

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
  );
}
