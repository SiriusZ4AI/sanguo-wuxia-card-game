import IDLE from '../config/idle.json';
/** 固定种子：不充值 vs 按商城配置买满（假钱）。 */
import { BALANCE, GACHA, STAGES, heroDef} from '../src/core/data';
import { pull} from '../src/core/gacha';
import { enemyFormation, makeCombatant, runBattle} from '../src/core/battle';
import { levelUpCost, powerOf} from '../src/core/progression';
import { mulberry32, type Rng} from '../src/core/rng';
import { newSave} from '../src/core/save';
import type { SaveData} from '../src/core/types';

import SHOP from '../config/shop.json';

const { players: PLAYERS, days: DAYS, seedBase: SEED_BASE } = BALANCE.simAssumptions;

function bestFormation(save: SaveData): (string | null)[] {
const sorted = Object.values(save.heroes).sort((a, b) => powerOf(b) - powerOf(a)).slice(0, 5);
const frontRoles = new Set(['坦克', '猛将']);
const ordered = [...sorted.filter((h) => frontRoles.has(heroDef(h.id).role)),
...sorted.filter((h) =>!frontRoles.has(heroDef(h.id).role))];
return [ordered[0]?.id?? null, ordered[1]?.id?? null, ordered[2]?.id?? null, ordered[3]?.id?? null, ordered[4]?.id?? null];
}

function teamPower(save: SaveData): number {
return bestFormation(save).reduce((s, id) => s + (id? powerOf(save.heroes[id]): 0), 0);
}

function tryStage(save: SaveData, stageIdx: number, rng: Rng): boolean {
const stage = STAGES[stageIdx];
const formation = bestFormation(save);
const player = formation.map((id, slot) => id? makeCombatant(id, save.heroes[id].level, 'player', slot): null)
.filter((c): c is NonNullable<typeof c> =>!!c);
const result = runBattle(player, enemyFormation(stage.enemies, stage.enemyLevel), rng);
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
if (!weakest || save.coins < levelUpCost(weakest.level)) break;
save.coins -= levelUpCost(weakest.level);
weakest.level++;
}
}

type Save = ReturnType<typeof newSave>;
type Reward = { ingots: number; coins: number };
type Offer = { id: string; rewards: Reward; dailyRewards?: Reward; milestones?: { chapter: number; rewards: Reward }[]; limit: { period: string; count: number } };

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
    if (available) grant(save, offer.rewards, count);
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
  const day7Power: number[] = [];
  const day7SSR: number[] = [];
  for (let p = 0; p < PLAYERS; p++) {
    const rng = mulberry32(SEED_BASE + p);
    const save = newSave(0);
    let nextStage = 0;
    for (let day = 1; day <= DAYS; day++) {
      if (buyMax) buyDailyMax(save, day);
      else save.ingots += BALANCE.simAssumptions.f2pDailyIngots;
      spend(save, rng);
      let runs = BALANCE.simAssumptions.dailyStageRuns;
      while (runs > 0 && nextStage < STAGES.length) {
        runs--;
        if (!tryStage(save, nextStage, rng)) break;
        const chapter = STAGES[nextStage++].chapter;
        if (STAGES[nextStage]?.chapter !== chapter) {
          stats.get(chapter)!.push(day);
          if (buyMax) fundChapter(save, chapter);
        }
        spend(save, rng);
      }
      while (runs > 0 && nextStage > 0) {
        runs--;
        tryStage(save, nextStage - 1, rng);
      }
      spend(save, rng);
      if (day === 7) {
        day7Power.push(teamPower(save));
        day7SSR.push(Object.keys(save.heroes).filter((id) => heroDef(id).rarity === 'SSR').length);
      }
    }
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
    day7N: day7Power.length,
  };
}

for (const buyMax of [false, true]) {
  const r = simulate(buyMax);
  console.log(`\n[${buyMax ? '每天买满限购（模拟）' : '不充值'}] ${PLAYERS} 人 × ${DAYS} 天`);
  r.chapters.forEach((c) => console.log(` 第 ${c.chapter} 章：中位第 ${c.medianDay ?? ('>' + DAYS)} 天推完（${DAYS} 天内完成率 ${c.rate}%）`));
  console.log(` 第 7 天（全体 ${r.day7N} 人）：战力中位 ${r.day7Power}，SSR 中位 ${r.day7SSR}`);
}
console.log('\n节奏目标：不充值第 1 章中位 ≤1 天；买满玩家第 3 章中位 5–9 天。');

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
