import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileWarning,
  MessageSquareWarning,
  Scale,
  UserCheck,
  X,
} from 'lucide-react';
import type { AuditedRabItem } from '../lib/core/types';
import {
  formatDeltaPercent,
  formatNumber,
  formatRupiah,
} from '../lib/format';
import type { UserRole } from '../lib/storage/demo-store';
import {
  AuditFlagBadge,
  DuplicateBadge,
  VerificationStatusBadge,
} from './StatusBadge';

interface CitationDrawerProps {
  item: AuditedRabItem | null;
  activeRole: UserRole;
  isBusy: boolean;
  itemIndex?: number;
  totalItems?: number;
  unfilteredTotalItems?: number;
  onPrevItem?: () => void;
  onNextItem?: () => void;
  onClose: () => void;
  onSwitchToVerifikator: () => void;
  onApprove: (itemId: string, catatan: string) => Promise<void>;
  onAdjustToSbm: (itemId: string, sbmMax: number, catatan: string) => Promise<void>;
  onRequestClarification: (itemId: string, catatan: string) => Promise<void>;
}

export function CitationDrawer({
  item,
  activeRole,
  isBusy,
  itemIndex = -1,
  totalItems = 0,
  unfilteredTotalItems,
  onPrevItem,
  onNextItem,
  onClose,
  onSwitchToVerifikator,
  onApprove,
  onAdjustToSbm,
  onRequestClarification,
}: CitationDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    setCatatan(item?.catatanVerifikator ?? '');
  }, [item]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  // Mandatory fallback for browsers without native <dialog closedby="any"> support
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  useEffect(() => {
    if (!item || (!onPrevItem && !onNextItem)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && onPrevItem) {
        e.preventDefault();
        onPrevItem();
      } else if (e.key === 'ArrowRight' && onNextItem) {
        e.preventDefault();
        onNextItem();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onPrevItem, onNextItem]);

  const hasNav = totalItems > 1 && itemIndex >= 0 && (onPrevItem || onNextItem);

  const canAdjustToSbm =
    item !== null &&
    item.sbmMax !== null &&
    item.hargaSatuan > item.sbmMax;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="citation-drawer-title"
      onClose={handleNativeClose}
      className="citation-drawer"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {item && (
        <>
          <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-(--border-subtle) bg-(--bg-surface)">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-(--ink-secondary)">
                Detail Sitasi &amp; Verifikasi · {item.kategori}
              </p>
              <h1
                id="citation-drawer-title"
                className="mt-1 text-lg font-bold text-(--ink-primary)"
              >
                {item.uraian}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <AuditFlagBadge flag={item.flag} />
                <VerificationStatusBadge status={item.statusVerifikasi} />
                {item.isDuplicate && <DuplicateBadge />}
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Tutup panel detail sitasi"
              className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg border border-(--border-subtle) text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle)"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          {hasNav && (
            <div className="flex items-center justify-between gap-2 px-5 py-2 border-b border-(--border-subtle) bg-(--bg-ground)">
              <button
                type="button"
                onClick={onPrevItem}
                disabled={!onPrevItem || itemIndex <= 0}
                className="inline-flex items-center gap-1 min-h-11 px-2.5 py-1.5 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) disabled:opacity-45 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <span className="font-mono-num text-xs font-semibold text-(--ink-secondary)">
                Pos {itemIndex + 1} / {totalItems}
                {unfilteredTotalItems !== undefined &&
                unfilteredTotalItems > totalItems
                  ? ` (dari ${unfilteredTotalItems})`
                  : ''}
              </span>
              <button
                type="button"
                onClick={onNextItem}
                disabled={!onNextItem || itemIndex >= totalItems - 1}
                className="inline-flex items-center gap-1 min-h-11 px-2.5 py-1.5 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) disabled:opacity-45 disabled:pointer-events-none transition-colors"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            {item.spesifikasi && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary)">
                  Spesifikasi Teknis
                </h2>
                <p className="mt-1 text-sm text-(--ink-primary)">
                  {item.spesifikasi}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-(--border-subtle) bg-(--bg-ground) p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary)">
                Perbandingan Harga Satuan
              </h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-(--ink-secondary)">Volume</dt>
                  <dd className="font-mono-num font-semibold text-(--ink-primary)">
                    {formatNumber(item.volume)} {item.satuan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-(--ink-secondary)">Harga Diajukan</dt>
                  <dd className="font-mono-num font-semibold text-(--ink-primary)">
                    {formatRupiah(item.hargaSatuan)} / {item.satuan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-(--ink-secondary)">Plafon SBM / SHSD</dt>
                  <dd className="font-mono-num font-semibold text-(--accent)">
                    {item.sbmMax !== null
                      ? `${formatRupiah(item.sbmMax)} / ${item.satuan}`
                      : 'Tidak tercakup SBM'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-(--ink-secondary)">Selisih terhadap Plafon</dt>
                  <dd className="font-mono-num font-semibold text-(--ink-primary)">
                    {formatDeltaPercent(item.deltaPercent)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-(--ink-secondary)">Subtotal Diajukan</dt>
                  <dd className="font-mono-num font-semibold text-(--ink-primary)">
                    {formatRupiah(item.subtotal)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-(--ink-secondary)">Potensi Penghematan</dt>
                  <dd className="font-mono-num font-bold text-(--accent)">
                    {formatRupiah(item.potensiPenghematan)}
                  </dd>
                </div>
              </dl>
            </div>

            {item.matchedRate ? (
              <div className="rounded-xl border border-(--border-subtle) bg-(--bg-surface) p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-(--accent)">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Sumber Regulasi Referensi</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-(--ink-primary)">
                  {item.matchedRate.nama}
                </p>
                <p className="mt-1 text-xs text-(--ink-secondary)">
                  {item.matchedRate.sumber}
                </p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-mono-num text-(--ink-secondary)">
                  <span>Kode: {item.matchedRate.code}</span>
                  <span>Tahun: {item.matchedRate.tahun}</span>
                  <span>Satuan: {item.matchedRate.satuan}</span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-(--border-subtle) bg-(--bg-subtle) p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-(--ink-primary)">
                  <FileWarning className="h-4 w-4" aria-hidden="true" />
                  <span>Batas Bukti: Non-SBM (Verifikasi Manual)</span>
                </div>
                <p className="mt-1.5 text-xs text-(--ink-secondary) leading-relaxed">
                  Pos ini tidak memiliki standar plafon resmi pada tabel SBM Kemenkeu /
                  SHSD Jawa Tengah tertanam. RABJelas tidak memfabrikasi harga
                  perkiraan; verifikator wajib memeriksa HPS atau survei pasar secara
                  manual.
                </p>
              </div>
            )}

            {item.isDuplicate && (
              <div
                className="rounded-xl p-3.5 text-xs leading-relaxed flex items-start gap-2.5"
                style={{
                  backgroundColor: 'var(--badge-klarifikasi-bg)',
                  color: 'var(--badge-klarifikasi-fg)',
                }}
              >
                <Copy className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Deteksi Pos Duplikat:</strong> Uraian dan satuan pos ini
                  muncul lebih dari satu kali dalam RAB yang sama. Pastikan bukan
                  penganggaran ganda antar segmen.
                </span>
              </div>
            )}

            {activeRole === 'VERIFIKATOR' ? (
              <div className="rounded-xl border border-(--border-subtle) bg-(--bg-ground) p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-(--ink-primary)">
                  <UserCheck className="h-4 w-4 text-(--accent)" aria-hidden="true" />
                  <span>Tindakan Verifikator / Bendahara</span>
                </div>
                <p className="text-xs text-(--ink-secondary)">
                  Setiap keputusan akan memperbarui total anggaran secara langsung dan
                  menyegel blok baru pada rantai audit SHA-256.
                </p>

                <div>
                  <label
                    htmlFor="verifikator-catatan"
                    className="block text-xs font-semibold text-(--ink-primary) mb-1"
                  >
                    Catatan Verifikasi (opsional untuk persetujuan)
                  </label>
                  <textarea
                    id="verifikator-catatan"
                    rows={3}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Disesuaikan mengikuti plafon SHSD Kota Semarang 2026..."
                    className="w-full rounded-lg border border-(--border-subtle) bg-(--bg-surface) px-3 py-2 text-base sm:text-sm text-(--ink-primary) placeholder:text-(--ink-secondary) focus:outline-2 focus:outline-(--accent)"
                  />
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  {canAdjustToSbm && item.sbmMax !== null ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        await onAdjustToSbm(item.id, item.sbmMax!, catatan);
                        dialogRef.current?.close();
                      }}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                    >
                      <Scale className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Sesuaikan ke Plafon SBM ({formatRupiah(item.sbmMax)})
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        await onApprove(item.id, catatan);
                        dialogRef.current?.close();
                      }}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Setujui Pos Anggaran</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {canAdjustToSbm && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          await onApprove(item.id, catatan);
                          dialogRef.current?.close();
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle) disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Setujui Tanpa Ubah</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        await onRequestClarification(item.id, catatan);
                        dialogRef.current?.close();
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle) disabled:opacity-60 ${
                        canAdjustToSbm ? '' : 'sm:col-span-2'
                      }`}
                    >
                      <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                      <span>Minta Klarifikasi</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-(--border-subtle) bg-(--bg-ground) p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-(--ink-secondary)">
                  Anda sedang dalam mode <strong className="text-(--ink-primary)">Publik / Warga</strong> (baca-saja).
                  Beralih ke mode Verifikator untuk menyetujui atau merevisi harga ke plafon SBM.
                </div>
                <button
                  type="button"
                  onClick={onSwitchToVerifikator}
                  className="shrink-0 min-h-11 px-3.5 py-2 rounded-lg border border-(--accent) text-xs font-semibold text-(--accent) hover:bg-(--bg-surface)"
                >
                  Masuk Mode Verifikator
                </button>
              </div>
            )}

            {item.catatanVerifikator && activeRole === 'PUBLIK' && (
              <div className="rounded-xl border border-(--border-subtle) bg-(--bg-surface) p-4">
                <h2 className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary)">
                  Catatan Verifikator Terakhir
                </h2>
                <p className="mt-1 text-sm text-(--ink-primary)">
                  {item.catatanVerifikator}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
