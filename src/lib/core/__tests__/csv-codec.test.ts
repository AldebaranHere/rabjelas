import sampleCsvRaw from '../../../../public/sample-rab-bermasalah.csv?raw';
import { describe, expect, it } from 'vitest';
import sbmRatesJson from '../../../data/sbm-rates.json';
import {
  exportCounterProposalCsv,
  parseCsvRows,
  parseIndonesianNumber,
  validateCsvPreview,
} from '../csv-codec';
import { auditRabItems } from '../sbm-checker';
import type { SbmRate } from '../types';

const sbmRates = sbmRatesJson as SbmRate[];

describe('csv-codec', () => {
  it('parses standard CSV rows cleanly', () => {
    const csv = [
      'kategori,uraian,spesifikasi,satuan,volume,harga_satuan',
      'Material,Semen Portland 50kg,SNI 2049,sak,50,68000',
    ].join('\n');

    const result = validateCsvPreview(csv);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kategori: 'Material',
      uraian: 'Semen Portland 50kg',
      spesifikasi: 'SNI 2049',
      satuan: 'sak',
      volume: 50,
      hargaSatuan: 68000,
      statusVerifikasi: 'MENUNGGU',
    });
  });

  it('accepts Indonesian header aliases such as nama_item, qty, and harga', () => {
    const csv = [
      'jenis,nama_item,unit,qty,harga',
      'Konsumsi,Snack Rapat,orang,100,18000',
    ].join('\n');

    const result = validateCsvPreview(csv);
    expect(result.valid).toBe(true);
    expect(result.items[0]?.uraian).toBe('Snack Rapat');
    expect(result.items[0]?.volume).toBe(100);
    expect(result.items[0]?.hargaSatuan).toBe(18000);
  });

  it('handles RFC4180 quoted commas, escaped quotes, UTF-8 BOM, and CRLF', () => {
    const csv =
      '\uFEFFkategori,uraian,spesifikasi,satuan,volume,harga_satuan\r\n' +
      'Material,"Pipa PVC 4""", "Ukuran 4 inch, tebal AW",batang,20,145000\r\n';

    const rows = parseCsvRows(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1]?.[1]).toBe('Pipa PVC 4"');

    const preview = validateCsvPreview(csv);
    expect(preview.valid).toBe(true);
    expect(preview.items[0]?.uraian).toBe('Pipa PVC 4"');
  });

  it('parses Indonesian formatted currency and decimal numbers', () => {
    expect(parseIndonesianNumber('Rp 98.600')).toBe(98600);
    expect(parseIndonesianNumber('1.500.000')).toBe(1500000);
    expect(parseIndonesianNumber('2,5')).toBe(2.5);
    expect(parseIndonesianNumber('68000')).toBe(68000);
  });

  it('returns Indonesian validation error for empty CSV', () => {
    const result = validateCsvPreview('   \n  ');
    expect(result.valid).toBe(false);
    expect(result.errors[0]?.message).toContain('kosong');
  });

  it('reports missing required headers clearly', () => {
    const csv = 'kategori,uraian\nMaterial,Semen Portland 50kg';
    const result = validateCsvPreview(csv);
    expect(result.valid).toBe(false);
    const missingFields = result.errors.map((e) => e.field);
    expect(missingFields).toEqual(
      expect.arrayContaining(['satuan', 'volume', 'harga_satuan']),
    );
  });

  it('reports row-indexed errors for non-positive or non-numeric volume and harga', () => {
    const csv = [
      'kategori,uraian,satuan,volume,harga_satuan',
      'Material,Semen Portland 50kg,sak,0,68000',
      'Material,Pasir Beton,m3,10,abc',
    ].join('\n');

    const result = validateCsvPreview(csv);
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]?.row).toBe(2);
    expect(result.errors[0]?.field).toBe('volume');
    expect(result.errors[1]?.row).toBe(3);
    expect(result.errors[1]?.field).toBe('harga_satuan');
  });

  it('warns and defaults unrecognized kategori to Operasional', () => {
    const csv = [
      'kategori,uraian,satuan,volume,harga_satuan',
      'Lain-Lain,Sewa Genset Khusus,hari,2,1200000',
    ].join('\n');

    const result = validateCsvPreview(csv);
    expect(result.valid).toBe(true);
    expect(result.items[0]?.kategori).toBe('Operasional');
    expect(result.warnings).toHaveLength(1);
  });

  it('exports RFC4180 Counter-Proposal CSV with exact required columns', () => {
    const preview = validateCsvPreview(
      [
        'kategori,uraian,spesifikasi,satuan,volume,harga_satuan',
        'Material,Semen Portland 50kg,SNI 2049,sak,100,98600',
        'Operasional,Sewa Genset Khusus,20 kVA,hari,2,1450000',
      ].join('\n'),
    );
    const audit = auditRabItems(preview.items, sbmRates);
    const exported = exportCounterProposalCsv(audit);
    const lines = exported.split('\r\n');

    expect(lines[0]).toBe(
      'Kategori,Uraian,Satuan,Volume,Harga Diajukan,Plafon SBM,Selisih (%),Status Audit,Rekomendasi Harga,Sumber Regulasi',
    );
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('INDIKASI_MARKUP');
    expect(lines[1]).toContain('68000');
    expect(lines[2]).toContain('NON_SBM');
    expect(lines[2]).toContain('Verifikasi Manual');
  });

  it('validates public/sample-rab-bermasalah.csv with zero errors and realistic anomalies', () => {
    const preview = validateCsvPreview(sampleCsvRaw);

    expect(preview.valid).toBe(true);
    expect(preview.errors).toHaveLength(0);
    expect(preview.items.length).toBeGreaterThanOrEqual(6);

    const audit = auditRabItems(preview.items, sbmRates);
    expect(audit.counts.INDIKASI_MARKUP).toBeGreaterThanOrEqual(2);
    expect(audit.counts.PERLU_KLARIFIKASI).toBeGreaterThanOrEqual(1);
    expect(audit.counts.NON_SBM).toBeGreaterThanOrEqual(1);
    expect(audit.counts.duplicateCount).toBeGreaterThanOrEqual(2);
  });
});
