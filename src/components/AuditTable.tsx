import { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  FileSearch,
  Scale,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { AuditFlag, AuditedRabItem } from '../lib/core/types';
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

export type FilterKey = 'ALL' | AuditFlag | 'DUPLIKAT';

interface AuditTableProps {
  items: AuditedRabItem[];
  activeRole: UserRole;
  showGuides?: boolean;
  isBusy?: boolean;
  activeFilter?: FilterKey;
  onFilterChange?: (filter: FilterKey) => void;
  onSelectItem: (item: AuditedRabItem) => void;
  onQuickApprove?: (item: AuditedRabItem) => void;
  onQuickAdjustToSbm?: (item: AuditedRabItem) => void;
  pendingWajarCount?: number;
  onApproveAllWajar?: () => void;
}

const FILTER_OPTIONS: Array<{ key: FilterKey; label: string }> = [
  { key: 'ALL', label: 'Semua' },
  { key: 'INDIKASI_MARKUP', label: 'Indikasi Mark-Up' },
  { key: 'PERLU_KLARIFIKASI', label: 'Perlu Klarifikasi' },
  { key: 'DUPLIKAT', label: 'Duplikat' },
  { key: 'NON_SBM', label: 'Non-SBM' },
  { key: 'WAJAR', label: 'Wajar' },
];

export function AuditTable({
  items,
  activeRole,
  showGuides = false,
  isBusy = false,
  activeFilter: controlledFilter,
  onFilterChange,
  onSelectItem,
  onQuickApprove,
  onQuickAdjustToSbm,
  pendingWajarCount = 0,
  onApproveAllWajar,
}: AuditTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [internalFilter, setInternalFilter] = useState<FilterKey>('ALL');

  const activeFilter = controlledFilter ?? internalFilter;
  const setActiveFilter = (next: FilterKey) => {
    setInternalFilter(next);
    onFilterChange?.(next);
  };

  const filterCounts = useMemo(() => {
    const counts: Record<FilterKey, number> = {
      ALL: items.length,
      INDIKASI_MARKUP: 0,
      PERLU_KLARIFIKASI: 0,
      NON_SBM: 0,
      WAJAR: 0,
      DUPLIKAT: 0,
    };
    for (const item of items) {
      counts[item.flag] += 1;
      if (item.isDuplicate) counts.DUPLIKAT += 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeFilter === 'DUPLIKAT' && !item.isDuplicate) return false;
      if (
        activeFilter !== 'ALL' &&
        activeFilter !== 'DUPLIKAT' &&
        item.flag !== activeFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        item.uraian.toLowerCase().includes(query) ||
        item.kategori.toLowerCase().includes(query) ||
        item.spesifikasi.toLowerCase().includes(query) ||
        (item.matchedRate?.code.toLowerCase().includes(query) ?? false)
      );
    });
  }, [items, searchQuery, activeFilter]);

  return (
    <section
      aria-labelledby="audit-table-heading"
      className="glass-panel rounded-2xl overflow-hidden"
    >
      <div className="p-4 sm:p-5 border-b border-(--border-subtle) space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="audit-table-heading"
              className="text-base font-bold text-(--ink-primary)"
            >
              Rincian Pos Anggaran &amp; Cek Harga
            </h2>
            {showGuides && (
              <p className="text-xs text-(--ink-secondary) mt-0.5">
                {activeRole === 'VERIFIKATOR'
                  ? 'Gunakan tombol cepat untuk menyetujui/menyesuaikan plafon langsung, atau buka Detail untuk sitasi & catatan.'
                  : 'Klik tombol Detail pada baris mana pun untuk melihat sumber regulasi dan perhitungan selisih plafon.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {activeRole === 'VERIFIKATOR' &&
              pendingWajarCount > 0 &&
              onApproveAllWajar && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onApproveAllWajar}
                  className="inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-(--accent) hover:bg-(--accent-hover) text-white text-xs font-semibold disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Setujui Semua Wajar ({pendingWajarCount})</span>
                </button>
              )}

            <div className="relative flex-1 sm:flex-none sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-(--ink-secondary)"
                aria-hidden="true"
              />
              <input
                id="audit-table-search"
                name="audit-table-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari uraian, kategori, kode SBM..."
                aria-label="Cari pos anggaran RAB"
                className="w-full min-h-11 pl-9 pr-3 py-2 rounded-xl border border-(--border-subtle) bg-(--bg-ground) text-base sm:text-sm text-(--ink-primary) placeholder:text-(--ink-secondary) focus:outline-2 focus:outline-(--accent)"
              />
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter status audit"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-(--ink-secondary) mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter:</span>
          </span>
          {FILTER_OPTIONS.map(({ key, label }) => {
            const active = activeFilter === key;
            const count = filterCounts[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                aria-pressed={active}
                className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-(--accent) text-white'
                    : 'bg-(--bg-subtle) text-(--ink-secondary) hover:text-(--ink-primary)'
                }`}
              >
                {label} <span className="font-mono-num">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div role="status" className="py-12 px-4 text-center">
          <FileSearch
            className="mx-auto h-10 w-10 text-(--ink-secondary) opacity-60"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-sm font-bold text-(--ink-primary)">
            Tidak ada pos anggaran yang cocok
          </h3>
          <p className="mt-1 text-xs text-(--ink-secondary)">
            Ubah kata kunci pencarian atau pilih filter status lainnya.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('ALL');
            }}
            className="mt-4 min-h-11 px-4 py-2 rounded-xl border border-(--border-subtle) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle)"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="audit-table-caption"
          className="audit-table-wrapper"
        >
          <table className="audit-table text-left">
            <caption id="audit-table-caption" className="sr-only">
              Daftar pos anggaran RAB beserta perbandingan plafon SBM/SHSD dan
              status audit
            </caption>
            <thead>
              <tr className="bg-(--bg-subtle) border-b border-(--border-subtle) text-[11px] font-bold uppercase tracking-wider text-(--ink-secondary)">
                <th scope="col" className="py-3 px-4">
                  Uraian Pos &amp; Kategori
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Vol
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Harga Diajukan
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Harga Maks
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Selisih
                </th>
                <th scope="col" className="py-3 px-3">
                  Status Audit
                </th>
                <th scope="col" className="py-3 px-4 text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border-subtle) text-sm">
              {filteredItems.map((item) => {
                const canQuickAdjust =
                  activeRole === 'VERIFIKATOR' &&
                  item.sbmMax !== null &&
                  item.hargaSatuan > item.sbmMax &&
                  Boolean(onQuickAdjustToSbm);
                const canQuickApprove =
                  activeRole === 'VERIFIKATOR' &&
                  item.statusVerifikasi !== 'DISETUJUI' &&
                  Boolean(onQuickApprove);

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-(--bg-subtle)/50 transition-colors"
                  >
                    <th scope="row" className="py-3.5 px-4 font-normal align-top">
                      <div className="font-semibold text-(--ink-primary)">
                        {item.uraian}
                      </div>
                      <div className="mt-0.5 text-xs text-(--ink-secondary) line-clamp-1">
                        {item.kategori}
                        {item.spesifikasi ? ` · ${item.spesifikasi}` : ''}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <VerificationStatusBadge status={item.statusVerifikasi} />
                        {item.isDuplicate && <DuplicateBadge />}
                      </div>
                    </th>

                    <td
                      data-label="Volume"
                      className="py-3.5 px-3 text-right align-top font-mono-num text-xs text-(--ink-primary) whitespace-nowrap"
                    >
                      {formatNumber(item.volume)} {item.satuan}
                    </td>

                    <td
                      data-label="Harga Diajukan"
                      className="py-3.5 px-3 text-right align-top font-mono-num whitespace-nowrap"
                    >
                      <div className="text-xs font-semibold text-(--ink-primary)">
                        {formatRupiah(item.hargaSatuan)}
                      </div>
                      <div className="text-[11px] text-(--ink-secondary)">
                        Sub: {formatRupiah(item.subtotal)}
                      </div>
                    </td>

                    <td
                      data-label="Harga Maks"
                      className="py-3.5 px-3 text-right align-top font-mono-num text-xs whitespace-nowrap"
                    >
                      {item.sbmMax !== null ? (
                        <>
                          <div className="font-semibold text-(--accent)">
                            {formatRupiah(item.sbmMax)}
                          </div>
                          <div className="text-[11px] text-(--ink-secondary)">
                            {item.matchedRate?.code}
                          </div>
                        </>
                      ) : (
                        <span className="text-(--ink-secondary)">—</span>
                      )}
                    </td>

                    <td
                      data-label="Selisih"
                      className="py-3.5 px-3 text-right align-top font-mono-num text-xs font-semibold whitespace-nowrap"
                    >
                      <span
                        style={{
                          color:
                            item.flag === 'INDIKASI_MARKUP'
                              ? 'var(--badge-markup-fg)'
                              : item.flag === 'PERLU_KLARIFIKASI'
                                ? 'var(--badge-klarifikasi-fg)'
                                : item.flag === 'WAJAR'
                                  ? 'var(--badge-wajar-fg)'
                                  : 'var(--ink-secondary)',
                        }}
                      >
                        {formatDeltaPercent(item.deltaPercent)}
                      </span>
                      {item.potensiPenghematan > 0 && (
                        <div className="text-[11px] font-normal text-(--ink-secondary)">
                          Hemat {formatRupiah(item.potensiPenghematan)}
                        </div>
                      )}
                    </td>

                    <td data-label="Status Audit" className="py-3.5 px-3 align-top">
                      <AuditFlagBadge flag={item.flag} />
                    </td>

                    <td
                      data-label="Aksi"
                      className="py-3.5 px-4 text-right align-top whitespace-nowrap"
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {canQuickAdjust && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onQuickAdjustToSbm?.(item)}
                            title={`Sesuaikan ke plafon SBM (${formatRupiah(item.sbmMax!)})`}
                            aria-label={`Sesuaikan ${item.uraian} ke plafon SBM`}
                            className="inline-flex items-center justify-center min-h-11 min-w-11 px-2.5 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-border)',
                              color: 'var(--accent)',
                            }}
                          >
                            <Scale className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {canQuickApprove && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onQuickApprove?.(item)}
                            title="Setujui pos anggaran ini"
                            aria-label={`Setujui ${item.uraian}`}
                            className="inline-flex items-center justify-center min-h-11 min-w-11 px-2.5 rounded-xl border border-(--border-subtle) bg-(--bg-surface) text-(--ink-secondary) hover:text-(--accent) hover:border-(--accent) transition-colors disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className="min-h-11 px-3 py-2 rounded-xl border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) transition-colors"
                        >
                          {activeRole === 'VERIFIKATOR'
                            ? 'Detail'
                            : 'Detail & Sumber'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
