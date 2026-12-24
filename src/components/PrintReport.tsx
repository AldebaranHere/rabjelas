import type {
  AuditSummary,
  ChainVerificationResult,
  FairnessScoreResult,
  HashBlock,
  RabProject,
} from '../lib/core/types';
import {
  formatAuditFlag,
  formatDeltaPercent,
  formatNumber,
  formatRupiah,
  formatTimestampId,
} from '../lib/format';

interface PrintReportProps {
  project: RabProject;
  summary: AuditSummary;
  fairness: FairnessScoreResult;
  chain: HashBlock[];
  verification: ChainVerificationResult;
}

export function PrintReport({
  project,
  summary,
  fairness,
  chain,
  verification,
}: PrintReportProps) {
  const latestBlock = chain[chain.length - 1];
  const printedAt = formatTimestampId(new Date().toISOString());

  return (
    <article className="hidden print:block bg-white text-slate-900 p-6 space-y-5">
      <header className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-teal-800">
            RABJelas · Platform Audit &amp; Transparansi RAB Publik
          </p>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight">
            BERITA ACARA VERIFIKASI RENCANA ANGGARAN BIAYA (RAB)
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Dokumen ringkasan audit deterministik berbasis PMK SBM Kemenkeu, SHSD
            Jawa Tengah, dan segel integritas SHA-256.
          </p>
        </div>
        <div className="text-right text-xs font-mono-num shrink-0">
          <p className="font-bold">TA {project.tahunAnggaran}</p>
          <p className="text-slate-600">Dicetak: {printedAt}</p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 text-xs border border-slate-300 rounded-lg p-3.5">
        <div>
          <span className="text-slate-500 block">Nama Kegiatan / Proyek</span>
          <strong className="text-sm">{project.nama}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Instansi / Pengelola</span>
          <strong>{project.instansi}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Sumber Dana</span>
          <strong>{project.sumberDana}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Lokasi</span>
          <strong>{project.lokasi}</strong>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-3 text-xs">
        <div className="border border-slate-300 rounded-lg p-3">
          <span className="text-slate-500 block">Total Diajukan</span>
          <strong className="font-mono-num text-sm">
            {formatRupiah(summary.totalDiajukan)}
          </strong>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <span className="text-slate-500 block">Plafon SBM / SHSD</span>
          <strong className="font-mono-num text-sm">
            {formatRupiah(summary.totalPlafonSbm)}
          </strong>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <span className="text-slate-500 block">Potensi Penghematan</span>
          <strong className="font-mono-num text-sm text-teal-800">
            {formatRupiah(summary.totalPotensiPenghematan)}
          </strong>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <span className="text-slate-500 block">Skor Kewajaran</span>
          <strong className="font-mono-num text-sm">
            {fairness.skorKewajaran}/100 ({verification.valid ? 'SHA-256 Utuh' : 'TAMPER'})
          </strong>
        </div>
      </section>

      <section>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
          Rincian Hasil Audit Pos Anggaran ({summary.items.length} Pos)
        </h2>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-slate-100 border-y border-slate-400">
              <th className="py-1.5 px-2 text-left">Kategori</th>
              <th className="py-1.5 px-2 text-left">Uraian</th>
              <th className="py-1.5 px-2 text-right">Vol</th>
              <th className="py-1.5 px-2 text-right">Diajukan</th>
              <th className="py-1.5 px-2 text-right">Plafon SBM</th>
              <th className="py-1.5 px-2 text-right">Selisih</th>
              <th className="py-1.5 px-2 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {summary.items.map((item) => (
              <tr key={item.id} className="border-b border-slate-200">
                <td className="py-1.5 px-2">{item.kategori}</td>
                <td className="py-1.5 px-2">
                  <div className="font-semibold">{item.uraian}</div>
                  {item.isDuplicate && (
                    <span className="text-[10px] text-amber-800 font-semibold">
                      [Terdeteksi Duplikat]
                    </span>
                  )}
                </td>
                <td className="py-1.5 px-2 text-right font-mono-num">
                  {formatNumber(item.volume)} {item.satuan}
                </td>
                <td className="py-1.5 px-2 text-right font-mono-num">
                  {formatRupiah(item.hargaSatuan)}
                </td>
                <td className="py-1.5 px-2 text-right font-mono-num">
                  {item.sbmMax !== null ? formatRupiah(item.sbmMax) : 'Non-SBM'}
                </td>
                <td className="py-1.5 px-2 text-right font-mono-num">
                  {formatDeltaPercent(item.deltaPercent)}
                </td>
                <td className="py-1.5 px-2 font-semibold">{formatAuditFlag(item.flag)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {latestBlock && (
        <section className="border border-slate-300 rounded-lg p-3 text-[11px] font-mono-num space-y-1">
          <p className="font-sans font-bold text-xs">
            Segel Kriptografi SHA-256 Terakhir (Blok #{latestBlock.index} ·{' '}
            {verification.valid ? 'TERVERIFIKASI UTUH' : 'PERINGATAN: INTEGRITAS TERPUTUS'})
          </p>
          <p className="break-all">Hash Blok: {latestBlock.hash}</p>
          <p className="break-all">Snapshot Digest: {latestBlock.snapshotDigest}</p>
          <p>Waktu Segel: {formatTimestampId(latestBlock.timestamp)}</p>
        </section>
      )}

      <footer className="pt-6 grid grid-cols-2 gap-8 text-xs">
        <div className="text-center space-y-12">
          <p className="font-semibold">Verifikator / Bendahara Anggaran</p>
          <p className="border-t border-slate-400 pt-1 text-slate-500">
            (Tanda tangan &amp; nama jelas)
          </p>
        </div>
        <div className="text-center space-y-12">
          <p className="font-semibold">Perwakilan Pengawas Publik / Warga</p>
          <p className="border-t border-slate-400 pt-1 text-slate-500">
            (Tanda tangan &amp; nama jelas)
          </p>
        </div>
      </footer>
    </article>
  );
}
