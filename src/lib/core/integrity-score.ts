import type {
  AuditSummary,
  FairnessScoreResult,
  ScoreFactor,
} from './types';

export function calculateFairnessScore(
  summary: AuditSummary,
  options: { hashChainValid?: boolean } = {},
): FairnessScoreResult {
  const hashChainValid = options.hashChainValid ?? true;
  const factors: ScoreFactor[] = [
    {
      code: 'BASE',
      label: 'Skor Dasar Kewajaran',
      delta: 100,
      detail: 'Nilai awal sebelum penalti anomali anggaran dan integritas',
    },
  ];

  const totalDiajukan = summary.totalDiajukan;

  let markupBudget = 0;
  let klarifikasiBudget = 0;
  for (const item of summary.items) {
    if (item.flag === 'INDIKASI_MARKUP') {
      markupBudget += item.subtotal;
    } else if (item.flag === 'PERLU_KLARIFIKASI') {
      klarifikasiBudget += item.subtotal;
    }
  }

  const markupBudgetRatio = totalDiajukan > 0 ? markupBudget / totalDiajukan : 0;
  const klarifikasiBudgetRatio =
    totalDiajukan > 0 ? klarifikasiBudget / totalDiajukan : 0;

  const markupPenalty = Number(
    Math.min(50, markupBudgetRatio * 100 * 0.8).toFixed(2),
  );
  if (markupPenalty > 0) {
    factors.push({
      code: 'MARKUP',
      label: 'Penalti Indikasi Mark-Up (> 30%)',
      delta: -markupPenalty,
      detail: `${(markupBudgetRatio * 100).toFixed(1)}% dari total anggaran berada pada pos Indikasi Mark-Up (maks. -50)`,
    });
  }

  const klarifikasiPenalty = Number(
    Math.min(20, klarifikasiBudgetRatio * 100 * 0.4).toFixed(2),
  );
  if (klarifikasiPenalty > 0) {
    factors.push({
      code: 'KLARIFIKASI',
      label: 'Penalti Perlu Klarifikasi (10%–30%)',
      delta: -klarifikasiPenalty,
      detail: `${(klarifikasiBudgetRatio * 100).toFixed(1)}% dari total anggaran berada pada pos Perlu Klarifikasi (maks. -20)`,
    });
  }

  const duplicateCount = summary.counts.duplicateCount;
  const duplicatePenalty = Math.min(15, duplicateCount * 5);
  if (duplicatePenalty > 0) {
    factors.push({
      code: 'DUPLIKAT',
      label: 'Penalti Pos Duplikat',
      delta: -duplicatePenalty,
      detail: `${duplicateCount} baris terdeteksi memiliki uraian dan satuan ganda (-5/item, maks. -15)`,
    });
  }

  const chainPenalty = hashChainValid ? 0 : 15;
  if (chainPenalty > 0) {
    factors.push({
      code: 'HASH_CHAIN',
      label: 'Penalti Kegagalan Rantai SHA-256',
      delta: -chainPenalty,
      detail: 'Data RAB tidak cocok dengan segel kriptografi terakhir (-15)',
    });
  }

  const rawScore =
    100 - markupPenalty - klarifikasiPenalty - duplicatePenalty - chainPenalty;
  const skorKewajaran = Math.round(Math.max(0, Math.min(100, rawScore)));

  let grade: FairnessScoreResult['grade'] = 'SANGAT_WAJAR';
  if (skorKewajaran < 60) {
    grade = 'RISIKO_TINGGI';
  } else if (skorKewajaran < 80) {
    grade = 'PERLU_PERHATIAN';
  }

  return {
    skorKewajaran,
    grade,
    factors,
  };
}
