import {
  AlertOctagon,
  Banknote,
  Scale,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import type {
  AuditSummary,
  FairnessScoreResult,
} from '../lib/core/types';
import { formatCompactRupiah, formatRupiah } from '../lib/format';

interface KpiStripProps {
  summary: AuditSummary;
  fairness: FairnessScoreResult;
  hashChainValid: boolean;
}

export function KpiStrip({
  summary,
  fairness,
  hashChainValid,
}: KpiStripProps) {
  const flaggedCount =
    summary.counts.INDIKASI_MARKUP + summary.counts.PERLU_KLARIFIKASI;

  const scoreTone =
    fairness.skorKewajaran >= 80
      ? { fg: 'var(--badge-wajar-fg)', bg: 'var(--badge-wajar-bg)', label: 'Sangat Wajar' }
      : fairness.skorKewajaran >= 60
        ? {
            fg: 'var(--badge-klarifikasi-fg)',
            bg: 'var(--badge-klarifikasi-bg)',
            label: 'Perlu Perhatian',
          }
        : {
            fg: 'var(--badge-markup-fg)',
            bg: 'var(--badge-markup-bg)',
            label: 'Risiko Tinggi',
          };

  return (
    <section
      aria-label="Ringkasan indikator audit RAB"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      <article className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
            Total Diajukan
          </span>
          <Banknote className="h-4 w-4 text-(--ink-secondary)" aria-hidden="true" />
        </div>
        <p
          className="mt-2 text-2xl font-bold text-(--ink-primary) font-mono-num"
          title={formatRupiah(summary.totalDiajukan)}
        >
          {formatCompactRupiah(summary.totalDiajukan)}
        </p>
        <p className="mt-1 text-xs text-(--ink-secondary) font-mono-num">
          {formatRupiah(summary.totalDiajukan)} · {summary.items.length} pos
        </p>
      </article>

      <article className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
            Plafon SBM / SHSD
          </span>
          <Scale className="h-4 w-4 text-(--accent)" aria-hidden="true" />
        </div>
        <p
          className="mt-2 text-2xl font-bold text-(--ink-primary) font-mono-num"
          title={formatRupiah(summary.totalPlafonSbm)}
        >
          {formatCompactRupiah(summary.totalPlafonSbm)}
        </p>
        <p className="mt-1 text-xs text-(--ink-secondary)">
          {summary.counts.NON_SBM > 0
            ? `Termasuk ${summary.counts.NON_SBM} pos Non-SBM (${formatCompactRupiah(summary.totalNonSbm)})`
            : 'Seluruh pos tercakup referensi SBM/SHSD'}
        </p>
      </article>

      <article className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
            Potensi Penghematan
          </span>
          <TrendingDown className="h-4 w-4 text-(--accent)" aria-hidden="true" />
        </div>
        <p
          className="mt-2 text-2xl font-bold text-(--accent) font-mono-num"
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
              klarifikasi
            </>
          ) : (
            'Tidak ada selisih di atas plafon SBM'
          )}
        </p>
      </article>

      <article className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-4">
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
        <div className="mt-2 flex items-baseline gap-2.5">
          <p className="text-2xl font-bold text-(--ink-primary) font-mono-num">
            {fairness.skorKewajaran}
            <span className="text-sm font-medium text-(--ink-secondary)">/100</span>
          </p>
          <span
            className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{ color: scoreTone.fg, backgroundColor: scoreTone.bg }}
          >
            {scoreTone.label}
          </span>
        </div>
        <p className="mt-1 text-xs text-(--ink-secondary)">
          {hashChainValid
            ? 'Rantai SHA-256 terverifikasi utuh'
            : 'Peringatan: Integritas SHA-256 terputus'}
        </p>
      </article>
    </section>
  );
}
