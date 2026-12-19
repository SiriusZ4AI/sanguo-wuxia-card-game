import { EXPEDITION, advanceExpedition, expeditionChoices, expeditionScene, startExpedition, type ExpeditionRun } from '../src/core/expedition';
import { STAGES } from '../src/core/data';
import { newSave } from '../src/core/save';

const samples = 120;
// 两套阵容轮换；各档代表该章的玩家养成，不等同于真实玩家样本。
const formations = [
  ['zhangfei','zhaoyun','zhugeliang','huangzhong','xiaoqiao'],
  ['xiahoudun','ganning','zhouyu','taishici','huatuo'],
];
for (const [chapter, level, star] of [[0,4,0],[3,20,1],[6,30,2]]) {
  let won = 0, boss = 0, eliteLosses = 0;
  const builds = new Set<string>();
  for (let seed = 0; seed < samples; seed++) {
    const save = newSave(0);
    const team = formations[seed % formations.length];
    save.formation = team;
    for (const id of team) save.heroes[id] = { id, level, star, shards: 0 };
    save.clearedStages = STAGES.filter((s) => s.chapter <= chapter).map((s) => s.id);
    let run: ExpeditionRun = startExpedition(save, seed + 800, 0)!.expedition.run!;
    while (run.phase !== 'won' && run.phase !== 'lost') {
      if (run.phase === 'route') {
        const nodes = expeditionChoices(run);
        const rest = run.vigor < 80 ? nodes.find((n) => n.kind === 'rest') : undefined;
        const chosen = rest ?? nodes[(seed + run.floor) % nodes.length];
        run = advanceExpedition(run, { type: 'node', id: chosen.id })!.run;
      } else if (run.phase === 'battle') {
        const node = run.map[run.floor - 1].find((n) => n.id === run.nodeId)!;
        run = advanceExpedition(run, { type: 'battle' })!.run;
        if (run.phase === 'lost' && node.kind === 'elite') eliteLosses++;
      } else if (run.phase === 'event') {
        const choice = expeditionScene(run)!.options.findIndex((o) => o.draft && o.silver + run.silver >= 0);
        const affordable = expeditionScene(run)!.options.findIndex((o) => o.silver + run.silver >= 0);
        run = advanceExpedition(run, { type: 'event', index: choice >= 0 ? choice : affordable })!.run;
      } else if (run.phase === 'shop') {
        run = advanceExpedition(run, { type: 'buy' })?.run ?? advanceExpedition(run, { type: 'leave' })!.run;
      } else {
        const pick = run.draft.find((id) => EXPEDITION.boosts.find((b) => b.id === id)?.kind === 'atk') ?? run.draft[(seed + run.floor) % run.draft.length];
        run = advanceExpedition(run, { type: 'boost', id: pick })!.run;
      }
    }
    if (run.floor === EXPEDITION.floors) boss++;
    if (run.phase === 'won') won++;
    builds.add(run.boosts.slice().sort().join(','));
  }
  console.log(`章节 ${chapter} / 等级 ${level} / 星 ${star}: 通关 ${won}/${samples}，到 BOSS ${boss}，精英淘汰 ${eliteLosses}，不同增益组 ${builds.size}`);
}
