import { useMemo, useState } from 'react';
import { BookOpen, FileSearch, Info, Search, SlidersHorizontal } from 'lucide-react';
import { RAB_CATEGORIES, type RabCategory, type SbmRate } from '../lib/core/types';
import { formatRupiah } from '../lib/format';

interface SbmReferencePanelProps {
  rates: readonly SbmRate[];
}

type CategoryFilter = 'ALL' | RabCategory;

export function SbmReferencePanel({ rates }: SbmReferencePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      ALL: rates.length,
      Material: 0,
      Peralatan: 0,
      Jasa: 0,
      Operasional: 0,
      Konsumsi: 0,
    };
    for (const rate of rates) {
      counts[rate.kategori] += 1;
    }
    return counts;
  }, [rates]);

  const filteredRates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rates.filter((rate) => {
      if (categoryFilter !== 'ALL' && rate.kategori !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        rate.code.toLowerCase().includes(query) ||
        rate.nama.toLowerCase().includes(query) ||
        rate.sumber.toLowerCase().includes(query) ||
        rate.satuan.toLowerCase().includes(query) ||
        rate.aliases.some((alias) => alias.toLowerCase().includes(query))
      );
    });
  }, [rates, searchQuery, categoryFilter]);

  return (
    <section
      id="panel-referensi"
      role="tabpanel"
      aria-labelledby="tab-referensi"
      className="space-y-5"
    >
      <div className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--ink-primary) flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-(--accent)" aria-hidden="true" />
              <span>Katalog Referensi Plafon SBM / SHSD Tertanam</span>
            </h2>
            <p className="text-xs text-(--ink-secondary) mt-0.5 max-w-2xl">
              Telusuri seluruh standar harga satuan yang digunakan mesin audit
              deterministik RABJelas untuk mencocokkan pos RAB.
            </p>
          </div>

          <span className="inline-flex items-center rounded-full bg-(--bg-subtle) px-3 py-1 text-xs font-semibold text-(--ink-secondary) font-mono-num">
            {rates.length} entri regulasi
          </span>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-(--bg-subtle) px-3.5 py-2.5 text-xs text-(--ink-secondary)">
          <Info className="h-4 w-4 shrink-0 text-(--accent) mt-0.5" aria-hidden="true" />
          <span>
            <strong>Transparansi Sumber:</strong> Plafon di bawah mengikuti struktur
            PMK SBM Kemenkeu &amp; SHSD Kota Semarang / Prov. Jawa Tengah 2026 untuk
            keperluan demonstrasi. Pos di luar daftar ini selalu diberi label{' '}
            <strong>Non-SBM</strong> untuk verifikasi manual.
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div
            role="group"
            aria-label="Filter kategori SBM"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-(--ink-secondary) mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kategori:</span>
            </span>
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              aria-pressed={categoryFilter === 'ALL'}
              className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                categoryFilter === 'ALL'
                  ? 'bg-(--accent) text-white'
                  : 'bg-(--bg-subtle) text-(--ink-secondary) hover:text-(--ink-primary)'
              }`}
            >
              Semua <span className="font-mono-num">({categoryCounts.ALL})</span>
            </button>
            {RAB_CATEGORIES.map((category) => {
              const active = categoryFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setCategoryFilter(category)}
                  aria-pressed={active}
                  className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-(--accent) text-white'
                      : 'bg-(--bg-subtle) text-(--ink-secondary) hover:text-(--ink-primary)'
                  }`}
                >
                  {category}{' '}
                  <span className="font-mono-num">({categoryCounts[category]})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-(--ink-secondary)"
              aria-hidden="true"
            />
            <input
              id="sbm-reference-search"
              name="sbm-reference-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode, item, alias, sumber..."
              aria-label="Cari referensi plafon SBM"
              className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-ground) text-base sm:text-sm text-(--ink-primary) placeholder:text-(--ink-secondary) focus:outline-2 focus:outline-(--accent)"
            />
          </div>
        </div>
      </div>

      {filteredRates.length === 0 ? (
        <div
          role="status"
          className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl py-12 px-4 text-center"
        >
          <FileSearch
            className="mx-auto h-10 w-10 text-(--ink-secondary) opacity-60"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-sm font-bold text-(--ink-primary)">
            Tidak ada referensi plafon yang cocok
          </h3>
          <p className="mt-1 text-xs text-(--ink-secondary)">
            Ubah kata kunci pencarian atau pilih kategori lainnya.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('ALL');
            }}
            className="mt-4 min-h-11 px-4 py-2 rounded-lg border border-(--border-subtle) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle)"
          >
            Reset Pencarian
          </button>
        </div>
      ) : (
        <div className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="sbm-ref-caption"
            className="audit-table-wrapper"
          >
            <table className="audit-table text-left text-sm">
              <caption id="sbm-ref-caption" className="sr-only">
                Daftar plafon standar biaya masukan dan harga satuan daerah
              </caption>
              <thead>
                <tr className="bg-(--bg-subtle) border-b border-(--border-subtle) text-[11px] font-bold uppercase tracking-wider text-(--ink-secondary)">
                  <th scope="col" className="py-3 px-4">
                    Nama Standar &amp; Alias Pencocokan
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Kode
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Kategori
                  </th>
                  <th scope="col" className="py-3 px-3 text-right">
                    Plafon Maksimal
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Sumber Regulasi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border-subtle)">
                {filteredRates.map((rate) => (
                  <tr
                    key={rate.code}
                    className="hover:bg-(--bg-ground) transition-colors"
                  >
                    <th scope="row" className="py-3 px-4 align-top font-normal">
                      <div className="font-semibold text-(--ink-primary)">
                        {rate.nama}
                      </div>
                      {rate.aliases.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {rate.aliases.slice(0, 4).map((alias) => (
                            <span
                              key={alias}
                              className="inline-block rounded bg-(--bg-subtle) px-1.5 py-0.5 text-[11px] text-(--ink-secondary)"
                            >
                              {alias}
                            </span>
                          ))}
                        </div>
                      )}
                    </th>
                    <td
                      data-label="Kode"
                      className="py-3 px-3 font-mono-num text-xs font-bold text-(--accent) whitespace-nowrap align-top"
                    >
                      {rate.code}
                    </td>
                    <td
                      data-label="Kategori"
                      className="py-3 px-3 text-xs text-(--ink-secondary) whitespace-nowrap align-top"
                    >
                      {rate.kategori}
                    </td>
                    <td
                      data-label="Plafon Maksimal"
                      className="py-3 px-3 text-right font-mono-num whitespace-nowrap align-top"
                    >
                      <div className="text-xs font-bold text-(--ink-primary)">
                        {formatRupiah(rate.hargaMaks)}
                      </div>
                      <div className="text-[11px] text-(--ink-secondary)">
                        per {rate.satuan} · {rate.tahun}
                      </div>
                    </td>
                    <td
                      data-label="Sumber Regulasi"
                      className="py-3 px-4 text-xs text-(--ink-secondary) align-top"
                    >
                      {rate.sumber}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
