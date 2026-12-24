import { CheckCircle2, Info, RotateCcw, ShieldAlert, X } from 'lucide-react';

export type ToastTone = 'emerald' | 'amber' | 'rose' | 'cyan';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  tone: ToastTone;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TONE_STYLES: Record<
  ToastTone,
  { border: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  emerald: {
    border: 'var(--accent-border)',
    iconColor: 'var(--accent)',
    Icon: CheckCircle2,
  },
  cyan: {
    border: 'var(--cyan-border)',
    iconColor: 'var(--cyan)',
    Icon: Info,
  },
  amber: {
    border: 'var(--amber-border)',
    iconColor: 'var(--amber)',
    Icon: ShieldAlert,
  },
  rose: {
    border: 'var(--rose-border)',
    iconColor: 'var(--rose)',
    Icon: ShieldAlert,
  },
};

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed right-4 bottom-4 z-50 flex flex-col gap-2.5 w-[min(390px,calc(100vw-2rem))] pointer-events-none print:hidden"
    >
      {toasts.map((toast) => {
        const { border, iconColor, Icon } = TONE_STYLES[toast.tone];
        return (
          <div
            key={toast.id}
            role="status"
            className="toast-enter pointer-events-auto glass-chrome rounded-xl p-3.5 border flex items-start gap-3"
            style={{
              borderColor: border,
              boxShadow: 'var(--shadow-toast)',
            }}
          >
            <Icon
              className="h-4 w-4 shrink-0 mt-0.5"
              style={{ color: iconColor }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-(--ink-primary)">
                {toast.title}
              </p>
              <p className="mt-0.5 text-xs text-(--ink-secondary) leading-relaxed">
                {toast.message}
              </p>
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.();
                    onDismiss(toast.id);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 min-h-9 px-2.5 py-1 rounded-lg border border-(--border-subtle) bg-(--bg-subtle) hover:bg-(--bg-hover) text-xs font-semibold text-(--ink-primary) transition-colors"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>{toast.undoLabel ?? 'Urungkan'}</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="inline-flex items-center justify-center min-h-9 min-w-9 rounded-lg text-(--ink-secondary) hover:text-(--ink-primary) hover:bg-(--bg-subtle) shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
