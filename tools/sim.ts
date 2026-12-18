/**
* 数值模拟：不充值 vs 每天买满限购礼包，各 200 名玩家（种子固定）。
* 对照 docs/balance.md 的节奏目标。改 config 后重跑。
*/
import { BALANCE, GACHA, STAGES, heroDef} from '../src/core/data';
import { pull} from '../src/core/gacha';
import { enemyFormation, makeCombatant, runBattle} from '../src/core/battle';
import { levelUpCost, powerOf} from '../src/core/progression';
import { mulberry32, type Rng} from '../src/core/rng';
import { newSave} from '../src/core/save';
import type { SaveData} from '../src/core/types';

const PLAYERS = 200;
const DAYS = 14;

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

function simulate(dailyIngots: number, seedBase: number) {
const chapterClearDay: number[][] = [[], [], []];
const day7Power: number[] = [];
const day7SSR: number[] = [];
for (let p = 0; p < PLAYERS; p++) {
const rng = mulberry32(seedBase + p);
const save = newSave(0);
let nextStage = 0;
const clearedAt = [-1, -1, -1];
for (let day = 1; day <= DAYS; day++) {
save.ingots += dailyIngots;
spend(save, rng);
// 推图：一直打下一关，打不过就刷已通关最高关攒资源
let runs = BALANCE.simAssumptions.dailyStageRuns;
while (runs > 0 && nextStage < STAGES.length) {
runs--;
if (tryStage(save, nextStage, rng)) {
const ch = STAGES[nextStage].chapter;
nextStage++;
if (nextStage % 8 === 0 && clearedAt[ch - 1] < 0) clearedAt[ch - 1] = day;
spend(save, rng);
} else break;
}
while (runs > 0 && nextStage > 0) { runs--; tryStage(save, nextStage - 1, rng);}
spend(save, rng);
if (day === 7) {
day7Power.push(teamPower(save));
day7SSR.push(Object.keys(save.heroes).filter((id) => heroDef(id).rarity === 'SSR').length);
}
if (nextStage >= STAGES.length) break;
}
clearedAt.forEach((d, i) => chapterClearDay[i].push(d));
}
const median = (arr: number[]) => {
const done = arr.filter((d) => d > 0).sort((a, b) => a - b);
return done.length? done[Math.floor(done.length / 2)]: -1;
};
const doneRate = (arr: number[]) => Math.round((arr.filter((d) => d > 0).length / arr.length) * 100);
return {
ch: chapterClearDay.map((arr) => ({ medianDay: median(arr), rate: doneRate(arr)})),
day7Power: median(day7Power),
day7SSR: median(day7SSR),
};
}

for (const [label, daily] of [['不充值', BALANCE.simAssumptions.f2pDailyIngots],
['每天买满限购', BALANCE.simAssumptions.whaleDailyIngots]] as const) {
const r = simulate(daily, label === '不充值'? 10000: 20000);
console.log(`\n[${label}] 每天 +${daily} 元宝，模拟 ${PLAYERS} 人 × ${DAYS} 天`);
r.ch.forEach((c, i) => console.log(` 第 ${i + 1} 章：中位第 ${c.medianDay < 0? '>' + DAYS: c.medianDay} 天推完（${DAYS} 天内完成率 ${c.rate}%）`));
console.log(` 第 7 天：阵容战力中位 ${r.day7Power}，SSR 数量中位 ${r.day7SSR}`);
}
console.log('\n目标：不充值第 1 章中位 ≤1 天；买满玩家第 3 章中位 5–9 天。');
