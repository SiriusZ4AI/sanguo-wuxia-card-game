import config from '../../config/codex.json';
import { awakeningRank } from './awakening';
import { HEROES } from './data';
import { starOf } from './stars';
import type { SaveData } from './types';

export interface CodexState { claimed: string[] }
export function newCodexState(): CodexState { return { claimed: [] }; }

export function restoreCodexState(value: CodexState): CodexState {
  if (!value || !Array.isArray(value.claimed) || value.claimed.some((id) => typeof id !== 'string')) {
    throw new Error('图鉴存档格式损坏');
  }
  // 保留已下架里程碑 ID，避免未来恢复时重复发放。
  return { claimed: [...new Set(value.claimed)] };
}

export function codexProgress(save: Pick<SaveData, 'heroes' | 'codex'>) {
  const entries = HEROES.map((def) => {
    const hero = Object.hasOwn(save.heroes, def.id) ? save.heroes[def.id] : undefined;
    return { id: def.id, name: def.name, faction: def.faction, rarity: def.rarity, owned: !!hero,
      stars: hero ? starOf(hero) : 0, awakening: hero ? awakeningRank(hero) : 0 };
  });
  const totals: Record<string, number> = {
    owned: entries.filter((e) => e.owned).length,
    stars: entries.reduce((sum, e) => sum + e.stars, 0),
    awakening: entries.reduce((sum, e) => sum + e.awakening, 0),
  };
  return { entries, totals, milestones: config.milestones.map((item) => {
    const progress = totals[item.metric] ?? 0;
    const claimed = save.codex.claimed.includes(item.id);
    return { ...item, progress, claimed, ready: !claimed && progress >= item.target };
  }) };
}

export function claimCodex(save: SaveData, id: string) {
  const item = codexProgress(save).milestones.find((m) => m.id === id);
  if (!item || !item.ready) return { ok: false } as const;
  const next: SaveData = { ...save, coins: save.coins + item.reward.coins, ingots: save.ingots + item.reward.ingots,
      codex: { claimed: [...save.codex.claimed, id] } };
  return { ok: true, reward: { ...item.reward }, save: next } as const;
}
