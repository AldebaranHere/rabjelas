import { useMemo, useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileWarning,
  Upload,
} from 'lucide-react';
import sampleCsvRaw from '../../public/sample-rab-bermasalah.csv?raw';
import sbmRatesJson from '../data/sbm-rates.json';
import { validateCsvPreview } from '../lib/core/csv-codec';
import { auditRabItems } from '../lib/core/sbm-checker';
import type { RabItem, SbmRate } from '../lib/core/types';
import { formatNumber, formatRupiah } from '../lib/format';

const sbmRates = sbmRatesJson as SbmRate[];

const TEMPLATE_CSV = [
  'kategori,uraian,spesifikasi,satuan,volume,harga_satuan',
  'Material,Semen Portland 50kg,SNI 2049 zak 50 kg,sak,100,68000',
  'Jasa,Upah Tukang Bangunan,Tukang batu berpengalaman 8 jam/hari,OH,30,145000',
  'Konsumsi,Paket Konsumsi Rapat / Makan Siang,Nasi kotak rapat koordinasi,orang,50,47000',
].join('\r\n');

interface CsvUploadPanelProps {
  isBusy: boolean;
  onImportProject: (payload: { nama: string; items: RabItem[] }) => Promise<void>;
}

function triggerCsvDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function CsvUploadPanel({
  isBusy,
  onImportProject,
}: CsvUploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawCsv, setRawCsv] = useState('');
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const preview = useMemo(
    () => (rawCsv.trim().length > 0 ? validateCsvPreview(rawCsv) : null),
    [rawCsv],
  );

  const auditPreview = useMemo(
    () =>
      preview && preview.valid && preview.items.length > 0
        ? auditRabItems(preview.items, sbmRates)
        : null,
    [preview],
  );

  const loadFile = async (file: File) => {
    const isCsvName = file.name.toLowerCase().endsWith('.csv');
    const isCsvMime = file.type === 'text/csv' || file.type === 'text/plain';
    if (!isCsvName && !isCsvMime) {
      setRawCsv('');
      setSourceFileName(null);
      setFileError(
        `Format file harus .csv (UTF-8). Berkas "${file.name}" tidak didukung — ekspor terlebih dahulu ke CSV.`,
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const text = await file.text();
    setFileError(null);
    setRawCsv(text);
    setSourceFileName(file.name);
    if (!projectName.trim()) {
      setProjectName(
        file.name.replace(/\.csv$/i, '').replace(/[-_]+/g, ' '),
      );
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      await loadFile(file);
    }
  };

  const handleLoadSample = () => {
    setFileError(null);
    setRawCsv(sampleCsvRaw);
    setSourceFileName('sample-rab-bermasalah.csv');
    setProjectName('Audit Contoh RAB Bermasalah (CSV Simulasi)');
  };

  const handleDownloadTemplate = () => {
    triggerCsvDownload('template-rab-rabjelas.csv', TEMPLATE_CSV);
  };

  const hasHeaderErrors =
    preview?.errors.some((e) => e.row === 1 && e.field !== 'file') ?? false;
  const hasRowErrors =
    preview?.errors.some((e) => e.row >= 2) ?? false;

  return (
    <div className="space-y-6">
      {/* Action Bar: Template & Sample */}
      <div className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--ink-primary)">
              Unggah Berkas CSV RAB
            </h2>
            <p className="text-xs text-(--ink-secondary) mt-0.5">
              Seluruh validasi dan pencocokan plafon SBM/SHSD berjalan 100% di
              peramban Anda — tidak ada data yang dikirim ke server.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:bg-(--bg-subtle) transition-colors"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Template CSV</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-lg border border-(--accent) bg-(--bg-surface) text-xs font-semibold text-(--accent) hover:bg-(--bg-subtle) transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Muat Contoh CSV Bermasalah</span>
            </button>
          </div>
        </div>

        {/* Drag-and-drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
            isDragging
              ? 'border-(--accent) bg-(--bg-subtle)'
              : 'border-(--border-subtle) bg-(--bg-ground)'
          }`}
        >
          <input
            ref={fileInputRef}
            id="csv-file-input"
            name="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                await loadFile(file);
              }
            }}
          />

          <Upload
            className="mx-auto h-9 w-9 text-(--accent)"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-bold text-(--ink-primary)">
            {sourceFileName
              ? `Berkas dimuat: ${sourceFileName}`
              : 'Tarik & lepas file CSV RAB di sini'}
          </p>
          <p className="mt-1 text-xs text-(--ink-secondary)">
            Format kolom standar:{' '}
            <code className="font-mono-num break-all">
              kategori,uraian,spesifikasi,satuan,volume,harga_satuan
            </code>
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-lg border border-(--border-subtle) bg-(--bg-surface) text-xs font-semibold text-(--ink-primary) hover:border-(--accent) hover:text-(--accent)"
            >
              <span>Pilih File CSV dari Perangkat</span>
            </button>

            {rawCsv && (
              <button
                type="button"
                onClick={() => {
                  setRawCsv('');
                  setSourceFileName(null);
                  setFileError(null);
                  setProjectName('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="inline-flex items-center min-h-11 px-3 py-2 rounded-lg text-xs font-semibold text-(--ink-secondary) hover:text-(--ink-primary)"
              >
                Bersihkan
              </button>
            )}
          </div>
        </div>

        {fileError && (
          <div
            role="alert"
            className="rounded-lg px-3.5 py-2.5 text-xs font-medium flex items-start gap-2"
            style={{
              backgroundColor: 'var(--badge-markup-bg)',
              color: 'var(--badge-markup-fg)',
            }}
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{fileError}</span>
          </div>
        )}
      </div>

      {/* Instant Pre-Check Validation Checklist */}
      {preview && (
        <section
          aria-labelledby="precheck-heading"
          className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="precheck-heading"
              className="text-base font-bold text-(--ink-primary)"
            >
              Hasil Pra-Cek Validasi CSV
            </h2>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={
                preview.valid
                  ? {
                      backgroundColor: 'var(--badge-wajar-bg)',
                      color: 'var(--badge-wajar-fg)',
                    }
                  : {
                      backgroundColor: 'var(--badge-markup-bg)',
                      color: 'var(--badge-markup-fg)',
                    }
              }
            >
              {preview.valid ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {preview.valid
                  ? `Siap Diaudit (${preview.items.length} baris valid)`
                  : `Ditemukan ${preview.errors.length} galat validasi`}
              </span>
            </span>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <li className="rounded-lg border border-(--border-subtle) bg-(--bg-ground) p-3 flex items-center gap-2">
              {!hasHeaderErrors ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--badge-wajar-fg)' }}
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--badge-markup-fg)' }}
                  aria-hidden="true"
                />
              )}
              <span className="font-semibold text-(--ink-primary)">
                Header kolom wajib terdeteksi
              </span>
            </li>

            <li className="rounded-lg border border-(--border-subtle) bg-(--bg-ground) p-3 flex items-center gap-2">
              {preview.totalRows > 0 ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--badge-wajar-fg)' }}
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--badge-markup-fg)' }}
                  aria-hidden="true"
                />
              )}
              <span className="font-semibold text-(--ink-primary)">
                Baris data terbaca:{' '}
                <span className="font-mono-num">{preview.totalRows}</span>
              </span>
            </li>

            <li className="rounded-lg border border-(--border-subtle) bg-(--bg-ground) p-3 flex items-center gap-2">
              {!hasRowErrors && preview.items.length > 0 ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--badge-wajar-fg)' }}
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--badge-markup-fg)' }}
                  aria-hidden="true"
                />
              )}
              <span className="font-semibold text-(--ink-primary)">
                Volume &amp; harga satuan numerik positif
              </span>
            </li>
          </ul>

          {preview.errors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg p-3.5 space-y-1.5 text-xs"
              style={{
                backgroundColor: 'var(--badge-markup-bg)',
                color: 'var(--badge-markup-fg)',
              }}
            >
              <p className="font-bold">Perbaiki baris berikut sebelum mengimpor:</p>
              <ul className="list-disc pl-5 space-y-1">
                {preview.errors.map((err, idx) => (
                  <li key={`${err.row}-${err.field}-${idx}`}>{err.message}</li>
                ))}
              </ul>
            </div>
          )}

          {preview.warnings.length > 0 && (
            <div
              className="rounded-lg p-3.5 space-y-1 text-xs flex items-start gap-2"
              style={{
                backgroundColor: 'var(--badge-klarifikasi-bg)',
                color: 'var(--badge-klarifikasi-fg)',
              }}
            >
              <FileWarning className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <ul className="space-y-1">
                {preview.warnings.map((warn, idx) => (
                  <li key={idx}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          {preview.valid && auditPreview && (
            <div className="space-y-4 pt-2 border-t border-(--border-subtle)">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-(--bg-ground) p-3 border border-(--border-subtle)">
                  <span className="text-(--ink-secondary) block">Total Diajukan</span>
                  <span className="font-mono-num text-sm font-bold text-(--ink-primary)">
                    {formatRupiah(auditPreview.totalDiajukan)}
                  </span>
                </div>
                <div className="rounded-lg bg-(--bg-ground) p-3 border border-(--border-subtle)">
                  <span className="text-(--ink-secondary) block">Indikasi Mark-Up</span>
                  <span
                    className="font-mono-num text-sm font-bold"
                    style={{ color: 'var(--badge-markup-fg)' }}
                  >
                    {auditPreview.counts.INDIKASI_MARKUP} pos
                  </span>
                </div>
                <div className="rounded-lg bg-(--bg-ground) p-3 border border-(--border-subtle)">
                  <span className="text-(--ink-secondary) block">Perlu Klarifikasi</span>
                  <span
                    className="font-mono-num text-sm font-bold"
                    style={{ color: 'var(--badge-klarifikasi-fg)' }}
                  >
                    {auditPreview.counts.PERLU_KLARIFIKASI} pos
                  </span>
                </div>
                <div className="rounded-lg bg-(--bg-ground) p-3 border border-(--border-subtle)">
                  <span className="text-(--ink-secondary) block">Duplikat / Non-SBM</span>
                  <span className="font-mono-num text-sm font-bold text-(--ink-primary)">
                    {auditPreview.counts.duplicateCount} / {auditPreview.counts.NON_SBM}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-(--border-subtle)">
                <table className="w-full text-left text-xs">
                  <thead className="bg-(--bg-subtle) text-(--ink-secondary) font-bold">
                    <tr>
                      <th scope="col" className="py-2 px-3">Kategori</th>
                      <th scope="col" className="py-2 px-3">Uraian</th>
                      <th scope="col" className="py-2 px-3 text-right">Volume</th>
                      <th scope="col" className="py-2 px-3 text-right">Harga Satuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-(--border-subtle)">
                    {preview.items.slice(0, 8).map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 px-3 text-(--ink-secondary)">{item.kategori}</td>
                        <td className="py-2 px-3 font-medium text-(--ink-primary)">{item.uraian}</td>
                        <td className="py-2 px-3 text-right font-mono-num">
                          {formatNumber(item.volume)} {item.satuan}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num">
                          {formatRupiah(item.hargaSatuan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.items.length > 8 && (
                  <p className="px-3 py-2 text-[11px] text-(--ink-secondary) bg-(--bg-ground) border-t border-(--border-subtle) font-mono-num">
                    Menampilkan 8 dari {preview.items.length} baris valid pertama.
                    Seluruh baris akan diimpor ke ruang audit.
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="csv-project-name"
                    className="block text-xs font-bold uppercase tracking-wide text-(--ink-secondary) mb-1"
                  >
                    Nama Proyek RAB untuk Ruang Audit
                  </label>
                  <input
                    id="csv-project-name"
                    name="csv-project-name"
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Contoh: Perbaikan Jalan Lingkungan RW 02"
                    className="w-full min-h-11 rounded-lg border border-(--border-subtle) bg-(--bg-ground) px-3 py-2 text-base sm:text-sm text-(--ink-primary) focus:outline-2 focus:outline-(--accent)"
                  />
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onImportProject({
                      nama: projectName.trim() || 'RAB Unggahan CSV Kustom',
                      items: preview.items,
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-lg bg-(--accent) hover:bg-(--accent-hover) text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                >
                  <span>Impor &amp; Mulai Audit RAB</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
