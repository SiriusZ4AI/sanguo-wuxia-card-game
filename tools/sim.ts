import { claimFreeRecruit } from '../src/core/free-recruit';
import { awaken } from '../src/core/awakening';
import { nextStarCost, starUp } from '../src/core/stars';
import { claimMail, syncMailbox } from '../src/core/mailbox';
import { buyGuild, donateGuild, guildStatus, joinGuild, visitGuild } from '../src/core/guild';
import { ascendGear, gearAscensionStatus, GEAR_ASCENSION } from '../src/core/gear-ascension';
import { ascensionTiers } from '../src/core/gear-ascension-data';
import { claimSpending, spendingStatus } from '../src/core/spending';
import { ARENA_SEASON, arenaSeasonStatus, claimArenaSeason } from '../src/core/arena-season';
import { selectTalent, TALENTS, TALENT_BRANCHES, type TalentBranch } from '../src/core/talents';
import { REFINEMENT, refinementStatus, settleRefinement, startRefinement } from '../src/core/refinement';
import { newArenaBalanceAudit } from './arena-balance-audit';
import { TOWER } from '../src/core/idle';
import { AI_BOARDS, aiLeaderboardStatus, type AiBoard } from '../src/core/ai-leaderboard';
import { challengeWeekendDungeon, weekendDungeonStatus, visitWeekendDungeon } from '../src/core/weekend-dungeon';
import { awardEliteVictory, ELITE_STAGES, eliteUnlocked } from '../src/core/elite';
import { collectionBonus } from '../src/core/collection';
import { applyReward, todayKey } from '../src/core/daily';
import { refreshStamina, spendStamina, staminaStatus } from '../src/core/stamina';
import { recycleFullStarShards, shardRecycleStatus } from '../src/core/exchange';
import { battlePassStatus, claimAllBattlePass, unlockPaidBattlePass } from '../src/core/battle-pass';
import { BATTLE_PASS, syncBattlePass } from '../src/core/battle-pass-progress';
import { ARTIFACT } from '../src/core/artifact';
import { artifactFocusGuide, artifactFocusState } from '../src/core/artifact-focus';
import { refinementReserveQuote } from '../src/core/refinement-reserve';
import { CoinOutletAudit } from './coin-outlet-audit';
import { coinCollectionStatus, buyCoinCollection } from '../src/core/coin-collection';
import { MaterialEconomyAudit } from './material-economy-audit';
import { focusArtifact, upgradeFocus } from './material-ledger';
import { getHighestClearedChapter, achievementProgress, achievementSummary, recordAchievementRecognitions, claimAchievement, recordAchievementBattle } from '../src/core/achievements';
import { DUNGEONS, dungeonTierReward, dungeonVipBenefits } from '../src/core/dungeons';
import { EXPEDITION } from '../src/core/expedition';
import { ACTIVITY } from '../src/core/activity';
import IDLE from '../config/idle.json';
/** 固定种子：不充值 vs 按商城配置买满（假钱）。 */
import { BALANCE, DAILY, EQUIPMENT, GACHA, STAGES, heroDef} from '../src/core/data';
import { setSimulationHitGain } from './rage-hit-gain-study';
import { recruit } from '../src/core/gacha';
import { stageEnemyFormation, playerFormation, runBattle, makeCombatant, enemyFormation, type BattleOptions} from '../src/core/battle';
import { levelUpCost, powerOf} from '../src/core/progression';
import { heroLevelCap, BASE_HERO_LEVEL_CAP } from '../src/core/hero-level';
import { mulberry32, type Rng} from '../src/core/rng';
import { newSave} from '../src/core/save';
import { buyMysteryShop, mysteryShopStatus, visitMysteryShop } from '../src/core/mystery-shop';
import { DAY_MS, UP_POOL, WEEK_MS } from '../src/core/up-pool';
import { ARENA, arenaOpponentChoices, playArena } from '../src/core/arena';
import { claimAllSevenDay, SEVEN_DAY, sevenDayStatus } from '../src/core/seven-day';
import { chapterStarProgress, claimChapterStarChest, recordStageStars, stageSweepReward } from '../src/core/stage-stars';
import type { SaveData} from '../src/core/types';

import SHOP from '../config/shop.json';
import { equipBest, enhanceCostFor, enhancePiece, rollDrop } from '../src/core/equipment';
import { claimCumulative, claimVipDaily, cumulativeStatus, grantReward, shopState, vipLevel } from '../src/core/shop';

declare const process: { argv: string[] };
const upSimShift = Number(process.argv.find((arg) => arg.startsWith('--up-shift='))?.split('=')[1] ?? 0);
if (!Number.isSafeInteger(upSimShift)) throw new Error('--up-shift 必须为整数周');
const simStart = Date.parse(UP_POOL.anchorMonday) + upSimShift * WEEK_MS;
const TRAINING_MAX = process.argv.includes('--all-training');
const WITH_AWAKENING = process.argv.includes('--with-awakening');
const AWAKENING_INTERVAL = process.argv.includes('--awakening-daily') ? 1 : 7;
const WITH_FREE_RECRUIT = process.argv.includes('--with-free-recruit');
const LATE_GEAR = process.argv.includes('--late-gear');
const BASE_LEVEL_CAP_ONLY = process.argv.includes('--base-level-cap-only');
const WITH_ELITES = process.argv.includes('--with-elites');
const WITH_TRAINING = !process.argv.includes('--legacy-economy');
const WITH_DUNGEONS = process.argv.includes('--with-dungeons');
const DUNGEON_CEILING = process.argv.includes('--dungeon-ceiling');
const WITH_DAILIES = WITH_DUNGEONS || process.argv.includes('--with-dailies');
const WITH_ACHIEVEMENTS = WITH_DAILIES || process.argv.includes('--with-achievements-only');
const LEGACY_ACHIEVEMENTS = process.argv.includes('--legacy-achievements');
const WITH_STAGE_STARS = process.argv.includes('--with-stage-stars');
const SEVEN_DAY_CEILING = process.argv.includes('--seven-day-ceiling');
const SEVEN_DAY_REWARDS = process.argv.includes('--with-seven-day');
const SEVEN_DAY_SCENARIO = SEVEN_DAY_CEILING || SEVEN_DAY_REWARDS || process.argv.includes('--seven-day-baseline');
const arenaGoalDay = SEVEN_DAY.goals.find((goal) => goal.metric === 'arenaMatches')?.day;
const PASS_CEILING = process.argv.includes('--battle-pass-ceiling');
const PASS_REWARDS = process.argv.includes('--with-battle-pass');
const PASS_SCENARIO = PASS_CEILING || PASS_REWARDS || process.argv.includes('--battle-pass-baseline');
const MYSTERY_CEILING = process.argv.includes('--mystery-supply-ceiling');
const MYSTERY_BUY = process.argv.includes('--with-mystery-shop');
const MYSTERY_SCENARIO = MYSTERY_CEILING || MYSTERY_BUY || process.argv.includes('--mystery-shop-baseline');
const PAIRED_ECONOMY = process.argv.includes('--paired-economy');
const ARENA_INCOME = process.argv.includes('--arena-income-before') ? 'before' : process.argv.includes('--arena-income-after') ? 'after' : null;
const CHECK_ARENA_BALANCE = !!ARENA_INCOME || process.argv.includes('--arena-balance-audit');
const SEASON_CEILING = process.argv.includes('--arena-season-ceiling');
const SEASON_REWARDS = SEASON_CEILING || process.argv.includes('--with-arena-season');
const SEASON_PAIRED = SEASON_REWARDS || process.argv.includes('--arena-season-baseline');
const SPENDING_REWARDS = process.argv.includes('--with-spending');
const SPENDING_PAIRED = SPENDING_REWARDS || process.argv.includes('--spending-baseline');
const LEADERBOARD_REPORT = process.argv.includes('--ai-leaderboard-report');
const BOARD_DAYS = [1, 7, 14, 28];
const TALENT_PROBE = process.argv.find(arg => arg.startsWith('--talent='))?.slice('--talent='.length);
type TalentProbe = 'role' | TalentBranch;
const talentModes: TalentProbe[] = ['role', ...TALENT_BRANCHES];
if (TALENT_PROBE && !talentModes.includes(TALENT_PROBE as TalentProbe)) throw new Error('unknown --talent mode');
function simTalent(id: string, mode: TalentProbe): TalentBranch {
  if (mode !== 'role') return mode;
  const hero = heroDef(id);
  return hero.skill.kind === 'heal' ? 'tech' : ['坦克','猛将'].includes(hero.role) ? 'guard' : 'attack';
}
const GUILD_MODE = process.argv.includes('--guild-both') ? 'both' : process.argv.includes('--with-guild') ? 'copper' : process.argv.includes('--guild-baseline') ? 'baseline' : null;
const MAILBOX_MODE = process.argv.includes('--with-mailbox') ? 'regular' : process.argv.includes('--mailbox-baseline') ? 'baseline' : null;
const GEAR_ASCENSION_MODE = process.argv.includes('--gear-ascension-ceiling') ? 'ceiling'
  : process.argv.includes('--with-gear-ascension') ? 'regular' : process.argv.includes('--gear-ascension-baseline') ? 'baseline' : null;
const WITH_REFINEMENT = process.argv.includes('--with-refinement');
const WITH_WEEKEND_DUNGEON = process.argv.includes('--with-weekend-dungeon');
const WEEKEND_CEILING = process.argv.includes('--weekend-dungeon-ceiling');
const OVERFLOW_SIM = process.argv.includes('--with-wallet-overflow') || process.argv.includes('--wallet-overflow-baseline');
const OVERFLOW_BASELINE = process.argv.includes('--wallet-overflow-baseline');
const OVERFLOW_WEEKENDS = process.argv.includes('--wallet-overflow-weekend-pressure');
const BATTLE_OPTIONS: BattleOptions = {
  signatureSkills: !process.argv.includes('--without-signature-skills'),
  ...(process.argv.includes('--fixed-round-skills') ? { skillTiming: 'rounds' } : {}),
};
const SIGNATURE_STAR_STRESS = process.argv.includes('--signature-star-stress') || process.argv.includes('--signature-star-stress-early');
const STRESS_EARLY = process.argv.includes('--signature-star-stress-early');
const STRESS_THREE_DAY = STRESS_EARLY ? 8 : 14;
const STRESS_FIVE_DAY = STRESS_EARLY ? 15 : 21;
const MATERIAL_AUDIT = process.argv.includes('--material-audit');
const AUDIT_GRADES = process.argv.includes('--audit-focus-grades');
const AUDIT_GENERIC = process.argv.includes('--audit-generic-focus');
const AUDIT_GUIDED_FOCUS = process.argv.includes('--audit-guided-focus');
const AUDIT_RESERVE = process.argv.includes('--audit-refinement-reserve');
if (AUDIT_RESERVE && (!WITH_REFINEMENT || !AUDIT_GUIDED_FOCUS || !MATERIAL_AUDIT)) throw new Error('reserve pressure requires --material-audit --audit-guided-focus --with-refinement');
const AUDIT_COIN_OUTLETS = process.argv.includes('--audit-coin-outlets');
const AUDIT_COIN_COLLECTION = process.argv.includes('--audit-coin-collection');
if ((AUDIT_COIN_OUTLETS||AUDIT_COIN_COLLECTION)&&!MATERIAL_AUDIT) throw new Error('coin audit requires --material-audit');
if (AUDIT_COIN_COLLECTION&&!AUDIT_COIN_OUTLETS) throw new Error('collection pressure requires --audit-coin-outlets');
const AUDIT_STARS = process.argv.includes('--audit-main-stars');
if ((AUDIT_GRADES || AUDIT_GENERIC || AUDIT_STARS || AUDIT_GUIDED_FOCUS) && !MATERIAL_AUDIT) throw new Error('audit pressure flags require --material-audit');
if (AUDIT_GUIDED_FOCUS && AUDIT_GENERIC) throw new Error('choose exactly one focus pressure policy');
if (MATERIAL_AUDIT) {
  // Deliberately limited coverage. Do not silently classify uninstrumented optional modes.
  const supported = new Set(['--material-audit','--audit-focus-grades','--audit-generic-focus','--audit-guided-focus','--audit-main-stars','--audit-refinement-reserve','--audit-coin-outlets','--audit-coin-collection','--with-mystery-shop','--with-battle-pass','--with-seven-day',
    '--with-stage-stars','--paired-economy','--with-free-recruit','--late-gear','--with-achievements-only','--with-dailies',
    '--with-dungeons','--dungeon-ceiling','--all-training','--base-level-cap-only','--with-awakening','--awakening-daily',
    '--with-wallet-overflow','--wallet-overflow-baseline','--wallet-overflow-weekend-pressure','--with-refinement']);
  for (const arg of process.argv.slice(2)) if (arg.startsWith('--') && !supported.has(arg)) throw new Error('unsupported material audit flag: '+arg);
}
let audit: MaterialEconomyAudit | null = null;
const mark = (save: SaveData, source: string) => audit?.mark(save, source);
const { players: PLAYERS, days: DAYS, enhancementMinLevel: ENHANCE_AT, enhancementTarget: ENHANCE_TARGET, seedBase: SEED_BASE } = BALANCE.simAssumptions;

// 缓存键覆盖模拟可能修改的星级、突破、装备、命格与好感。
const powerCache = new Map<string, number>();
function simPower(hero: SaveData['heroes'][string]): number {
  const key = `${hero.id}:${hero.level}:${hero.star ?? 0}:${hero.awakening ?? 0}:${hero.talent ?? ""}:${hero.affinityXp ?? 0}:${EQUIPMENT.slots.map((slot) => { const piece = hero.equip?.[slot.id]; return piece ? `${piece.quality}${piece.level}${piece.setId}/${piece.ascensionTier ?? 0}/${piece.refinement?.affix?.stat ?? ''}:${piece.refinement?.affix?.bp ?? 0}` : '-'; }).join(',')}`;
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
const collect = collectionBonus(save);
return bestFormation(save).reduce((s, id) => s + (id? powerOf(save.heroes[id], save.artifacts, collect): 0), 0);
}

function tryStage(save: SaveData, stageIdx: number, rng: Rng, dropRng: Rng, day: number, signatures: Set<number>): boolean {
const stage = STAGES[stageIdx];
const formation = bestFormation(save);
// Hypothetical high-star roster: apply full ordinary star stats as well as optional signature
// effects, at the same times in both arms. This projection doesn't grant or consume shards.
let heroes = save.heroes;
if (SIGNATURE_STAR_STRESS && day >= STRESS_THREE_DAY) {
  heroes = { ...heroes };
  for (const [slot, id] of formation.entries()) {
    if (!id) continue;
    const floor = day >= STRESS_FIVE_DAY && (slot === 0 || slot === 2) ? 5 : 3;
    heroes[id] = { ...heroes[id], star: Math.max(heroes[id].star ?? 0, floor) };
  }
}
const player = playerFormation({ formation, heroes, artifacts: save.artifacts });
const result = runBattle(player, stageEnemyFormation(stage), rng, BATTLE_OPTIONS);
for (const event of result.events) if (event.actorSide === 'player' && event.signature) signatures.add(event.signature.tier);
if (WITH_ACHIEVEMENTS) save.achievements = recordAchievementBattle(save, result).achievements;
if (result.win) {
const first =!save.clearedStages.includes(stage.id);
save.coins += stage.rewards.coins + (first? stage.firstClear.coins: 0);
save.ingots += stage.rewards.ingots + (first? stage.firstClear.ingots: 0);
mark(save, "campaign-clear");
if (first) save.clearedStages.push(stage.id);
if (WITH_STAGE_STARS || SEVEN_DAY_SCENARIO) recordStageStars(save, stage.id, result);
if (WITH_STAGE_STARS) {
  for (const tier of chapterStarProgress(save, stage.chapter).chests)
    if (tier.claimable) { claimChapterStarChest(save, stage.chapter, tier.id); mark(save, "chapter-star-chest"); }
}
// 装备掉落入模：掉进背包后主力一键穿戴最强（与真人操作一致）
rollDrop(save, dropRng, 'stage', stage.chapter);
for (const id of formation) if (id) equipBest(save, id);
}
return result.win;
}

type EnhanceSpend = Record<string, Record<'early' | 'late', { clicks: number; coins: number; levels: number }>>;

function spend(save: SaveData, rng: Rng, dropRng: Rng, now: number, gearSpend: EnhanceSpend, lateRng: Rng) {
let levelCap = BASE_LEVEL_CAP_ONLY ? BASE_HERO_LEVEL_CAP : heroLevelCap(save);
const pursueLateGear = LATE_GEAR && save.clearedStages.includes('4-8');
// 招募券先抽，元宝全抽十连（不够十连就单抽），铜钱平均升主力 5 人
while (save.tickets >= 10) recruit(save, 10, rng, now);
while (save.tickets >= 1) recruit(save, 1, rng, now);
while (save.ingots >= GACHA.tenCost) recruit(save, 10, rng, now);
while (save.ingots >= GACHA.singleCost) recruit(save, 1, rng, now);
mark(save, "main-recruit");
for (;;) {
const team = bestFormation(save).filter((id): id is string =>!!id).map((id) => save.heroes[id]);
const weakest = team.filter((h) => h.level < levelCap).sort((a, b) => a.level - b.level)[0];
const canEnhance = team.filter((h) => h.level >= ENHANCE_AT).flatMap((hero) =>
  EQUIPMENT.slots.map((slot) => ({ hero, slot: slot.id, piece: hero.equip?.[slot.id] }))
    .filter((item) => item.piece && (pursueLateGear || item.piece.level < ENHANCE_TARGET))
    .map((item) => ({ ...item, cost: enhanceCostFor(item.piece!) ?? Infinity })).filter(item => Number.isFinite(item.cost)))
  .sort((a, b) => (a.piece!.level - b.piece!.level) || (a.cost - b.cost))[0];
if (canEnhance && save.coins >= canEnhance.cost &&
    (!weakest || canEnhance.cost < levelUpCost(weakest.level))) {
  const piece = canEnhance.piece!;
  const late = piece.level >= ENHANCE_TARGET;
  const result = enhancePiece(save, canEnhance.hero.id, canEnhance.slot, late ? lateRng : dropRng);
  if (!result.ok) throw Error('Invalid affordable enhancement quote');
  const bucket = gearSpend[piece.quality][late ? 'late' : 'early'];
  bucket.clicks++;
  bucket.coins += result.cost;
  bucket.levels += result.toLevel - result.fromLevel;
  mark(save, late ? "equipment-enhance-late" : "equipment-enhance-early");
  continue;
}
if (!weakest || save.coins < levelUpCost(weakest.level)) break;
save.coins -= levelUpCost(weakest.level);
weakest.level++;
mark(save, weakest.level>40 ? "level-41-50" : weakest.level>30 ? "level-31-40" : "level-1-30");
if (!BASE_LEVEL_CAP_ONLY && levelCap === 40 && weakest.level === 40) levelCap = heroLevelCap(save);
}
}

type Save = ReturnType<typeof newSave>;
type Reward = { ingots: number; coins: number };
type Offer = { id: string; price: number; rewards: Reward; dailyRewards?: Reward; milestones?: { chapter: number; rewards: Reward }[]; limit: { period: string; count: number } };

function grant(save: Save, rewards: Reward, count = 1) {
  save.ingots += (rewards.ingots ?? 0) * count;
  save.coins += (rewards.coins ?? 0) * count;
}

// 买满组口径：每天买满限购礼包（含累充阶梯随礼包消费自动领取、VIP 扫荡加成），
// 不含任意金额充值——假钱无上限，充多少全看玩家，纳入模拟会让节奏目标无意义。
function buyDailyMax(save: Save, day: number, rng: Rng, now: number) {
  for (const offer of SHOP.offers as unknown as Offer[]) {
    const { period, count } = offer.limit;
    const available =
      period === 'day' ||
      (period === 'save' && day === 1) ||
      (period === 'week' && (day - 1) % SHOP.periods.weekDays === 0) ||
      (period === 'month' && (day - 1) % SHOP.periods.monthlyCardDays === 0);
    if (available) {
      for (let i = 0; i < count; i++) grantReward(save, offer.rewards, rng, now);
      shopState(save).totalSpent += offer.price * count;
      mark(save, "paid-limited-offers");
    }
    if (offer.dailyRewards) { grant(save, offer.dailyRewards, count); mark(save, "paid-daily-reward"); }
  }
  for (const tier of cumulativeStatus(save).filter((t) => t.reached && !t.claimed)) {
    claimCumulative(save, tier.amount, rng);
    mark(save, "paid-cumulative");
  }
  for (const id of bestFormation(save)) if (id) equipBest(save, id);
}

function fundChapter(save: Save, chapter: number, rng: Rng) {
  for (const offer of SHOP.offers as unknown as Offer[]) {
    for (const milestone of offer.milestones ?? []) {
      if (milestone.chapter === chapter) {
        for (let i = 0; i < offer.limit.count; i++) grantReward(save, milestone.rewards, rng);
        mark(save, "paid-growth-fund");
      }
    }
  }
  for (const id of bestFormation(save)) if (id) equipBest(save, id);
}

function simulate(buyMax: boolean) {
  audit = MATERIAL_AUDIT ? new MaterialEconomyAudit() : null;
  let guidedPausedOpportunities=0;
  const coinOutlets=AUDIT_COIN_OUTLETS?new CoinOutletAudit():null;
  const collection={buyers:0,allSix:0,purchases:0,spent:0,minAfter:null as number|null,minReserveMargin:null as number|null,firstPurchaseDay:null as number|null,byDay:{} as Record<number,number>};
  const reserve = { skipped: 0, losesCoverage: 0, largerShortfall: 0 };
  const arenaBalance = CHECK_ARENA_BALANCE ? newArenaBalanceAudit(PLAYERS, SEED_BASE, BATTLE_OPTIONS) : null;
  const chapters = [...new Set(STAGES.map((stage) => stage.chapter))];
  const stats = new Map(chapters.map((chapter) => [chapter, [] as number[]]));
  const stageDays = new Map(STAGES.filter((s) => s.chapter >= 4).map((s) => [s.id, [] as number[]]));
  let chapter4EntryCount = 0;
  const levelSegments = { unlocked40: 0, unlocked50: 0, above30: 0, above40: 0, max50: 0, purchasedExtraLevels: 0 };
  let hasThreeStars = 0, hasFiveStars = 0, castThree = 0, castFive = 0;
  let sevenDayEligible = 0;
  const achievementLedger = { paidCount: 0, coins: 0, ingots: 0, tickets: 0, shardChoice: 0, skillBooks: 0, artifactShards: 0, recognitionCount: 0, points: 0 };
  const freeRecruit = { draws: 0, shards: 0, newR: 0, newSR: 0, mainPulls: 0 };
  const gearSpend: EnhanceSpend = Object.fromEntries(EQUIPMENT.qualities.map(q => [q.id, {
    early: { clicks: 0, coins: 0, levels: 0 }, late: { clicks: 0, coins: 0, levels: 0 },
  }]));
  const awakenings = { count: 0, coins: 0, shards: 0 };
  const talentDelta: Record<TalentProbe, number[]> = { role: [], attack: [], guard: [], tech: [] };
  let talentReached = 0;
  let talentSelections = 0;
  const ascension = { unlocked: 0, users: 0, orange: 0, red: 0, materials: 0, firstDaySum: 0 };
  const refine = { attempts: 0, adopts: 0, max: 0, reached: 0 };
  const weekend = { attempts: 0, wins: 0, skillBooks: 0, shardChoice: 0, artifactShards: 0 };
  let overflowLost = 0, overflowSpent = 0, overflowAtEnd = 0, recycled = 0;
  let passXpAtFirstEnd = 0;
  const spending = { receipts: 0, tickets: 0, shardChoice: 0, artifactShards: 0, skillBooks: 0, participants: 0 };
  const endSpend: number[] = [];
  const mail = { claims: 0, skillBooks: 0, delivered: 0 };
  const guild = { joined: 0, donations: 0, coinsSpent: 0, ingotsSpent: 0, manuals: 0, choice: 0, artifact: 0 };
  const spendingTiers: Record<number, number> = {};
  const arenaSeason = { receipts: 0, bronze: 0, silver: 0, gold: 0, jade: 0, master: 0,
    tickets: 0, skillBooks: 0, shardChoice: 0, artifactShards: 0, ingots: 0, wins: 0, matches: 0,
    dailyCoins: 0, dailyIngots: 0, participants: 0 };
  const mystery = { visible: 0, bought: 0, coins: 0, ingots: 0, tickets: 0, shardChoice: 0, artifactShards: 0, skillBooks: 0, artifactMaterials: 0, stamina: 0 };
  type BoardSample = { rank: number; player: number; middle: number; top: number };
  const boardStats = new Map<number, Record<AiBoard, BoardSample[]>>(BOARD_DAYS.map(d => [d, { power: [], tower: [], arena: [] }]));
  const day7Power: number[] = [];
  const day7SSR: number[] = [];
  for (let p = 0; p < PLAYERS; p++) {
    const rng = mulberry32(SEED_BASE + p);
    // 掉落/礼包装备/强化暴击用独立随机流，不扰动抽卡与战斗的基线随机流
    const dropRng = mulberry32((SEED_BASE + p) ^ 0x9e3779b9);
    const freeRng = mulberry32((SEED_BASE + p) ^ 0x48f33239);
    const lateRng = mulberry32((SEED_BASE + p) ^ 0x6412d91b);
    const refineRng = mulberry32((SEED_BASE + p) ^ 0x267e4011);
    let focus: ReturnType<typeof focusArtifact> = null;
    let usedAscension = false;
    let save = newSave(MYSTERY_SCENARIO ? simStart + p : SEVEN_DAY_SCENARIO ? simStart : 0);
    audit?.start(save);
    let nextStage = 0;
    let seasonEligible = false;
    const signatures = new Set<number>();
    let probeArena = { ...save.arena };
    let probeTower = 0;
    for (let day = 1; day <= DAYS; day++) {
      audit?.startDay(day);
      const now = simStart + (day - 1) * DAY_MS + (MYSTERY_SCENARIO ? p : 0);
      if (GUILD_MODE) {
        if (!save.guild) { const j = joinGuild(save, now); if (j.ok) { save = j.save; guild.joined++; } }
        if (save.guild) {
          save = visitGuild(save, now).save;
          if (GUILD_MODE !== 'baseline') {
            for (const id of GUILD_MODE === 'both' ? ['copper', 'ingot'] : ['copper']) {
              const st = guildStatus(save, now);
              if (!st.quote) break;
              const out = donateGuild(save, id, st.quote, now);
              if (out.ok) { save = out.save; guild.donations++; if (out.receipt.currency === 'coins') guild.coinsSpent += out.receipt.cost; else guild.ingotsSpent += out.receipt.cost; }
            }
            for (const offer of guildStatus(save, now).shelf) {
              const st = guildStatus(save, now);
              if (!st.quote) break;
              const out = buyGuild(save, offer.id, st.quote, now);
              if (out.ok) { save = out.save; guild[offer.id as 'manuals' | 'choice' | 'artifact'] += out.receipt.quantity; }
            }
          }
        }
      }
      if (MAILBOX_MODE) {
        const before = save.mailbox.releaseSeen;
        const synced = syncMailbox(save, now);
        if (!synced.ok) throw new Error('simulation mailbox clock');
        save = synced.save;
        if (save.mailbox.releaseSeen > before) mail.delivered++;
        if (MAILBOX_MODE === 'regular') {
          const result = claimMail(save, null, now);
          if (result.ok) {
            save = result.save;
            mail.claims += result.ids.length;
            mail.skillBooks += result.reward.skillBooks;
          }
        }
      }
      if (SEASON_PAIRED) {
        const view = arenaSeasonStatus(save, now);
        if (view.previous?.claimable) {
          seasonEligible = true;
          const rank = view.previous.rank.id as 'bronze' | 'silver' | 'gold' | 'jade' | 'master';
          // Count a settlement only on Monday, even when the baseline intentionally doesn't claim.
          if (todayKey(now) === view.season) {
            arenaSeason.receipts++;
            arenaSeason[rank]++;
          }
          if (SEASON_REWARDS) {
            const out = claimArenaSeason(save, view.previous.season, now);
            if (!out.ok) throw new Error(out.reason);
            Object.assign(save, out.save);
            const ceiling = ARENA_SEASON.rewards.master;
            for (const k of ['tickets','skillBooks','shardChoice','artifactShards','ingots'] as const) {
              const actual = out.reward[k] ?? 0;
              if (SEASON_CEILING) applyReward(save, { [k]: ceiling[k] - actual }, now);
              arenaSeason[k] += SEASON_CEILING ? ceiling[k] : actual;
            }
          }
        }
      }
      if (SPENDING_REWARDS) {
        for (const tier of spendingStatus(save).tiers.filter(t => t.claimable)) {
          const out = claimSpending(save, tier.amount);
          if (!out.ok) throw new Error(out.reason);
          Object.assign(save, out.save);
          spending.receipts++;
          for (const k of ['tickets', 'shardChoice', 'artifactShards', 'skillBooks'] as const) spending[k] += out.reward[k];
        }
      }
      const beforePulls = save.gacha.totalPulls;
      let passStages = 0;
      const signIn = DAILY.signInRewards[(day - 1) % DAILY.signInRewards.length] as Partial<Reward>;
      grant(save, { coins: signIn.coins ?? 0, ingots: signIn.ingots ?? 0 });
      mark(save, "signin");
      if (SEVEN_DAY_SCENARIO) save.signIn.totalDays++;
      if (OVERFLOW_SIM) refreshStamina(save, now);
      if (buyMax) {
        buyDailyMax(save, day, dropRng, now);
        if (OVERFLOW_SIM) { claimVipDaily(save, now); mark(save, "vip-daily"); }
      }
      else { save.ingots += BALANCE.simAssumptions.f2pDailyIngots; mark(save, "f2p-assumption"); }
      if (OVERFLOW_SIM && OVERFLOW_BASELINE) {
        overflowLost += save.staminaReserve;
        save.staminaReserve = 0;
      }
      let staminaFromShop = 0;
      if (MYSTERY_SCENARIO) {
        const shelf = mysteryShopStatus(save, now);
        mystery.visible += shelf.slots.length;
        if (MYSTERY_BUY) visitMysteryShop(save, now);
        for (const slot of shelf.slots) {
          if (!MYSTERY_BUY && !MYSTERY_CEILING) break;
          const purchase = MYSTERY_CEILING ? null : buyMysteryShop(save, shelf.date, slot.slotId, slot.id, now);
          if (!purchase && !MYSTERY_CEILING) continue;
          if (MYSTERY_CEILING) applyReward(save, slot.reward, now);
          if (purchase) mystery[purchase.currency] += purchase.price;
          mark(save, "mystery:"+slot.item);
          mystery.bought++;
          mystery[slot.item] += slot.amount;
          if (slot.item === 'stamina') staminaFromShop += slot.amount;
        }
      }
      // Wash one worn piece per day, prioritize atk on a non-weapon. Respect the real costs and preserve older good rolls.
      // Spending before growth creates a true copper/material opportunity cost.
      if (TALENT_PROBE && save.clearedStages.includes(TALENTS.unlockStage)) {
        for (const id of bestFormation(save)) if (id && !save.heroes[id].talent) {
          if (selectTalent(save, id, simTalent(id, TALENT_PROBE as TalentProbe)).ok) talentSelections++;
        }
      }
      const refineIdBeforeDay = save.equipment.nextRefineId;
      if (WITH_REFINEMENT && save.clearedStages.includes(REFINEMENT.unlockStage)) {
        wash: for (const heroId of bestFormation(save)) {
          if (!heroId) continue;
          for (const slot of ['accessory', 'armor', 'boots']) {
            const target = { heroId, slot };
            const before = refinementStatus(save, target);
            if (before.reason || (before.old?.stat === 'atk' && before.old.bp === before.capBp)) continue;
            // Only this explicitly counterfactual policy chooses to skip. Live quotes never block.
            if (AUDIT_RESERVE && focus) {
              const quote = refinementReserveQuote({...save,formation:bestFormation(save)},1,focus);
              if (quote.warning !== 'none') {
                reserve.skipped++;
                if (quote.warning === 'loses_coverage') reserve.losesCoverage++;
                else reserve.largerShortfall++;
                break wash;
              }
            }
            const result = startRefinement(save, target, refineRng, 'atk');
            if (!result.ok) continue;
            const rolled = result.status.pending!;
            const adopt = !before.old || (rolled.affix.stat === 'atk' && (before.old.stat !== 'atk' || rolled.affix.bp > before.old.bp));
            settleRefinement(save, target, rolled.id, adopt ? 'adopt' : 'keep');
            refine.attempts++;
            mark(save, "equipment-refinement");
            if (adopt) { refine.adopts++; if (rolled.affix.stat === 'atk' && rolled.affix.bp === before.capBp) refine.max++; }
            break;
          }
          // Detect whether this hero produced the single daily roll.
          if (save.equipment.nextRefineId !== refineIdBeforeDay) break;
        }
      }
      if (save.clearedStages.includes(GEAR_ASCENSION.unlockStage) && GEAR_ASCENSION_MODE) {
        if (GEAR_ASCENSION_MODE === 'ceiling') {
          for (const hero of Object.values(save.heroes)) for (const piece of Object.values(hero.equip ?? {})) {
            const max = ascensionTiers(piece.quality).length;
            if (max) piece.ascensionTier = max;
          }
          for (const piece of save.equipment.bag) {
            const max = ascensionTiers(piece.quality).length;
            if (max) piece.ascensionTier = max;
          }
        } else if (GEAR_ASCENSION_MODE === 'regular') {
          loop: for (const heroId of bestFormation(save)) {
            if (!heroId) continue;
            for (const { id: slot } of EQUIPMENT.slots) {
              const target = { heroId, slot };
              const offer = gearAscensionStatus(save, target);
              if (!offer.quote) continue;
              const result = ascendGear(save, target, offer.quote, offer.eligibleUids.slice(0, offer.required));
              if (!result.ok) continue;
              save = result.save;
              const quality = save.heroes[heroId].equip![slot].quality;
              if (quality === 'orange' || quality === 'red') ascension[quality]++;
              ascension.materials += result.consumedUids.length;
              if (!usedAscension) {
                ascension.users++;
                ascension.firstDaySum += day;
                usedAscension = true;
              }
              break loop;
            }
          }
        }
      }
      if (WITH_FREE_RECRUIT) {
        const outcome = claimFreeRecruit(save, freeRng, now);
        if (outcome.ok) {
          const { hero, isNew, shardsGained } = outcome.result;
          freeRecruit.draws++;
          freeRecruit.shards += shardsGained;
          mark(save, "free-recruit");
          if (isNew) {
            if (hero.rarity === 'R') freeRecruit.newR++;
            if (hero.rarity === 'SR') freeRecruit.newSR++;
            equipBest(save, hero.id);
          }
        }
      }
      spend(save, rng, dropRng, now, gearSpend, lateRng);
      // Optional policy study, not a baseline rule: at most one deployed hero star per day.
      if (AUDIT_STARS) for (const id of bestFormation(save)) {
        if (!id) continue;
        const hero=save.heroes[id], cost=nextStarCost(hero);
        if (cost===null) continue;
        const gap=Math.max(0,cost-hero.shards);
        if (gap>save.shardChoice) continue;
        const out=starUp({...hero,shards:hero.shards+gap});
        if (!out.ok) throw new Error('affordable star failed');
        save.shardChoice-=gap;
        save.heroes[id]={...hero,shards:hero.shards+gap};
        mark(save,'choice-conversion');
        save.heroes[id]=out.hero;
        mark(save,'hero-star');
        break;
      }
      // Probe actual costs: only after chapter one and ordinary leveling/gear spending,
      // at most one affordable deployed hero per weekly check (daily as a stress case).
      if (WITH_AWAKENING && day % AWAKENING_INTERVAL === 0 && save.clearedStages.includes('1-8')) {
        for (const id of bestFormation(save)) {
          if (!id) continue;
          const result = awaken(save.heroes[id], save.coins);
          if (!result.ok) continue;
          save.coins = result.coins;
          save.heroes[id] = result.hero;
          awakenings.count++;
          awakenings.coins += result.spent.coins;
          awakenings.shards += result.spent.shards;
          mark(save, "awakening");
          break;
        }
      }
      let runs = BALANCE.simAssumptions.dailyStageRuns + Math.floor(staminaFromShop / DAILY.stamina.stageCost);
      if (OVERFLOW_SIM && OVERFLOW_BASELINE) {
        overflowLost += save.staminaReserve;
        save.staminaReserve = 0;
      }
      if (OVERFLOW_SIM && OVERFLOW_WEEKENDS && (day % 7 === 6 || day % 7 === 0)) runs = 24;
      if (WITH_WEEKEND_DUNGEON || WEEKEND_CEILING) {
        visitWeekendDungeon(save, now);
        const view = weekendDungeonStatus(save, now);
        if (view.calendar && view.remaining > 0 && (WEEKEND_CEILING || (runs && view.canAfford))) {
          const route = view.routes[(p + Math.floor((day - 1) / 7)) % view.routes.length];
          const countReward = (reward: { skillBooks?: number; shardChoice?: number; artifactShards?: number }) => {
            weekend.wins++;
            weekend.skillBooks += reward.skillBooks ?? 0;
            weekend.shardChoice += reward.shardChoice ?? 0;
            weekend.artifactShards += reward.artifactShards ?? 0;
          };
          if (WEEKEND_CEILING) {
            // Unconditional weekly supply bound: no budget or stamina cost, shared weekly cap.
            applyReward(save, route.reward, now);
            save.weekendDungeon = { ...save.weekendDungeon!, used: 1, clearedRoute: route.id };
            countReward(route.reward);
          } else {
            const before = save.staminaReserve;
            const result = challengeWeekendDungeon({ ...save, formation: bestFormation(save) },
              { routeId: route.id, week: view.calendar.week, expectedUsed: view.used }, now, BATTLE_OPTIONS);
            if (result.ok) {
              const { formation: _, ...settled } = result.save;
              Object.assign(save, settled);
              runs--;
              weekend.attempts++;
              if (OVERFLOW_SIM) overflowSpent += before - save.staminaReserve;
              if (result.reward) countReward(result.reward);
            }
          }
        }
      }
      if (OVERFLOW_SIM) {
        const wallet = staminaStatus(save, now);
        runs = Math.min(runs, Math.floor(wallet.total / DAILY.stamina.stageCost));
        const previousReserve = save.staminaReserve;
        // This simulation allocates the session budget to campaign, dungeons and sweeps.
        if (runs) spendStamina(save, runs * DAILY.stamina.stageCost, now);
        overflowSpent += previousReserve - save.staminaReserve;
      }
      while (runs > 0 && nextStage < STAGES.length) {
        runs--;
        const stageRng = PAIRED_ECONOMY ? mulberry32(SEED_BASE + p * 100000 + day * 100 + nextStage) : rng;
        passStages++;
        if (!tryStage(save, nextStage, stageRng, dropRng, day, signatures)) break;
        const stage = STAGES[nextStage++];
        if (WITH_TRAINING) { applyReward(save, { artifactShards: ARTIFACT.drops.stageFirstClear }); mark(save, "campaign-first-artifact"); }
        const { chapter } = stage;
        stageDays.get(stage.id)?.push(day);
        if (STAGES[nextStage]?.chapter !== chapter) {
          stats.get(chapter)!.push(day);
          if (buyMax) fundChapter(save, chapter, dropRng);
        }
        spend(save, rng, dropRng, now, gearSpend, lateRng);
      }
      if (WITH_ELITES && runs > 0) {
        const elite = ELITE_STAGES.find(e => e.chapter >= 4 && eliteUnlocked(save,e.id) && !save.eliteCleared?.includes(e.id));
        if (elite) {
          // Optional first clears compete with spare runs; never farm a repeat elite in this scenario.
          runs--;
          const eliteRng=mulberry32(SEED_BASE+p*100000+day*100+91);
          const fighters=playerFormation({...save,formation:bestFormation(save)});
          const result=runBattle(fighters,elite.enemies.map((id,i)=>makeCombatant(id,elite.enemyLevel,'enemy',i)),eliteRng,BATTLE_OPTIONS);
          if (result.win) awardEliteVictory(save,elite.id,eliteRng);
        }
      }
      if (WITH_DUNGEONS && (DUNGEON_CEILING || runs > 0)) {
        const chapter = getHighestClearedChapter(save.clearedStages);
        const vip = dungeonVipBenefits(save);
        const selected = DUNGEON_CEILING ? DUNGEONS.dungeons : [DUNGEONS.dungeons[(day - 1) % DUNGEONS.dungeons.length]];
        if (!DUNGEON_CEILING) runs--;
        for (const dungeon of selected) {
          const tier = [...dungeon.tiers].reverse().find(t => chapter >= t.unlockChapter)!;
          const r = tier.reward;
          // Stress case treats bound manuals/materials as liquid copper. Shards remain excluded.
          const coins = Math.round(r.coins * (1 + vip.sweepBonusPct)) + r.trainingCredits * DUNGEONS.trainingCreditCopperValue +
            r.artifactMaterials * EXPEDITION.settlement.materialCopperValue;
          grant(save, { coins, ingots: 0 }, DUNGEON_CEILING ? vip.dailyLimit : 1);
          mark(save, "dungeon-synthetic-copper:"+dungeon.id);
        }
      }
      if (WITH_TRAINING && runs > 0) {
        const chapter = getHighestClearedChapter(save.clearedStages);
        const wanted = DUNGEONS.dungeons.filter(d => d.id === 'training' || d.id === 'artifact');
        const limit = Math.min(TRAINING_MAX ? DUNGEONS.dailyAttempts : 1, Math.floor(runs / wanted.length));
        for (const d of wanted) {
          const tier = [...d.tiers].reverse().find(t => chapter >= t.unlockChapter)!;
          for (let j = 0; j < limit; j++) applyReward(save, dungeonTierReward(d.id, tier));
          mark(save, "dungeon:"+d.id);
          runs -= limit;
        }
        const formation = bestFormation(save);
        const preferred = formation.filter((id): id is string => !!id);
        // Simulates a user choosing one option, not a live auto-spending rule.
        // Use the actual deployed slots of this simulated run, not its starter save.formation.
        if (AUDIT_GUIDED_FOCUS) {
          const view={...save,formation};
          if (!focus) {
            const candidates=artifactFocusGuide(view).members.flatMap(m=>m.choices);
            const picked=candidates.find(c=>c.kind==='signature'&&!c.occupied) ??
              candidates.find(c=>(c.guidance==='generic_fallback'||c.guidance==='owned_generic')&&!c.occupied);
            if (picked) focus={heroId:picked.heroId,artifactId:picked.artifactId};
          }
          if (focus && artifactFocusState(view,focus)==='active') {
            upgradeFocus(save,focus,{mark:source=>mark(save,source),grades:AUDIT_GRADES});
          } else if (focus) guidedPausedOpportunities++;
        } else {
          focus ??= focusArtifact(save, preferred);
          if (AUDIT_GENERIC && !focus && preferred[0]) focus = {heroId:preferred[0],artifactId:'iron_blade'};
          if (focus) upgradeFocus(save, focus, audit ? { mark: source=>mark(save, source), grades: AUDIT_GRADES } : undefined);
        }
      }
      if (runs > 0 && nextStage > 0) {
        // 已通关扫荡必定发放重复奖励，不能用重新模拟战斗代替。VIP 扫荡加成与扫荡掉装入模。
        const vip = buyMax ? vipLevel(save).perks.sweepBonusPct : 0;
        const stage = STAGES[nextStage - 1];
        passStages += runs;
        const payout = stageSweepReward(save, stage.id, vip)!;
        save.coins += payout.coins * runs;
        save.ingots += payout.ingots * runs;
        mark(save, "campaign-sweep");
        for (let i = 0; i < runs; i++) rollDrop(save, dropRng, 'sweep', stage.chapter);
        for (const id of bestFormation(save)) if (id) equipBest(save, id);
      }
      spend(save, rng, dropRng, now, gearSpend, lateRng);
      if (WITH_DAILIES) for (const chest of ACTIVITY.chests) { grant(save, chest.reward); mark(save, "activity-ceiling-coins-ingots"); }
      if (WITH_ACHIEVEMENTS) for (const item of achievementProgress(save)) {
        if (!item.claimable) continue;
        const claimed = claimAchievement(save, item.id)!;
        Object.assign(save, claimed.save);
        mark(save, "achievement-actual");
        achievementLedger.paidCount++;
        for (const key of ['coins','ingots','tickets','shardChoice','skillBooks','artifactShards'] as const)
          achievementLedger[key] += claimed.reward[key] ?? 0;
      }
      if (SEASON_PAIRED && [1, 3, 6].includes(new Date(now).getDay()) && !(SEVEN_DAY_SCENARIO && day === arenaGoalDay)) {
        const formation = bestFormation(save);
        const collect = collectionBonus(save);
        const power = formation.reduce((sum, id) => sum + (id ? powerOf(save.heroes[id], save.artifacts, collect) : 0), 0);
        const choice = arenaOpponentChoices(power).opponents.sort((a, b) => a.power - b.power)[0].opponent.id;
        const out = playArena({ ...save, formation }, now, (SEED_BASE ^ Math.imul(p * 64 + day, 16381)) >>> 0, choice, BATTLE_OPTIONS);
        if (!out.ok) throw new Error(out.reason);
        const { formation: _, ...settled } = out.save;
        Object.assign(save, settled);
        arenaSeason.matches++;
        arenaSeason.wins += Number(out.result.win);
        arenaSeason.dailyCoins += out.reward.coins;
        arenaSeason.dailyIngots += out.reward.ingots;
      }
      if (SEVEN_DAY_SCENARIO && day === arenaGoalDay) {
        const arena = playArena({ ...save, formation: bestFormation(save) }, now, SEED_BASE + p * 101, undefined, BATTLE_OPTIONS);
        if (arena.ok) { Object.assign(save, arena.save); mark(save, "seven-day-arena"); }
      }
      if (SEVEN_DAY_SCENARIO && day <= SEVEN_DAY.windowDays) {
        if (SEVEN_DAY_CEILING) {
          for (const goal of SEVEN_DAY.goals) if (goal.day === day) applyReward(save, goal.reward);
          if (day === SEVEN_DAY.windowDays) applyReward(save, SEVEN_DAY.grandPrize.reward);
        } else if (SEVEN_DAY_REWARDS) claimAllSevenDay(save, now);
        mark(save, "seven-day");
        if (day === SEVEN_DAY.windowDays && sevenDayStatus(save, now).goals.every((goal) => goal.completed)) sevenDayEligible++;
      }
      if (PASS_SCENARIO) {
        // 单独投影本日模拟完成的来源；不修改其他日常/成就状态，也不额外发活跃宝箱。
        const date = todayKey(now);
        const xpInput = {
          ...save,
          signIn: { ...save.signIn, lastDate: date },
          daily: { ...save.daily, date, pulls: PASS_CEILING ? ACTIVITY.sources.recruit.cap : save.gacha.totalPulls - beforePulls,
            stages: PASS_CEILING ? ACTIVITY.sources.stage.cap : passStages,
            claimed: PASS_CEILING ? DAILY.dailyTasks.map((task) => task.id) : [] },
          activity: PASS_CEILING ? { ...save.activity, date, expedition: ACTIVITY.sources.expedition.cap,
            arena: ACTIVITY.sources.arena.cap } : save.activity,
        };
        save.battlePass = syncBattlePass(xpInput, now).battlePass;
        const pass = battlePassStatus(save, now);
        if (PASS_CEILING || PASS_REWARDS) {
          if (buyMax && !pass.paidUnlocked) unlockPaidBattlePass(save, pass.season, now);
          claimAllBattlePass(save, pass.season, now);
          mark(save, "battle-pass");
        }
        if (pass.endsAt <= now + DAY_MS && day <= BATTLE_PASS.seasonDays) passXpAtFirstEnd += pass.xp;
      }
      if (OVERFLOW_SIM && !OVERFLOW_BASELINE) {
        for (const id of Object.keys(save.heroes)) {
          const view = shardRecycleStatus(save, id);
          if (!view.canRecycle) continue;
          const trade = recycleFullStarShards(save, id, view.maxTradeUnits, view.available);
          if (!trade.ok) continue;
          recycled += trade.received;
          Object.assign(save, trade.save);
          mark(save, "shard-recycle");
        }
      }
      if (LEADERBOARD_REPORT) {
        const formation = bestFormation(save);
        const probe = { ...save, createdAt: Math.min(simStart + p, now), formation, arena: probeArena };
        // Standings probe only; rewards, achievements and daily activity never feed the campaign sim.
        if (getHighestClearedChapter(save.clearedStages) >= TOWER.minClearedChapter) {
          for (let attempt = 0; attempt < 2; attempt++) {
            const floor = TOWER.floors[probeTower];
            if (!floor) break;
            const fight = runBattle(playerFormation(probe), enemyFormation(floor.enemies, floor.enemyLevel),
              mulberry32(SEED_BASE + p * 100000 + day * 100 + 60 + attempt), BATTLE_OPTIONS);
            if (!fight.win) break;
            probeTower++;
          }
        }
        const probePower = teamPower(save);
        const tier = [...ARENA.tiers].reverse().find(t => probePower >= t.minPower) ?? ARENA.tiers[0];
        const referencePower = (team: typeof tier.opponents[number]) => team.formation.reduce((n, m) =>
          n + powerOf({ id: m.heroId, level: m.level, star: m.star, shards: 0 }), 0);
        const chosen = tier.opponents.slice().sort((a, b) => referencePower(a) - referencePower(b))[0].id;
        for (let attempt = 0; attempt < 2; attempt++) {
          const seed = (SEED_BASE ^ Math.imul(p * 64 + day * 2 + attempt + 1, 16381)) >>> 0;
          const result = playArena({ ...probe, arena: probeArena }, now, seed, chosen, BATTLE_OPTIONS);
          if (result.ok) probeArena = result.state;
        }
        const snapshot = boardStats.get(day);
        if (snapshot) {
          const view = aiLeaderboardStatus({ ...probe, arena: probeArena, towerCleared: probeTower }, now);
          for (const key of AI_BOARDS) {
            const board = view.boards[key];
            const ai = board.rows.filter(r => !r.isPlayer);
            snapshot[key].push({ rank: board.playerRank, player: board.player.value, middle: ai[Math.floor(ai.length / 2)].value, top: ai[0].value });
          }
        }
      }
      if (arenaBalance) {
        const reward = arenaBalance.record({ ...save, formation: bestFormation(save) }, p, day);
        if (ARENA_INCOME) applyReward(save, reward[ARENA_INCOME], now);
      }
      if (!LEGACY_ACHIEVEMENTS) Object.assign(save, recordAchievementRecognitions(save));
      // Model an optional visitor who picks the lowest-priced unowned item after the day's
      // actual growth transactions. One visit/purchase per simulated day, NOT a live daily cap.
      if (AUDIT_COIN_COLLECTION) {
        const visitTime=save.createdAt+(day-1)*DAY_MS;
        const view={...save,formation:bestFormation(save)};
        const quote=coinCollectionStatus(view,visitTime);
        const choice=quote.items.find(i=>i.canBuy);
        if(choice) {
          const out=buyCoinCollection(view,choice.id,visitTime);
          if(!out.ok) throw new Error('collection quote changed');
          // Projected sim formation is not the persisted starter array. Commit only the real debit/receipt.
          save.coins=out.save.coins;save.shop=out.save.shop;
          collection.purchases++;collection.spent+=out.receipt.cost;
          collection.minAfter=Math.min(collection.minAfter??Infinity,save.coins);
          const margin=save.coins-quote.reserve;
          if(margin<0) throw new Error('collection breached quoted reserve');
          collection.minReserveMargin=Math.min(collection.minReserveMargin??Infinity,margin);
          collection.firstPurchaseDay=Math.min(collection.firstPurchaseDay??Infinity,day);
          collection.byDay[day]=(collection.byDay[day]??0)+1;
          mark(save,'coin-collection');
        }
      }
      if(coinOutlets&&[7,14,21,28].includes(day)) coinOutlets.record(day,save,bestFormation(save).filter((id):id is string=>!!id),ENHANCE_TARGET,LATE_GEAR&&save.clearedStages.includes('4-8'));
      if (audit) {
        const team = bestFormation(save).filter((id):id is string=>!!id);
        const cap = BASE_LEVEL_CAP_ONLY ? BASE_HERO_LEVEL_CAP : heroLevelCap(save);
        const candidates = team.map(id=>save.heroes[id]);
        const nextHero = candidates.filter(h=>h.level<cap).sort((a,b)=>a.level-b.level)[0];
        const enhance = candidates.filter(h=>h.level>=ENHANCE_AT).flatMap(h=>Object.values(h.equip??{}))
          .filter(piece=>(LATE_GEAR && save.clearedStages.includes('4-8')) || piece.level<ENHANCE_TARGET)
          .map(piece=>({level:piece.level,cost:enhanceCostFor(piece)??Infinity})).filter(x=>Number.isFinite(x.cost))
          .sort((a,b)=>a.level-b.level||a.cost-b.cost)[0];
        const next = Math.min(nextHero ? levelUpCost(nextHero.level) : Infinity, enhance?.cost??Infinity);
        audit.endDay(save,focus,team,Number.isFinite(next)?next:null);
      }
      if (day === 7) {
        day7Power.push(teamPower(save));
        day7SSR.push(Object.keys(save.heroes).filter((id) => heroDef(id).rarity === 'SSR').length);
      }
    }
    if (SPENDING_PAIRED) {
      const status = spendingStatus(save);
      endSpend.push(status.total);
      for (const tier of status.tiers) if (tier.reached) spendingTiers[tier.amount] = (spendingTiers[tier.amount] ?? 0) + 1;
      if (status.tiers.some(t => t.reached)) spending.participants++;
    }
    if (save.clearedStages.includes(GEAR_ASCENSION.unlockStage)) ascension.unlocked++;
    if (seasonEligible) arenaSeason.participants++;
    if (save.clearedStages.includes(REFINEMENT.unlockStage)) refine.reached++;
    if (OVERFLOW_SIM) overflowAtEnd += save.staminaReserve;
    if (signatures.has(3)) castThree++;
    if (signatures.has(5)) castFive++;
    audit?.finish(save,focus);
    const finalFormation = bestFormation(save);
    const chapterCap = heroLevelCap(save);
    if (chapterCap >= 40) levelSegments.unlocked40++;
    if (chapterCap >= 50) levelSegments.unlocked50++;
    const finalLevels = Object.values(save.heroes).map(h => h.level);
    if (finalLevels.some(lv => lv > 30)) levelSegments.above30++;
    if (finalLevels.some(lv => lv > 40)) levelSegments.above40++;
    if (finalLevels.some(lv => lv >= 50)) levelSegments.max50++;
    levelSegments.purchasedExtraLevels += finalLevels.reduce((sum, lv) => sum + Math.max(0, lv - 30), 0);
    if (save.clearedStages.includes(TALENTS.unlockStage)) {
      talentReached++;
      // Compare exact same five heroes, gear, awakening, artifacts and collection; don't auto-swap.
      const collect = collectionBonus(save);
      const ids = finalFormation.filter((id): id is string => id !== null);
      if (ids.length === 5) {
        const without = ids.reduce((sum, id) => sum + powerOf({ ...save.heroes[id], talent: undefined }, save.artifacts, collect), 0);
        for (const mode of talentModes) {
          const withTalent = ids.reduce((sum, id) => sum + powerOf({ ...save.heroes[id], talent: simTalent(id, mode) }, save.artifacts, collect), 0);
          talentDelta[mode].push(100 * (withTalent / without - 1));
        }
      }
    }
    if(AUDIT_COIN_COLLECTION) {
      const count=coinCollectionStatus(save,save.createdAt+(DAYS-1)*DAY_MS).ownedCount;
      collection.buyers+=Number(count>0);collection.allSix+=Number(count===6);
    }
    const ach = achievementSummary(save);
    achievementLedger.recognitionCount += achievementProgress(save).filter(a => a.kind === 'record' && a.claimed).length;
    achievementLedger.points += ach.points;
    freeRecruit.mainPulls += save.gacha.totalPulls;
    if (finalFormation.some(id => id && (save.heroes[id].star ?? 0) >= 3)) hasThreeStars++;
    if (finalFormation.some(id => id && (save.heroes[id].star ?? 0) >= 5)) hasFiveStars++;
    if (save.clearedStages.some((id) => id === '4-1')) chapter4EntryCount++;
  }
  const median = (arr: number[], size = arr.length) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(size / 2)] ?? null;
  };
  return {
    materialAudit: audit?.report(DAYS),
    guidedPausedOpportunities, reserve, coinOutlets:coinOutlets?.report(), collection,
    chapters: [...stats].map(([chapter, days]) => ({
      chapter, medianDay: median(days, PLAYERS), rate: Math.round(days.length / PLAYERS * 100),
    })),
    hasThreeStars, hasFiveStars, castThree, castFive, overflowLost, overflowSpent, overflowAtEnd, recycled,
    sevenDayEligible, freeRecruit, gearSpend, levelSegments, achievementLedger, awakenings, weekend, arenaSeason, spending, endSpend: median(endSpend), spendingTiers, mail, guild, refine, ascension, talentReached, talentSelections,
    talentPower: Object.fromEntries(talentModes.map(mode => {
      const sample = talentDelta[mode];
      return [mode, { n: sample.length, median: median(sample)?.toFixed(2), min: sample.length ? Math.min(...sample).toFixed(2) : null, max: sample.length ? Math.max(...sample).toFixed(2) : null }];
    })), arenaBalance: arenaBalance?.report(),
    boards: [...boardStats].map(([day, readings]) => [day, Object.fromEntries(AI_BOARDS.map(key => [key,
      ['rank', 'player', 'middle', 'top'].map(f => median(readings[key].map(r => r[f as keyof typeof r]))),
    ]))]),
    passXpAtFirstEnd,
    mystery,
    day7Power: median(day7Power),
    day7SSR: median(day7SSR),
    expansion: [...stageDays].map(([id, days]) => ({id, medianDay: median(days, PLAYERS), rate: Math.round(days.length / PLAYERS * 100)})),
    chapter4EntryRate: Math.round(chapter4EntryCount / PLAYERS * 100),
    day7N: day7Power.length,
  };
}

if (BATTLE_OPTIONS.skillTiming === 'rounds' && !PAIRED_ECONOMY) {
  throw new Error('--fixed-round-skills requires --paired-economy to isolate campaign RNG from spending');
}
const hitGain = setSimulationHitGain(process.argv, PAIRED_ECONOMY, BATTLE_OPTIONS.skillTiming === 'rounds');
console.log(`[技能触发] ${BATTLE_OPTIONS.skillTiming === 'rounds' ? '固定回合' : '怒气'}`);
if (hitGain !== undefined) console.log(`[离线审计] 有效受击怒气 +${hitGain}（正式配置文件未改）`);
if (WITH_TRAINING) console.log('[新增养成实跑] 空余体力打神兵/技能书本，实算锻造、升星和技能，战斗吃加成。');
if (WITH_DUNGEONS) console.log(DUNGEON_CEILING ? '[材料本经济压力] 每日全胜打满、不扣体力。' : '[材料本替代] 有空余扫荡时换一场材料本。');
if (WITH_DAILIES) console.log('[活跃奖励压力测试] 每天领满宝箱，另外领取达成的成就。');
if (SEVEN_DAY_SCENARIO) console.log(
  `[七日] 双方同样签到/记录主线星级/第 ${arenaGoalDay} 日打一场竞技；` +
  (SEVEN_DAY_CEILING ? '按最早解锁日给全量预算' : SEVEN_DAY_REWARDS ? '按实战进度领取' : '不领取七日奖基线')
);
if (PASS_SCENARIO) console.log(
  PASS_CEILING ? '[战令] 每日满活跃压力；买满组解锁模拟付费轨，零氪只领免费轨。'
    : PASS_REWARDS ? '[战令] 签到/战役或扫荡/已有招募计活跃，买满组解锁双轨。'
    : '[战令] 同样活跃来源，不领奖基线。'
);
if (MYSTERY_SCENARIO) console.log(MYSTERY_BUY
  ? '[神秘商店] 每天先尽量买全货架、余额不足不借贷，买后再走原招募/养成。'
  : MYSTERY_CEILING ? '[神秘商店] 全货架供给上限，全部发放且不扣款，仅作压力边界。'
  : '[神秘商店] 同种子同货架，不购买基线。');
if (SIGNATURE_STAR_STRESS) console.log(`[星级压力] 第 ${STRESS_THREE_DAY} 天主线出战主力最低三星，第 ${STRESS_FIVE_DAY} 天 1/3 号位最低五星；原生星级不动。`);
if (SEASON_PAIRED) console.log(`[竞技周结算] 周一/三/六各实打一场；七日任务当天若重合则共用该场；${SEASON_CEILING ? '同资格统一补到宗师奖（供给上限）' : SEASON_REWARDS ? '领取周奖' : '只结算不领取周奖'}。`);
if (SPENDING_PAIRED) console.log(`[累消] 两边记实付元宝，${SPENDING_REWARDS ? '次日起领取已达档' : '不领里程碑'}`);
for (const buyMax of [false, true]) {
  const r = simulate(buyMax);
  if (AUDIT_COIN_OUTLETS) console.log('COIN_OUTLETS_JSON '+JSON.stringify({buyMax,snapshots:r.coinOutlets,...(AUDIT_COIN_COLLECTION?{collection:r.collection}:{})}));
  if (AUDIT_RESERVE) console.log('REFINEMENT_RESERVE_JSON '+JSON.stringify({buyMax,...r.reserve}));
  if (r.materialAudit) console.log("MATERIAL_AUDIT_JSON "+JSON.stringify({buyMax,...r.materialAudit,...(AUDIT_GUIDED_FOCUS?{guidedPausedOpportunities:r.guidedPausedOpportunities}:{})}));
  console.log(`\n[${buyMax ? '每天买满限购（模拟）' : '不充值'}] ${PLAYERS} 人 × ${DAYS} 天`);
  console.log(` 专属技能质变：${BATTLE_OPTIONS.signatureSkills ? '开' : '关'}；末日主力至少一名 3/5 星：${r.hasThreeStars}/${r.hasFiveStars} 人（未含压力投影）；在主线战报实际触发 3/5 星：${r.castThree}/${r.castFive} 人`);
  console.log(` 成就（经济领取=${WITH_ACHIEVEMENTS ? '开' : '关'}，纪念=${LEGACY_ACHIEVEMENTS ? '关' : '开'}）: ${JSON.stringify(r.achievementLedger)}`);
  console.log(` 分段等级（${BASE_LEVEL_CAP_ONLY ? '固定30上限对照' : '章节解锁'}）: ${JSON.stringify(r.levelSegments)}`);
  if (WITH_FREE_RECRUIT) console.log(` 免费招募（全样本）: ${JSON.stringify(r.freeRecruit)}`);
  if (LATE_GEAR) console.log(` 强化投入（全样本；按起始等级区分 0–4 / 5+）：${JSON.stringify(r.gearSpend)}`);
  if (WITH_AWAKENING) console.log(` 突破支出（每 ${AWAKENING_INTERVAL} 天尝试一次，全样本合计）：${r.awakenings.count} 次 / ${r.awakenings.coins} 铜钱 / ${r.awakenings.shards} 本将碎片`);
  if (OVERFLOW_SIM) console.log(` 体力储备（每人平均）：旧版截断损失 ${(r.overflowLost / PLAYERS).toFixed(1)}，动用储备 ${(r.overflowSpent / PLAYERS).toFixed(1)}，期末储备 ${(r.overflowAtEnd / PLAYERS).toFixed(1)}；回收自选碎片合计 ${r.recycled}`);
  if (WITH_WEEKEND_DUNGEON || WEEKEND_CEILING) console.log(` 周常：尝试 ${r.weekend.attempts}，实打或压力发放 ${r.weekend.wins} 箱；书/自选/神兵碎片 ${r.weekend.skillBooks}/${r.weekend.shardChoice}/${r.weekend.artifactShards}`);
  console.log(` 天赋（${TALENT_PROBE ?? '不选基线'}）：开放 ${r.talentReached}/${PLAYERS}，实际选 ${r.talentSelections}；五人同阵战力差% ${JSON.stringify(r.talentPower)}`);
  if (GEAR_ASCENSION_MODE) console.log(` 升阶（${GEAR_ASCENSION_MODE}）：${JSON.stringify(r.ascension)}`);
  if (WITH_REFINEMENT) console.log(` 洗练：开放 ${r.refine.reached}/${PLAYERS} 人，投入 ${r.refine.attempts} 次/${r.refine.attempts * REFINEMENT.cost.artifactMaterials} 材料/${r.refine.attempts * REFINEMENT.cost.coins} 铜钱；采用 ${r.refine.adopts} 次、满值所选词条 ${r.refine.max} 次。`);
  if (LEADERBOARD_REPORT) for (const [day, boards] of r.boards) console.log(` 江湖榜第 ${day} 天 (名次/玩家/AI中段/AI榜首中位数): ${JSON.stringify(boards)}`);
  if (MAILBOX_MODE) console.log(` 邮箱（${MAILBOX_MODE}）：${JSON.stringify(r.mail)}`);
  if (GUILD_MODE) console.log(` 军团（${GUILD_MODE}）：${JSON.stringify(r.guild)}`);
  if (SEASON_PAIRED) console.log(` 竞技赛季合计：${JSON.stringify(r.arenaSeason)}`);
  if (SPENDING_PAIRED) console.log(` 累消：期末元宝支出中位 ${r.endSpend}，达档人数 ${JSON.stringify(r.spendingTiers)}，实领合计 ${JSON.stringify(r.spending)}`);
  if (r.arenaBalance) console.log(` 竞技复核（反事实逐档，收益回流=${ARENA_INCOME ?? '否'}） ${JSON.stringify(r.arenaBalance)}`);
  r.chapters.forEach((c) => console.log(` 第 ${c.chapter} 章：中位第 ${c.medianDay ?? ('>' + DAYS)} 天推完（${DAYS} 天内完成率 ${c.rate}%）`));
  if (SEVEN_DAY_SCENARIO) console.log(` 七日所有目标达成：${r.sevenDayEligible}/${PLAYERS}（模型不额外回刷）`);
  if (PASS_SCENARIO) console.log(` 首期结束平均战令经验：${Math.round(r.passXpAtFirstEnd / PLAYERS)}`);
  if (MYSTERY_SCENARIO) console.log(` 神秘商店买入或发放 ${r.mystery.bought}/${r.mystery.visible} 格；每人平均资源：${Object.entries(r.mystery).filter(([k]) => k !== 'visible' && k !== 'bought').map(([k, x]) => `${k}=${(x / PLAYERS).toFixed(1)}`).join(' / ')}`);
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
