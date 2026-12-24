import { describe, expect, it } from 'vitest';
import sbmRatesJson from '../../../data/sbm-rates.json';
import seedProjectsJson from '../../../data/seed-projects.json';
import {
  areUnitsCompatible,
  auditRabItems,
  classifyVarianceFlag,
  findMatchingSbmRate,
  normalizeUnit,
} from '../sbm-checker';
import type { RabItem, RabProject, SbmRate } from '../types';

const sbmRates = sbmRatesJson as SbmRate[];
const seedProjects = seedProjectsJson as RabProject[];

function makeItem(overrides: Partial<RabItem> = {}): RabItem {
  return {
    id: 'item-1',
    kategori: 'Material',
    uraian: 'Semen Portland 50kg',
    spesifikasi: 'SNI 2049',
    satuan: 'sak',
    volume: 10,
    hargaSatuan: 68000,
    statusVerifikasi: 'MENUNGGU',
    ...overrides,
  };
}

describe('sbm-checker', () => {
  it('matches by exact sbmCode first even when uraian is abbreviated', () => {
    const item = makeItem({
      uraian: 'Pengadaan Semen Proyek',
      sbmCode: 'SHSD-MAT-001',
    });
    const matched = findMatchingSbmRate(item, sbmRates);
    expect(matched?.code).toBe('SHSD-MAT-001');
    expect(matched?.hargaMaks).toBe(68000);
  });

  it('matches by normalized alias and compatible unit synonyms', () => {
    expect(normalizeUnit('zak')).toBe('sak');
    expect(areUnitsCompatible('m³', 'm3')).toBe(true);
    expect(areUnitsCompatible('org', 'orang')).toBe(true);

    const item = makeItem({
      uraian: '  Semen PC 50kg  ',
      satuan: 'ZAK',
      sbmCode: undefined,
    });
    const matched = findMatchingSbmRate(item, sbmRates);
    expect(matched?.code).toBe('SHSD-MAT-001');
  });

  it('does not match when unit is incompatible to prevent false ceilings', () => {
    const item = makeItem({
      uraian: 'Semen Portland 50kg',
      satuan: 'ton',
      sbmCode: undefined,
    });
    const matched = findMatchingSbmRate(item, sbmRates);
    expect(matched).toBeNull();
  });

  it('classifies exact threshold boundaries at 10% and 30%', () => {
    expect(classifyVarianceFlag(null).flag).toBe('NON_SBM');
    expect(classifyVarianceFlag(-15).flag).toBe('WAJAR');
    expect(classifyVarianceFlag(0).flag).toBe('WAJAR');
    expect(classifyVarianceFlag(10).flag).toBe('WAJAR');
    expect(classifyVarianceFlag(10.01).flag).toBe('PERLU_KLARIFIKASI');
    expect(classifyVarianceFlag(30).flag).toBe('PERLU_KLARIFIKASI');
    expect(classifyVarianceFlag(30.01).flag).toBe('INDIKASI_MARKUP');
  });

  it('computes zero savings and WAJAR when unit price is at or below SBM ceiling', () => {
    const summary = auditRabItems(
      [makeItem({ hargaSatuan: 65000, volume: 100 })],
      sbmRates,
    );
    const audited = summary.items[0]!;
    expect(audited.flag).toBe('WAJAR');
    expect(audited.deltaPercent).toBeLessThan(0);
    expect(audited.potensiPenghematan).toBe(0);
    expect(audited.rekomendasiHarga).toBe(65000);
  });

  it('computes exact potensiPenghematan and INDIKASI_MARKUP when price exceeds 30%', () => {
    const summary = auditRabItems(
      [makeItem({ hargaSatuan: 98600, volume: 350, sbmCode: 'SHSD-MAT-001' })],
      sbmRates,
    );
    const audited = summary.items[0]!;
    expect(audited.flag).toBe('INDIKASI_MARKUP');
    expect(audited.deltaPercent).toBe(45);
    expect(audited.potensiPenghematan).toBe((98600 - 68000) * 350);
    expect(audited.rekomendasiHarga).toBe(68000);
  });

  it('preserves NON_SBM items honestly without fabricating a ceiling or savings', () => {
    const summary = auditRabItems(
      [
        makeItem({
          id: 'non-sbm-1',
          kategori: 'Operasional',
          uraian: 'Sewa Pompa Dewatering Khusus',
          satuan: 'hari',
          volume: 10,
          hargaSatuan: 850000,
          sbmCode: undefined,
        }),
      ],
      sbmRates,
    );
    const audited = summary.items[0]!;
    expect(audited.flag).toBe('NON_SBM');
    expect(audited.matchedRate).toBeNull();
    expect(audited.sbmMax).toBeNull();
    expect(audited.deltaPercent).toBeNull();
    expect(audited.potensiPenghematan).toBe(0);
    expect(audited.rekomendasiHarga).toBeNull();
    expect(summary.totalNonSbm).toBe(8500000);
    expect(summary.totalPlafonMatchedOnly).toBe(0);
    expect(summary.totalPlafonSbm).toBe(8500000);
  });

  it('flags duplicate items with normalized case-insensitive uraian and satuan', () => {
    const summary = auditRabItems(
      [
        makeItem({ id: 'a', uraian: 'Pasir Beton', satuan: 'm3', hargaSatuan: 320000 }),
        makeItem({ id: 'b', uraian: '  pasir   beton ', satuan: 'M3', hargaSatuan: 320000 }),
        makeItem({ id: 'c', uraian: 'Batu Split 2/3', satuan: 'm3', hargaSatuan: 360000 }),
      ],
      sbmRates,
    );
    expect(summary.items[0]!.isDuplicate).toBe(true);
    expect(summary.items[1]!.isDuplicate).toBe(true);
    expect(summary.items[2]!.isDuplicate).toBe(false);
    expect(summary.counts.duplicateCount).toBe(2);
  });

  it('does not flag duplicate when same uraian uses a different satuan', () => {
    const summary = auditRabItems(
      [
        makeItem({ id: 'a', uraian: 'Sewa Pompa Air', satuan: 'hari', hargaSatuan: 500000 }),
        makeItem({ id: 'b', uraian: 'Sewa Pompa Air', satuan: 'bulan', hargaSatuan: 9000000 }),
      ],
      sbmRates,
    );
    expect(summary.items[0]!.isDuplicate).toBe(false);
    expect(summary.items[1]!.isDuplicate).toBe(false);
    expect(summary.counts.duplicateCount).toBe(0);
  });

  it('audits the default Tembalang seed project with exact expected flag counts and totals', () => {
    const tembalang = seedProjects[0]!;
    const summary = auditRabItems(tembalang.items, sbmRates);

    expect(tembalang.items).toHaveLength(9);
    expect(summary.counts.INDIKASI_MARKUP).toBe(2);
    expect(summary.counts.PERLU_KLARIFIKASI).toBe(1);
    expect(summary.counts.NON_SBM).toBe(1);
    expect(summary.counts.WAJAR).toBe(5);
    expect(summary.counts.duplicateCount).toBe(2);
    expect(summary.totalDiajukan).toBe(185805000);
    expect(summary.totalPotensiPenghematan).toBe(
      (98600 - 68000) * 350 + (158700 - 115000) * 250 + (174000 - 145000) * 120,
    );
    expect(summary.byCategory.map((c) => c.kategori)).toEqual([
      'Material',
      'Jasa',
      'Operasional',
    ]);
  });

  it('verifies all 28 curated SBM/SHSD reference rates have positive ceilings and sources', () => {
    expect(sbmRates.length).toBeGreaterThanOrEqual(25);
    expect(sbmRates.length).toBeLessThanOrEqual(30);
    for (const rate of sbmRates) {
      expect(rate.hargaMaks).toBeGreaterThan(0);
      expect(rate.sumber.length).toBeGreaterThan(5);
      expect(rate.code.length).toBeGreaterThan(3);
    }
  });
});
