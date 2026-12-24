import seedProjectsJson from '../../data/seed-projects.json';
import {
  appendBlock,
  createGenesisBlock,
  simulateTamper,
} from '../core/hash-chain';
import type { HashBlock, RabItem, RabProject } from '../core/types';
import { formatRupiah } from '../format';

export const STORAGE_KEY = 'rabjelas_v1';

export type UserRole = 'PUBLIK' | 'VERIFIKATOR';

export interface ProjectState {
  project: RabProject;
  baselineItems: RabItem[];
  chain: HashBlock[];
}

export interface DemoStoreState {
  version: 1;
  activeRole: UserRole;
  activeProjectId: string;
  projects: ProjectState[];
}

let memoryFallback: string | null = null;

function readRawStorage(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(STORAGE_KEY);
    }
  } catch {
    // Fall back to in-memory storage when localStorage is unavailable
  }
  return memoryFallback;
}

function writeRawStorage(value: string): void {
  memoryFallback = value;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, value);
    }
  } catch {
    // Keep memoryFallback only
  }
}

function clearRawStorage(): void {
  memoryFallback = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
}

function cloneItems(items: readonly RabItem[]): RabItem[] {
  return items.map((item) => ({ ...item }));
}

function isValidStoreState(candidate: unknown): candidate is DemoStoreState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<DemoStoreState>;
  return (
    obj.version === 1 &&
    (obj.activeRole === 'PUBLIK' || obj.activeRole === 'VERIFIKATOR') &&
    typeof obj.activeProjectId === 'string' &&
    Array.isArray(obj.projects) &&
    obj.projects.length > 0 &&
    obj.projects.every(
      (p) =>
        p &&
        typeof p.project?.id === 'string' &&
        Array.isArray(p.project?.items) &&
        Array.isArray(p.chain) &&
        p.chain.length > 0,
    )
  );
}

async function buildSeedStoreState(): Promise<DemoStoreState> {
  const seedProjects = seedProjectsJson as RabProject[];
  const projects: ProjectState[] = [];

  for (const rawProject of seedProjects) {
    const items = cloneItems(rawProject.items);
    const genesis = await createGenesisBlock(items, {
      timestamp: '2026-08-10T08:00:00.000Z',
      summary: `Inisialisasi RAB "${rawProject.nama}" (${items.length} baris anggaran disegel)`,
    });

    projects.push({
      project: { ...rawProject, items },
      baselineItems: cloneItems(items),
      chain: [genesis],
    });
  }

  return {
    version: 1,
    activeRole: 'PUBLIK',
    activeProjectId: projects[0]!.project.id,
    projects,
  };
}

export async function hydrateDemoStore(): Promise<DemoStoreState> {
  const raw = readRawStorage();
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isValidStoreState(parsed)) {
        return parsed;
      }
    } catch {
      // Re-seed if persisted JSON is corrupted
    }
  }

  const seeded = await buildSeedStoreState();
  saveDemoStore(seeded);
  return seeded;
}

export function saveDemoStore(state: DemoStoreState): void {
  writeRawStorage(JSON.stringify(state));
}

export async function resetDemoStore(): Promise<DemoStoreState> {
  clearRawStorage();
  const seeded = await buildSeedStoreState();
  saveDemoStore(seeded);
  return seeded;
}

async function updateProjectWithSignedBlock(
  state: DemoStoreState,
  projectId: string,
  mutateItems: (items: RabItem[]) => RabItem[],
  blockInfo: {
    action:
      | 'PERSETUJUAN_ITEM'
      | 'REVISI_KE_PLAFON_SBM'
      | 'REVISI_MASSAL_SBM'
      | 'KLARIFIKASI_ITEM';
    summary: string;
  },
): Promise<DemoStoreState> {
  const nextProjects = await Promise.all(
    state.projects.map(async (entry) => {
      if (entry.project.id !== projectId) return entry;

      const updatedItems = mutateItems(cloneItems(entry.project.items));
      const updatedChain = await appendBlock(
        entry.chain,
        {
          actorRole: 'VERIFIKATOR',
          action: blockInfo.action,
          summary: blockInfo.summary,
        },
        updatedItems,
      );

      return {
        project: { ...entry.project, items: updatedItems },
        baselineItems: cloneItems(updatedItems),
        chain: updatedChain,
      };
    }),
  );

  const nextState: DemoStoreState = { ...state, projects: nextProjects };
  saveDemoStore(nextState);
  return nextState;
}

export async function approveRabItem(
  state: DemoStoreState,
  projectId: string,
  itemId: string,
  catatan?: string,
): Promise<DemoStoreState> {
  const target = state.projects
    .find((p) => p.project.id === projectId)
    ?.project.items.find((i) => i.id === itemId);
  const label = target?.uraian ?? itemId;

  return updateProjectWithSignedBlock(
    state,
    projectId,
    (items) =>
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              statusVerifikasi: 'DISETUJUI',
              catatanVerifikator: catatan?.trim() || item.catatanVerifikator,
            }
          : item,
      ),
    {
      action: 'PERSETUJUAN_ITEM',
      summary: `Menyetujui pos "${label}"${catatan?.trim() ? ` — ${catatan.trim()}` : ''}`,
    },
  );
}

export async function adjustRabItemToSbmCeiling(
  state: DemoStoreState,
  projectId: string,
  itemId: string,
  sbmMax: number,
  catatan?: string,
): Promise<DemoStoreState> {
  const target = state.projects
    .find((p) => p.project.id === projectId)
    ?.project.items.find((i) => i.id === itemId);
  const label = target?.uraian ?? itemId;
  const oldPrice = target ? formatRupiah(target.hargaSatuan) : '';
  const newPrice = formatRupiah(sbmMax);

  return updateProjectWithSignedBlock(
    state,
    projectId,
    (items) =>
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              hargaSatuan: sbmMax,
              statusVerifikasi: 'DISETUJUI',
              catatanVerifikator:
                catatan?.trim() ||
                `Harga satuan disesuaikan ke plafon SBM/SHSD (${newPrice}).`,
            }
          : item,
      ),
    {
      action: 'REVISI_KE_PLAFON_SBM',
      summary: `Revisi "${label}" dari ${oldPrice} → ${newPrice} sesuai plafon SBM/SHSD`,
    },
  );
}

export async function adjustAllOverCeilingToSbm(
  state: DemoStoreState,
  projectId: string,
  adjustments: ReadonlyArray<{ itemId: string; sbmMax: number }>,
): Promise<DemoStoreState> {
  if (adjustments.length === 0) return state;

  const adjustmentMap = new Map(
    adjustments.map((entry) => [entry.itemId, entry.sbmMax]),
  );
  const project = state.projects.find((p) => p.project.id === projectId)?.project;
  let totalSavings = 0;
  let affectedCount = 0;

  if (project) {
    for (const item of project.items) {
      const targetMax = adjustmentMap.get(item.id);
      if (targetMax !== undefined && item.hargaSatuan > targetMax) {
        totalSavings += Math.round((item.hargaSatuan - targetMax) * item.volume);
        affectedCount += 1;
      }
    }
  }

  if (affectedCount === 0) return state;

  return updateProjectWithSignedBlock(
    state,
    projectId,
    (items) =>
      items.map((item) => {
        const targetMax = adjustmentMap.get(item.id);
        if (targetMax === undefined || item.hargaSatuan <= targetMax) {
          return item;
        }
        return {
          ...item,
          hargaSatuan: targetMax,
          statusVerifikasi: 'DISETUJUI',
          catatanVerifikator: `Penyesuaian massal ke plafon SBM/SHSD (${formatRupiah(targetMax)}).`,
        };
      }),
    {
      action: 'REVISI_MASSAL_SBM',
      summary: `Revisi massal ${affectedCount} pos ke plafon SBM/SHSD (total penghematan ${formatRupiah(totalSavings)})`,
    },
  );
}

export async function requestRabItemClarification(
  state: DemoStoreState,
  projectId: string,
  itemId: string,
  catatan: string,
): Promise<DemoStoreState> {
  const target = state.projects
    .find((p) => p.project.id === projectId)
    ?.project.items.find((i) => i.id === itemId);
  const label = target?.uraian ?? itemId;
  const note = catatan.trim() || 'Mohon lampirkan HPS / bukti survei harga pasar.';

  return updateProjectWithSignedBlock(
    state,
    projectId,
    (items) =>
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              statusVerifikasi: 'REVISI_DIMINTA',
              catatanVerifikator: note,
            }
          : item,
      ),
    {
      action: 'KLARIFIKASI_ITEM',
      summary: `Meminta klarifikasi pos "${label}": ${note}`,
    },
  );
}

export function tamperProjectItem(
  state: DemoStoreState,
  projectId: string,
  itemId?: string,
  multiplier = 1.65,
): DemoStoreState {
  const nextProjects = state.projects.map((entry) => {
    if (entry.project.id !== projectId) return entry;
    const targetId = itemId ?? entry.project.items[0]?.id;
    if (!targetId) return entry;

    const { tamperedItems } = simulateTamper(
      entry.project.items,
      targetId,
      multiplier,
    );
    return {
      ...entry,
      project: { ...entry.project, items: tamperedItems },
    };
  });

  const nextState: DemoStoreState = { ...state, projects: nextProjects };
  saveDemoStore(nextState);
  return nextState;
}

export function restoreProjectIntegrity(
  state: DemoStoreState,
  projectId: string,
): DemoStoreState {
  const nextProjects = state.projects.map((entry) => {
    if (entry.project.id !== projectId) return entry;
    return {
      ...entry,
      project: {
        ...entry.project,
        items: cloneItems(entry.baselineItems),
      },
    };
  });

  const nextState: DemoStoreState = { ...state, projects: nextProjects };
  saveDemoStore(nextState);
  return nextState;
}

export async function importCsvProject(
  state: DemoStoreState,
  input: {
    nama: string;
    instansi?: string;
    sumberDana?: string;
    lokasi?: string;
    items: RabItem[];
  },
): Promise<DemoStoreState> {
  const items = cloneItems(input.items);
  const projectId = `rab-csv-${Date.now()}`;
  const nama = input.nama.trim() || 'RAB Unggahan CSV Kustom';

  const genesis = await createGenesisBlock(items, {
    summary: `Inisialisasi RAB dari unggahan CSV "${nama}" (${items.length} baris anggaran disegel)`,
  });

  const newProject: RabProject = {
    id: projectId,
    nama,
    instansi: input.instansi?.trim() || 'Unggahan Pengguna (Audit Mandiri)',
    sumberDana: input.sumberDana?.trim() || 'CSV Kustom',
    tahunAnggaran: 2026,
    lokasi: input.lokasi?.trim() || 'Jawa Tengah / Nasional',
    deskripsi: `Dataset RAB kustom hasil impor CSV (${items.length} pos anggaran) yang diverifikasi deterministik terhadap plafon SBM/SHSD.`,
    items,
  };

  const nextEntry: ProjectState = {
    project: newProject,
    baselineItems: cloneItems(items),
    chain: [genesis],
  };

  const nextState: DemoStoreState = {
    ...state,
    activeProjectId: projectId,
    projects: [nextEntry, ...state.projects],
  };

  saveDemoStore(nextState);
  return nextState;
}
