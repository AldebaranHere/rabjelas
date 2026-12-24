import {
  AlertOctagon,
  Banknote,
  Scale,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import type {
  AuditFlag,
  AuditSummary,
  FairnessScoreResult,
} from '../lib/core/types';
import { formatCompactRupiah, formatRupiah } from '../lib/format';

interface KpiStripProps {
  summary: AuditSummary;
  fairness: FairnessScoreResult;
  hashChainValid: boolean;
  onSelectFilter?: (filter: 'ALL' | AuditFlag | 'DUPLIKAT') => void;
  onInspectChain?: () => void;
}

export function KpiStrip({
  summary,
  fairness,
  hashChainValid,
  onSelectFilter,
  onInspectChain,
}: KpiStripProps) {
  const flaggedCount =
    summary.counts.INDIKASI_MARKUP + summary.counts.PERLU_KLARIFIKASI;

  const scoreTone =
    fairness.skorKewajaran >= 80
      ? {
          fg: 'var(--badge-wajar-fg)',
          bg: 'var(--badge-wajar-bg)',
          bar: 'var(--accent)',
          cardClass: 'kpi-emerald',
          label: 'Sangat Wajar',
        }
      : fairness.skorKewajaran >= 60
        ? {
            fg: 'var(--badge-klarifikasi-fg)',
            bg: 'var(--badge-klarifikasi-bg)',
            bar: 'var(--amber)',
            cardClass: 'kpi-amber',
            label: 'Perlu Perhatian',
          }
        : {
            fg: 'var(--badge-markup-fg)',
            bg: 'var(--badge-markup-bg)',
            bar: 'var(--rose)',
            cardClass: 'kpi-rose',
            label: 'Risiko Tinggi',
          };

  const handleSavingsClick = () => {
    if (!onSelectFilter) return;
    if (summary.counts.INDIKASI_MARKUP > 0) {
      onSelectFilter('INDIKASI_MARKUP');
    } else if (summary.counts.PERLU_KLARIFIKASI > 0) {
      onSelectFilter('PERLU_KLARIFIKASI');
    } else {
      onSelectFilter('ALL');
    }
  };

  return (
    <section
      aria-label="Ringkasan indikator audit RAB"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* Card 1: Total Diajukan */}
      <button
        type="button"
        onClick={() => onSelectFilter?.('ALL')}
        className="kpi-bento kpi-cyan kpi-clickable rounded-2xl p-4 sm:p-5 text-left w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
      >
        <div className="relative z-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
              Total Diajukan
            </span>
            <Banknote className="h-4 w-4 text-(--cyan)" aria-hidden="true" />
          </div>
          <p
            className="mt-2.5 text-2xl font-extrabold text-(--ink-primary) font-mono-num tracking-tight"
            title={formatRupiah(summary.totalDiajukan)}
          >
            {formatCompactRupiah(summary.totalDiajukan)}
          </p>
          <p className="mt-1 text-xs text-(--ink-secondary) font-mono-num">
            {formatRupiah(summary.totalDiajukan)} · {summary.items.length} pos
          </p>
        </div>
      </button>

      {/* Card 2: Batas Harga */}
      <article className="kpi-bento kpi-emerald rounded-2xl p-4 sm:p-5">
        <div className="relative z-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
              Batas Harga
            </span>
            <Scale className="h-4 w-4 text-(--accent)" aria-hidden="true" />
          </div>
          <p
            className="mt-2.5 text-2xl font-extrabold text-(--ink-primary) font-mono-num tracking-tight"
            title={formatRupiah(summary.totalPlafonSbm)}
          >
            {formatCompactRupiah(summary.totalPlafonSbm)}
          </p>
          <p className="mt-1 text-xs text-(--ink-secondary)">
            {summary.counts.NON_SBM > 0
              ? `Termasuk ${summary.counts.NON_SBM} pos Non-SBM (${formatCompactRupiah(summary.totalNonSbm)})`
              : 'Seluruh pos tercakup referensi SBM/SHSD'}
          </p>
        </div>
      </article>

      {/* Card 3: Potensi Penghematan (clickable to filter flagged items) */}
      <button
        type="button"
        onClick={handleSavingsClick}
        className={`kpi-bento ${flaggedCount > 0 ? 'kpi-amber' : 'kpi-emerald'} kpi-clickable rounded-2xl p-4 sm:p-5 text-left w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)`}
      >
        <div className="relative z-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
              Potensi Penghematan
            </span>
            <TrendingDown
              className="h-4 w-4"
              style={{ color: flaggedCount > 0 ? 'var(--amber)' : 'var(--accent)' }}
              aria-hidden="true"
            />
          </div>
          <p
            className="mt-2.5 text-2xl font-extrabold text-(--accent) font-mono-num tracking-tight"
            title={formatRupiah(summary.totalPotensiPenghematan)}
          >
            {formatCompactRupiah(summary.totalPotensiPenghematan)}
          </p>
          <p className="mt-1 text-xs text-(--ink-secondary)">
            {flaggedCount > 0 ? (
              <>
                <span className="font-mono-num font-semibold text-(--ink-primary)">
                  {summary.counts.INDIKASI_MARKUP}
                </span>{' '}
                mark-up ·{' '}
                <span className="font-mono-num font-semibold text-(--ink-primary)">
                  {summary.counts.PERLU_KLARIFIKASI}
                </span>{' '}
                klarifikasi (klik saring)
              </>
            ) : (
              'Tidak ada selisih di atas plafon SBM'
            )}
          </p>
        </div>
      </button>

      {/* Card 4: Skor Kewajaran & SHA-256 (clickable to inspect hash chain) */}
      <button
        type="button"
        onClick={() => onInspectChain?.()}
        className={`kpi-bento ${hashChainValid ? scoreTone.cardClass : 'kpi-rose'} kpi-clickable rounded-2xl p-4 sm:p-5 text-left w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)`}
      >
        <div className="relative z-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
              Skor Kewajaran
            </span>
            {hashChainValid ? (
              <ShieldCheck className="h-4 w-4 text-(--accent)" aria-hidden="true" />
            ) : (
              <AlertOctagon
                className="h-4 w-4"
                style={{ color: 'var(--badge-markup-fg)' }}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <p className="text-2xl font-extrabold text-(--ink-primary) font-mono-num tracking-tight">
              {fairness.skorKewajaran}
              <span className="text-sm font-medium text-(--ink-secondary)">
                /100
              </span>
            </p>
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ color: scoreTone.fg, backgroundColor: scoreTone.bg }}
            >
              {scoreTone.label}
            </span>
          </div>
          <div
            className="mt-2 h-1.5 w-full rounded-full bg-(--bg-subtle) overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${fairness.skorKewajaran}%`,
                backgroundColor: hashChainValid ? scoreTone.bar : 'var(--rose)',
              }}
            />
          </div>
          <p className="mt-1.5 text-xs text-(--ink-secondary)">
            {hashChainValid
              ? 'SHA-256 utuh · klik lihat rantai'
              : 'Peringatan: SHA-256 terputus'}
          </p>
        </div>
      </button>
    </section>
  );
}
