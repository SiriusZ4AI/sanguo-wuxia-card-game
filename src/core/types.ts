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
  /** 穿戴中的装备：槽位 -> 装备件（品质/套装/强化等级），见 core/equipment.ts */
  equip?: Record<string, import('./equipment').EquipPiece>;
  star?: number;
  awakening?: number;
  skillLevel?: number;
  /** Affinity belongs to the hero's identity, not the advancement bundle. */
  affinityXp?: number;
  /** Late-game build choice. Tied to hero identity, not transferable investment. */
  talent?: import('./talents').TalentBranch;
}

export interface StageDef {
  id: string;
  chapter: number;
  chapterName: string;
  name: string;
  enemyLevel: number;
  /** Optional stat curve override, separate from the displayed integer level. */
  enemyGrowthLevel?: number;
  enemies: string[];
  rewards: { coins: number; ingots: number };
  firstClear: { coins: number; ingots: number };
}

export const SAVE_VERSION = 32;

export interface SaveData {
  version: number;
  guild: import('./guild').GuildProgress | null;
  mailbox: import('./mailbox').Mailbox;
  identity: import('./identity').IdentitySelection;
  ingots: number;
  coins: number;
  heroes: Record<string, OwnedHero>;
  /** 5 个槽位：0,1 前排；2,3,4 后排。值为武将 id 或 null */
  formation: (string | null)[];
  clearedStages: string[];
  stageStars: import('./stage-stars').StageStarProgress;
  sevenDay: import('./seven-day').SevenDayProgress;
  freeRecruitDate?: string;
  gacha: { sinceSSR: number; sinceSR: number; totalPulls: number };
  /** 最近的招募记录，存档按抽取顺序保存，读接口逆序。 */
  gachaHistory: import('./gacha-history').GachaHistoryEntry[];
  createdAt: number;
  stamina: number;
  staminaReserve: number;
  staminaUpdatedAt: number;
  staminaBuys: { date: string; count: number };
  signIn: { lastDate: string; totalDays: number };
  daily: { date: string; pulls: number; stages: number; levelups: number; claimed: string[] };
  artifacts: import('./artifact').ArtifactState;
  shop?: import('./shop').ShopState;
  mysteryShop: import('./mystery-shop').MysteryShopProgress | null;
  weekendDungeon: import('./weekend-dungeon').WeekendDungeonProgress | null;
  idle?: { lastClaimAt: number; shardBank: number };
  towerCleared?: number;
  leaderboardDate: string;
  worldChannelDate: string;
  eliteCleared?: string[];
  arena: import('./arena').ArenaState;
  arenaSeason: import('./arena-season').ArenaSeasonProgress | null;
  spending: import('./spending').SpendingProgress;
  affinity: import('./affinity').AffinityProgress;
  codex: import('./codex').CodexState;
  friends: import('./friends').FriendsState | null;
  expedition: import('./expedition').ExpeditionState;
  boss: import('./boss').BossState;
  achievements: import('./achievements').AchievementState;
  activity: import('./activity').DailyActivityState;
  battlePass: import('./battle-pass-progress').BattlePassProgress | null;
  dungeons: import('./dungeons').DungeonProgress;
  event?: import('./arena-event').EventState;
  /** 招募券：单抽优先消耗，攒够 10 张可十连 */
  tickets: number;
  /** 自选武将碎片：在武将详情里兑换成该武将碎片（升星/突破通用） */
  shardChoice: number;
  equipment: import('./equipment').EquipmentState;
  /** 神兵碎片：锻造/升星神兵的通用碎片（推图/精英/历练/商城产出） */
  artifactShards: number;
  skillBooks: number;
  /** 多套阵容预设（3 套 × 5 槽） */
  formationPresets: (string | null)[][];
  /** 阵容预设名（可重命名/用途标签），缺省用阵容一/二/三 */
  formationPresetNames?: string[];
}
