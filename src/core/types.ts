export type Rarity = 'R' | 'SR' | 'SSR';
export type Faction = '魏' | '蜀' | '吴' | '群';

export interface HeroDef {
  id: string;
  name: string;
  faction: Faction;
  rarity: Rarity;
  role: string;
  skill: { name: string; kind: 'damage' | 'heal'; multiplier: number; target: string };
  atkFactor: number;
  hpFactor: number;
  speed: number;
  tags: string[];
}

export interface OwnedHero {
  id: string;
  level: number;
  shards: number;
  /** 升阶星数，独立于卡面稀有度；缺失按初始星处理。 */
  star?: number;
}

export interface StageDef {
  id: string;
  chapter: number;
  chapterName: string;
  name: string;
  enemyLevel: number;
  enemies: string[];
  rewards: { coins: number; ingots: number };
  firstClear: { coins: number; ingots: number };
}

export const SAVE_VERSION = 2;

export interface SaveData {
  version: number;
  ingots: number;
  coins: number;
  heroes: Record<string, OwnedHero>;
  /** 5 个槽位：0,1 前排；2,3,4 后排。值为武将 id 或 null */
  formation: (string | null)[];
  clearedStages: string[];
  gacha: { sinceSSR: number; sinceSR: number; totalPulls: number };
  createdAt: number;
}
