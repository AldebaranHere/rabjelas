import { describe, expect, it } from 'vitest';
import sbmRatesJson from '../../../data/sbm-rates.json';
import { calculateFairnessScore } from '../integrity-score';
import { auditRabItems } from '../sbm-checker';
import type { RabItem, SbmRate } from '../types';

const sbmRates = sbmRatesJson as SbmRate[];

function makeItem(overrides: Partial<RabItem>): RabItem {
  return {
    id: 'item-1',
    kategori: 'Material',
    uraian: 'Semen Portland 50kg',
    spesifikasi: 'SNI 2049',
    satuan: 'sak',
    volume: 10,
    hargaSatuan: 68000,
    sbmCode: 'SHSD-MAT-001',
    statusVerifikasi: 'MENUNGGU',
    ...overrides,
  };
}

describe('integrity-score', () => {
  it('returns 100 (SANGAT_WAJAR) for an all-WAJAR RAB with a valid hash chain', () => {
    const summary = auditRabItems(
      [
        makeItem({ id: '1', hargaSatuan: 68000 }),
        makeItem({
          id: '2',
          uraian: 'Pasir Beton',
          satuan: 'm3',
          hargaSatuan: 320000,
          sbmCode: 'SHSD-MAT-002',
        }),
      ],
      sbmRates,
    );
    const result = calculateFairnessScore(summary, { hashChainValid: true });
    expect(result.skorKewajaran).toBe(100);
    expect(result.grade).toBe('SANGAT_WAJAR');
    expect(result.factors).toHaveLength(1);
    expect(result.factors[0]?.code).toBe('BASE');
  });

  it('caps markup penalty at -50 even when 100% of budget is marked up', () => {
    const summary = auditRabItems(
      [makeItem({ id: '1', hargaSatuan: 120000, volume: 100 })],
      sbmRates,
    );
    const result = calculateFairnessScore(summary, { hashChainValid: true });
    expect(result.skorKewajaran).toBe(50);
    expect(result.grade).toBe('RISIKO_TINGGI');
    const markupFactor = result.factors.find((f) => f.code === 'MARKUP');
    expect(markupFactor?.delta).toBe(-50);
  });

  it('applies proportional markup penalty below the cap', () => {
    // 50% of budget in markup => 0.5 * 100 * 0.8 = 40 penalty => score 60
    const summary = auditRabItems(
      [
        makeItem({ id: '1', hargaSatuan: 100000, volume: 10 }), // 1,000,000 markup (+47%)
        makeItem({
          id: '2',
          uraian: 'Pasir Beton',
          satuan: 'm3',
          sbmCode: 'SHSD-MAT-002',
          hargaSatuan: 250000,
          volume: 4, // 1,000,000 wajar
        }),
      ],
      sbmRates,
    );
    const result = calculateFairnessScore(summary, { hashChainValid: true });
    expect(result.skorKewajaran).toBe(60);
    expect(result.grade).toBe('PERLU_PERHATIAN');
  });

  it('caps klarifikasi penalty at -20 when 100% of budget needs clarification', () => {
    // 68,000 * 1.2 = 81,600 => +20% (PERLU_KLARIFIKASI)
    const summary = auditRabItems(
      [makeItem({ id: '1', hargaSatuan: 81600, volume: 10 })],
      sbmRates,
    );
    const result = calculateFairnessScore(summary, { hashChainValid: true });
    expect(result.skorKewajaran).toBe(80);
    const klarifikasiFactor = result.factors.find((f) => f.code === 'KLARIFIKASI');
    expect(klarifikasiFactor?.delta).toBe(-20);
  });

  it('deducts -5 per duplicate item and caps duplicate penalty at -15', () => {
    const twoDupes = auditRabItems(
      [
        makeItem({ id: '1', hargaSatuan: 68000 }),
        makeItem({ id: '2', hargaSatuan: 68000 }),
      ],
      sbmRates,
    );
    expect(calculateFairnessScore(twoDupes).skorKewajaran).toBe(90);

    const fourDupes = auditRabItems(
      [
        makeItem({ id: '1', hargaSatuan: 68000 }),
        makeItem({ id: '2', hargaSatuan: 68000 }),
        makeItem({ id: '3', hargaSatuan: 68000 }),
        makeItem({ id: '4', hargaSatuan: 68000 }),
      ],
      sbmRates,
    );
    const resFour = calculateFairnessScore(fourDupes);
    expect(resFour.skorKewajaran).toBe(85);
    expect(resFour.factors.find((f) => f.code === 'DUPLIKAT')?.delta).toBe(-15);
  });

  it('deducts -15 when hashChainValid is false', () => {
    const summary = auditRabItems([makeItem({ id: '1', hargaSatuan: 68000 })], sbmRates);
    const result = calculateFairnessScore(summary, { hashChainValid: false });
    expect(result.skorKewajaran).toBe(85);
    expect(result.factors.find((f) => f.code === 'HASH_CHAIN')?.delta).toBe(-15);
  });

  it('clamps worst-case combined penalties into [0, 100]', () => {
    const summary = auditRabItems(
      [
        makeItem({ id: '1', hargaSatuan: 120000, volume: 10 }),
        makeItem({ id: '2', hargaSatuan: 120000, volume: 10 }),
        makeItem({ id: '3', hargaSatuan: 120000, volume: 10 }),
        makeItem({ id: '4', hargaSatuan: 120000, volume: 10 }),
      ],
      sbmRates,
    );
    const result = calculateFairnessScore(summary, { hashChainValid: false });
    // 100 - 50 (markup) - 15 (duplikat) - 15 (hash chain) = 20
    expect(result.skorKewajaran).toBe(20);
    expect(result.skorKewajaran).toBeGreaterThanOrEqual(0);
    expect(result.skorKewajaran).toBeLessThanOrEqual(100);
  });

  it('handles empty RAB gracefully without NaN', () => {
    const summary = auditRabItems([], sbmRates);
    const result = calculateFairnessScore(summary, { hashChainValid: true });
    expect(result.skorKewajaran).toBe(100);
    expect(Number.isNaN(result.skorKewajaran)).toBe(false);
  });
});
