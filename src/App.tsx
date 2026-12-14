import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Download, ShieldCheck } from 'lucide-react';
import { Navbar, type AppRoute } from './components/Navbar';
import { AuditWorkspace } from './pages/AuditWorkspace';
import sbmRatesJson from './data/sbm-rates.json';
import { auditRabItems } from './lib/core/sbm-checker';
import type { SbmRate } from './lib/core/types';
import { formatCompactRupiah } from './lib/format';
import {
  adjustRabItemToSbmCeiling,
  approveRabItem,
  hydrateDemoStore,
  requestRabItemClarification,
  resetDemoStore,
  saveDemoStore,
  type DemoStoreState,
  type UserRole,
} from './lib/storage/demo-store';

const sbmRates = sbmRatesJson as SbmRate[];

function parseHashRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'ringkasan') return 'ringkasan';
  if (hash === 'unggah') return 'unggah';
  return 'audit';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hydrateDemoStore().then((hydrated) => {
      if (active) {
        setStore(hydrated);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    window.location.hash = `#/${nextRoute}`;
    setRoute(nextRoute);
  }, []);

  const handleToggleRole = useCallback(
    (nextRole: UserRole) => {
      if (!store) return;
      const updated: DemoStoreState = { ...store, activeRole: nextRole };
      saveDemoStore(updated);
      setStore(updated);
      setStatusMessage(
        nextRole === 'VERIFIKATOR'
          ? 'Mode Verifikator / Bendahara aktif — tindakan verifikasi akan menyegel blok SHA-256 baru.'
          : 'Mode Publik / Warga aktif — tampilan transparansi baca-saja.',
      );
    },
    [store],
  );

  const handleSelectProject = useCallback(
    (projectId: string) => {
      if (!store) return;
      const updated: DemoStoreState = { ...store, activeProjectId: projectId };
      saveDemoStore(updated);
      setStore(updated);
      setStatusMessage(null);
    },
    [store],
  );

  const handleResetDemo = useCallback(async () => {
    setIsBusy(true);
    try {
      const fresh = await resetDemoStore();
      setStore(fresh);
      setStatusMessage(
        'Seluruh proyek demo dan rantai SHA-256 berhasil dikembalikan ke kondisi awal.',
      );
    } finally {
      setIsBusy(false);
    }
  }, []);

  const handleApproveItem = useCallback(
    async (itemId: string, catatan: string) => {
      if (!store) return;
      setIsBusy(true);
      try {
        const next = await approveRabItem(
          store,
          store.activeProjectId,
          itemId,
          catatan,
        );
        setStore(next);
        setStatusMessage(
          'Pos anggaran disetujui dan blok audit SHA-256 baru telah disegel.',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store],
  );

  const handleAdjustItemToSbm = useCallback(
    async (itemId: string, sbmMax: number, catatan: string) => {
      if (!store) return;
      setIsBusy(true);
      try {
        const next = await adjustRabItemToSbmCeiling(
          store,
          store.activeProjectId,
          itemId,
          sbmMax,
          catatan,
        );
        setStore(next);
        setStatusMessage(
          'Harga satuan disesuaikan ke plafon SBM/SHSD dan disegel pada blok SHA-256 baru.',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store],
  );

  const handleRequestClarification = useCallback(
    async (itemId: string, catatan: string) => {
      if (!store) return;
      setIsBusy(true);
      try {
        const next = await requestRabItemClarification(
          store,
          store.activeProjectId,
          itemId,
          catatan,
        );
        setStore(next);
        setStatusMessage(
          'Permintaan klarifikasi tercatat dan disegel pada blok SHA-256 baru.',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store],
  );

  if (!store) {
    return (
      <div
        className="min-h-screen bg-(--bg-ground) p-6 max-w-7xl mx-auto space-y-4"
        aria-busy="true"
        aria-label="Memuat ruang kerja audit RABJelas"
      >
        <div className="h-14 rounded-xl bg-(--bg-subtle) animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-(--bg-subtle) animate-pulse" />
          ))}
        </div>
        <div className="h-80 rounded-xl bg-(--bg-subtle) animate-pulse" />
      </div>
    );
  }

  const activeProject =
    store.projects.find((p) => p.project.id === store.activeProjectId) ??
    store.projects[0]!;

  return (
    <div className="min-h-screen bg-(--bg-ground) text-(--ink-primary) flex flex-col">
      <Navbar
        currentRoute={route}
        activeRole={store.activeRole}
        onNavigate={navigate}
        onToggleRole={handleToggleRole}
        onResetDemo={handleResetDemo}
        isResetting={isBusy}
      />

      <main className="flex-1">
        {route === 'audit' && (
          <AuditWorkspace
            projects={store.projects}
            activeProject={activeProject}
            activeRole={store.activeRole}
            isBusy={isBusy}
            statusMessage={statusMessage}
            onSelectProject={handleSelectProject}
            onSwitchToVerifikator={() => handleToggleRole('VERIFIKATOR')}
            onApproveItem={handleApproveItem}
            onAdjustItemToSbm={handleAdjustItemToSbm}
            onRequestClarification={handleRequestClarification}
          />
        )}

        {route === 'ringkasan' && (
          <section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-subtle) px-3 py-1 text-xs font-semibold text-(--accent)">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Audit RAB Deterministik Berbasis SBM/SHSD &amp; SHA-256
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-(--ink-primary)">
                Ringkasan Proyek RAB Tersedia
              </h1>
              <p className="text-sm text-(--ink-secondary) max-w-2xl">
                Pilih salah satu proyek simulasi Semarang/Jawa Tengah untuk
                langsung memeriksa kepatuhan plafon SBM/SHSD tanpa login.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {store.projects.map((entry) => {
                const projSummary = auditRabItems(entry.project.items, sbmRates);
                return (
                  <article
                    key={entry.project.id}
                    className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-(--accent)">
                        {entry.project.sumberDana}
                      </span>
                      <h2 className="text-base font-bold text-(--ink-primary)">
                        {entry.project.nama}
                      </h2>
                      <p className="text-xs text-(--ink-secondary)">
                        {entry.project.deskripsi}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-(--border-subtle)">
                      <dl className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <dt className="text-(--ink-secondary)">Diajukan</dt>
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
                        onClick={() => {
                          handleSelectProject(entry.project.id);
                          navigate('audit');
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-xs font-semibold transition-colors"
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
        )}

        {route === 'unggah' && (
          <section className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-5">
            <div className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-6 space-y-4">
              <h1 className="text-xl font-extrabold text-(--ink-primary)">
                Unggah &amp; Validasi CSV RAB
              </h1>
              <p className="text-sm text-(--ink-secondary)">
                Unduh contoh file CSV RAB bermasalah untuk memeriksa format kolom
                standar (<code className="font-mono-num">kategori,uraian,spesifikasi,satuan,volume,harga_satuan</code>),
                atau kembali ke ruang audit interaktif.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/sample-rab-bermasalah.csv"
                  download
                  className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-sm font-semibold"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Unduh Contoh CSV Bermasalah</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('audit')}
                  className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-lg border border-(--border-subtle) text-sm font-semibold text-(--ink-primary) hover:bg-(--bg-subtle)"
                >
                  <span>Kembali ke Audit RAB</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
