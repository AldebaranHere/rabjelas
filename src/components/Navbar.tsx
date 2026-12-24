import { useRef } from 'react';
import { RotateCcw, ShieldCheck, UserCheck, Users } from 'lucide-react';
import type { UserRole } from '../lib/storage/demo-store';

export type AppRoute = 'ringkasan' | 'audit' | 'unggah';

interface NavbarProps {
  currentRoute: AppRoute;
  activeRole: UserRole;
  onNavigate: (route: AppRoute) => void;
  onToggleRole: (role: UserRole) => void;
  onResetDemo: () => void;
  isResetting?: boolean;
}

const NAV_ITEMS: Array<{ route: AppRoute; label: string }> = [
  { route: 'ringkasan', label: 'Ringkasan' },
  { route: 'audit', label: 'Audit RAB' },
  { route: 'unggah', label: 'Unggah CSV' },
];

export function Navbar({
  currentRoute,
  activeRole,
  onNavigate,
  onToggleRole,
  onResetDemo,
  isResetting = false,
}: NavbarProps) {
  const resetDialogRef = useRef<HTMLDialogElement>(null);

  return (
    <header className="bg-(--bg-surface) border-b border-(--border-subtle) print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => onNavigate('ringkasan')}
            className="flex items-center gap-2.5 min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) rounded-lg"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-(--accent) text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-extrabold tracking-tight text-(--ink-primary) leading-none">
                RABJelas
              </span>
              <span className="block text-[11px] font-medium text-(--ink-secondary) mt-0.5">
                Audit RAB Publik
              </span>
            </span>
          </button>

          <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map(({ route, label }) => {
              const active = currentRoute === route;
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => onNavigate(route)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-11 px-3 py-2 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) ${
                    active
                      ? 'bg-(--bg-subtle) text-(--accent)'
                      : 'text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle)'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Pilih peran aktif"
            className="inline-flex items-center rounded-lg border border-(--border-subtle) bg-(--bg-ground) p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleRole('PUBLIK')}
              aria-pressed={activeRole === 'PUBLIK'}
              className={`inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                activeRole === 'PUBLIK'
                  ? 'bg-(--bg-surface) text-(--ink-primary) shadow-xs border border-(--border-subtle)'
                  : 'text-(--ink-secondary) hover:text-(--ink-primary)'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Publik / Warga</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleRole('VERIFIKATOR')}
              aria-pressed={activeRole === 'VERIFIKATOR'}
              className={`inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                activeRole === 'VERIFIKATOR'
                  ? 'bg-(--accent) text-white'
                  : 'text-(--ink-secondary) hover:text-(--ink-primary)'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verifikator / Bendahara</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => resetDialogRef.current?.showModal()}
            disabled={isResetting}
            className="inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle) disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
            title="Kembalikan seluruh proyek demo ke kondisi awal"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>

      <dialog
        ref={resetDialogRef}
        aria-labelledby="reset-demo-title"
        aria-describedby="reset-demo-desc"
        className="m-auto w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-(--border-subtle) bg-(--bg-surface) p-5 text-(--ink-primary) shadow-xl"
      >
        <div className="space-y-2">
          <h2 id="reset-demo-title" className="text-base font-bold">
            Reset semua data demo?
          </h2>
          <p id="reset-demo-desc" className="text-sm text-(--ink-secondary) leading-relaxed">
            Seluruh berkas CSV yang diunggah, catatan verifikasi, dan blok revisi
            SHA-256 yang sudah disegel akan dihapus lalu dikembalikan ke data awal.
          </p>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => resetDialogRef.current?.close()}
            className="min-h-11 px-4 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle) transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isResetting}
            onClick={() => {
              resetDialogRef.current?.close();
              onResetDemo();
            }}
            className="min-h-11 px-4 py-2 rounded-lg text-xs font-bold text-white transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
            style={{ backgroundColor: 'var(--badge-markup-fg)' }}
          >
            Reset Semua Data
          </button>
        </div>
      </dialog>
    </header>
  );
}
