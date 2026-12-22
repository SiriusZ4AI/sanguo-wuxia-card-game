import { ARTIFACT } from '../src/core/artifact';
import { awakeningRank } from '../src/core/awakening';
import { recyclableHeroShards } from '../src/core/exchange';
import { heroLevelCap } from '../src/core/hero-level';
import { skillLevelOf } from '../src/core/skills';
import { BASE_STAR, starOf } from '../src/core/stars';
import type { SaveData } from '../src/core/types';
import STAR from '../config/star.json';
import AWAKENING from '../config/awakening.json';

export const materialKeys = ['coins','ingots','tickets','shardChoice','heroShards','artifactShards','artifactMaterials','skillBooks'] as const;
export type Stocks = Record<typeof materialKeys[number], number>;
const zeros = (): Stocks => Object.fromEntries(materialKeys.map(k => [k, 0])) as Stocks;
export function materialStocks(save: SaveData): Stocks {
  return { coins: save.coins, ingots: save.ingots, tickets: save.tickets, shardChoice: save.shardChoice,
    heroShards: Object.values(save.heroes).reduce((n,h) => n + h.shards, 0),
    artifactShards: save.artifactShards, artifactMaterials: save.expedition.materials, skillBooks: save.skillBooks };
}
type Flow = { incoming: Stocks; outgoing: Stocks };
const emptyFlow = (): Flow => ({ incoming: zeros(), outgoing: zeros() });
const add = (a: Stocks, b: Stocks) => { for (const k of materialKeys) a[k] += b[k]; };
export const milestoneKeys = ['forge','star1','star3','star5','grade1','grade3','level5','skill10','formed'] as const;
type Milestone = typeof milestoneKeys[number];
type Focus = { heroId: string; artifactId: string } | null;
const summary = (arr: number[]) => {
  const s = [...arr].sort((a,b) => a-b);
  return { mean: arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : null,
    p10: s[Math.floor(s.length*.1)] ?? null, median: s[Math.floor(s.length*.5)] ?? null,
    p90: s[Math.floor(s.length*.9)] ?? null, max: s.at(-1) ?? null };
};

/** Audit ONLY: observation never calls RNG or mutates a save. Each mark follows an actual
 * committed transaction (or a same-direction batch), not a hypothetical reward table.
 * Unsupported flags are rejected by sim.ts. A missing boundary fails the end-of-day check
 * unless flows cancel exactly; tests additionally verify named debits and credits. */
export class MaterialEconomyAudit {
  private last = zeros();
  private day = 0;
  private initial = zeros();
  private final = zeros();
  private flows: Record<string, Flow> = {};
  private byDay: Record<number, Flow> = {};
  private playerMilestones: Partial<Record<Milestone,number>> = {};
  private milestones = Object.fromEntries(milestoneKeys.map(k=>[k, [] as number[]])) as Record<Milestone, number[]>;
  private checkpoints: Record<number, Record<string, number[]>> = {};
  private focusSeen = 0;
  private players = 0;

  start(save: SaveData) {
    this.last = materialStocks(save);
    add(this.initial, this.last);
    this.playerMilestones = {};
    this.players++;
  }
  startDay(day: number) { this.day = day; }
  mark(save: SaveData, source: string) {
    const after = materialStocks(save);
    const flow = this.flows[source] ??= emptyFlow();
    const daily = this.byDay[this.day] ??= emptyFlow();
    for (const k of materialKeys) {
      const delta = after[k] - this.last[k];
      if (!Number.isSafeInteger(after[k]) || after[k]<0) throw new Error(`invalid audit stock: ${source} ${k}`);
      const box = delta >= 0 ? 'incoming' : 'outgoing';
      flow[box][k] += Math.abs(delta);
      daily[box][k] += Math.abs(delta);
    }
    this.last = after;
  }
  endDay(save: SaveData, focus: Focus, team: string[], nextCoinCost: number | null) {
    const stock = materialStocks(save);
    for (const k of materialKeys) if (stock[k] !== this.last[k]) throw new Error(`untracked ${k} on day ${this.day}: ${stock[k]-this.last[k]}`);
    if (focus) {
      const id = focus.artifactId, owned = !!save.artifacts.owned[id], stars = save.artifacts.stars[id] ?? 0,
        grades = save.artifacts.grades[id] ?? 0, level = save.artifacts.levels[id] ?? 0;
      const conditions: Record<Milestone,boolean> = { forge: owned, star1: stars>=1, star3: stars>=3,
        star5: stars>=ARTIFACT.maxStar, grade1: grades>=1, grade3: grades>=ARTIFACT.grades.length-1, level5: level>=ARTIFACT.maxLevel,
        skill10: skillLevelOf(save.heroes[focus.heroId])>=10, formed: stars>=3 && grades>=1 };
      for (const k of milestoneKeys) if (conditions[k] && this.playerMilestones[k]===undefined) {
        this.playerMilestones[k] = this.day;
        this.milestones[k].push(this.day);
      }
    }
    if ([7,14,21,28].includes(this.day)) {
      const c = this.checkpoints[this.day] ??= {};
      const record = (k: string, n: number) => (c[k] ??= []).push(n);
      for (const k of materialKeys) record(k,stock[k]);
      record('staminaReserve',save.staminaReserve);
      record('recyclableHeroShards',Object.keys(save.heroes).reduce((n,id)=>n+recyclableHeroShards(save,id),0));
      record('potentialExcessHeroShards',Object.values(save.heroes).reduce((n,h)=>n+Math.max(0,h.shards-
        STAR.shardCosts.slice(starOf(h)-BASE_STAR).reduce((s,k)=>s+k,0)-
        AWAKENING.ranks.slice(awakeningRank(h)-AWAKENING.baseRank).reduce((s,k)=>s+k.shards,0)),0));
      record('focusInTeam',Number(!!focus&&team.includes(focus.heroId)));
      record('focusStar',focus ? save.artifacts.stars[focus.artifactId]??0 : 0);
      record('focusGrade',focus ? save.artifacts.grades[focus.artifactId]??0 : 0);
      record('coinBlocked',Number(nextCoinCost!==null && stock.coins<nextCoinCost));
      record('coinNoTarget',Number(nextCoinCost===null));
      record('levelCap',heroLevelCap(save));
    }
  }
  finish(save: SaveData, focus: Focus) {
    if (focus) this.focusSeen++;
    add(this.final, materialStocks(save));
  }
  report(days: number) {
    const incoming=zeros(), outgoing=zeros();
    for (const f of Object.values(this.flows)) { add(incoming,f.incoming); add(outgoing,f.outgoing); }
    for (const k of materialKeys) if (this.initial[k]+incoming[k]-outgoing[k]!==this.final[k]) throw new Error(`ledger mismatch ${k}`);
    const dayAverage = (begin: number, end: number) => {
      const flow=emptyFlow();
      for (let d=begin;d<=end;d++) { const v=this.byDay[d]; if (v) {add(flow.incoming,v.incoming);add(flow.outgoing,v.outgoing);} }
      return { days: end-begin+1, ...flow };
    };
    return { players:this.players, days, initial:this.initial, final:this.final, incoming,outgoing,
      sources:this.flows, weeks:Array.from({length:Math.ceil(days/7)},(_,i)=>dayAverage(i*7+1,Math.min((i+1)*7,days))),
      daysLedger:this.byDay, focusSeen:this.focusSeen,
      milestones:Object.fromEntries(milestoneKeys.map(k=>{
        const t=this.milestones[k], s=[...t].sort((a,b)=>a-b);
        return [k,{ count:t.length, by7:t.filter(d=>d<=7).length, by14:t.filter(d=>d<=14).length,
          allMedian:s[Math.floor(this.players/2)]??null, reachedMedian:summary(t).median }];
      })),
      checkpoints:Object.fromEntries(Object.entries(this.checkpoints).map(([d,v])=>[d,Object.fromEntries(Object.entries(v).map(([k,a])=>[k,summary(a)]))])) };
  }
}
