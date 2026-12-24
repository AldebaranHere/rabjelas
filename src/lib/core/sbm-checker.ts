import {
  RAB_CATEGORIES,
  type AuditFlag,
  type AuditFlagCounts,
  type AuditSummary,
  type AuditedRabItem,
  type CategoryBreakdown,
  type RabCategory,
  type RabItem,
  type SbmRate,
} from './types';

const UNIT_SYNONYMS: Record<string, string> = {
  sak: 'sak',
  zak: 'sak',
  m3: 'm3',
  'm³': 'm3',
  kubik: 'm3',
  m2: 'm2',
  'm²': 'm2',
  batang: 'batang',
  btg: 'batang',
  kaleng: 'kaleng',
  klg: 'kaleng',
  unit: 'unit',
  buah: 'unit',
  bh: 'unit',
  pcs: 'unit',
  box: 'box',
  dus: 'box',
  oj: 'oj',
  'orang/jam': 'oj',
  oh: 'oh',
  'orang/hari': 'oh',
  hko: 'oh',
  kegiatan: 'kegiatan',
  keg: 'kegiatan',
  orang: 'orang',
  org: 'orang',
  pax: 'orang',
  porsi: 'orang',
  hari: 'hari',
  hr: 'hari',
  paket: 'paket',
  pkt: 'paket',
  rim: 'rim',
  eks: 'eks',
  eksemplar: 'eks',
  titik: 'titik',
};

export function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeUnit(unit: string): string {
  const cleaned = normalizeText(unit);
  return UNIT_SYNONYMS[cleaned] ?? cleaned;
}

export function areUnitsCompatible(unitA: string, unitB: string): boolean {
  return normalizeUnit(unitA) === normalizeUnit(unitB);
}

export function findMatchingSbmRate(
  item: Pick<RabItem, 'uraian' | 'satuan' | 'sbmCode'>,
  rates: readonly SbmRate[],
): SbmRate | null {
  if (item.sbmCode) {
    const targetCode = normalizeText(item.sbmCode);
    const exactCodeMatch = rates.find(
      (rate) => normalizeText(rate.code) === targetCode,
    );
    if (exactCodeMatch) {
      return exactCodeMatch;
    }
  }

  const normalizedUraian = normalizeText(item.uraian);
  if (!normalizedUraian) {
    return null;
  }

  let bestMatch: SbmRate | null = null;
  let bestScore = 0;

  for (const rate of rates) {
    if (!areUnitsCompatible(item.satuan, rate.satuan)) {
      continue;
    }

    const candidates = [rate.nama, ...rate.aliases].map(normalizeText);
    for (const candidate of candidates) {
      if (!candidate) continue;

      if (normalizedUraian === candidate) {
        return rate;
      }

      if (candidate.length >= 4 && normalizedUraian.includes(candidate)) {
        const score = candidate.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = rate;
        }
      } else if (
        normalizedUraian.length >= 4 &&
        candidate.includes(normalizedUraian)
      ) {
        const score = normalizedUraian.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = rate;
        }
      }
    }
  }

  return bestMatch;
}

export function classifyVarianceFlag(deltaPercent: number | null): {
  flag: AuditFlag;
  reason: string;
} {
  if (deltaPercent === null) {
    return {
      flag: 'NON_SBM',
      reason: 'Tidak tercakup plafon SBM — perlu verifikasi manual',
    };
  }

  if (deltaPercent <= 10) {
    return {
      flag: 'WAJAR',
      reason: 'Sesuai atau dalam batas toleransi ≤ 10% dari plafon SBM/SHSD',
    };
  }

  if (deltaPercent <= 30) {
    return {
      flag: 'PERLU_KLARIFIKASI',
      reason: 'Melebihi plafon SBM/SHSD sebesar > 10% s.d. 30% — perlu klarifikasi',
    };
  }

  return {
    flag: 'INDIKASI_MARKUP',
    reason: 'Melebihi plafon SBM/SHSD di atas 30% — indikasi mark-up harga satuan',
  };
}

export function buildDuplicateKey(
  item: Pick<RabItem, 'uraian' | 'satuan'>,
): string {
  return `${normalizeText(item.uraian)}||${normalizeText(item.satuan)}`;
}

export function auditRabItems(
  items: readonly RabItem[],
  rates: readonly SbmRate[],
): AuditSummary {
  const duplicateKeyCounts = new Map<string, number>();
  for (const item of items) {
    const key = buildDuplicateKey(item);
    duplicateKeyCounts.set(key, (duplicateKeyCounts.get(key) ?? 0) + 1);
  }

  const counts: AuditFlagCounts = {
    WAJAR: 0,
    PERLU_KLARIFIKASI: 0,
    INDIKASI_MARKUP: 0,
    NON_SBM: 0,
    duplicateCount: 0,
  };

  let totalDiajukan = 0;
  let totalPlafonSbm = 0;
  let totalPlafonMatchedOnly = 0;
  let totalNonSbm = 0;
  let totalPotensiPenghematan = 0;

  const categoryMap = new Map<RabCategory, CategoryBreakdown>();

  const auditedItems: AuditedRabItem[] = items.map((item) => {
    const subtotal = Math.round(item.volume * item.hargaSatuan);
    const matchedRate = findMatchingSbmRate(item, rates);
    const isDuplicate = (duplicateKeyCounts.get(buildDuplicateKey(item)) ?? 0) >= 2;

    let sbmMax: number | null = null;
    let deltaPercent: number | null = null;
    let plafonSubtotal = subtotal;
    let potensiPenghematan = 0;
    let rekomendasiHarga: number | null = null;

    if (matchedRate) {
      sbmMax = matchedRate.hargaMaks;
      deltaPercent =
        sbmMax > 0
          ? Number((((item.hargaSatuan - sbmMax) / sbmMax) * 100).toFixed(2))
          : 0;
      plafonSubtotal = Math.round(sbmMax * item.volume);

      if (item.hargaSatuan > sbmMax) {
        potensiPenghematan = Math.round((item.hargaSatuan - sbmMax) * item.volume);
        rekomendasiHarga = sbmMax;
      } else {
        rekomendasiHarga = item.hargaSatuan;
      }

      totalPlafonMatchedOnly += plafonSubtotal;
    } else {
      totalNonSbm += subtotal;
    }

    const { flag, reason } = classifyVarianceFlag(deltaPercent);
    counts[flag] += 1;
    if (isDuplicate) {
      counts.duplicateCount += 1;
    }

    totalDiajukan += subtotal;
    totalPlafonSbm += plafonSubtotal;
    totalPotensiPenghematan += potensiPenghematan;

    const existingCategory = categoryMap.get(item.kategori);
    if (existingCategory) {
      existingCategory.totalDiajukan += subtotal;
      existingCategory.totalPlafonSbm += plafonSubtotal;
      existingCategory.totalPotensiPenghematan += potensiPenghematan;
      existingCategory.itemCount += 1;
    } else {
      categoryMap.set(item.kategori, {
        kategori: item.kategori,
        totalDiajukan: subtotal,
        totalPlafonSbm: plafonSubtotal,
        totalPotensiPenghematan: potensiPenghematan,
        itemCount: 1,
      });
    }

    return {
      ...item,
      subtotal,
      matchedRate,
      sbmMax,
      plafonSubtotal,
      deltaPercent,
      flag,
      flagReason: reason,
      isDuplicate,
      potensiPenghematan,
      rekomendasiHarga,
    };
  });

  const byCategory: CategoryBreakdown[] = RAB_CATEGORIES.filter((cat) =>
    categoryMap.has(cat),
  ).map((cat) => categoryMap.get(cat)!);

  return {
    items: auditedItems,
    totalDiajukan,
    totalPlafonSbm,
    totalPlafonMatchedOnly,
    totalNonSbm,
    totalPotensiPenghematan,
    counts,
    byCategory,
  };
}
