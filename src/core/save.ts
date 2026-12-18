import { newArenaState, restoreArenaState } from './arena';
import { newCodexState, restoreCodexState } from './codex';
import { BALANCE, DAILY } from './data';
import { BASE_STAR, MAX_STAR } from './stars';
import { newArtifactState, restoreArtifactState } from './artifact';
import { BASE_AWAKENING, MAX_AWAKENING } from './awakening';
import { SAVE_VERSION, type SaveData } from './types';

export const SAVE_KEY = 'sanguo-wuxia-save';

export function newSave(now = Date.now()): SaveData {
  const heroes: SaveData['heroes'] = {};
  for (const id of BALANCE.starting.heroIds) heroes[id] = { id, level: 1, shards: 0, star: BASE_STAR, awakening: BASE_AWAKENING };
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
    artifacts: newArtifactState(),
    arena: newArenaState(),
    codex: newCodexState(),
    stamina: DAILY.stamina.max,
    staminaUpdatedAt: now,
    staminaBuys: { date: '', count: 0 },
    signIn: { lastDate: '', totalDays: 0 },
    daily: { date: '', pulls: 0, stages: 0, levelups: 0, claimed: [] },
  };
}

/** 旧版本存档迁移。迁移不了抛错，由 UI 提示导出后再重置，绝不悄悄清档。 */
export function migrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') throw new Error('存档格式损坏');
  const data = raw as Partial<SaveData> & { version?: number };
  const version = data.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) throw new Error('存档版本无效');
  if (version > SAVE_VERSION) throw new Error(`存档版本 ${data.version} 高于游戏版本 ${SAVE_VERSION}，请先更新游戏`);
  // v3 -> v4 仅补竞技场和图鉴；保留已有突破、神兵、活动之外的全部存档进度。
  const base = newSave(data.createdAt ?? Date.now());
  return {
    ...base,
    ...data,
    version: SAVE_VERSION,
    heroes: (() => {
      const heroes = Object.fromEntries(Object.entries(data.heroes ?? base.heroes).map(([id, hero]) => {
        const star = data.version === 1 ? BASE_STAR : (hero.star ?? BASE_STAR);
        if (!Number.isInteger(star) || star < BASE_STAR || star > MAX_STAR) throw new Error(`武将 ${id} 星级无效`);
        const awakening = version >= 3 ? (hero.awakening ?? BASE_AWAKENING) : BASE_AWAKENING;
        if (!Number.isInteger(awakening) || awakening < BASE_AWAKENING || awakening > MAX_AWAKENING) throw new Error(`武将 ${id} 突破阶数无效`);
        return [id, { ...hero, star, awakening }];
      }));
      return heroes;
    })(),
    arena: version >= 4 && data.arena !== undefined ? restoreArenaState(data.arena) : newArenaState(),
    codex: version >= 4 && data.codex !== undefined ? restoreCodexState(data.codex) : newCodexState(),
    artifacts: version >= 3 && data.artifacts !== undefined
      ? restoreArtifactState(data.artifacts, data.heroes ?? base.heroes)
      : newArtifactState(),
    formation: Array.isArray(data.formation) && data.formation.length === 5 ? data.formation : base.formation,
    clearedStages: data.clearedStages ?? [],
    gacha: { ...base.gacha, ...(data.gacha ?? {}) },
    stamina: data.stamina ?? base.stamina,
    staminaUpdatedAt: data.staminaUpdatedAt ?? base.staminaUpdatedAt,
    staminaBuys: data.staminaBuys ?? base.staminaBuys,
    signIn: data.signIn ?? base.signIn,
    daily: data.daily ?? base.daily,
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
