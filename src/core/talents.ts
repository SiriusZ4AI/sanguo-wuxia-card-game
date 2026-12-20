import config from '../../config/talents.json';
import { HERO_BY_ID } from './data';
import type { HeroDef, SaveData } from './types';

export const TALENTS = config;
export type TalentBranch = keyof typeof config.branches;
export const TALENT_BRANCHES: readonly TalentBranch[] = ['attack', 'guard', 'tech'];
export interface TalentEffects { atk?: number; hp?: number; def?: number; speed?: number; skill?: number }
export interface TalentOption { id: TalentBranch; name: string; effects: TalentEffects }
type TalentProfile = 'focused' | 'area' | 'heal';

export function talentProfile(def: HeroDef): TalentProfile {
  // Roles are display labels. 貂蝉 is labelled 谋士 but actually has a healing skill.
  return def.skill.kind === 'heal' ? 'heal' : def.skill.target === 'lowest' ? 'focused' : 'area';
}

export function isTalentBranch(value: unknown): value is TalentBranch {
  return typeof value === 'string' && Object.hasOwn(config.branches, value);
}

export function talentOption(def: HeroDef, branch: TalentBranch): TalentOption {
  const entry = config.branches[branch];
  if (branch === 'tech') {
    const variant = config.branches.tech.skills[talentProfile(def)];
    return { id: branch, name: variant.name, effects: { ...entry.effects, skill: variant.skill } };
  }
  return { id: branch, name: entry.name, effects: { ...entry.effects } };
}

type TalentReason = 'unknown_hero' | 'not_unlocked' | 'invalid_branch' | 'already_chosen' | 'not_chosen' | 'insufficient_coins' | 'stale';
type TalentMutation = { ok: true; status: ReturnType<typeof talentStatus> } | { ok: false; reason: TalentReason };

export function talentStatus(save: SaveData, heroId: string) {
  const def = HERO_BY_ID.get(heroId);
  const owned = def && Object.hasOwn(save.heroes, heroId) ? save.heroes[heroId] : undefined;
  const unlocked = !!owned && save.clearedStages.includes(config.unlockStage);
  const branch = isTalentBranch(owned?.talent) ? owned.talent : null;
  const reason: TalentReason | null = !owned ? 'unknown_hero' : !unlocked ? 'not_unlocked' : null;
  const selectBlocked: TalentReason | null = reason ?? (branch ? 'already_chosen' : null);
  const resetBlocked: TalentReason | null = reason ?? (!branch ? 'not_chosen' : save.coins < config.resetCoins ? 'insufficient_coins' : null);
  return {
    heroId, unlockStage: config.unlockStage, unlocked, branch, coins: save.coins, resetCoins: config.resetCoins,
    options: owned && def ? TALENT_BRANCHES.map(id => talentOption(def, id)) : [],
    selectBlocked, resetBlocked,
  };
}

export function selectTalent(save: SaveData, heroId: string, branch: TalentBranch): TalentMutation {
  const status = talentStatus(save, heroId);
  if (status.selectBlocked) return { ok: false, reason: status.selectBlocked };
  if (!isTalentBranch(branch)) return { ok: false, reason: 'invalid_branch' };
  save.heroes[heroId].talent = branch;
  return { ok: true, status: talentStatus(save, heroId) };
}

export function resetTalent(save: SaveData, heroId: string, expected: TalentBranch): TalentMutation {
  const status = talentStatus(save, heroId);
  if (status.resetBlocked) return { ok: false, reason: status.resetBlocked };
  if (status.branch !== expected) return { ok: false, reason: 'stale' };
  save.coins -= config.resetCoins;
  delete save.heroes[heroId].talent;
  return { ok: true, status: talentStatus(save, heroId) };
}
