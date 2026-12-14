import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Copy,
  HelpCircle,
} from 'lucide-react';
import type { AuditFlag, VerificationStatus } from '../lib/core/types';

const FLAG_CONFIG: Record<
  AuditFlag,
  {
    label: string;
    fg: string;
    bg: string;
    Icon: typeof CheckCircle2;
  }
> = {
  WAJAR: {
    label: 'Wajar',
    fg: 'var(--badge-wajar-fg)',
    bg: 'var(--badge-wajar-bg)',
    Icon: CheckCircle2,
  },
  PERLU_KLARIFIKASI: {
    label: 'Perlu Klarifikasi',
    fg: 'var(--badge-klarifikasi-fg)',
    bg: 'var(--badge-klarifikasi-bg)',
    Icon: AlertTriangle,
  },
  INDIKASI_MARKUP: {
    label: 'Indikasi Mark-Up',
    fg: 'var(--badge-markup-fg)',
    bg: 'var(--badge-markup-bg)',
    Icon: AlertOctagon,
  },
  NON_SBM: {
    label: 'Non-SBM',
    fg: 'var(--badge-nonsbm-fg)',
    bg: 'var(--badge-nonsbm-bg)',
    Icon: HelpCircle,
  },
};

export function AuditFlagBadge({ flag }: { flag: AuditFlag }) {
  const { label, fg, bg, Icon } = FLAG_CONFIG[flag];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
      style={{ color: fg, backgroundColor: bg }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function DuplicateBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
      style={{
        color: 'var(--badge-klarifikasi-fg)',
        backgroundColor: 'var(--badge-klarifikasi-bg)',
      }}
      title="Pos dengan uraian dan satuan yang sama terdeteksi lebih dari satu kali"
    >
      <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Duplikat</span>
    </span>
  );
}

const VERIFICATION_LABELS: Record<
  VerificationStatus,
  { label: string; fg: string; bg: string }
> = {
  MENUNGGU: {
    label: 'Menunggu',
    fg: 'var(--badge-nonsbm-fg)',
    bg: 'var(--badge-nonsbm-bg)',
  },
  DISETUJUI: {
    label: 'Disetujui',
    fg: 'var(--badge-wajar-fg)',
    bg: 'var(--badge-wajar-bg)',
  },
  REVISI_DIMINTA: {
    label: 'Revisi Diminta',
    fg: 'var(--badge-klarifikasi-fg)',
    bg: 'var(--badge-klarifikasi-bg)',
  },
};

export function VerificationStatusBadge({
  status,
}: {
  status: VerificationStatus;
}) {
  const { label, fg, bg } = VERIFICATION_LABELS[status];
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
      style={{ color: fg, backgroundColor: bg }}
    >
      {label}
    </span>
  );
}
