import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  HelpCircle,
  Menu,
  Moon,
  Printer,
  RotateCcw,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { UserRole } from '../lib/storage/demo-store';
import type { AppTheme } from '../lib/theme';

export type AppRoute = 'ringkasan' | 'audit' | 'plafon' | 'unggah';

interface AppShellProps {
  currentRoute: AppRoute;
  activeRole: UserRole;
  theme: AppTheme;
  showGuides: boolean;
  pendingVerifyCount: number;
  isResetting?: boolean;
  onNavigate: (route: AppRoute) => void;
  onToggleRole: (role: UserRole) => void;
  onToggleGuides: () => void;
  onResetDemo: () => void;
  onToggleTheme: () => void;
  onQuickPrint: () => void;
  children: ReactNode;
}

export function AppShell({
  currentRoute,
  activeRole,
  theme,
  showGuides,
  pendingVerifyCount,
  isResetting = false,
  onNavigate,
  onToggleRole,
  onToggleGuides,
  onResetDemo,
  onToggleTheme,
  onQuickPrint,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const settingsDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'ringkasan', label: 'Ringkasan' },
    { route: 'audit', label: 'Audit RAB' },
    { route: 'plafon', label: 'Batas Harga' },
    { route: 'unggah', label: 'Unggah CSV' },
  ];

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="min-h-screen flex flex-col text-(--ink-primary)">
      {/* Minimal Sticky Top Bar */}
      <header className="sticky top-0 z-30 glass-chrome border-b border-(--border-subtle) print:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Brand + Inline Nav */}
          <div className="flex items-center gap-5 min-w-0">
            <button
              type="button"
              onClick={() => handleNavClick('ringkasan')}
              className="text-lg font-extrabold tracking-tight text-(--ink-primary) hover:text-(--accent) transition-colors whitespace-nowrap rounded-lg px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
            >
              RABJelas
            </button>

            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-1"
            >
              {navItems.map(({ route, label }) => {
                const active = currentRoute === route;
                return (
                  <button
                    key={route}
                    type="button"
                    onClick={() => handleNavClick(route)}
                    aria-current={active ? 'page' : undefined}
                    className={`min-h-10 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) ${
                      active
                        ? 'text-(--accent) font-semibold bg-(--accent-soft)'
                        : 'text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle)'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Role Dropdown + Bantuan Toggle + Settings Gear */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="topbar-role-select" className="sr-only">
              Pilih peran aktif
            </label>
            <select
              id="topbar-role-select"
              value={activeRole}
              onChange={(e) => onToggleRole(e.target.value as UserRole)}
              className="min-h-10 rounded-lg border border-(--border-subtle) bg-(--bg-surface) px-2.5 py-1.5 text-xs sm:text-sm font-medium text-(--ink-primary) focus:outline-2 focus:outline-(--accent)"
            >
              <option value="PUBLIK">Mode: Publik / Warga</option>
              <option value="VERIFIKATOR">
                Mode: Verifikator
                {pendingVerifyCount > 0 ? ` (${pendingVerifyCount})` : ''}
              </option>
            </select>

            <button
              type="button"
              onClick={onToggleGuides}
              aria-pressed={showGuides}
              className={`inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) ${
                showGuides
                  ? 'bg-amber-400 border-amber-500 text-slate-950 hover:bg-amber-300 font-semibold'
                  : 'border-(--border-subtle) bg-(--bg-surface) text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle)'
              }`}
            >
              <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Bantuan</span>
            </button>

            <button
              type="button"
              onClick={() => settingsDialogRef.current?.showModal()}
              aria-label="Pengaturan"
              title="Pengaturan"
              className="inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle) transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Buka menu navigasi"
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-(--ink-secondary) hover:text-(--ink-primary)"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi mobile"
            className="md:hidden border-t border-(--border-subtle) px-4 py-2 flex flex-col gap-1 bg-(--bg-surface)"
          >
            {navItems.map(({ route, label }) => {
              const active = currentRoute === route;
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => handleNavClick(route)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-11 px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors ${
                    active
                      ? 'text-(--accent) font-semibold bg-(--accent-soft)'
                      : 'text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle)'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Settings Native Dialog */}
      <dialog
        ref={settingsDialogRef}
        aria-labelledby="settings-dialog-title"
        onClick={(e) => {
          if (e.target === settingsDialogRef.current)
            settingsDialogRef.current?.close();
        }}
        className="m-auto w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-(--border-subtle) bg-(--bg-surface) text-(--ink-primary) p-0 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-(--border-subtle)">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-(--accent)" aria-hidden="true" />
            <h2 id="settings-dialog-title" className="text-base font-bold">
              Pengaturan
            </h2>
          </div>
          <button
            type="button"
            onClick={() => settingsDialogRef.current?.close()}
            aria-label="Tutup pengaturan"
            className="inline-flex items-center justify-center min-h-9 min-w-9 rounded-lg text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle)"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Tampilan / Appearance */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary)">
              Tampilan
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'light') onToggleTheme();
                }}
                aria-pressed={theme === 'light'}
                className={`flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'bg-(--accent-soft) border-(--accent-border) text-(--accent)'
                    : 'border-(--border-subtle) bg-(--bg-ground) text-(--ink-secondary) hover:text-(--ink-primary)'
                }`}
              >
                <Sun className="h-4 w-4" aria-hidden="true" />
                <span>Terang</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'dark') onToggleTheme();
                }}
                aria-pressed={theme === 'dark'}
                className={`flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'bg-(--accent-soft) border-(--accent-border) text-(--accent)'
                    : 'border-(--border-subtle) bg-(--bg-ground) text-(--ink-secondary) hover:text-(--ink-primary)'
                }`}
              >
                <Moon className="h-4 w-4" aria-hidden="true" />
                <span>Gelap</span>
              </button>
            </div>
          </div>

          {/* Aksi */}
          <div className="space-y-2 pt-3 border-t border-(--border-subtle)">
            <p className="text-xs font-bold uppercase tracking-wide text-(--ink-secondary)">
              Aksi Data
            </p>
            <button
              type="button"
              onClick={() => {
                settingsDialogRef.current?.close();
                onQuickPrint();
              }}
              className="flex items-center justify-center gap-2 w-full min-h-11 px-3 py-2 rounded-xl border border-(--border-subtle) bg-(--bg-ground) hover:bg-(--bg-subtle) text-xs font-semibold text-(--ink-primary) transition-colors"
            >
              <Printer className="h-4 w-4 text-(--accent)" aria-hidden="true" />
              <span>Cetak Berita Acara</span>
            </button>
            <button
              type="button"
              disabled={isResetting}
              onClick={() => {
                settingsDialogRef.current?.close();
                onResetDemo();
              }}
              className="flex items-center justify-center gap-2 w-full min-h-11 px-3 py-2 rounded-xl border border-(--rose-border) bg-(--rose-soft) hover:opacity-90 text-xs font-semibold text-(--rose) disabled:opacity-60 transition-opacity"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
