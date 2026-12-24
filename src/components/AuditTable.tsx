import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  FileSearch,
  Scale,
  Search,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import type { AuditFlag, AuditedRabItem, RabCategory } from '../lib/core/types';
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

type FilterKey = 'ALL' | AuditFlag | 'DUPLIKAT';
type SortKey = 'default' | 'uraian' | 'subtotal' | 'deltaPercent' | 'potensiPenghematan';
type SortDir = 'asc' | 'desc';

interface AuditTableProps {
  items: AuditedRabItem[];
  activeRole: UserRole;
  activeCategory?: RabCategory | null;
  isBusy?: boolean;
  onSelectItem: (item: AuditedRabItem) => void;
  onVisibleItemsChange?: (itemIds: string[]) => void;
  onClearCategory?: () => void;
  onSwitchToVerifikator?: () => void;
  onAdjustAllToSbm?: (
    adjustments: ReadonlyArray<{ itemId: string; sbmMax: number }>,
  ) => Promise<void>;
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
  activeCategory = null,
  isBusy = false,
  onSelectItem,
  onVisibleItemsChange,
  onClearCategory,
  onSwitchToVerifikator,
  onAdjustAllToSbm,
}: AuditTableProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [confirmBatchOpen, setConfirmBatchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && confirmBatchOpen) {
        setConfirmBatchOpen(false);
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT')
        ) {
          return;
        }
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmBatchOpen]);

  const toggleSort = (key: Exclude<SortKey, 'default'>) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir(key === 'uraian' ? 'asc' : 'desc');
    } else if (sortDir === (key === 'uraian' ? 'asc' : 'desc')) {
      setSortDir(key === 'uraian' ? 'desc' : 'asc');
    } else {
      setSortKey('default');
      setSortDir('desc');
    }
  };

  const renderSortIcon = (key: Exclude<SortKey, 'default'>) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-55" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-(--accent)" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-(--accent)" aria-hidden="true" />
    );
  };

  const getAriaSort = (
    key: Exclude<SortKey, 'default'>,
  ): 'none' | 'ascending' | 'descending' => {
    if (sortKey !== key) return 'none';
    return sortDir === 'asc' ? 'ascending' : 'descending';
  };

  const progress = useMemo(() => {
    const total = items.length;
    const approved = items.filter((i) => i.statusVerifikasi === 'DISETUJUI').length;
    const revisionRequested = items.filter(
      (i) => i.statusVerifikasi === 'REVISI_DIMINTA',
    ).length;
    const verified = approved + revisionRequested;
    const percent = total > 0 ? Math.round((verified / total) * 100) : 0;
    return { total, approved, revisionRequested, verified, percent };
  }, [items]);

  const overCeilingSummary = useMemo(() => {
    const adjustments: Array<{ itemId: string; sbmMax: number }> = [];
    let totalSavings = 0;
    for (const item of items) {
      if (item.sbmMax !== null && item.hargaSatuan > item.sbmMax) {
        adjustments.push({ itemId: item.id, sbmMax: item.sbmMax });
        totalSavings += item.potensiPenghematan;
      }
    }
    return { adjustments, count: adjustments.length, totalSavings };
  }, [items]);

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
    const matched = items.filter((item) => {
      if (activeCategory && item.kategori !== activeCategory) return false;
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

    if (sortKey === 'default') return matched;

    const factor = sortDir === 'asc' ? 1 : -1;
    return [...matched].sort((a, b) => {
      if (sortKey === 'uraian') {
        return a.uraian.localeCompare(b.uraian, 'id') * factor;
      }
      if (sortKey === 'subtotal') {
        return (a.subtotal - b.subtotal) * factor;
      }
      if (sortKey === 'deltaPercent') {
        if (a.deltaPercent === null && b.deltaPercent === null) return 0;
        if (a.deltaPercent === null) return 1;
        if (b.deltaPercent === null) return -1;
        return (a.deltaPercent - b.deltaPercent) * factor;
      }
      return (a.potensiPenghematan - b.potensiPenghematan) * factor;
    });
  }, [items, searchQuery, activeFilter, activeCategory, sortKey, sortDir]);

  useEffect(() => {
    if (!onVisibleItemsChange) return;
    onVisibleItemsChange(filteredItems.map((item) => item.id));
  }, [filteredItems, onVisibleItemsChange]);

  return (
    <section
      aria-labelledby="audit-table-heading"
      className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl overflow-hidden"
    >
      <div className="p-4 sm:p-5 border-b border-(--border-subtle) space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="audit-table-heading"
              className="text-base font-bold text-(--ink-primary)"
            >
              Rincian Pos Anggaran &amp; Audit SBM/SHSD
            </h2>
            <p className="text-xs text-(--ink-secondary) mt-0.5">
              Klik tombol detail pada baris mana pun untuk melihat sumber regulasi
              {activeRole === 'VERIFIKATOR'
                ? ' dan melakukan tindakan verifikasi.'
                : ' dan perhitungan selisih plafon.'}
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-(--ink-secondary)"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="audit-table-search"
              name="audit-table-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari uraian, kode SBM... (tekan /)"
              aria-label="Cari pos anggaran RAB"
              className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-ground) text-base sm:text-sm text-(--ink-primary) placeholder:text-(--ink-secondary) focus:outline-2 focus:outline-(--accent)"
            />
          </div>
        </div>

        {/* Verification Progress & Batch Remediation Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-lg border border-(--border-subtle) bg-(--bg-ground) px-3.5 py-2.5">
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-(--ink-primary)">
                <CheckCircle2 className="h-3.5 w-3.5 text-(--accent)" aria-hidden="true" />
                <span>
                  Progres Verifikasi:{' '}
                  <span className="font-mono-num">
                    {progress.verified}/{progress.total}
                  </span>{' '}
                  pos ({progress.percent}%)
                </span>
              </span>
              <span className="text-(--ink-secondary) font-mono-num text-[11px]">
                {progress.approved} disetujui · {progress.revisionRequested} revisi diminta
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres verifikasi pos anggaran"
              className="h-2 w-full rounded-full bg-(--border-subtle) overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-(--accent) transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          {activeRole === 'VERIFIKATOR' &&
            onAdjustAllToSbm &&
            overCeilingSummary.count > 0 && (
              <div className="shrink-0">
                {!confirmBatchOpen ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmBatchOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-xs font-semibold disabled:opacity-60 transition-colors"
                  >
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Sesuaikan Semua ({overCeilingSummary.count}) ke Plafon SBM
                    </span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-(--accent) bg-(--bg-surface) px-3 py-1.5">
                    <span className="text-xs font-medium text-(--ink-primary)">
                      Hemat{' '}
                      <strong className="font-mono-num text-(--accent)">
                        {formatRupiah(overCeilingSummary.totalSavings)}
                      </strong>{' '}
                      ({overCeilingSummary.count} pos)?
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        await onAdjustAllToSbm(overCeilingSummary.adjustments);
                        setConfirmBatchOpen(false);
                      }}
                      className="min-h-11 px-3.5 py-2 rounded-md bg-(--accent) hover:bg-(--accent-hover) active:scale-[0.98] text-white text-xs font-semibold disabled:opacity-60 transition-all"
                    >
                      Konfirmasi
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmBatchOpen(false)}
                      className="min-h-11 px-3 py-2 rounded-md border border-(--border-subtle) text-xs font-semibold text-(--ink-secondary) hover:text-(--ink-primary) active:scale-[0.98] transition-all"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            )}

          {activeRole === 'PUBLIK' &&
            onSwitchToVerifikator &&
            overCeilingSummary.count > 0 && (
              <button
                type="button"
                onClick={onSwitchToVerifikator}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-(--accent) bg-(--bg-surface) text-xs font-semibold text-(--accent) hover:bg-(--bg-subtle) active:scale-[0.98] transition-all"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Mode Verifikator ({overCeilingSummary.count} perlu revisi)
                </span>
              </button>
            )}
        </div>

        <div
          role="group"
          aria-label="Filter status audit"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5">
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
                  className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-(--accent) text-white'
                      : 'bg-(--bg-subtle) text-(--ink-secondary) hover:text-(--ink-primary)'
                  }`}
                >
                  {label}{' '}
                  <span className="font-mono-num">({count})</span>
                </button>
              );
            })}

            {activeCategory && onClearCategory && (
              <button
                type="button"
                onClick={onClearCategory}
                aria-label={`Hapus filter kategori ${activeCategory}`}
                className="inline-flex items-center gap-1 min-h-11 px-3 py-1.5 rounded-lg border border-(--accent) bg-(--bg-surface) text-xs font-semibold text-(--accent) hover:bg-(--bg-subtle) transition-colors"
              >
                <span>Kategori: {activeCategory}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-(--ink-secondary) w-full sm:w-auto shrink-0">
            <span className="shrink-0">Urutkan:</span>
            <select
              id="audit-table-sort"
              name="audit-table-sort"
              value={sortKey === 'default' ? 'default' : `${sortKey}:${sortDir}`}
              onChange={(e) => {
                const value = e.target.value;
                if (value === 'default') {
                  setSortKey('default');
                  setSortDir('desc');
                  return;
                }
                const [key, dir] = value.split(':') as [Exclude<SortKey, 'default'>, SortDir];
                setSortKey(key);
                setSortDir(dir);
              }}
              className="flex-1 sm:flex-none min-h-11 rounded-lg border border-(--border-subtle) bg-(--bg-ground) px-2.5 py-1.5 text-base sm:text-xs font-semibold text-(--ink-primary) focus:outline-2 focus:outline-(--accent)"
            >
              <option value="default">Urutan Asli</option>
              <option value="potensiPenghematan:desc">Potensi Penghematan Tertinggi</option>
              <option value="deltaPercent:desc">Selisih (%) Tertinggi</option>
              <option value="subtotal:desc">Subtotal Tertinggi</option>
              <option value="uraian:asc">Uraian (A–Z)</option>
              <option value="uraian:desc">Uraian (Z–A)</option>
            </select>
          </label>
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
              onClearCategory?.();
            }}
            className="mt-4 min-h-11 px-4 py-2 rounded-lg border border-(--border-subtle) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle)"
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
              Daftar pos anggaran RAB beserta perbandingan plafon SBM/SHSD dan status audit
            </caption>
            <thead>
              <tr className="bg-(--bg-subtle) border-b border-(--border-subtle) text-[11px] font-bold uppercase tracking-wider text-(--ink-secondary)">
                <th scope="col" aria-sort={getAriaSort('uraian')} className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('uraian')}
                    className="inline-flex items-center gap-1 uppercase hover:text-(--ink-primary) focus-visible:outline-2 focus-visible:outline-(--accent) rounded"
                  >
                    <span>Uraian Pos &amp; Kategori</span>
                    {renderSortIcon('uraian')}
                  </button>
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Vol
                </th>
                <th
                  scope="col"
                  aria-sort={getAriaSort('subtotal')}
                  className="py-2.5 px-3 text-right"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort('subtotal')}
                    className="inline-flex items-center justify-end gap-1 uppercase hover:text-(--ink-primary) focus-visible:outline-2 focus-visible:outline-(--accent) rounded ml-auto"
                  >
                    <span>Harga Diajukan</span>
                    {renderSortIcon('subtotal')}
                  </button>
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Plafon SBM
                </th>
                <th
                  scope="col"
                  aria-sort={getAriaSort('deltaPercent')}
                  className="py-2.5 px-3 text-right"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort('deltaPercent')}
                    className="inline-flex items-center justify-end gap-1 uppercase hover:text-(--ink-primary) focus-visible:outline-2 focus-visible:outline-(--accent) rounded ml-auto"
                  >
                    <span>Selisih</span>
                    {renderSortIcon('deltaPercent')}
                  </button>
                </th>
                <th scope="col" className="py-2.5 px-3">
                  Status Audit
                </th>
                <th scope="col" className="py-2.5 px-4 text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border-subtle) text-sm">
              {filteredItems.map((item) => (
                <tr
                  key={item.id}
                  className={`hover:bg-(--bg-ground) transition-colors ${
                    item.isDuplicate ? 'border-l-4 border-l-amber-500' : ''
                  }`}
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
                      {item.isDuplicate && (
                        <>
                          <DuplicateBadge />
                          {activeFilter !== 'DUPLIKAT' && (
                            <button
                              type="button"
                              onClick={() => setActiveFilter('DUPLIKAT')}
                              className="inline-flex items-center min-h-11 sm:min-h-0 px-1.5 sm:px-0 text-[11px] font-semibold text-amber-800 underline hover:text-amber-950"
                            >
                              Lihat pasangan
                            </button>
                          )}
                        </>
                      )}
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
                    data-label="Plafon SBM"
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
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="min-h-11 px-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent) transition-colors"
                    >
                      {activeRole === 'VERIFIKATOR'
                        ? 'Verifikasi'
                        : 'Detail & Sumber'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
