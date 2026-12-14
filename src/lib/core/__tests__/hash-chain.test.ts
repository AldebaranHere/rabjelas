import { describe, expect, it } from 'vitest';
import {
  GENESIS_PREV_HASH,
  appendBlock,
  canonicalJson,
  createGenesisBlock,
  sha256Hex,
  simulateTamper,
  verifyChain,
} from '../hash-chain';
import type { RabItem } from '../types';

const sampleItems: RabItem[] = [
  {
    id: 'tmb-01',
    kategori: 'Material',
    uraian: 'Semen Portland 50kg',
    spesifikasi: 'SNI 2049',
    satuan: 'sak',
    volume: 100,
    hargaSatuan: 68000,
    sbmCode: 'SHSD-MAT-001',
    statusVerifikasi: 'MENUNGGU',
  },
  {
    id: 'tmb-02',
    kategori: 'Material',
    uraian: 'Pasir Beton',
    spesifikasi: 'Kadar lumpur < 5%',
    satuan: 'm3',
    volume: 20,
    hargaSatuan: 320000,
    sbmCode: 'SHSD-MAT-002',
    statusVerifikasi: 'MENUNGGU',
  },
];

describe('hash-chain', () => {
  it('computes standard NIST SHA-256 hex digests', async () => {
    expect(await sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('produces identical canonicalJson regardless of key insertion order', () => {
    const a = { z: 1, a: { d: 4, c: 3 } };
    const b = { a: { c: 3, d: 4 }, z: 1 };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
  });

  it('creates a valid Genesis block with 64-zero prevHash', async () => {
    const genesis = await createGenesisBlock(sampleItems, {
      timestamp: '2026-08-01T08:00:00.000Z',
    });
    expect(genesis.index).toBe(0);
    expect(genesis.prevHash).toBe(GENESIS_PREV_HASH);
    expect(genesis.actorRole).toBe('SISTEM');
    expect(genesis.action).toBe('INISIALISASI_RAB');
    expect(genesis.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(genesis.snapshotDigest).toMatch(/^[a-f0-9]{64}$/);
  });

  it('appends linked blocks immutably and verifies cleanly', async () => {
    const genesis = await createGenesisBlock(sampleItems, {
      timestamp: '2026-08-01T08:00:00.000Z',
    });
    const updatedItems = sampleItems.map((item) =>
      item.id === 'tmb-01' ? { ...item, statusVerifikasi: 'DISETUJUI' as const } : item,
    );

    const chain = await appendBlock(
      [genesis],
      {
        actorRole: 'VERIFIKATOR',
        action: 'PERSETUJUAN_ITEM',
        summary: 'Menyetujui Semen Portland 50kg sesuai plafon SHSD',
        timestamp: '2026-08-01T08:05:00.000Z',
      },
      updatedItems,
    );

    expect(chain).toHaveLength(2);
    expect(chain[1]!.index).toBe(1);
    expect(chain[1]!.prevHash).toBe(genesis.hash);

    const verification = await verifyChain(chain, updatedItems);
    expect(verification.valid).toBe(true);
    expect(verification.brokenAtIndex).toBeNull();
    expect(verification.tamperedItemDiffs).toHaveLength(0);
  });

  it('fails verification on an empty chain', async () => {
    const result = await verifyChain([], sampleItems);
    expect(result.valid).toBe(false);
    expect(result.brokenAtIndex).toBe(0);
  });

  it('throws when attempting to append to an empty chain', async () => {
    await expect(
      appendBlock(
        [],
        {
          actorRole: 'VERIFIKATOR',
          action: 'PERSETUJUAN_ITEM',
          summary: 'Invalid append',
        },
        sampleItems,
      ),
    ).rejects.toThrow();
  });

  it('detects historical block tampering and reports exact brokenAtIndex', async () => {
    const genesis = await createGenesisBlock(sampleItems, {
      timestamp: '2026-08-01T08:00:00.000Z',
    });
    const chain = await appendBlock(
      [genesis],
      {
        actorRole: 'VERIFIKATOR',
        action: 'PERSETUJUAN_ITEM',
        summary: 'Setujui item 1',
        timestamp: '2026-08-01T08:05:00.000Z',
      },
      sampleItems,
    );

    const forgedChain = chain.map((block, idx) =>
      idx === 0 ? { ...block, summary: 'Ringkasan dipalsukan' } : block,
    );

    const verification = await verifyChain(forgedChain, sampleItems);
    expect(verification.valid).toBe(false);
    expect(verification.brokenAtIndex).toBe(0);
    expect(verification.expectedHash).not.toBe(verification.actualHash);
  });

  it('detects broken prevHash linkage between blocks', async () => {
    const genesis = await createGenesisBlock(sampleItems, {
      timestamp: '2026-08-01T08:00:00.000Z',
    });
    const chain = await appendBlock(
      [genesis],
      {
        actorRole: 'VERIFIKATOR',
        action: 'PERSETUJUAN_ITEM',
        summary: 'Setujui item 1',
        timestamp: '2026-08-01T08:05:00.000Z',
      },
      sampleItems,
    );

    const brokenLinkChain = chain.map((block, idx) =>
      idx === 1 ? { ...block, prevHash: 'f'.repeat(64) } : block,
    );

    const verification = await verifyChain(brokenLinkChain, sampleItems);
    expect(verification.valid).toBe(false);
    expect(verification.brokenAtIndex).toBe(1);
  });

  it('pinpoints exact tampered item and rupiah delta via simulateTamper + verifyChain', async () => {
    const genesis = await createGenesisBlock(sampleItems, {
      timestamp: '2026-08-01T08:00:00.000Z',
    });
    const chain = [genesis];

    const { tamperedItems, diff } = simulateTamper(sampleItems, 'tmb-01', 1.65);

    // Input array must remain untouched
    expect(sampleItems[0]!.hargaSatuan).toBe(68000);
    expect(tamperedItems[0]!.hargaSatuan).toBe(Math.round(68000 * 1.65));
    expect(diff?.itemId).toBe('tmb-01');
    expect(diff?.deltaRupiah).toBe((Math.round(68000 * 1.65) - 68000) * 100);

    const verification = await verifyChain(chain, tamperedItems, sampleItems);
    expect(verification.valid).toBe(false);
    expect(verification.brokenAtIndex).toBe(0);
    expect(verification.tamperedItemDiffs).toHaveLength(1);
    expect(verification.tamperedItemDiffs[0]!.itemId).toBe('tmb-01');
    expect(verification.tamperedItemDiffs[0]!.deltaRupiah).toBe(diff?.deltaRupiah);

    // Restoring original items restores integrity
    const restored = await verifyChain(chain, sampleItems, sampleItems);
    expect(restored.valid).toBe(true);
    expect(restored.tamperedItemDiffs).toHaveLength(0);
  });
});
