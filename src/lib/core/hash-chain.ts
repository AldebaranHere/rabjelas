import type {
  ChainVerificationResult,
  HashBlock,
  HashBlockPayload,
  RabItem,
  TamperedItemDiff,
} from './types';

export const GENESIS_PREV_HASH = '0'.repeat(64);

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const entry = record[key];
      if (entry !== undefined) {
        sorted[key] = canonicalize(entry);
      }
    }
    return sorted;
  }
  return value;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  const digestBytes = new Uint8Array(digestBuffer);
  return Array.from(digestBytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeItemsSnapshotDigest(
  items: readonly RabItem[],
): Promise<string> {
  const sortedItems = [...items].sort((a, b) => a.id.localeCompare(b.id));
  return sha256Hex(canonicalJson(sortedItems));
}

async function computeBlockHash(block: Omit<HashBlock, 'hash'>): Promise<string> {
  return sha256Hex(
    canonicalJson({
      index: block.index,
      timestamp: block.timestamp,
      actorRole: block.actorRole,
      action: block.action,
      summary: block.summary,
      snapshotDigest: block.snapshotDigest,
      prevHash: block.prevHash,
    }),
  );
}

export async function createGenesisBlock(
  items: readonly RabItem[],
  options: { timestamp?: string; summary?: string } = {},
): Promise<HashBlock> {
  const timestamp = options.timestamp ?? new Date().toISOString();
  const summary =
    options.summary ??
    `Inisialisasi RAB awal (${items.length} baris anggaran disegel)`;
  const snapshotDigest = await computeItemsSnapshotDigest(items);

  const unsignedBlock: Omit<HashBlock, 'hash'> = {
    index: 0,
    timestamp,
    actorRole: 'SISTEM',
    action: 'INISIALISASI_RAB',
    summary,
    snapshotDigest,
    prevHash: GENESIS_PREV_HASH,
  };

  const hash = await computeBlockHash(unsignedBlock);
  return { ...unsignedBlock, hash };
}

export async function appendBlock(
  chain: readonly HashBlock[],
  payload: HashBlockPayload,
  items: readonly RabItem[],
): Promise<HashBlock[]> {
  if (chain.length === 0) {
    throw new Error('Tidak dapat menambah blok: rantai belum memiliki Genesis block.');
  }

  const previousBlock = chain[chain.length - 1]!;
  const snapshotDigest = await computeItemsSnapshotDigest(items);
  const timestamp = payload.timestamp ?? new Date().toISOString();

  const unsignedBlock: Omit<HashBlock, 'hash'> = {
    index: previousBlock.index + 1,
    timestamp,
    actorRole: payload.actorRole,
    action: payload.action,
    summary: payload.summary,
    snapshotDigest,
    prevHash: previousBlock.hash,
  };

  const hash = await computeBlockHash(unsignedBlock);
  return [...chain, { ...unsignedBlock, hash }];
}

export function diffRabItems(
  baselineItems: readonly RabItem[],
  currentItems: readonly RabItem[],
): TamperedItemDiff[] {
  const baselineById = new Map(baselineItems.map((item) => [item.id, item]));
  const diffs: TamperedItemDiff[] = [];

  for (const current of currentItems) {
    const original = baselineById.get(current.id);
    if (!original) {
      const currentSubtotal = Math.round(current.volume * current.hargaSatuan);
      diffs.push({
        itemId: current.id,
        uraian: current.uraian,
        originalHargaSatuan: 0,
        currentHargaSatuan: current.hargaSatuan,
        originalSubtotal: 0,
        currentSubtotal,
        deltaRupiah: currentSubtotal,
      });
      continue;
    }

    const originalSubtotal = Math.round(original.volume * original.hargaSatuan);
    const currentSubtotal = Math.round(current.volume * current.hargaSatuan);
    if (
      original.hargaSatuan !== current.hargaSatuan ||
      original.volume !== current.volume ||
      original.uraian !== current.uraian
    ) {
      diffs.push({
        itemId: current.id,
        uraian: current.uraian,
        originalHargaSatuan: original.hargaSatuan,
        currentHargaSatuan: current.hargaSatuan,
        originalSubtotal,
        currentSubtotal,
        deltaRupiah: currentSubtotal - originalSubtotal,
      });
    }
  }

  return diffs;
}

export async function verifyChain(
  chain: readonly HashBlock[],
  currentItems: readonly RabItem[],
  baselineItems?: readonly RabItem[],
): Promise<ChainVerificationResult> {
  if (chain.length === 0) {
    return {
      valid: false,
      brokenAtIndex: 0,
      reason: 'Rantai audit kosong (Genesis block tidak ditemukan).',
      expectedHash: null,
      actualHash: null,
      tamperedItemDiffs: [],
    };
  }

  for (let i = 0; i < chain.length; i += 1) {
    const block = chain[i]!;

    if (block.index !== i) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Indeks blok #${i} tidak berurutan (tercatat #${block.index}).`,
        expectedHash: null,
        actualHash: block.hash,
        tamperedItemDiffs: [],
      };
    }

    const expectedPrevHash = i === 0 ? GENESIS_PREV_HASH : chain[i - 1]!.hash;
    if (block.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Tautan prevHash pada blok #${i} terputus dari blok sebelumnya.`,
        expectedHash: expectedPrevHash,
        actualHash: block.prevHash,
        tamperedItemDiffs: [],
      };
    }

    const expectedBlockHash = await computeBlockHash({
      index: block.index,
      timestamp: block.timestamp,
      actorRole: block.actorRole,
      action: block.action,
      summary: block.summary,
      snapshotDigest: block.snapshotDigest,
      prevHash: block.prevHash,
    });

    if (expectedBlockHash !== block.hash) {
      return {
        valid: false,
        brokenAtIndex: i,
        reason: `Hash SHA-256 pada blok #${i} tidak cocok dengan isi blok (indikasi manipulasi histori).`,
        expectedHash: expectedBlockHash,
        actualHash: block.hash,
        tamperedItemDiffs: [],
      };
    }
  }

  const latestBlock = chain[chain.length - 1]!;
  const currentSnapshotDigest = await computeItemsSnapshotDigest(currentItems);

  if (currentSnapshotDigest !== latestBlock.snapshotDigest) {
    const tamperedItemDiffs = baselineItems
      ? diffRabItems(baselineItems, currentItems)
      : [];

    return {
      valid: false,
      brokenAtIndex: latestBlock.index,
      reason:
        'Data RAB saat ini telah diubah tanpa segel blok SHA-256 terbaru (snapshot digest tidak cocok).',
      expectedHash: latestBlock.snapshotDigest,
      actualHash: currentSnapshotDigest,
      tamperedItemDiffs,
    };
  }

  return {
    valid: true,
    brokenAtIndex: null,
    reason: null,
    expectedHash: latestBlock.hash,
    actualHash: latestBlock.hash,
    tamperedItemDiffs: [],
  };
}

export function simulateTamper(
  items: readonly RabItem[],
  itemId: string,
  multiplier = 1.65,
): { tamperedItems: RabItem[]; diff: TamperedItemDiff | null } {
  let diff: TamperedItemDiff | null = null;

  const tamperedItems = items.map((item) => {
    if (item.id !== itemId) {
      return { ...item };
    }

    const newHargaSatuan = Math.round(item.hargaSatuan * multiplier);
    const originalSubtotal = Math.round(item.volume * item.hargaSatuan);
    const currentSubtotal = Math.round(item.volume * newHargaSatuan);

    diff = {
      itemId: item.id,
      uraian: item.uraian,
      originalHargaSatuan: item.hargaSatuan,
      currentHargaSatuan: newHargaSatuan,
      originalSubtotal,
      currentSubtotal,
      deltaRupiah: currentSubtotal - originalSubtotal,
    };

    return {
      ...item,
      hargaSatuan: newHargaSatuan,
    };
  });

  return { tamperedItems, diff };
}
