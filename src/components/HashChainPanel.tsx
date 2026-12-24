import { useState } from 'react';
import {
  AlertOctagon,
  ArrowDown,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  ChainVerificationResult,
  HashBlock,
  RabItem,
} from '../lib/core/types';
import {
  formatActorRole,
  formatAuditAction,
  formatRupiah,
  formatTimestampId,
  truncateHash,
} from '../lib/format';

interface TamperAlertBannerProps {
  verification: ChainVerificationResult;
  onRestore: () => void;
  onInspectChain?: () => void;
}

export function TamperAlertBanner({
  verification,
  onRestore,
  onInspectChain,
}: TamperAlertBannerProps) {
  if (verification.valid) return null;

  return (
    <section
      role="alert"
      aria-labelledby="tamper-alert-heading"
      className="rounded-xl border-2 p-4 sm:p-5 space-y-3 print:hidden"
      style={{
        backgroundColor: 'var(--badge-markup-bg)',
        borderColor: 'var(--badge-markup-fg)',
        color: 'var(--badge-markup-fg)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertOctagon className="h-6 w-6 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 id="tamper-alert-heading" className="text-base font-extrabold">
              PERINGATAN INTEGRITAS: Manipulasi Data Terdeteksi pada Blok #
              <span className="font-mono-num">
                {verification.brokenAtIndex ?? 0}
              </span>
            </h2>
            <p className="text-xs sm:text-sm font-medium">
              {verification.reason}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRestore}
            className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-xs font-bold transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pulihkan Integritas</span>
          </button>
          {onInspectChain && (
            <button
              type="button"
              onClick={onInspectChain}
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-lg border bg-white/80 hover:bg-white text-xs font-bold transition-colors"
              style={{
                borderColor: 'var(--badge-markup-fg)',
                color: 'var(--badge-markup-fg)',
              }}
            >
              <span>Lihat Jejak SHA-256</span>
            </button>
          )}
        </div>
      </div>

      {verification.expectedHash && verification.actualHash && (
        <div className="rounded-lg bg-white/75 p-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono-num">
          <div>
            <span className="font-bold uppercase tracking-wide block opacity-80">
              Digest Tersegel (Expected)
            </span>
            <span className="break-all">{verification.expectedHash}</span>
          </div>
          <div>
            <span className="font-bold uppercase tracking-wide block opacity-80">
              Digest Aktual (Mismatch)
            </span>
            <span className="break-all font-bold">{verification.actualHash}</span>
          </div>
        </div>
      )}

      {verification.tamperedItemDiffs.length > 0 && (
        <div className="rounded-lg bg-white/85 p-3 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide">
            Selisih Nilai Rupiah yang Dimanipulasi:
          </p>
          <ul className="space-y-1.5 text-xs">
            {verification.tamperedItemDiffs.map((diff) => (
              <li
                key={diff.itemId}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-red-200 pb-1.5 last:border-0 last:pb-0"
              >
                <span className="font-bold">{diff.uraian}</span>
                <span className="font-mono-num">
                  {formatRupiah(diff.originalHargaSatuan)} →{' '}
                  <strong>{formatRupiah(diff.currentHargaSatuan)}</strong>{' '}
                  (Selisih subtotal:{' '}
                  <strong>
                    {diff.deltaRupiah >= 0 ? '+' : ''}
                    {formatRupiah(diff.deltaRupiah)}
                  </strong>
                  )
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

interface HashChainPanelProps {
  chain: HashBlock[];
  items: RabItem[];
  verification: ChainVerificationResult;
  onSimulateTamper: (itemId: string) => void;
  onRestoreIntegrity: () => void;
}

export function HashChainPanel({
  chain,
  items,
  verification,
  onSimulateTamper,
  onRestoreIntegrity,
}: HashChainPanelProps) {
  const [selectedTamperId, setSelectedTamperId] = useState<string>(
    items[0]?.id ?? '',
  );

  const effectiveTargetId =
    items.some((i) => i.id === selectedTamperId)
      ? selectedTamperId
      : (items[0]?.id ?? '');

  return (
    <section
      id="panel-chain"
      role="tabpanel"
      aria-labelledby="tab-chain"
      className="space-y-5"
    >
      {/* Tamper Simulator Control Card */}
      <div className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--ink-primary)">
              Rantai Audit Kriptografi SHA-256 &amp; Simulator Manipulasi
            </h2>
            <p className="text-xs text-(--ink-secondary) mt-0.5 max-w-2xl">
              Setiap persetujuan atau revisi menyegel seluruh baris RAB ke dalam
              digest Web Crypto <code className="font-mono-num">SHA-256</code>.
              Uji ketahanan audit dengan mengubah satu harga secara diam-diam tanpa
              blok baru.
            </p>
          </div>

          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shrink-0"
            style={{
              backgroundColor: verification.valid
                ? 'var(--badge-wajar-bg)'
                : 'var(--badge-markup-bg)',
              color: verification.valid
                ? 'var(--badge-wajar-fg)'
                : 'var(--badge-markup-fg)',
            }}
          >
            {verification.valid ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {verification.valid
                ? 'Rantai Terverifikasi Utuh'
                : `Integritas Terputus di Blok #${verification.brokenAtIndex ?? 0}`}
            </span>
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end gap-3 pt-2 border-t border-(--border-subtle)">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="tamper-target-item"
              className="block text-xs font-bold uppercase tracking-wide text-(--ink-secondary) mb-1.5"
            >
              Pos Target Simulasi Manipulasi (+65% tanpa segel blok)
            </label>
            <select
              id="tamper-target-item"
              name="tamper-target-item"
              value={effectiveTargetId}
              onChange={(e) => setSelectedTamperId(e.target.value)}
              disabled={!verification.valid || items.length === 0}
              className="w-full min-h-11 rounded-lg border border-(--border-subtle) bg-(--bg-ground) px-3 py-2 text-base sm:text-sm font-medium text-(--ink-primary) disabled:opacity-60 focus:outline-2 focus:outline-(--accent)"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.uraian} ({formatRupiah(item.hargaSatuan)} / {item.satuan})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {verification.valid ? (
              <button
                type="button"
                disabled={!effectiveTargetId}
                onClick={() => onSimulateTamper(effectiveTargetId)}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-lg border text-xs font-bold transition-colors disabled:opacity-50"
                style={{
                  borderColor: 'var(--badge-markup-fg)',
                  backgroundColor: 'var(--badge-markup-bg)',
                  color: 'var(--badge-markup-fg)',
                }}
              >
                <AlertOctagon className="h-4 w-4" aria-hidden="true" />
                <span>Simulasikan Manipulasi Data</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRestoreIntegrity}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-xs font-bold transition-colors"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Pulihkan Integritas</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Linked SHA-256 Block Timeline */}
      <div className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5">
        <h3 className="text-sm font-bold text-(--ink-primary) mb-4">
          Kronologi Blok Tersegel ({chain.length} blok)
        </h3>

        <ol className="space-y-2">
          {chain.map((block, idx) => {
            const isBrokenHere =
              !verification.valid && verification.brokenAtIndex === block.index;
            return (
              <li key={`${block.index}-${block.hash}`} className="space-y-2">
                <article
                  className="rounded-xl border p-4 space-y-2.5 transition-colors"
                  style={
                    isBrokenHere
                      ? {
                          backgroundColor: 'var(--badge-markup-bg)',
                          borderColor: 'var(--badge-markup-fg)',
                        }
                      : {
                          backgroundColor: 'var(--bg-ground)',
                          borderColor: 'var(--border-subtle)',
                        }
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-mono-num text-xs font-bold px-2.5 py-0.5 rounded text-white"
                        style={{
                          backgroundColor: isBrokenHere
                            ? 'var(--badge-markup-fg)'
                            : 'var(--accent)',
                        }}
                      >
                        Blok #{block.index}
                      </span>
                      <span className="text-xs font-bold text-(--ink-primary)">
                        {formatAuditAction(block.action)}
                      </span>
                      <span className="text-xs text-(--ink-secondary)">
                        · {formatActorRole(block.actorRole)}
                      </span>
                      {isBrokenHere && (
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/80"
                          style={{ color: 'var(--badge-markup-fg)' }}
                        >
                          Snapshot Tidak Cocok
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-xs text-(--ink-secondary)">
                      {formatTimestampId(block.timestamp)}
                    </span>
                  </div>

                  <p className="text-sm text-(--ink-primary)">{block.summary}</p>

                  <dl className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-(--border-subtle) text-[11px] font-mono-num">
                    <div>
                      <dt className="text-(--ink-secondary)">Hash Blok</dt>
                      <dd
                        className="text-(--ink-primary) font-semibold break-all"
                        title={block.hash}
                      >
                        {truncateHash(block.hash, 10)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-(--ink-secondary)">Prev Hash</dt>
                      <dd
                        className="text-(--ink-secondary) break-all"
                        title={block.prevHash}
                      >
                        {truncateHash(block.prevHash, 10)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-(--ink-secondary)">Snapshot Digest</dt>
                      <dd
                        className="font-semibold break-all"
                        style={{
                          color: isBrokenHere
                            ? 'var(--badge-markup-fg)'
                            : 'var(--accent)',
                        }}
                        title={block.snapshotDigest}
                      >
                        {truncateHash(block.snapshotDigest, 10)}
                      </dd>
                    </div>
                  </dl>
                </article>

                {idx < chain.length - 1 && (
                  <div
                    className="flex justify-center py-0.5 text-(--ink-secondary)"
                    aria-hidden="true"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
