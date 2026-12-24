import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell, type AppRoute } from './components/AppShell';
import {
  ToastStack,
  type ToastItem,
  type ToastTone,
} from './components/ToastStack';
import { AuditWorkspace } from './pages/AuditWorkspace';
import { LandingPage } from './pages/LandingPage';
import { SbmCatalogPage } from './pages/SbmCatalogPage';
import type { RabItem } from './lib/core/types';
import {
  adjustRabItemToSbmCeiling,
  approveAllWajarItems,
  approveRabItem,
  hydrateDemoStore,
  importCsvProject,
  requestRabItemClarification,
  resetDemoStore,
  restoreProjectIntegrity,
  restoreStoreSnapshot,
  saveDemoStore,
  tamperProjectItem,
  type DemoStoreState,
  type UserRole,
} from './lib/storage/demo-store';
import { applyTheme, getInitialTheme, type AppTheme } from './lib/theme';

const UploadPage = lazy(() =>
  import('./pages/UploadPage').then((mod) => ({
    default: mod.UploadPage,
  })),
);

function parseCurrentRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'audit') return 'audit';
  if (hash === 'plafon' || hash === 'tariffs' || hash === 'sbm') return 'plafon';
  if (hash === 'upload' || hash === 'unggah') return 'unggah';
  if (hash === 'ringkasan' || hash === '') {
    const path = window.location.pathname
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase();
    if (path === 'audit') return 'audit';
    if (path === 'plafon' || path === 'tariffs' || path === 'sbm')
      return 'plafon';
    if (path === 'upload' || path === 'unggah') return 'unggah';
    return 'ringkasan';
  }
  return 'ringkasan';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseCurrentRoute());
  const [theme, setTheme] = useState<AppTheme>(() => getInitialTheme());
  const [showGuides, setShowGuides] = useState(false);
  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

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

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      message: string,
      tone: ToastTone = 'emerald',
      options?: { undoLabel?: string; onUndo?: () => void },
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        {
          id,
          title,
          message,
          tone,
          undoLabel: options?.undoLabel,
          onUndo: options?.onUndo,
        },
      ]);
      window.setTimeout(
        () => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        },
        options?.onUndo ? 6000 : 4000,
      );
    },
    [],
  );

  const navigate = useCallback((nextRoute: AppRoute) => {
    const hashTarget =
      nextRoute === 'ringkasan'
        ? '#/'
        : nextRoute === 'plafon'
          ? '#/plafon'
          : nextRoute === 'unggah'
            ? '#/upload'
            : '#/audit';
    window.location.hash = hashTarget;
    setRoute(nextRoute);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleToggleRole = useCallback(
    (nextRole: UserRole) => {
      if (!store) return;
      const updated: DemoStoreState = { ...store, activeRole: nextRole };
      saveDemoStore(updated);
      setStore(updated);
      pushToast(
        nextRole === 'VERIFIKATOR'
          ? 'Mode Verifikator Aktif'
          : 'Mode Publik / Warga Aktif',
        nextRole === 'VERIFIKATOR'
          ? 'Tindakan verifikasi akan menyegel blok SHA-256 baru secara langsung.'
          : 'Tampilan transparansi baca-saja untuk warga dan auditor publik.',
        nextRole === 'VERIFIKATOR' ? 'emerald' : 'cyan',
      );
    },
    [store, pushToast],
  );

  const handleSelectProject = useCallback(
    (projectId: string) => {
      if (!store) return;
      const updated: DemoStoreState = { ...store, activeProjectId: projectId };
      saveDemoStore(updated);
      setStore(updated);
    },
    [store],
  );

  const handleResetDemo = useCallback(async () => {
    const previousSnapshot = store
      ? (JSON.parse(JSON.stringify(store)) as DemoStoreState)
      : null;
    setIsBusy(true);
    try {
      const fresh = await resetDemoStore();
      setStore(fresh);
      pushToast(
        'Data Demo Direset',
        'Seluruh proyek simulasi dan rantai SHA-256 dikembalikan ke kondisi awal.',
        'cyan',
        previousSnapshot
          ? {
              undoLabel: 'Urungkan',
              onUndo: () => {
                const restored = restoreStoreSnapshot(previousSnapshot);
                setStore(restored);
                pushToast(
                  'Reset Dibatalkan',
                  'Data dan riwayat verifikasi sebelumnya dipulihkan.',
                  'emerald',
                );
              },
            }
          : undefined,
      );
    } finally {
      setIsBusy(false);
    }
  }, [store, pushToast]);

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
        pushToast(
          'Pos Anggaran Disetujui',
          'Keputusan disegel pada blok audit SHA-256 baru.',
          'emerald',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store, pushToast],
  );

  const handleApproveAllWajar = useCallback(
    async (itemIds: string[]) => {
      if (!store || itemIds.length === 0) return;
      setIsBusy(true);
      try {
        const next = await approveAllWajarItems(
          store,
          store.activeProjectId,
          itemIds,
        );
        setStore(next);
        pushToast(
          `${itemIds.length} Pos Wajar Disetujui`,
          'Seluruh pos sesuai plafon SBM disetujui dan disegel dalam 1 blok SHA-256.',
          'emerald',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store, pushToast],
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
        pushToast(
          'Disesuaikan ke Plafon SBM',
          'Harga satuan diperbarui ke plafon SBM/SHSD dan disegel pada blok SHA-256 baru.',
          'emerald',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store, pushToast],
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
        pushToast(
          'Klarifikasi Diminta',
          'Catatan klarifikasi tersimpan dan disegel pada blok SHA-256 baru.',
          'amber',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [store, pushToast],
  );

  const handleSimulateTamper = useCallback(
    (itemId: string) => {
      if (!store) return;
      const next = tamperProjectItem(store, store.activeProjectId, itemId, 1.65);
      setStore(next);
      pushToast(
        'Manipulasi Data Terdeteksi',
        'Harga satuan diubah tanpa blok baru — rantai SHA-256 segera menandai ketidakcocokan.',
        'rose',
      );
    },
    [store, pushToast],
  );

  const handleRestoreIntegrity = useCallback(() => {
    if (!store) return;
    const next = restoreProjectIntegrity(store, store.activeProjectId);
    setStore(next);
    pushToast(
      'Integritas Dipulihkan',
      'Data dikembalikan ke snapshot terakhir yang tersegel oleh rantai SHA-256.',
      'emerald',
    );
  }, [store, pushToast]);

  const handleImportCsvProject = useCallback(
    async (payload: { nama: string; items: RabItem[] }) => {
      if (!store) return;
      setIsBusy(true);
      try {
        const next = await importCsvProject(store, payload);
        setStore(next);
        pushToast(
          'CSV Berhasil Diimpor',
          `"${payload.nama}" (${payload.items.length} pos) disegel sebagai Blok #0 SHA-256.`,
          'emerald',
        );
        navigate('audit');
      } finally {
        setIsBusy(false);
      }
    },
    [store, navigate, pushToast],
  );

  const handleQuickPrint = useCallback(() => {
    if (route !== 'audit') {
      navigate('audit');
      window.setTimeout(() => window.print(), 250);
    } else {
      window.print();
    }
  }, [route, navigate]);

  const activeProject = useMemo(() => {
    if (!store) return null;
    return (
      store.projects.find((p) => p.project.id === store.activeProjectId) ??
      store.projects[0] ??
      null
    );
  }, [store]);

  const pendingVerifyCount = useMemo(() => {
    if (!activeProject) return 0;
    return activeProject.project.items.filter(
      (item) => item.statusVerifikasi !== 'DISETUJUI',
    ).length;
  }, [activeProject]);

  if (!store || !activeProject) {
    return (
      <div
        className="min-h-screen bg-(--bg-ground) p-6 max-w-7xl mx-auto space-y-4"
        aria-busy="true"
        aria-label="Memuat RABJelas"
      >
        <div className="h-14 rounded-2xl bg-(--bg-subtle) animate-pulse" />
        <div className="h-80 rounded-2xl bg-(--bg-subtle) animate-pulse" />
      </div>
    );
  }

  return (
    <>
      <AppShell
        currentRoute={route}
        activeRole={store.activeRole}
        theme={theme}
        showGuides={showGuides}
        pendingVerifyCount={pendingVerifyCount}
        isResetting={isBusy}
        onNavigate={navigate}
        onToggleRole={handleToggleRole}
        onToggleGuides={() => setShowGuides((prev) => !prev)}
        onResetDemo={handleResetDemo}
        onToggleTheme={handleToggleTheme}
        onQuickPrint={handleQuickPrint}
      >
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
            showGuides={showGuides}
            isBusy={isBusy}
            onSelectProject={handleSelectProject}
            onSwitchToVerifikator={() => handleToggleRole('VERIFIKATOR')}
            onApproveItem={handleApproveItem}
            onApproveAllWajar={handleApproveAllWajar}
            onAdjustItemToSbm={handleAdjustItemToSbm}
            onRequestClarification={handleRequestClarification}
            onSimulateTamper={handleSimulateTamper}
            onRestoreIntegrity={handleRestoreIntegrity}
          />
        )}

        {route === 'plafon' && <SbmCatalogPage showGuides={showGuides} />}

        {route === 'unggah' && (
          <Suspense
            fallback={
              <div
                className="mx-auto max-w-5xl px-4 sm:px-6 py-6"
                aria-busy="true"
                aria-label="Memuat halaman unggah CSV"
              >
                <div className="h-64 rounded-2xl bg-(--bg-subtle) animate-pulse" />
              </div>
            }
          >
            <UploadPage
              isBusy={isBusy}
              onImportProject={handleImportCsvProject}
            />
          </Suspense>
        )}
      </AppShell>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
