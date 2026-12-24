export type RabCategory =
  | 'Material'
  | 'Peralatan'
  | 'Jasa'
  | 'Operasional'
  | 'Konsumsi';

export const RAB_CATEGORIES: readonly RabCategory[] = [
  'Material',
  'Peralatan',
  'Jasa',
  'Operasional',
  'Konsumsi',
] as const;

export type VerificationStatus = 'MENUNGGU' | 'DISETUJUI' | 'REVISI_DIMINTA';

export type AuditFlag =
  | 'WAJAR'
  | 'PERLU_KLARIFIKASI'
  | 'INDIKASI_MARKUP'
  | 'NON_SBM';

export type ActorRole = 'PUBLIK' | 'VERIFIKATOR' | 'SISTEM';

export type AuditAction =
  | 'INISIALISASI_RAB'
  | 'REVISI_KE_PLAFON_SBM'
  | 'REVISI_MASSAL_SBM'
  | 'PERSETUJUAN_ITEM'
  | 'KLARIFIKASI_ITEM';

export interface SbmRate {
  code: string;
  nama: string;
  aliases: string[];
  kategori: RabCategory;
  satuan: string;
  hargaMaks: number;
  sumber: string;
  tahun: number;
}

export interface RabItem {
  id: string;
  kategori: RabCategory;
  uraian: string;
  spesifikasi: string;
  satuan: string;
  volume: number;
  hargaSatuan: number;
  sbmCode?: string;
  catatanVerifikator?: string;
  statusVerifikasi: VerificationStatus;
}

export interface RabProject {
  id: string;
  nama: string;
  instansi: string;
  sumberDana: string;
  tahunAnggaran: number;
  lokasi: string;
  deskripsi: string;
  items: RabItem[];
}

export interface AuditedRabItem extends RabItem {
  subtotal: number;
  matchedRate: SbmRate | null;
  sbmMax: number | null;
  plafonSubtotal: number;
  deltaPercent: number | null;
  flag: AuditFlag;
  flagReason: string;
  isDuplicate: boolean;
  potensiPenghematan: number;
  rekomendasiHarga: number | null;
}

export interface AuditFlagCounts {
  WAJAR: number;
  PERLU_KLARIFIKASI: number;
  INDIKASI_MARKUP: number;
  NON_SBM: number;
  duplicateCount: number;
}

export interface CategoryBreakdown {
  kategori: RabCategory;
  totalDiajukan: number;
  totalPlafonSbm: number;
  totalPotensiPenghematan: number;
  itemCount: number;
}

export interface AuditSummary {
  items: AuditedRabItem[];
  totalDiajukan: number;
  totalPlafonSbm: number;
  totalPlafonMatchedOnly: number;
  totalNonSbm: number;
  totalPotensiPenghematan: number;
  counts: AuditFlagCounts;
  byCategory: CategoryBreakdown[];
}

export interface ScoreFactor {
  code: 'BASE' | 'MARKUP' | 'KLARIFIKASI' | 'DUPLIKAT' | 'HASH_CHAIN';
  label: string;
  delta: number;
  detail: string;
}

export interface FairnessScoreResult {
  skorKewajaran: number;
  grade: 'SANGAT_WAJAR' | 'PERLU_PERHATIAN' | 'RISIKO_TINGGI';
  factors: ScoreFactor[];
}

export interface HashBlockPayload {
  actorRole: ActorRole;
  action: AuditAction;
  summary: string;
  timestamp?: string;
}

export interface HashBlock {
  index: number;
  timestamp: string;
  actorRole: ActorRole;
  action: AuditAction;
  summary: string;
  snapshotDigest: string;
  prevHash: string;
  hash: string;
}

export interface TamperedItemDiff {
  itemId: string;
  uraian: string;
  originalHargaSatuan: number;
  currentHargaSatuan: number;
  originalSubtotal: number;
  currentSubtotal: number;
  deltaRupiah: number;
}

export interface ChainVerificationResult {
  valid: boolean;
  brokenAtIndex: number | null;
  reason: string | null;
  expectedHash: string | null;
  actualHash: string | null;
  tamperedItemDiffs: TamperedItemDiff[];
}

export interface CsvValidationError {
  row: number;
  field: string;
  message: string;
}

export interface CsvPreviewResult {
  valid: boolean;
  totalRows: number;
  items: RabItem[];
  errors: CsvValidationError[];
  warnings: string[];
}
