import { BookOpenCheck } from 'lucide-react';
import { CsvUploadPanel } from '../components/CsvUploadPanel';
import type { RabItem } from '../lib/core/types';

interface UploadPageProps {
  isBusy: boolean;
  onImportProject: (payload: { nama: string; items: RabItem[] }) => Promise<void>;
}

export function UploadPage({ isBusy, onImportProject }: UploadPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-6">
      <header className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-subtle) px-3 py-1 text-xs font-semibold text-(--accent)">
          <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Audit Mandiri Berkas CSV (100% Client-Side)
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-(--ink-primary)">
          Unggah &amp; Validasi RAB Custom
        </h1>
        <p className="text-sm text-(--ink-secondary) max-w-2xl">
          Unggah berkas CSV RAB Anda atau muat contoh bermasalah untuk langsung
          memeriksa selisih plafon SBM/SHSD, mendeteksi pos duplikat, dan
          menyegel blok Genesis SHA-256.
        </p>
      </header>

      <CsvUploadPanel isBusy={isBusy} onImportProject={onImportProject} />

      <section className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5 space-y-2 text-xs text-(--ink-secondary)">
        <h2 className="text-sm font-bold text-(--ink-primary)">
          Alias Header CSV yang Didukung
        </h2>
        <p>
          Selain kolom baku{' '}
          <code className="font-mono-num text-(--ink-primary)">
            kategori, uraian, spesifikasi, satuan, volume, harga_satuan
          </code>
          , parser menerima alias umum Indonesia seperti{' '}
          <code className="font-mono-num">nama_item</code>,{' '}
          <code className="font-mono-num">qty</code>,{' '}
          <code className="font-mono-num">jumlah</code>, dan{' '}
          <code className="font-mono-num">harga</code> serta format angka{' '}
          <code className="font-mono-num">Rp 98.600</code>.
        </p>
      </section>
    </div>
  );
}
