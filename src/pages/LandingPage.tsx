import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Scale,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import sbmRatesJson from '../data/sbm-rates.json';
import { AuditFlagBadge } from '../components/StatusBadge';
import { auditRabItems } from '../lib/core/sbm-checker';
import type { SbmRate } from '../lib/core/types';
import {
  formatCompactRupiah,
  formatDeltaPercent,
  formatNumber,
  formatRupiah,
} from '../lib/format';
import type { ProjectState } from '../lib/storage/demo-store';

const sbmRates = sbmRatesJson as SbmRate[];

interface LandingPageProps {
  projects: ProjectState[];
  onStartAudit: (projectId?: string) => void;
  onGoUpload: () => void;
}

const PILLARS = [
  {
    title: 'Cek Plafon SBM & SHSD',
    description:
      'Setiap baris RAB dicocokkan secara deterministik terhadap tabel PMK SBM Kemenkeu & SHSD Jawa Tengah. Pos tanpa referensi dilabeli Non-SBM secara jujur tanpa angka perkiraan AI.',
    Icon: Scale,
  },
  {
    title: 'Audit CSV & Revisi Langsung',
    description:
      'Unggah berkas CSV RAB untuk pra-cek otomatis, beralih ke mode Verifikator untuk menyesuaikan harga ke plafon, lalu unduh Counter-Proposal CSV atau cetak Berita Acara.',
    Icon: FileSpreadsheet,
  },
  {
    title: 'Segel Integritas SHA-256',
    description:
      'Setiap keputusan verifikasi menyegel blok kriptografi Web Crypto SHA-256 berantai. Manipulasi rupiah sekecil apa pun langsung terdeteksi lengkap dengan indeks blok dan selisihnya.',
    Icon: ShieldCheck,
  },
] as const;

export function LandingPage({
  projects,
  onStartAudit,
  onGoUpload,
}: LandingPageProps) {
  const defaultProject = projects[0];
  const [previewMode, setPreviewMode] = useState<'markup' | 'nonsbm'>('markup');
  const [citationOpen, setCitationOpen] = useState(true);

  const defaultSummary = defaultProject
    ? auditRabItems(defaultProject.project.items, sbmRates)
    : null;

  const markupPreviewItem =
    defaultSummary?.items.find((i) => i.flag === 'INDIKASI_MARKUP') ?? null;
  const nonSbmPreviewItem =
    defaultSummary?.items.find((i) => i.flag === 'NON_SBM') ?? null;

  const activePreviewItem =
    previewMode === 'markup'
      ? markupPreviewItem
      : (nonSbmPreviewItem ?? markupPreviewItem);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Product-First Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-(--border-subtle) bg-(--bg-surface) px-3 py-1.5 text-xs font-semibold text-(--accent)">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Transparansi Anggaran Publik · Tanpa Login</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-(--ink-primary) leading-[1.15]">
            Audit RAB Publik Berbasis Plafon SBM &amp; Segel SHA-256.
          </h1>

          <p className="text-sm sm:text-base text-(--ink-secondary) leading-relaxed max-w-xl">
            Periksa kewajaran harga satuan Dana Desa, Dana Kelurahan, maupun
            pengadaan fasilitas kampus terhadap regulasi{' '}
            <strong className="text-(--ink-primary)">PMK SBM Kemenkeu</strong>{' '}
            dan{' '}
            <strong className="text-(--ink-primary)">SHSD Jawa Tengah</strong>{' '}
            secara deterministik—lengkap dengan deteksi pos duplikat dan rantai
            integritas anti-manipulasi.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartAudit(defaultProject?.project.id)}
              className="inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
            >
              <span>Mulai Audit RAB</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onGoUpload}
              className="inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-lg border border-(--border-subtle) bg-(--bg-surface) hover:border-(--accent) hover:text-(--accent) text-(--ink-primary) text-sm font-semibold transition-colors"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Unggah CSV Sendiri</span>
            </button>
          </div>

          <dl className="grid grid-cols-3 gap-4 pt-4 border-t border-(--border-subtle) max-w-lg">
            <div>
              <dt className="text-xs text-(--ink-secondary)">Referensi Plafon</dt>
              <dd className="mt-0.5 text-lg font-extrabold font-mono-num text-(--ink-primary)">
                28 pos
              </dd>
            </div>
            <div>
              <dt className="text-xs text-(--ink-secondary)">Proyek Simulasi</dt>
              <dd className="mt-0.5 text-lg font-extrabold font-mono-num text-(--ink-primary)">
                {projects.length} RAB
              </dd>
            </div>
            <div>
              <dt className="text-xs text-(--ink-secondary)">Integritas Data</dt>
              <dd className="mt-0.5 text-lg font-extrabold font-mono-num text-(--accent)">
                SHA-256
              </dd>
            </div>
          </dl>
        </div>

        {/* Interactive Flagged-Row Preview Card */}
        {activePreviewItem && (
          <aside
            aria-label="Pratinjau interaktif hasil audit pos RAB"
            className="lg:col-span-6 bg-(--bg-surface) border border-(--border-subtle) rounded-xl overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 bg-(--bg-subtle) border-b border-(--border-subtle) flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-(--ink-primary)">
                Pratinjau Audit Langsung ·{' '}
                {defaultProject?.project.lokasi ?? 'Proyek Simulasi'}
              </div>
              <div
                role="group"
                aria-label="Pilih contoh baris pratinjau"
                className="inline-flex items-center rounded-lg border border-(--border-subtle) bg-(--bg-surface) p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setPreviewMode('markup')}
                  aria-pressed={previewMode === 'markup'}
                  className={`min-h-11 sm:min-h-9 px-3 sm:px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    previewMode === 'markup'
                      ? 'bg-(--bg-subtle) text-(--ink-primary)'
                      : 'text-(--ink-secondary) hover:text-(--ink-primary)'
                  }`}
                >
                  +45% Mark-Up
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('nonsbm')}
                  aria-pressed={previewMode === 'nonsbm'}
                  className={`min-h-11 sm:min-h-9 px-3 sm:px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    previewMode === 'nonsbm'
                      ? 'bg-(--bg-subtle) text-(--ink-primary)'
                      : 'text-(--ink-secondary) hover:text-(--ink-primary)'
                  }`}
                >
                  Pos Non-SBM
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-(--ink-secondary)">
                    {activePreviewItem.kategori} ·{' '}
                    <span className="font-mono-num">
                      {formatNumber(activePreviewItem.volume)}{' '}
                      {activePreviewItem.satuan}
                    </span>
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-(--ink-primary)">
                    {activePreviewItem.uraian}
                  </h2>
                </div>
                <AuditFlagBadge flag={activePreviewItem.flag} />
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg bg-(--bg-ground) border border-(--border-subtle) p-3.5 text-xs">
                <div>
                  <dt className="text-(--ink-secondary)">Harga Diajukan</dt>
                  <dd className="mt-0.5 font-mono-num text-sm font-bold text-(--ink-primary)">
                    {formatRupiah(activePreviewItem.hargaSatuan)}
                  </dd>
                </div>
                <div>
                  <dt className="text-(--ink-secondary)">Plafon SBM/SHSD</dt>
                  <dd className="mt-0.5 font-mono-num text-sm font-bold text-(--accent)">
                    {activePreviewItem.sbmMax !== null
                      ? formatRupiah(activePreviewItem.sbmMax)
                      : 'Verifikasi Manual'}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-(--ink-secondary)">Selisih / Hemat</dt>
                  <dd
                    className="mt-0.5 font-mono-num text-sm font-bold"
                    style={{
                      color:
                        activePreviewItem.flag === 'INDIKASI_MARKUP'
                          ? 'var(--badge-markup-fg)'
                          : 'var(--ink-secondary)',
                    }}
                  >
                    {formatDeltaPercent(activePreviewItem.deltaPercent)}
                  </dd>
                </div>
              </dl>

              {activePreviewItem.potensiPenghematan > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs rounded-lg bg-(--bg-subtle) px-3.5 py-2.5">
                  <span className="text-(--ink-secondary) font-medium">
                    Potensi penghematan jika disesuaikan ke plafon:
                  </span>
                  <span className="font-mono-num font-extrabold text-(--accent) whitespace-nowrap">
                    {formatRupiah(activePreviewItem.potensiPenghematan)}
                  </span>
                </div>
              )}

              {/* Clickable Regulation Source Citation */}
              <div className="rounded-lg border border-(--border-subtle) overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCitationOpen((open) => !open)}
                  aria-expanded={citationOpen}
                  className="w-full min-h-11 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-(--ink-primary) bg-(--bg-surface) hover:bg-(--bg-ground) transition-colors"
                >
                  <span className="inline-flex items-center gap-2 text-(--accent)">
                    <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {activePreviewItem.matchedRate
                        ? `Sitasi Regulasi (${activePreviewItem.matchedRate.code})`
                        : 'Batas Bukti Non-SBM'}
                    </span>
                  </span>
                  {citationOpen ? (
                    <ChevronUp className="h-4 w-4 text-(--ink-secondary)" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-(--ink-secondary)" aria-hidden="true" />
                  )}
                </button>

                {citationOpen && (
                  <div className="px-3.5 py-3 bg-(--bg-ground) border-t border-(--border-subtle) text-xs text-(--ink-secondary) space-y-1">
                    {activePreviewItem.matchedRate ? (
                      <>
                        <p className="font-semibold text-(--ink-primary)">
                          {activePreviewItem.matchedRate.sumber}
                        </p>
                        <p className="font-mono-num">
                          Plafon maks:{' '}
                          {formatRupiah(activePreviewItem.matchedRate.hargaMaks)} /{' '}
                          {activePreviewItem.matchedRate.satuan} · Tahun{' '}
                          {activePreviewItem.matchedRate.tahun}
                        </p>
                      </>
                    ) : (
                      <p>
                        Pos ini tidak tercakup dalam tabel SBM/SHSD tertanam.
                        RABJelas tidak menebak harga plafon — verifikator wajib
                        memeriksa HPS dan survei pasar secara manual.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </section>

      {/* 3-Pillar Overview */}
      <section aria-labelledby="pillars-heading" className="space-y-4">
        <h2
          id="pillars-heading"
          className="text-xl font-extrabold tracking-tight text-(--ink-primary)"
        >
          Tiga Pilar Transparansi RABJelas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PILLARS.map(({ title, description, Icon }) => (
            <article
              key={title}
              className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-3"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-(--bg-subtle) text-(--accent)">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-(--ink-primary)">
                {title}
              </h3>
              <p className="text-sm text-(--ink-secondary) leading-relaxed">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Seeded Projects Quick Jump */}
      <section aria-labelledby="seeded-projects-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="seeded-projects-heading"
              className="text-xl font-extrabold tracking-tight text-(--ink-primary)"
            >
              Proyek RAB Simulasi Siap Audit
            </h2>
            <p className="text-xs text-(--ink-secondary) mt-0.5">
              Dataset sintetis Semarang &amp; Jawa Tengah — klik untuk langsung
              membuka ruang audit interaktif.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {projects.slice(0, 3).map((entry) => {
            const projSummary = auditRabItems(entry.project.items, sbmRates);
            return (
              <article
                key={entry.project.id}
                className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block text-xs font-semibold text-(--accent)">
                    {entry.project.sumberDana} · TA{' '}
                    <span className="font-mono-num">
                      {entry.project.tahunAnggaran}
                    </span>
                  </span>
                  <h3 className="text-base font-bold text-(--ink-primary)">
                    {entry.project.nama}
                  </h3>
                  <p className="text-xs text-(--ink-secondary) leading-relaxed">
                    {entry.project.deskripsi}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-(--border-subtle)">
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-(--ink-secondary)">Total Diajukan</dt>
                      <dd className="font-mono-num font-bold text-(--ink-primary)">
                        {formatCompactRupiah(projSummary.totalDiajukan)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-(--ink-secondary)">Potensi Hemat</dt>
                      <dd className="font-mono-num font-bold text-(--accent)">
                        {formatCompactRupiah(projSummary.totalPotensiPenghematan)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => onStartAudit(entry.project.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-ground) hover:border-(--accent) hover:text-(--accent) text-(--ink-primary) text-xs font-semibold transition-colors"
                  >
                    <span>Buka Ruang Audit</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-(--border-subtle) pt-6 text-xs text-(--ink-secondary) flex flex-wrap items-center justify-between gap-2">
        <p>
          <strong>RABJelas</strong> · Techcomfest 2027 (Smart Governance &amp;
          Public Service, SDG 16).
        </p>
        <p>
          100% client-side · Dataset simulasi sintetis tanpa PII nyata.
        </p>
      </footer>
    </div>
  );
}
