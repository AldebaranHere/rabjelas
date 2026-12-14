import {
  RAB_CATEGORIES,
  type AuditSummary,
  type CsvPreviewResult,
  type CsvValidationError,
  type RabCategory,
  type RabItem,
} from './types';

type CanonicalColumn =
  | 'kategori'
  | 'uraian'
  | 'spesifikasi'
  | 'satuan'
  | 'volume'
  | 'harga_satuan';

const HEADER_ALIASES: Record<CanonicalColumn, readonly string[]> = {
  kategori: ['kategori', 'category', 'jenis', 'kelompok'],
  uraian: [
    'uraian',
    'nama_item',
    'nama',
    'item',
    'deskripsi',
    'pekerjaan',
    'uraian_pekerjaan',
  ],
  spesifikasi: ['spesifikasi', 'spec', 'keterangan', 'detail'],
  satuan: ['satuan', 'unit', 'uom'],
  volume: ['volume', 'qty', 'jumlah', 'kuantitas', 'vol'],
  harga_satuan: ['harga_satuan', 'harga', 'harga_unit', 'unit_price', 'price'],
};

const REQUIRED_COLUMNS: readonly CanonicalColumn[] = [
  'uraian',
  'satuan',
  'volume',
  'harga_satuan',
];

export function parseCsvRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!;

    if (inQuotes) {
      if (char === '"') {
        const nextChar = text[i + 1];
        if (nextChar === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (char === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (char === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function resolveCategory(raw: string): { category: RabCategory; fallbackUsed: boolean } {
  const trimmed = raw.trim().toLowerCase();
  const matched = RAB_CATEGORIES.find((cat) => cat.toLowerCase() === trimmed);
  if (matched) {
    return { category: matched, fallbackUsed: false };
  }
  return { category: 'Operasional', fallbackUsed: true };
}

export function parseIndonesianNumber(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/^rp\.?\s*/i, '')
    .replace(/\s+/g, '');

  if (!cleaned) {
    return Number.NaN;
  }

  // Handle Indonesian thousands separators like "98.600" or "1.500.000"
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    return Number(normalized);
  }

  // Handle decimal comma like "2,5"
  if (/^\d+(,\d+)?$/.test(cleaned)) {
    return Number(cleaned.replace(',', '.'));
  }

  return Number(cleaned);
}

export function validateCsvPreview(rawText: string): CsvPreviewResult {
  const rows = parseCsvRows(rawText);
  const errors: CsvValidationError[] = [];
  const warnings: string[] = [];

  if (rows.length === 0) {
    return {
      valid: false,
      totalRows: 0,
      items: [],
      errors: [
        {
          row: 1,
          field: 'file',
          message: 'File CSV kosong. Unggah file dengan header dan minimal 1 baris data.',
        },
      ],
      warnings,
    };
  }

  const headerRow = rows[0]!.map(normalizeHeader);
  const columnIndex = new Map<CanonicalColumn, number>();

  for (const [canonical, aliases] of Object.entries(HEADER_ALIASES) as Array<
    [CanonicalColumn, readonly string[]]
  >) {
    const idx = headerRow.findIndex((h) => aliases.includes(h));
    if (idx !== -1) {
      columnIndex.set(canonical, idx);
    }
  }

  for (const required of REQUIRED_COLUMNS) {
    if (!columnIndex.has(required)) {
      errors.push({
        row: 1,
        field: required,
        message: `Kolom wajib "${required}" tidak ditemukan pada header CSV.`,
      });
    }
  }

  const dataRows = rows.slice(1);
  if (dataRows.length === 0) {
    errors.push({
      row: 2,
      field: 'file',
      message: 'CSV hanya berisi header tanpa baris item RAB.',
    });
  }

  if (errors.length > 0) {
    return {
      valid: false,
      totalRows: dataRows.length,
      items: [],
      errors,
      warnings,
    };
  }

  const items: RabItem[] = [];

  dataRows.forEach((row, index) => {
    const rowNumber = index + 2;
    const getCell = (col: CanonicalColumn): string => {
      const idx = columnIndex.get(col);
      return idx === undefined ? '' : (row[idx] ?? '').trim();
    };

    const uraian = getCell('uraian');
    const spesifikasi = getCell('spesifikasi');
    const satuan = getCell('satuan');
    const volumeRaw = getCell('volume');
    const hargaRaw = getCell('harga_satuan');
    const kategoriRaw = getCell('kategori');

    let rowHasError = false;

    if (!uraian) {
      errors.push({
        row: rowNumber,
        field: 'uraian',
        message: `Baris ${rowNumber}: uraian item tidak boleh kosong.`,
      });
      rowHasError = true;
    }

    if (!satuan) {
      errors.push({
        row: rowNumber,
        field: 'satuan',
        message: `Baris ${rowNumber}: satuan tidak boleh kosong.`,
      });
      rowHasError = true;
    }

    const volume = parseIndonesianNumber(volumeRaw);
    if (!Number.isFinite(volume) || volume <= 0) {
      errors.push({
        row: rowNumber,
        field: 'volume',
        message: `Baris ${rowNumber}: volume harus berupa angka lebih besar dari 0 (ditemukan "${volumeRaw}").`,
      });
      rowHasError = true;
    }

    const hargaSatuan = parseIndonesianNumber(hargaRaw);
    if (!Number.isFinite(hargaSatuan) || hargaSatuan <= 0) {
      errors.push({
        row: rowNumber,
        field: 'harga_satuan',
        message: `Baris ${rowNumber}: harga_satuan harus berupa angka lebih besar dari 0 (ditemukan "${hargaRaw}").`,
      });
      rowHasError = true;
    }

    const { category, fallbackUsed } = resolveCategory(kategoriRaw);
    if (fallbackUsed && kategoriRaw) {
      warnings.push(
        `Baris ${rowNumber}: kategori "${kategoriRaw}" tidak dikenal, dikelompokkan ke "Operasional".`,
      );
    }

    if (!rowHasError) {
      items.push({
        id: `csv-${String(index + 1).padStart(3, '0')}`,
        kategori: category,
        uraian,
        spesifikasi,
        satuan,
        volume,
        hargaSatuan: Math.round(hargaSatuan),
        statusVerifikasi: 'MENUNGGU',
      });
    }
  });

  return {
    valid: errors.length === 0 && items.length > 0,
    totalRows: dataRows.length,
    items,
    errors,
    warnings,
  };
}

function escapeCsvCell(value: string | number | null): string {
  if (value === null) {
    return '';
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCounterProposalCsv(auditResult: AuditSummary): string {
  const headers = [
    'Kategori',
    'Uraian',
    'Satuan',
    'Volume',
    'Harga Diajukan',
    'Plafon SBM',
    'Selisih (%)',
    'Status Audit',
    'Rekomendasi Harga',
    'Sumber Regulasi',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const item of auditResult.items) {
    const row = [
      item.kategori,
      item.uraian,
      item.satuan,
      item.volume,
      item.hargaSatuan,
      item.sbmMax ?? 'Non-SBM',
      item.deltaPercent !== null ? `${item.deltaPercent.toFixed(2)}%` : 'N/A',
      item.flag,
      item.rekomendasiHarga ?? 'Verifikasi Manual',
      item.matchedRate?.sumber ?? 'Tidak tercakup SBM/SHSD',
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}
