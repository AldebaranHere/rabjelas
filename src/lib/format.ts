import type { ActorRole, AuditAction, AuditFlag } from './core/types';

const AUDIT_FLAG_LABELS: Record<AuditFlag, string> = {
  WAJAR: 'Wajar',
  PERLU_KLARIFIKASI: 'Perlu Klarifikasi',
  INDIKASI_MARKUP: 'Indikasi Mark-Up',
  NON_SBM: 'Non-SBM',
};

const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  INISIALISASI_RAB: 'Inisialisasi RAB',
  REVISI_KE_PLAFON_SBM: 'Revisi ke Plafon SBM',
  REVISI_MASSAL_SBM: 'Revisi Massal ke Plafon SBM',
  PERSETUJUAN_ITEM: 'Persetujuan Pos',
  KLARIFIKASI_ITEM: 'Permintaan Klarifikasi',
};

const ACTOR_ROLE_LABELS: Record<ActorRole, string> = {
  PUBLIK: 'Publik / Warga',
  VERIFIKATOR: 'Verifikator / Bendahara',
  SISTEM: 'Sistem',
};

export function formatAuditFlag(flag: AuditFlag): string {
  return AUDIT_FLAG_LABELS[flag];
}

export function formatAuditAction(action: AuditAction): string {
  return AUDIT_ACTION_LABELS[action];
}

export function formatActorRole(role: ActorRole): string {
  return ACTOR_ROLE_LABELS[role];
}

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

export function formatRupiah(amount: number): string {
  return idrFormatter.format(Math.round(amount));
}

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  return formatRupiah(amount);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatDeltaPercent(delta: number | null): string {
  if (delta === null) return 'Non-SBM';
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(1).replace('.', ',')}%`;
}

export function formatTimestampId(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}

export function truncateHash(hash: string, edge = 8): string {
  if (hash.length <= edge * 2 + 3) return hash;
  return `${hash.slice(0, edge)}…${hash.slice(-edge)}`;
}
