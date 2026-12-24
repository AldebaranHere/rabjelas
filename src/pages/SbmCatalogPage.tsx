import { useMemo, useState } from 'react';
import { BookOpen, Info, Search } from 'lucide-react';
import sbmRatesJson from '../data/sbm-rates.json';
import type { RabCategory, SbmRate } from '../lib/core/types';
import { formatRupiah } from '../lib/format';

const sbmRates = sbmRatesJson as SbmRate[];

const CATEGORIES: Array<'ALL' | RabCategory> = [
  'ALL',
  'Material',
  'Peralatan',
  'Jasa',
  'Konsumsi',
  'Operasional',
];

export function SbmCatalogPage({ showGuides = false }: { showGuides?: boolean }) {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | RabCategory>(
    'ALL',
  );
  const [searchQuery, setSearchQuery] = useState('');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: sbmRates.length };
    for (const rate of sbmRates) {
      counts[rate.kategori] = (counts[rate.kategori] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredRates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sbmRates.filter((rate) => {
      if (selectedCategory !== 'ALL' && rate.kategori !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        rate.code.toLowerCase().includes(q) ||
        rate.nama.toLowerCase().includes(q) ||
        rate.kategori.toLowerCase().includes(q) ||
        rate.sumber.toLowerCase().includes(q) ||
        rate.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      <header className="space-y-1.5">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-(--accent)"
          style={{
            backgroundColor: 'var(--accent-soft)',
            border: '1px solid var(--accent-border)',
          }}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Referensi Resmi Tertanam · {sbmRates.length} Batas Harga</span>
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-(--ink-primary)">
          Daftar Batas Harga Wajar
        </h1>
        <p className="text-sm text-(--ink-secondary) max-w-3xl">
          Acuan harga satuan maksimal berbasis PMK SBM Kemenkeu &amp; SHSD
          Kota Semarang / Jawa Tengah yang digunakan mesin cek RABJelas.
        </p>
      </header>

      {showGuides && (
        <div className="glass-panel rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-(--ink-secondary)">
          <Info
            className="h-4 w-4 shrink-0 text-(--accent) mt-0.5"
            aria-hidden="true"
          />
          <span>
            <strong>Prinsip Kejujuran Bukti:</strong> Setiap pos RAB yang tidak
            cocok dengan daftar di bawah ini tidak akan diberi harga perkiraan—sistem
            secara otomatis melabelinya <strong>Non-SBM (Verifikasi Manual)</strong>.
          </span>
        </div>
      )}

      <section
        aria-label="Tabel referensi standar plafon SBM dan SHSD"
        className="glass-panel rounded-xl overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-(--border-subtle) flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter kategori standar plafon"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-(--accent) text-white'
                      : 'bg-(--bg-subtle) text-(--ink-secondary) hover:text-(--ink-primary)'
                  }`}
                >
                  {cat === 'ALL' ? 'Semua' : cat}{' '}
                  <span className="font-mono-num">
                    ({categoryCounts[cat] ?? 0})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-(--ink-secondary)"
              aria-hidden="true"
            />
            <input
              id="sbm-catalog-search"
              name="sbm-catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode, komponen, sumber..."
              aria-label="Cari standar plafon SBM"
              className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-ground) text-base sm:text-sm text-(--ink-primary) placeholder:text-(--ink-secondary) focus:outline-2 focus:outline-(--accent)"
            />
          </div>
        </div>

        <div className="audit-table-wrapper">
          <table className="audit-table text-left">
            <caption className="sr-only">
              Daftar standar plafon harga satuan SBM Kemenkeu dan SHSD Jawa Tengah
            </caption>
            <thead>
              <tr className="bg-(--bg-subtle) border-b border-(--border-subtle) text-[11px] font-bold uppercase tracking-wider text-(--ink-secondary)">
                <th scope="col" className="py-3 px-4">
                  Kode
                </th>
                <th scope="col" className="py-3 px-3">
                  Komponen Biaya
                </th>
                <th scope="col" className="py-3 px-3">
                  Kategori
                </th>
                <th scope="col" className="py-3 px-3">
                  Satuan
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Plafon Maks
                </th>
                <th scope="col" className="py-3 px-4">
                  Sumber Regulasi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border-subtle) text-sm">
              {filteredRates.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-xs text-(--ink-secondary)"
                  >
                    Tidak ada standar plafon yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                filteredRates.map((rate) => (
                  <tr
                    key={rate.code}
                    className="hover:bg-(--bg-subtle)/60 transition-colors"
                  >
                    <th
                      scope="row"
                      className="py-3 px-4 font-mono-num text-xs font-bold text-(--cyan) whitespace-nowrap align-top"
                    >
                      {rate.code}
                    </th>
                    <td data-label="Komponen" className="py-3 px-3 align-top">
                      <div className="font-semibold text-(--ink-primary)">
                        {rate.nama}
                      </div>
                      {rate.aliases.length > 0 && (
                        <div className="mt-0.5 text-[11px] text-(--ink-secondary)">
                          Alias: {rate.aliases.slice(0, 3).join(', ')}
                        </div>
                      )}
                    </td>
                    <td
                      data-label="Kategori"
                      className="py-3 px-3 text-xs text-(--ink-secondary) whitespace-nowrap align-top"
                    >
                      {rate.kategori}
                    </td>
                    <td
                      data-label="Satuan"
                      className="py-3 px-3 font-mono-num text-xs text-(--ink-secondary) whitespace-nowrap align-top"
                    >
                      {rate.satuan}
                    </td>
                    <td
                      data-label="Plafon Maks"
                      className="py-3 px-3 text-right font-mono-num text-xs font-bold text-(--accent) whitespace-nowrap align-top"
                    >
                      {formatRupiah(rate.hargaMaks)}
                    </td>
                    <td
                      data-label="Sumber Regulasi"
                      className="py-3 px-4 text-xs text-(--ink-secondary) align-top"
                    >
                      <span>{rate.sumber}</span>{' '}
                      <span className="font-mono-num">({rate.tahun})</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
