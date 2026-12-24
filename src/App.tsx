import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { Navbar, type AppRoute } from './components/Navbar';
import { AuditWorkspace } from './pages/AuditWorkspace';
import { LandingPage } from './pages/LandingPage';
import type { RabItem } from './lib/core/types';
import {
  adjustAllOverCeilingToSbm,
  adjustRabItemToSbmCeiling,
  approveRabItem,
  hydrateDemoStore,
  importCsvProject,
  requestRabItemClarification,
  resetDemoStore,
  restoreProjectIntegrity,
  saveDemoStore,
  tamperProjectItem,
  type DemoStoreState,
  type UserRole,
} from './lib/storage/demo-store';

const UploadPage = lazy(() =>
  import('./pages/UploadPage').then((mod) => ({
    default: mod.UploadPage,
  })),
);

function parseCurrentRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'audit') return 'audit';
  if (hash === 'upload' || hash === 'unggah') return 'unggah';
  if (hash === 'ringkasan' || hash === '') {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (path === 'audit') return 'audit';
    if (path === 'upload' || path === 'unggah') return 'unggah';
    return 'ringkasan';
  }
  return 'ringkasan';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseCurrentRoute());
  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    message: string;
    tone: 'success' | 'info';
  } | null>(null);
  const [toastPaused, setToastPaused] = useState(false);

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
    const onRouteChange = () => setRoute(parseCurrentRoute());
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  useEffect(() => {
    if (!statusNotice || toastPaused) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [statusNotice, toastPaused]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const hashTarget =
      nextRoute === 'ringkasan'
        ? '#/'
        : nextRoute === 'unggah'
          ? '#/upload'
          : '#/audit';
    window.location.hash = hashTarget;
    setRoute(nextRoute);
  }, []);

  const handleToggleRole = useCallback(
    (nextRole: UserRole) => {
      if (!store) return;
      const updated: DemoStoreState = { ...store, activeRole: nextRole };
      saveDemoStore(updated);
      setStore(updated);
      setStatusNotice({
        tone: 'info',
        message:
          nextRole === 'VERIFIKATOR'
            ? 'Mode Verifikator / Bendahara aktif — tindakan verifikasi akan menyegel blok SHA-256 baru.'
            : 'Mode Publik / Warga aktif — tampilan transparansi baca-saja.',
      });
    },
    [store],
  );

  const handleSelectProject = useCallback(
    (projectId: string) => {
      if (!store) return;
      const updated: DemoStoreState = { ...store, activeProjectId: projectId };
      saveDemoStore(updated);
      setStore(updated);
      setStatusNotice(null);
    },
    [store],
  );

  const handleResetDemo = useCallback(async () => {
    setIsBusy(true);
    try {
      const fresh = await resetDemoStore();
      setStore(fresh);
      setStatusNotice({
        tone: 'success',
        message:
          'Seluruh proyek demo dan rantai SHA-256 berhasil dikembalikan ke kondisi awal.',
      });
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
        setStatusNotice({
          tone: 'success',
          message:
            'Pos anggaran disetujui dan blok audit SHA-256 baru telah disegel.',
        });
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
        setStatusNotice({
          tone: 'success',
          message:
            'Harga satuan disesuaikan ke plafon SBM/SHSD dan disegel pada blok SHA-256 baru.',
        });
      } finally {
        setIsBusy(false);
      }
    },
    [store],
  );

  const handleAdjustAllToSbm = useCallback(
    async (adjustments: ReadonlyArray<{ itemId: string; sbmMax: number }>) => {
      if (!store) return;
      setIsBusy(true);
      try {
        const next = await adjustAllOverCeilingToSbm(
          store,
          store.activeProjectId,
          adjustments,
        );
        setStore(next);
        setStatusNotice({
          tone: 'success',
          message: `Seluruh ${adjustments.length} pos di atas plafon berhasil disesuaikan ke plafon SBM/SHSD dan disegel pada blok SHA-256 baru.`,
        });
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
        setStatusNotice({
          tone: 'success',
          message:
            'Permintaan klarifikasi tercatat dan disegel pada blok SHA-256 baru.',
        });
      } finally {
        setIsBusy(false);
      }
    },
    [store],
  );

  const handleSimulateTamper = useCallback(
    (itemId: string) => {
      if (!store) return;
      const next = tamperProjectItem(store, store.activeProjectId, itemId, 1.65);
      setStore(next);
      setStatusNotice(null);
    },
    [store],
  );

  const handleRestoreIntegrity = useCallback(() => {
    if (!store) return;
    const next = restoreProjectIntegrity(store, store.activeProjectId);
    setStore(next);
    setStatusNotice({
      tone: 'success',
      message:
        'Integritas data dipulihkan ke snapshot terakhir yang disegel oleh rantai SHA-256.',
    });
  }, [store]);

  const handleImportCsvProject = useCallback(
    async (payload: { nama: string; items: RabItem[] }) => {
      if (!store) return;
      setIsBusy(true);
      try {
        const next = await importCsvProject(store, payload);
        setStore(next);
        setStatusNotice({
          tone: 'success',
          message: `CSV "${payload.nama}" (${payload.items.length} pos) berhasil diimpor dan disegel sebagai Blok #0 SHA-256.`,
        });
        navigate('audit');
      } finally {
        setIsBusy(false);
      }
    },
    [store, navigate],
  );

  if (!store) {
    return (
      <div
        className="min-h-screen bg-(--bg-ground) p-6 max-w-7xl mx-auto space-y-4"
        aria-busy="true"
        aria-label="Memuat RABJelas"
      >
        <div className="h-14 rounded-xl bg-(--bg-subtle) animate-pulse" />
        <div className="h-80 rounded-xl bg-(--bg-subtle) animate-pulse" />
      </div>
    );
  }

  const activeProject =
    store.projects.find((p) => p.project.id === store.activeProjectId) ??
    store.projects[0]!;

  return (
    <div className="min-h-screen bg-(--bg-ground) text-(--ink-primary) flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-(--accent) focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-white"
      >
        Lewati ke konten utama
      </a>

      <Navbar
        currentRoute={route}
        activeRole={store.activeRole}
        onNavigate={navigate}
        onToggleRole={handleToggleRole}
        onResetDemo={handleResetDemo}
        isResetting={isBusy}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {route === 'ringkasan' && (
          <LandingPage
            projects={store.projects}
            onStartAudit={(projectId) => {
              if (projectId) handleSelectProject(projectId);
              navigate('audit');
            }}
            onGoUpload={() => navigate('unggah')}
          />
        )}

        {route === 'audit' && (
          <AuditWorkspace
            projects={store.projects}
            activeProject={activeProject}
            activeRole={store.activeRole}
            isBusy={isBusy}
            onSelectProject={handleSelectProject}
            onSwitchToVerifikator={() => handleToggleRole('VERIFIKATOR')}
            onApproveItem={handleApproveItem}
            onAdjustItemToSbm={handleAdjustItemToSbm}
            onAdjustAllToSbm={handleAdjustAllToSbm}
            onRequestClarification={handleRequestClarification}
            onSimulateTamper={handleSimulateTamper}
            onRestoreIntegrity={handleRestoreIntegrity}
          />
        )}

        {route === 'unggah' && (
          <Suspense
            fallback={
              <div
                className="mx-auto max-w-5xl px-4 sm:px-6 py-6"
                aria-busy="true"
                aria-label="Memuat halaman unggah CSV"
              >
                <div className="h-64 rounded-xl bg-(--bg-subtle) animate-pulse" />
              </div>
            }
          >
            <UploadPage
              isBusy={isBusy}
              onImportProject={handleImportCsvProject}
            />
          </Suspense>
        )}
      </main>

      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          onPointerEnter={() => setToastPaused(true)}
          onPointerLeave={() => setToastPaused(false)}
          onFocus={() => setToastPaused(true)}
          onBlur={() => setToastPaused(false)}
          className="fixed bottom-4 right-4 z-40 max-w-md flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium shadow-lg print:hidden"
          style={
            statusNotice.tone === 'success'
              ? {
                  backgroundColor: 'var(--badge-wajar-bg)',
                  color: 'var(--badge-wajar-fg)',
                  borderColor: 'var(--badge-wajar-fg)',
                }
              : {
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                  borderColor: 'var(--border-subtle)',
                }
          }
        >
          {statusNotice.tone === 'success' ? (
            <CheckCircle2
              className="h-4 w-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <Info
              className="h-4 w-4 shrink-0 mt-0.5 text-(--accent)"
              aria-hidden="true"
            />
          )}
          <span className="flex-1">{statusNotice.message}</span>
          <button
            type="button"
            onClick={() => {
              setToastPaused(false);
              setStatusNotice(null);
            }}
            aria-label="Tutup notifikasi"
            className="shrink-0 -my-2 -mr-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-(--accent)"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
