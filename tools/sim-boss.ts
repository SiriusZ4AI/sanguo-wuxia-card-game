import { bossView, challengeBoss } from '../src/core/boss';
import { EQUIPMENT, STAGES } from '../src/core/data';
import { newShopState } from '../src/core/shop';
import { newSave } from '../src/core/save';

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const samples = 98; // 14 complete Monday–Sunday rotations
const tiers = [
  { name: '入门', chapter: 0, level: 4, stars: 0, gear: 0, vipSpend: 0, awakening: 0, team: ['zhangfei','zhaoyun','xiaoqiao'] },
  { name: '不充档养成', chapter: 3, level: 20, stars: 1, gear: 2, vipSpend: 0, awakening: 1, team: ['zhangfei','zhaoyun','zhugeliang','huangzhong','xiaoqiao'] },
  { name: '买满档养成', chapter: 6, level: 30, stars: 3, gear: 5, vipSpend: 328, awakening: 4, team: ['guanyu','zhaoyun','zhugeliang','huangzhong','liubei'] },
];
for (const tier of tiers) {
  const ranks: number[] = [], scores: number[] = [];
  const byBoss: Record<string, number[]> = {};
  let firstKills = 0, kills = 0, top = 0;
  for (let i = 0; i < samples; i++) {
    const start = new Date(2026, 11, 21 + i, 9).getTime();
    const save = newSave(start);
    save.shop = { ...newShopState(), totalSpent: tier.vipSpend };
    const team = tier.team;
    save.formation = [team[0],team[1],team[2],team[3] ?? null,team[4] ?? null];
    for (const id of team) save.heroes[id] = { id, level: tier.level, star: tier.stars, shards: 0, awakening: tier.awakening,
      ...(tier.gear ? { equip: Object.fromEntries(EQUIPMENT.slots.map((slot) => [slot.id, {level:tier.gear, quality: tier.chapter >= 6 ? 'purple' : 'blue', setId: 'qingfeng', nameIdx:0}])) } : {}) };
    save.clearedStages = STAGES.filter((s) => s.chapter <= tier.chapter).map((s) => s.id);
    const a = challengeBoss(save, start)!;
    const b = challengeBoss(a.save, new Date(2026, 11, 21 + i, 15).getTime())!;
    let c = challengeBoss(b.save, new Date(2026, 11, 21 + i, 21).getTime())!;
    if (c.view.attemptsLeft) c = challengeBoss(c.save, new Date(2026, 11, 21 + i, 22).getTime())!;
    const final = bossView(c.save, new Date(2026, 11, 22 + i, 0).getTime()).pending[0];
    firstKills += Number(a.view.worldHp === 0);
    kills += Number(final.killed);
    ranks.push(final.rank);
    scores.push(final.damage);
    top += Number(final.rank <= 3);
    (byBoss[c.view.boss.id] ??= []).push(final.damage);
  }
  console.log(tier.name, '排名中位', median(ranks), '前3', top + '/' + samples, '首击杀', firstKills, '总击杀', kills + '/' + samples,
    '伤害中位', median(scores), Object.fromEntries(Object.entries(byBoss).map(([k, v]) => [k, median(v)])));
}
