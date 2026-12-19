import { BOSS } from '../src/core/boss';
import { getHighestClearedChapter } from '../src/core/achievements';
import { DUNGEONS } from '../src/core/dungeons';
import { achievementProgress, claimAchievement, recordAchievementBattle } from '../src/core/achievements';
import { ACTIVITY } from '../src/core/activity';
import { shopState } from '../src/core/shop';
import IDLE from '../config/idle.json';
/** 固定种子：不充值 vs 按商城配置买满（假钱）。 */
import { BALANCE, DAILY, EQUIPMENT, GACHA, STAGES, heroDef} from '../src/core/data';
import { pull} from '../src/core/gacha';
import { enemyFormation, playerFormation, runBattle} from '../src/core/battle';
import { enhanceCost, levelUpCost, powerOf} from '../src/core/progression';
import { mulberry32, type Rng} from '../src/core/rng';
import { newSave} from '../src/core/save';
import type { SaveData} from '../src/core/types';

import SHOP from '../config/shop.json';

declare const process: { argv: string[] };
const WITH_DAILIES = process.argv.includes('--with-dailies') || process.argv.includes('--with-dungeons');
const WITH_DUNGEONS = process.argv.includes('--with-dungeons');
const DUNGEON_CEILING = process.argv.includes('--dungeon-ceiling');
const PAIRED_ECONOMY = WITH_DAILIES || process.argv.includes('--paired-economy');
const { players: PLAYERS, days: DAYS, enhancementMinLevel: ENHANCE_AT, enhancementTarget: ENHANCE_TARGET, seedBase: SEED_BASE } = BALANCE.simAssumptions;

// 估值仅取决于等级和模型配置的装备强化。
const powerCache = new Map<string, number>();
function simPower(hero: SaveData['heroes'][string]): number {
  const key = `${hero.id}:${hero.level}:${EQUIPMENT.slots.map((slot) => hero.equip?.[slot.id] ?? 0).join(',')}`;
  const cached = powerCache.get(key);
  if (cached !== undefined) return cached;
  const value = powerOf(hero);
  powerCache.set(key, value);
  return value;
}

const frontRoles = new Set(['坦克', '猛将']);
function bestFormation(save: SaveData): (string | null)[] {
  const ranked = Object.values(save.heroes).map((hero) => ({ hero, power: simPower(hero), role: heroDef(hero.id).role }))
    .sort((a, b) => b.power - a.power);
  const front = ranked.filter((r) => frontRoles.has(r.role)).slice(0, 2);
  const healer = ranked.find((r) => r.role === '医师');
  const chosen = new Set(front.map((r) => r.hero.id));
  if (healer) chosen.add(healer.hero.id);
  for (const r of ranked) {
    if (chosen.size >= 5) break;
    if (healer && r.role === '医师') continue;
    chosen.add(r.hero.id);
  }
  for (const r of ranked) {
    if (chosen.size >= 5) break;
    chosen.add(r.hero.id);
  }
  return Array.from({ length: 5 }, (_, i) => [...chosen][i] ?? null);
}

function teamPower(save: SaveData): number {
return bestFormation(save).reduce((s, id) => s + (id? simPower(save.heroes[id]): 0), 0);
}

function tryStage(save: SaveData, stageIdx: number, rng: Rng): boolean {
const stage = STAGES[stageIdx];
const formation = bestFormation(save);
const player = playerFormation({ formation, heroes: save.heroes, artifacts: save.artifacts });
const result = runBattle(player, enemyFormation(stage.enemies, stage.enemyLevel), rng);
if (WITH_DAILIES) save.achievements = recordAchievementBattle(save, result).achievements;
if (result.win) {
const first =!save.clearedStages.includes(stage.id);
save.coins += stage.rewards.coins + (first? stage.firstClear.coins: 0);
save.ingots += stage.rewards.ingots + (first? stage.firstClear.ingots: 0);
if (first) save.clearedStages.push(stage.id);
}
return result.win;
}

function spend(save: SaveData, rng: Rng) {
// 元宝全抽十连（不够十连就单抽），铜钱平均升主力 5 人
while (save.ingots >= GACHA.tenCost) { save.ingots -= GACHA.tenCost; pull(save, 10, rng);}
while (save.ingots >= GACHA.singleCost) { save.ingots -= GACHA.singleCost; pull(save, 1, rng);}
for (;;) {
const team = bestFormation(save).filter((id): id is string =>!!id).map((id) => save.heroes[id]);
const weakest = team.filter((h) => h.level < BALANCE.maxLevel).sort((a, b) => a.level - b.level)[0];
const canEnhance = team.filter((h) => h.level >= ENHANCE_AT).flatMap((hero) =>
  EQUIPMENT.slots.map((slot) => ({ hero, slot: slot.id, level: hero.equip?.[slot.id] ?? 0 }))
    .filter((item) => item.level < ENHANCE_TARGET))
  .sort((a, b) => a.level - b.level)[0];
if (canEnhance && save.coins >= enhanceCost(canEnhance.level) &&
    (!weakest || enhanceCost(canEnhance.level) < levelUpCost(weakest.level))) {
  const { hero, slot, level } = canEnhance;
  hero.equip = { ...hero.equip, [slot]: level + 1 };
  save.coins -= enhanceCost(level);
  continue;
}
if (!weakest || save.coins < levelUpCost(weakest.level)) break;
save.coins -= levelUpCost(weakest.level);
weakest.level++;
}
}

type Save = ReturnType<typeof newSave>;
type Reward = { ingots: number; coins: number };
type Offer = { id: string; price: number; rewards: Reward; dailyRewards?: Reward; milestones?: { chapter: number; rewards: Reward }[]; limit: { period: string; count: number } };

function grant(save: Save, rewards: Reward, count = 1) {
  save.ingots += rewards.ingots * count;
  save.coins += rewards.coins * count;
}

function buyDailyMax(save: Save, day: number) {
  for (const offer of SHOP.offers as Offer[]) {
    const { period, count } = offer.limit;
    const available =
      period === 'day' ||
      (period === 'save' && day === 1) ||
      (period === 'week' && (day - 1) % SHOP.periods.weekDays === 0) ||
      (period === 'month' && (day - 1) % SHOP.periods.monthlyCardDays === 0);
    if (available) {
      grant(save, offer.rewards, count);
      if (WITH_DAILIES) shopState(save).totalSpent += offer.price * count;
    }
    if (offer.dailyRewards) grant(save, offer.dailyRewards, count);
  }
}

function fundChapter(save: Save, chapter: number) {
  for (const offer of SHOP.offers as Offer[]) {
    for (const milestone of offer.milestones ?? []) {
      if (milestone.chapter === chapter) grant(save, milestone.rewards, offer.limit.count);
    }
  }
}

function simulate(buyMax: boolean) {
  const chapters = [...new Set(STAGES.map((stage) => stage.chapter))];
  const stats = new Map(chapters.map((chapter) => [chapter, [] as number[]]));
  const stageDays = new Map(STAGES.filter((s) => s.chapter >= 4).map((s) => [s.id, [] as number[]]));
  let chapter4EntryCount = 0;
  const day7Power: number[] = [];
  const day7SSR: number[] = [];
  for (let p = 0; p < PLAYERS; p++) {
    const rng = mulberry32(SEED_BASE + p);
    const save = newSave(0);
    let nextStage = 0;
    for (let day = 1; day <= DAYS; day++) {
      const signIn = DAILY.signInRewards[(day - 1) % DAILY.signInRewards.length] as Partial<Reward>;
      grant(save, { coins: signIn.coins ?? 0, ingots: signIn.ingots ?? 0 });
      if (buyMax) buyDailyMax(save, day);
      else save.ingots += BALANCE.simAssumptions.f2pDailyIngots;
      if (WITH_DAILIES) for (const chest of ACTIVITY.chests) grant(save, chest.reward);
      spend(save, rng);
      let runs = BALANCE.simAssumptions.dailyStageRuns;
      while (runs > 0 && nextStage < STAGES.length) {
        runs--;
        const stageRng = PAIRED_ECONOMY ? mulberry32(SEED_BASE + p * 100000 + day * 100 + nextStage) : rng;
        if (!tryStage(save, nextStage, stageRng)) break;
        const stage = STAGES[nextStage++];
        const { chapter } = stage;
        stageDays.get(stage.id)?.push(day);
        if (STAGES[nextStage]?.chapter !== chapter) {
          stats.get(chapter)!.push(day);
          if (buyMax) fundChapter(save, chapter);
        }
        spend(save, rng);
      }
      if (WITH_DUNGEONS && (DUNGEON_CEILING || runs > 0)) {
        const chapter = getHighestClearedChapter(save.clearedStages);
        // Treat bound materials at their copper ceiling; in the ordinary case replace one spare sweep, rotating the target.
        const selected = DUNGEON_CEILING ? DUNGEONS.dungeons : [DUNGEONS.dungeons[(day - 1) % DUNGEONS.dungeons.length]];
        if (!DUNGEON_CEILING) runs--;
        for (const dungeon of selected) {
          const tier = [...dungeon.tiers].reverse().find(t => chapter >= t.unlockChapter)!;
          const r = tier.reward;
          grant(save, { ingots: 0, coins: r.coins + r.trainingCredits * DUNGEONS.trainingCreditCopperValue + r.artifactMaterials * BOSS.materialCopperValue }, DUNGEON_CEILING ? DUNGEONS.dailyAttempts : 1);
        }
      }
      if (runs > 0 && nextStage > 0) {
        // 已通关扫荡必定发放重复奖励，不能用重新模拟战斗代替。
        grant(save, STAGES[nextStage - 1].rewards, runs);
      }
      spend(save, rng);
      if (WITH_DAILIES) for (const item of achievementProgress(save)) {
        if (!item.claimable) continue;
        const claimed = claimAchievement(save, item.id)!;
        Object.assign(save, claimed.save);
      }
      if (day === 7) {
        day7Power.push(teamPower(save));
        day7SSR.push(Object.keys(save.heroes).filter((id) => heroDef(id).rarity === 'SSR').length);
      }
    }
    if (save.clearedStages.some((id) => id === '4-1')) chapter4EntryCount++;
  }
  const median = (arr: number[], size = arr.length) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(size / 2)] ?? null;
  };
  return {
    chapters: [...stats].map(([chapter, days]) => ({
      chapter, medianDay: median(days, PLAYERS), rate: Math.round(days.length / PLAYERS * 100),
    })),
    day7Power: median(day7Power),
    day7SSR: median(day7SSR),
    expansion: [...stageDays].map(([id, days]) => ({id, medianDay: median(days, PLAYERS), rate: Math.round(days.length / PLAYERS * 100)})),
    chapter4EntryRate: Math.round(chapter4EntryCount / PLAYERS * 100),
    day7N: day7Power.length,
  };
}

if (WITH_DUNGEONS) console.log(DUNGEON_CEILING ? '[材料副本压力测试] 不扣体力，最高档全胜打满。' : '[材料副本替代测试] 每天有剩余扫荡时换成一次最高档材料本，轮换四本。');
if (WITH_DAILIES) console.log('[活跃奖金压力测试] 假定每日领满宝箱，并领取可推导成就。');
for (const buyMax of [false, true]) {
  const r = simulate(buyMax);
  console.log(`\n[${buyMax ? '每天买满限购（模拟）' : '不充值'}] ${PLAYERS} 人 × ${DAYS} 天`);
  r.chapters.forEach((c) => console.log(` 第 ${c.chapter} 章：中位第 ${c.medianDay ?? ('>' + DAYS)} 天推完（${DAYS} 天内完成率 ${c.rate}%）`));
  if (buyMax) console.log(` 第 6 章逐关 ${DAYS} 天口径：${r.expansion.filter((s) => s.id.startsWith('6-')).map((s) => `${s.id}=${s.rate}%`).join(' / ')}`);
  console.log(` 第 4 章首关：${DAYS} 天内进入并打过比例 ${r.chapter4EntryRate}%`);
  console.log(` 第 7 天（全体 ${r.day7N} 人）：战力中位 ${r.day7Power}，SSR 中位 ${r.day7SSR}`);
}
console.log('\n节奏目标：不充值第 1 章中位 ≤1 天；买满玩家第 3 章中位 5–9 天、第 6 章中位 14–21 天。');

console.log(`\n[挂机] 单次上限 ${IDLE.maxOfflineHours} 小时，按各章末尾普通关扫荡计算`);
for (const tier of IDLE.tiers) {
  if (!tier.referenceStageId) continue;
  const stage = STAGES.find((s) => s.id === tier.referenceStageId);
  if (!stage) throw new Error(`挂机扫荡参照关不存在：${tier.referenceStageId}`);
  const coins = Math.floor(tier.perHour.coins * IDLE.maxOfflineHours);
  const ingots = Math.floor(tier.perHour.ingots * IDLE.maxOfflineHours);
  const shards = Math.floor(tier.perHour.shards * IDLE.maxOfflineHours);
  console.log(` 第 ${tier.minClearedChapter} 章后：铜钱 ${coins} / 元宝 ${ingots} / 碎片 ${shards}（铜钱 ${(coins / stage.rewards.coins).toFixed(2)} 次扫荡，元宝 ${(ingots / stage.rewards.ingots).toFixed(2)} 次）`);
}
