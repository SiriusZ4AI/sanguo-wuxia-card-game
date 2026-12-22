import { restoreFreeRecruitDate } from './free-recruit';
import { restoreWorldChannelDate } from './world-channel';
import { restoreGuild } from './guild';
import { emptyMailbox, restoreMailbox } from './mailbox';
import { emptyIdentity, restoreIdentity } from './identity';
import { restoreAffinity, validAffinityXp } from './affinity';
import { restoreSpending } from './spending';
import { restoreArenaSeason } from './arena-season';
import { restoreFriends } from './friends';
import { isTalentBranch, TALENTS } from './talents';
import { restoreLeaderboardDate } from './ai-leaderboard';
import { restoreWeekendDungeon } from './weekend-dungeon';
import { normalizeStamina } from './stamina';
import { BASE_SKILL_LEVEL, MAX_SKILL_LEVEL } from './skills';
import { newDungeonState, restoreDungeonState } from './dungeons';
import { newActivityState, restoreActivityState } from './activity';
import { newAchievementState, restoreAchievementState } from './achievements';
import { newBossState, restoreBossState } from './boss';
import { newExpeditionState, restoreExpeditionState } from './expedition';
import { newFormationPresets, presetNamesOf, restoreFormationPresets } from './formation-presets';
import { BALANCE, DAILY } from './data';
import { BASE_STAR, MAX_STAR } from './stars';
import { newArtifactState, restoreArtifactState } from './artifact';
import { BASE_AWAKENING, MAX_AWAKENING } from './awakening';
import { newArenaState, restoreArenaState } from './arena';
import { newCodexState, restoreCodexState } from './codex';
import { SAVE_VERSION, type SaveData } from './types';
import { heroLevelCap } from './hero-level';
import { migrateHeroEquip, newEquipmentState, restoreEquipmentState, starterEquip } from './equipment';
import { restoreShopState } from './shop';
import { restoreGachaHistory } from './gacha-history';
import { restoreBattlePass } from './battle-pass-progress';
import { restoreMysteryShop } from './mystery-shop';
import { restoreSevenDay } from './seven-day';
import { restoreStageStars } from './stage-stars';

export const SAVE_KEY = 'sanguo-wuxia-save';

export function newSave(now = Date.now()): SaveData {
  const heroes: SaveData['heroes'] = {};
  for (const id of BALANCE.starting.heroIds) heroes[id] = { id, level: 1, shards: 0, star: BASE_STAR, awakening: BASE_AWAKENING, equip: starterEquip(id) };
  const formation: (string | null)[] = [null, null, null, null, null];
  // 张飞前排，赵云前排，小乔后排
  formation[0] = 'zhangfei';
  formation[1] = 'zhaoyun';
  formation[2] = 'xiaoqiao';
  return {
    version: SAVE_VERSION,
    identity: emptyIdentity(),
    mailbox: emptyMailbox(),
    guild: null,
    ingots: BALANCE.starting.ingots,
    coins: BALANCE.starting.coins,
    heroes,
    formation,
    clearedStages: [],
    stageStars: { best: {}, claimedChests: [] },
    sevenDay: { claimed: [] },
    freeRecruitDate: '',
    gacha: { sinceSSR: 0, sinceSR: 0, totalPulls: 0 },
    gachaHistory: [],
    createdAt: now,
    artifacts: newArtifactState(),
    arena: newArenaState(),
    arenaSeason: null,
    spending: restoreSpending(null),
    affinity: restoreAffinity(null),
    codex: newCodexState(),
    friends: null,
    expedition: newExpeditionState(),
    dungeons: newDungeonState(),
    activity: newActivityState(),
    battlePass: null,
    mysteryShop: null,
    weekendDungeon: null,
    leaderboardDate: '',
    worldChannelDate: '',
    achievements: newAchievementState(),
    boss: newBossState(),
    stamina: DAILY.stamina.max,
    staminaReserve: 0,
    staminaUpdatedAt: now,
    staminaBuys: { date: '', count: 0 },
    signIn: { lastDate: '', totalDays: 0 },
    daily: { date: '', pulls: 0, stages: 0, levelups: 0, claimed: [] },
    tickets: 0,
    shardChoice: 0,
    equipment: newEquipmentState(),
    artifactShards: 0,
    skillBooks: 0,
    formationPresets: newFormationPresets(formation),
    formationPresetNames: presetNamesOf({}),
  };
}

/** 旧版本存档迁移。迁移不了抛错，由 UI 提示导出后再重置，绝不悄悄清档。 */
export function migrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') throw new Error('存档格式损坏');
  const data = raw as Partial<SaveData> & { version?: number };
  if (typeof data.version !== 'number') throw new Error('存档缺少版本号');
  if (data.version > SAVE_VERSION) throw new Error(`存档版本 ${data.version} 高于游戏版本 ${SAVE_VERSION}，请先更新游戏`);
  // v1->v2 体力/签到/每日；v5->v6 装备件化（旧强化等级映射品质，见 equipment.migrateHeroEquip）+ 商城扩充字段
  const base = newSave(data.createdAt ?? Date.now());
  const restored = {
    ...base,
    ...data,
    version: SAVE_VERSION,
    heroes: (() => {
      const cap = heroLevelCap({ clearedStages: data.clearedStages ?? [], heroes: data.heroes ?? base.heroes });
      const heroes = Object.fromEntries(Object.entries(data.heroes ?? base.heroes).map(([id, hero]) => {
        if (!Number.isSafeInteger(hero.level) || hero.level < 1 || hero.level > cap) throw new Error(`武将 ${id} 等级无效或未解锁`);
        const star = data.version === 1 ? BASE_STAR : (hero.star ?? BASE_STAR);
        if (!Number.isInteger(star) || star < BASE_STAR || star > MAX_STAR) throw new Error(`武将 ${id} 星级无效`);
        const awakening = (data.version ?? 0) >= 3 ? (hero.awakening ?? BASE_AWAKENING) : BASE_AWAKENING;
        if (!Number.isInteger(awakening) || awakening < BASE_AWAKENING || awakening > MAX_AWAKENING) throw new Error(`武将 ${id} 突破阶数无效`);
        const { talent, affinityXp, ...owned } = hero;
        if (data.version! >= 27 && affinityXp !== undefined && !validAffinityXp(affinityXp)) throw new Error(`武将 ${id} 好感无效`);
        const validTalent = data.version! >= 23 && data.clearedStages?.includes(TALENTS.unlockStage) && isTalentBranch(talent);
        return [id, { ...owned, star, awakening, equip: migrateHeroEquip({ ...hero, id }, data.version! >= 6, data.version! >= 28),
          ...(validTalent ? { talent } : {}), ...(data.version! >= 27 && affinityXp ? { affinityXp } : {}) }];
      }));
      return heroes;
    })(),
    artifacts: (data.version ?? 0) >= 3 && data.artifacts
      ? restoreArtifactState(data.artifacts, data.heroes ?? base.heroes)
      : newArtifactState(),
    arena: (data.version ?? 0) >= 4 && data.arena
      ? restoreArenaState(data.arena)
      : data.arena
        ? { date: (data.arena as { date?: string }).date ?? '', challenges: (data.arena as { usedToday?: number }).usedToday ?? 0,
            points: data.arena.points, wins: 0, losses: 0 }
        : newArenaState(),
    guild: data.version >= 31 ? restoreGuild(data.guild) : null,
    mailbox: data.version >= 30 ? restoreMailbox(data.mailbox) : emptyMailbox(),
    arenaSeason: data.version >= 25 ? restoreArenaSeason(data.arenaSeason) : null,
    spending: restoreSpending(data.version >= 26 ? data.spending : null),
    affinity: restoreAffinity(data.version >= 27 ? data.affinity : null),
    codex: (data.version ?? 0) >= 4 && data.codex ? restoreCodexState(data.codex) : newCodexState(),
    friends: data.version >= 24 ? restoreFriends(data.friends) : null,
    expedition: (data.version ?? 0) >= 5 && data.expedition !== undefined ? restoreExpeditionState(data.expedition) : newExpeditionState(),
    boss: data.version >= 8 ? restoreBossState(data.boss!) : newBossState(),
    achievements: data.version >= 9 ? restoreAchievementState(data.achievements!) : newAchievementState(),
    activity: data.version >= 9 ? restoreActivityState(data.activity!) : newActivityState(),
    battlePass: data.version >= 17 ? restoreBattlePass(data.battlePass) : null,
    mysteryShop: data.version >= 18 ? restoreMysteryShop(data.mysteryShop) : null,
    weekendDungeon: data.version >= 20 ? restoreWeekendDungeon(data.weekendDungeon) : null,
    worldChannelDate: data.version >= 32 ? restoreWorldChannelDate(data.worldChannelDate) : '',
    leaderboardDate: data.version >= 21 ? restoreLeaderboardDate(data.leaderboardDate) : '',
    dungeons: data.version >= 10 ? restoreDungeonState(data.dungeons!) : newDungeonState(),
    formation: Array.isArray(data.formation) && data.formation.length === 5 ? data.formation : base.formation,
    clearedStages: data.clearedStages ?? [],
    stageStars: restoreStageStars(data.version >= 14 ? data.stageStars : undefined, data.clearedStages ?? []),
    freeRecruitDate: restoreFreeRecruitDate(data.freeRecruitDate),
    gacha: { ...base.gacha, ...(data.gacha ?? {}) },
    sevenDay: data.version >= 16 ? restoreSevenDay(data.sevenDay) : { claimed: [] },
    gachaHistory: data.version >= 15 ? restoreGachaHistory(data.gachaHistory) : [],
    ...normalizeStamina(data.stamina ?? base.stamina, data.version >= 19 ? data.staminaReserve : undefined),
    staminaUpdatedAt: data.staminaUpdatedAt ?? base.staminaUpdatedAt,
    staminaBuys: data.staminaBuys ?? base.staminaBuys,
    signIn: data.signIn ?? base.signIn,
    daily: data.daily ?? base.daily,
    // v5 -> v6：招募券/自选碎片/装备背包补默认值；商城状态补齐（累计充值保留）
    tickets: typeof data.tickets === 'number' && data.tickets >= 0 ? Math.floor(data.tickets) : 0,
    shardChoice: typeof data.shardChoice === 'number' && data.shardChoice >= 0 ? Math.floor(data.shardChoice) : 0,
    equipment: restoreEquipmentState(data.equipment, data.version >= 28),
    // v6 -> v7：神兵改锻造获取；旧档按已拥有 SSR 数补偿神兵碎片（宁可多给，可立刻锻造主力专属）
    artifactShards: typeof data.artifactShards === 'number' && data.artifactShards >= 0
      ? Math.floor(data.artifactShards)
      : Object.keys(data.heroes ?? {}).length * 10,
    skillBooks: (() => {
      const books = data.skillBooks ?? 0;
      if (!Number.isSafeInteger(books) || books < 0) throw new Error('技能书存档无效');
      return books;
    })(),
    formationPresets: restoreFormationPresets(data.formationPresets,
      Array.isArray(data.formation) && data.formation.length === 5 ? data.formation : base.formation),
    formationPresetNames: presetNamesOf(data),
    shop: restoreShopState(data.shop),
  } as SaveData;
  // v22: optional pieces migrate empty; preserve pending IDs across export and recover the monotonic ID if absent.
  for (const piece of [...restored.equipment.bag, ...Object.values(restored.heroes).flatMap(h => Object.values(h.equip ?? {}))]) {
    const id = piece.refinement?.pending?.id;
    if (id && id >= (restored.equipment.nextRefineId ?? 1)) restored.equipment.nextRefineId = id + 1;
  }
  restored.identity = restoreIdentity(restored, data.identity, data.version < 29);
  return restored;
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
