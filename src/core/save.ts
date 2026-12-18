import { BALANCE } from './data';
import { BASE_STAR, MAX_STAR } from './stars';
import { SAVE_VERSION, type SaveData } from './types';

export const SAVE_KEY = 'sanguo-wuxia-save';

export function newSave(now = Date.now()): SaveData {
  const heroes: SaveData['heroes'] = {};
  for (const id of BALANCE.starting.heroIds) heroes[id] = { id, level: 1, shards: 0, star: BASE_STAR };
  const formation: (string | null)[] = [null, null, null, null, null];
  // 张飞前排，赵云前排，小乔后排
  formation[0] = 'zhangfei';
  formation[1] = 'zhaoyun';
  formation[2] = 'xiaoqiao';
  return {
    version: SAVE_VERSION,
    ingots: BALANCE.starting.ingots,
    coins: BALANCE.starting.coins,
    heroes,
    formation,
    clearedStages: [],
    gacha: { sinceSSR: 0, sinceSR: 0, totalPulls: 0 },
    createdAt: now,
  };
}

/** 旧版本存档迁移。迁移不了抛错，由 UI 提示导出后再重置，绝不悄悄清档。 */
export function migrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') throw new Error('存档格式损坏');
  const data = raw as Partial<SaveData> & { version?: number };
  if (typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version < 1) throw new Error('存档版本无效');
  if (data.version > SAVE_VERSION) throw new Error(`存档版本 ${data.version} 高于游戏版本 ${SAVE_VERSION}，请先更新游戏`);
  const base = newSave(data.createdAt ?? Date.now());
  const owned = data.heroes ?? base.heroes;
  const heroes = Object.fromEntries(Object.entries(owned).map(([id, hero]) => {
    const star = data.version === 1 ? BASE_STAR : (hero.star ?? BASE_STAR);
    if (!Number.isInteger(star) || star < BASE_STAR || star > MAX_STAR) throw new Error(`武将 ${id} 星级无效`);
    return [id, { ...hero, star }];
  }));
  return {
    ...base,
    ...data,
    version: SAVE_VERSION,
    heroes,
    formation: Array.isArray(data.formation) && data.formation.length === 5 ? data.formation : base.formation,
    clearedStages: data.clearedStages ?? [],
    gacha: { ...base.gacha, ...(data.gacha ?? {}) },
  } as SaveData;
}

export function exportSaveCode(save: SaveData): string {
  const json = JSON.stringify(save);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return 'SGJX1.' + btoa(bin);
}

export function importSaveCode(code: string): SaveData {
  const trimmed = code.trim();
  if (!trimmed.startsWith('SGJX1.')) throw new Error('存档码格式不对（应以 SGJX1. 开头）');
  const bin = atob(trimmed.slice('SGJX1.'.length));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return migrateSave(JSON.parse(json));
}
