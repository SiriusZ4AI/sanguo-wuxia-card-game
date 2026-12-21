// TZ=Asia/Tokyo node --import tsx tools/recruit-formation-audit.ts
import { playerFormation, runBattle, stageEnemyFormation } from '../src/core/battle';
import { collectionBonus } from '../src/core/collection';
import { STAGES, heroDef } from '../src/core/data';
import { recruit } from '../src/core/gacha';
import { powerOf } from '../src/core/progression';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';
import type { SaveData } from '../src/core/types';

const now = new Date(2026, 11, 21, 15).getTime();
const seeds = Array.from({ length: 200 }, (_, i) => 10_000 + i);
const firstChapter = STAGES.filter((s) => s.chapter === 1);
const heal = (id: string) => heroDef(id).skill.kind === 'heal';
const frontline = (id: string) => ['坦克', '猛将'].includes(heroDef(id).role);

function proposed(s: SaveData, keepHealer: boolean) {
  const bonus = collectionBonus(s);
  const score = (id: string) => powerOf(s.heroes[id]!, s.artifacts, bonus);
  const ranked = Object.keys(s.heroes).sort((a, b) => score(b) - score(a));
  const five = ranked.slice(0, 5);
  if (keepHealer && !five.some(heal)) {
    const existingHealer = ranked.find((id) => s.formation.includes(id) && heal(id));
    if (existingHealer) five[five.length - 1] = existingHealer;
  }
  const formation: SaveData['formation'] = [...five.filter(frontline), ...five.filter((id) => !frontline(id))];
  while (formation.length < 5) formation.push(null);
  return formation;
}
function collect(s: SaveData, seed: number, keepHealer: boolean, lv: number) {
  const formation = proposed(s, keepHealer);
  const heroes = Object.fromEntries(Object.entries(s.heroes).map(([id, h]) => [id, { ...h, level: formation.includes(id) ? lv : h.level }]));
  const results = firstChapter.map((stage, i) => runBattle(
    playerFormation({ ...s, heroes, formation }), stageEnemyFormation(stage), mulberry32(seed + i * 101)).win);
  const fail = results.indexOf(false);
  return {
    formation, hasHealer: formation.some((id) => id !== null && heal(id)),
    firstLoss: fail < 0 ? '直通第一章' : firstChapter[fail]!.id,
    // Fixed direct probe, including samples whose sequential path never reached 1-8.
    probe18: results.at(-1) === true,
  };
}
for (const lv of [1, 5]) {
  const count = () => ({ heals: 0, firstLoss: {} as Record<string, number>, probe18: 0 });
  const base = count(), alternative = count();
  let improved = 0, worsened = 0, affected = 0, pairedChapterImprove = 0, pairedChapterWorsen = 0;
  for (const seed of seeds) {
    const s = newSave(now);
    if (!recruit(s, 10, mulberry32(seed), now).ok) throw new Error('First pull was unaffordable');
    const a = collect(s, seed, false, lv), b = collect(s, seed, true, lv);
    affected += Number(!a.formation.every((id, i) => id === b.formation[i]));
    improved += Number(!a.probe18 && b.probe18);
    worsened += Number(a.probe18 && !b.probe18);
    pairedChapterImprove += Number(a.firstLoss !== '直通第一章' && b.firstLoss === '直通第一章');
    pairedChapterWorsen += Number(a.firstLoss === '直通第一章' && b.firstLoss !== '直通第一章');
    for (const [out, result] of [[base, a], [alternative, b]] as const) {
      out.heals += Number(result.hasHealer);
      out.probe18 += Number(result.probe18);
      out.firstLoss[result.firstLoss] = (out.firstLoss[result.firstLoss] ?? 0) + 1;
    }
  }
  console.log(JSON.stringify({ lv, base, alternative, affected, improved, worsened, pairedChapterImprove, pairedChapterWorsen }));
}
