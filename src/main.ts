import { awardEliteVictory, eliteUnlocked } from './core/elite';
import './style.css';
import { portraitSVG } from './portrait';
import { isMuted, playSound, toggleMuted } from './sound';
import { EVENT, claimEventTask, eventMetric, eventState, exchangeEvent } from './core/arena-event';
import { ARENA, arenaDailyState, arenaOpponentChoices, arenaRank, playArena } from './core/arena';
import { arenaSeasonStatus, claimArenaSeason, visitArenaSeason } from './core/arena-season';
import { claimCodex, codexProgress } from './core/codex';
import { BALANCE, DAILY, GACHA, HEROES, HERO_BY_ID, STAGES, heroDef } from './core/data';
import { buyStamina, claimTask, recordDaily, refreshStamina, signIn, spendStamina, taskProgress, todayKey } from './core/daily';
import { SHOP, buyEquipBox, buyOffer, claimCumulative, claimGrowthMilestone, claimMonthlyDaily, claimVipDaily, cumulativeStatus, offerRemaining, shopState, topUp, vipLevel } from './core/shop';
import { MAX_STAR, nextStarCost, starOf, starUp } from './core/stars';
import { BONDS, bondProgress } from './core/bonds';
import { IDLE, TOWER, claimIdle, highestClearedChapter, idleAccrual } from './core/idle';
import { MAX_AWAKENING, awakeningBonuses, awakeningRank, awaken, nextAwakeningCost } from './core/awakening';
import * as artifactModule from './core/artifact';
import { ARTIFACT, artifactBonuses, artifactForgeCost, artifactGradeCost, artifactItemBonuses, artifactSkillBonus, artifactStarCost, artifactUpgradeCost, availableArtifacts, equipArtifact, forgeArtifact, gradeUpArtifact, isArtifactOwned, starUpArtifact, upgradeArtifact } from './core/artifact';
import { artifactFocusGuide, type ArtifactFocus } from './core/artifact-focus';
import { artifactIcon, curAmount, curIcon } from './icons';
import { mainPityStatus, recruit, type PullResult} from './core/gacha';
import { claimFreeRecruit, freeRecruitStatus } from './core/free-recruit';
import { currentUpPool } from './core/up-pool';
import { gachaHistory } from './core/gacha-history';
import { claimAllSevenDay, claimSevenDay, sevenDayStatus } from './core/seven-day';
import { battlePassStatus, claimAllBattlePass, claimBattlePass, unlockPaidBattlePass } from './core/battle-pass';
import { buyMysteryShop, mysteryShopStatus, visitMysteryShop } from './core/mystery-shop';
import { staminaPurchaseStatus, staminaStatus } from './core/stamina';
import { claimSpending, spendingStatus } from './core/spending';
import { affinityStatus, giveAffinityGift } from './core/affinity';
import { challengeWeekendDungeon, visitWeekendDungeon, weekendDungeonStatus } from './core/weekend-dungeon';
import { aiLeaderboardStatus, visitAiLeaderboard, type AiBoard } from './core/ai-leaderboard';
import { addFriend, claimFriendStamina, friendStatus, previewFriendAssist, sendFriendStamina, startFriendlyExpedition, visitFriends } from './core/friends';
import { enemyFormation, makeCombatant, playerFormation, runBattle, stageEnemyFormation, type BattleResult } from './core/battle';
import { bossView, challengeBoss, claimBossReward } from './core/boss';
import { achievementProgress, achievementSummary, claimAchievement, recordAchievementBattle, recordAchievementRecognitions } from './core/achievements';
import { activityState, claimActivityChest, recordActivity } from './core/activity';
import { challengeDungeon, dungeonState, trainDungeonHero } from './core/dungeons';
import { skillTrainingStatus, upgradeSkill } from './core/skills';
import { signatureSkillStatus } from './core/signature-skills';
import { collectionBonus, collectionProgress } from './core/collection';
import { EXCHANGE, exchangeCurrency, exchangeQuote, recyclableHeroShards, shardRecycleStatus } from './core/exchange';
import { PRESET_TAGS, applyFormationPreset, formationPresetsOf, isCurrentPreset, presetNamesOf, renameFormationPreset, saveFormationPreset } from './core/formation-presets';
import { heroLevelQuote, heroLevelStatus, heroPanelStats, levelUpCost, powerOf, raiseHeroLevels, statsAt } from './core/progression';
import { formationPowerBreakdown, heroPowerBreakdown } from './core/power-breakdown';
import { stagePowerGuidance } from './core/stage-power-guidance';
import { heroLevelCap, heroLevelUnlock } from './core/hero-level';
import { EQUIPMENT as GEAR, dismantle, dismantleLow, enhanceAll, enhanceCostFor, enhancePiece, equipBest, equipFromBag, filterBag, grantEquipment, pieceBonus, pieceName, pieceScore, qualityDef, rollDrop, setGearLock, setStatus, starterEquip, unequip, type BagItem, type EquipPiece, type QualityId } from './core/equipment';
import { previewReassignment, reassignHero } from './core/reassignment';
import { refineRatio, refinementStatus, settleRefinement, startRefinement } from './core/refinement';
import { refinementReserveQuote } from './core/refinement-reserve';
import { ascendGear, gearAscensionStatus, GEAR_ASCENSION } from './core/gear-ascension';
import { identityStatus, setIdentity, type IdentityEntry, type IdentityKind } from './core/identity';
import { buyCoinCollection, coinCollectionStatus } from './core/coin-collection';
import { claimMail, mailboxStatus, readMail, syncMailbox } from './core/mailbox';
import { buyGuild, donateGuild, guildStatus, joinGuild, visitGuild, type GuildQuote } from './core/guild';
import { visitWorldChannel, worldChannelStatus } from './core/world-channel';
import { confirmRecruitPlacement, previewRecruitPlacement, type RecruitPlacement } from './core/recruit-formation';
import { findBattleDrop, previewBattleDropEquip } from './core/battle-rewards';
import { firstChapterFocus } from './core/first-chapter-focus';
import { isTalentBranch, resetTalent, selectTalent, talentOption, talentStatus, type TalentBranch } from './core/talents';
import type { StatKey } from './core/equipment';
import { awardStageLoot } from './core/loot';
import { chapterStarProgress, claimChapterStarChest, getStageStars, recordStageStars, stageStarGoal, stageStarReview, stageSweepReward, THREE_STAR_SWEEP_COPPER_PCT } from './core/stage-stars';
import { actionRng, mulberry32, type Rng } from './core/rng';
import { SAVE_KEY, exportSaveCode, importSaveCode, migrateSave, newSave} from './core/save';
import type { SaveData, StageDef} from './core/types';
import { EXPEDITION, expeditionChoices, expeditionScene, redeemExpeditionMaterials, settleExpedition, startExpedition, stepExpedition, type ExpeditionAction } from './core/expedition';
import { previewCombos, previewTroops, troopForHero } from './core/tactics';

const GM = new URLSearchParams(location.search).get('gm') === '1';
export const GAME_VERSION = '1.8.11';

/** 分段等级上限提示（30→40 通六章，40→50 同将 Lv.40+突破二阶）。 */
function levelCapHint(): string {
  const u = heroLevelUnlock(save);
  if (!u.next) return `等级上限 ${u.cap}，已达最高段。`;
  if (u.next.heroLevel) return `当前等级上限 ${u.cap}；任一武将达到 Lv.${u.next.heroLevel} 且突破 ${u.next.awakening} 阶后，全体开放 ${u.next.cap}。`;
  return `当前等级上限 ${u.cap}；完整通关第六章后，全体开放 ${u.next.cap}。`;
}
let vibrateOn = localStorage.getItem('sanguo-vibrate') !== '0';
function buzz(pattern: number | number[]) {
  if (vibrateOn && 'vibrate' in navigator) { try { navigator.vibrate(pattern); } catch { /* 不支持则忽略 */ } }
}
// 每日重置提示：跨天首次打开时在大厅出一条可关闭的提示卡
const lastSeenDay = localStorage.getItem('sanguo-last-day');
let dayRolledOver = !!lastSeenDay && lastSeenDay !== todayKey();
localStorage.setItem('sanguo-last-day', todayKey());
const app = document.getElementById('app')!;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

let save: SaveData;
let corruptRaw: string | null = null;
try {
const raw = localStorage.getItem(SAVE_KEY);
save = raw? migrateSave(JSON.parse(raw)): newSave();
{ const synced = syncMailbox(save); if (synced.ok && synced.changed) save = synced.save; }
persist();
} catch (e) {
corruptRaw = localStorage.getItem(SAVE_KEY);
save = newSave();
console.error(e);
}

function persist() { save = recordAchievementRecognitions(save); localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
function syncMailboxNow() {
  const synced = syncMailbox(save);
  if (synced.ok && synced.changed) { save = synced.save; persist(); }
}
const MAIL_REASON: Record<string, string> = {
  clock: '设备时间早于上次同步，邮箱暂停投递与领取；把时间调回正常后重新进入',
  not_found: '这封信已不存在或已被清理，列表已刷新',
  expired: '这封信已过期，未领附件不补发',
  no_attachment: '这封信没有附件，只是通知',
  claimed: '这封信的附件已经领过了',
  nothing_to_claim: '当前没有可领的邮件附件',
};
const GUILD_REASON: Record<string, string> = {
  locked_stage: '通关 4-8 后开放照夜军',
  clock: '设备时间早于军团记录，捐献与兑换冻结；把时间调回正常后重新进入',
  not_joined: '先加入照夜军再捐献或兑换',
  already_joined: '已经是照夜军成员了',
  stale: '日期或进度已变化，页面已刷新，请按最新状态重新确认',
  unknown_id: '这个项目不存在，页面已刷新',
  level: '军团等级未到，先攒贡献升级',
  balance: '对应余额不足（铜钱/元宝/军团币），没有扣费',
  daily_limit: '今日这一档已经捐过了，明天再来',
  weekly_limit: '本周这一格已经兑换过了，下周一刷新',
};
function visitGuildNow() {
  const out = visitGuild(save);
  if (out.changed) { save = out.save; persist(); }
}
function visitWorldChannelNow() {
  const out = visitWorldChannel(save);
  if (out.ok && out.changed) { save = out.save; persist(); }
}
const fmt = (n: number): string => {
  const abs = Math.abs(n);
  if (abs >= 1e8) return `${trimNum(n / 1e8)}亿`;
  if (abs >= 1e4) return `${trimNum(n / 1e4)}万`;
  return n.toLocaleString('zh-CN');
};
const trimNum = (v: number) => (Math.trunc(v * 100) / 100).toString();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]!));

type Tab = 'home' | 'campaign' | 'heroes' | 'summon' | 'more';
let tab: Tab = 'home';
let sub: string | null = null;
let leaderboardBoard: AiBoard = 'power';
let friendAssistPick: { id: string; slot: number | null } | null = null;
function navigate(t: Tab, s: string | null = null) { tab = t; sub = s; detailHero = null; equipView = null; codexView = null; packItem = null; }
let selectedSlot = 0;
let detailHero: string | null = null;
let affinityStoryOpen: string | null = null;
let heroFilter = '全部';
let battleSpeed = Number(localStorage.getItem('sanguo-battle-speed') ?? 1) || 1;
let autoSkipBattle = localStorage.getItem('sanguo-auto-skip') === '1';
let lastPull: PullResult[] | null = null;
let lastFreeRecruit: string | null = null;
let recruitPlace: { heroId: string; slot: number | null; quote: RecruitPlacement | null } | null = null;
let returnStageId: string | null = null;
const RECRUIT_PLACE_REASON: Record<string,string> = {
  invalid_slot: '槽位不可用，已刷新当前阵容',
  not_owned: '这位武将不在本档，已刷新候选',
  already_deployed: '这位武将已上阵，不会复制到第二格',
  invalid_formation: '当前阵容数据不完整，请在下方常规布阵确认',
  stale_preview: '阵容或战力已变化，已重算预览，请重新确认',
};
function nextStageId(): string | null {
  return STAGES.find((st) => !save.clearedStages.includes(st.id) && stageUnlocked(st))?.id ?? null;
}
let gachaShowHistory = false;
let codexView: { id: string; awk: boolean } | null = null;
let awakenShow: string | null = null;
let summonShow: { queue: PullResult[]; idx: number } | null = null;
let summonTimer: number | undefined;
let starShow: { id: string; star: number } | null = null;
let detailReturnScroll = 0;
let customTopup = '';
let rechargeFx: { text: string; key: number } | null = null;
let enhanceFx: { slot: string; text: string } | null = null;
let equipView: { heroId: string; slot: string; uid: string | null } | null = null;
let ascendPick: string[] = [];
let lastRenderedTab: string | null = null;
let lastDetailHero: string | null = null;
let battleView: { title: string; subtitle: string; result: BattleResult; step: number; timer?: number; rewardText: string; nextStageId?: string; retryStageId?: string; resultLabel?: string; defeatLeveledTo?: number; stageId?: string; chapter?: number; dropUid?: string; dropEquippedTo?: string } | null = null;
let dropEquipHero: string | null = null;
const BATTLE_DROP_REASON: Record<string,string> = { invalid_uid:'本场没有有效的掉装定位', not_in_bag:'这件装备已不在行囊（可能已穿戴或分解），不代选同名件', ambiguous_uid:'无法唯一定位这件装备，不代选同名件', hero_not_owned:'当前名单已变，请重新选佩戴武将', worn_locked:'该武将这格装备已锁定，保留原装，去装备页处理', pending_refinement:'涉及的装备有待确认词条，先处理词条，不自动选' };
let dungeonTierSel: Record<string, string> = {};
let trainHeroPick: string | null = null;
let exchangeUnits: Record<string, number> = {};
let recycleHeroPick: string | null = null;
let achFilter = '全部';
let achShowAll = false;
let skillFx: string | null = null;
let bagFilter: { slot: string; quality: string; locked: string } = { slot: '', quality: '', locked: '' };
let reassignPick: string | null = null;
let artifactFocus: ArtifactFocus | null = null; // session only, never saved
let stageProbe: { stageId: string; sig: string; wins: number; samples: number; timeouts: number; band: string } | null = null; // session only
let packCat: 'all' | 'gear' | 'material' | 'shard' | 'consume' = 'all';
let packItem: string | null = null;
let gearShow: { title: string; name: string; slot: string; color: string; lines: string[]; powerDelta: number; intensity: 1 | 2 | 3 } | null = null;
const heroPower = (hero: SaveData['heroes'][string]) => powerOf(hero, save.artifacts, collectionBonus(save));

function toast(msg: string) {
document.getElementById('toast')?.remove();
const el = document.createElement('div');
el.id = 'toast';
el.innerHTML = msg;
document.body.appendChild(el);
setTimeout(() => el.remove(), 2600);
}


const portraitCache = new Map<string, string | null>();
const portraitPending = new Set<string>();
/** 觉醒（突破>=1阶）后改用觉醒立绘 <id>-awk，文件未生成时自动回退基础图。 */
function displayPortraitId(id: string): string {
  const owned = save.heroes[id];
  return owned && awakeningRank(owned) >= 1 ? `${id}-awk` : id;
}
function portraitImg(id: string): string {
  const cached = portraitCache.get(id);
  if (cached) return `<img class="portrait" src="${cached}" alt="" />`;
  if (cached === null) return id.endsWith('-awk') ? portraitImg(id.slice(0, -4)) : '';
  return `<img class="portrait" data-portrait="${id}" alt="" style="opacity:0" />`;
}
let sceneBgUri: string | null | undefined;
function hydrateSceneBg() {
  document.querySelectorAll<HTMLImageElement>('img[data-scene]').forEach((img) => {
    if (sceneBgUri) { img.src = sceneBgUri; img.style.opacity = '1'; return; }
    if (sceneBgUri === null) return;
    fetch(`${import.meta.env.BASE_URL}assets/scene/lobby-bg.b64.txt`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('no scene'))))
      .then((b64) => {
        const clean = b64.trim();
        if (clean.length < 1000 || !/^[A-Za-z0-9+/=\s]+$/.test(clean)) throw new Error('not scene data');
        sceneBgUri = `data:image/webp;base64,${clean}`;
        document.querySelectorAll<HTMLImageElement>('img[data-scene]').forEach((el) => { el.src = sceneBgUri!; el.style.opacity = '1'; });
      })
      .catch(() => { sceneBgUri = null; });
  });
}
function hydratePortraits() {
  hydrateSceneBg();
  document.querySelectorAll<HTMLImageElement>('img[data-portrait]').forEach((img) => {
    const id = img.dataset.portrait!;
    if (portraitPending.has(id)) return;
    portraitPending.add(id);
    fetch(`${import.meta.env.BASE_URL}assets/portraits/${id}.b64.txt`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('no portrait'))))
      .then((b64) => {
        const clean = b64.trim();
        if (clean.length < 1000 || !/^[A-Za-z0-9+/=\s]+$/.test(clean)) throw new Error('not portrait data');
        const uri = `data:image/webp;base64,${clean}`;
        portraitCache.set(id, uri);
        document.querySelectorAll<HTMLImageElement>(`img[data-portrait="${id}"]`).forEach((el) => { el.src = uri; el.style.opacity = '1'; });
      })
      .catch(() => {
        portraitCache.set(id, null);
        document.querySelectorAll<HTMLImageElement>(`img[data-portrait="${id}"]`).forEach((el) => {
          if (id.endsWith('-awk')) {
            const base = id.slice(0, -4);
            const c = portraitCache.get(base);
            if (c) { el.src = c; el.style.opacity = '1'; el.removeAttribute('data-portrait'); }
            else if (c === null) el.remove();
            else { el.dataset.portrait = base; }
          } else el.remove();
        });
        hydratePortraits();
      })
      .finally(() => portraitPending.delete(id));
  });
}
const sparkles = '<span class="sparkles">' + [8, 26, 44, 62, 80, 92].map((l, i) => `<i style="left:${l}%;animation-delay:${(i * 0.45).toFixed(2)}s"></i>`).join('') + '</span>';

const CORNER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 21V9a6 6 0 0 1 6-6h12"/><path d="M3 15a4 4 0 0 1 4-4h4" opacity=".65"/><circle cx="7.5" cy="7.5" r="1.6" fill="currentColor" stroke="none"/></svg>';
const cornersHtml = `<span class="corners"><i class="tl">${CORNER_SVG}</i><i class="tr">${CORNER_SVG}</i><i class="bl">${CORNER_SVG}</i><i class="br">${CORNER_SVG}</i></span>`;
function heroCard(id: string, extra = '', action = 'detail', cls = ''): string {
const d = heroDef(id);
const owned = save.heroes[id];
const star = owned ? starOf(owned) : 0;
const rank = owned ? awakeningRank(owned) : 0;
const stars = owned
  ? `<span class="star-on">${'★'.repeat(star)}</span><span class="star-off">${'★'.repeat(MAX_STAR - star)}</span>`
  : '★'.repeat(d.rarity === 'SSR' ? 5 : d.rarity === 'SR' ? 4 : 3);
const tier = `${star >= MAX_STAR ? ' star5' : star >= 3 ? ' star3' : ''}${rank >= 1 ? ' awakened' : ''}${rank >= MAX_AWAKENING ? ' awk-max' : ''}`;
return `<div class="hero-card f-${d.faction} r-${d.rarity}${tier}${cls}" data-action="${action}" data-id="${id}">
<div class="portrait-wrap">${portraitSVG(d)}${portraitImg(displayPortraitId(id))}</div>
<span class="frame"></span>${cornersHtml}<span class="rarity-tag">${d.rarity}</span>
${rank >= 1 ? '<span class="awk-badge">觉醒</span>' : ''}${star >= MAX_STAR ? sparkles : ''}
<div class="veil">
<div class="nm">${esc(d.name)}</div>
<div class="stars">${stars}</div>
<div class="sub">${d.faction} · ${d.rarity} · ${d.role}${troopForHero(id) ? ' · ' + troopForHero(id) : ''}${owned? ` · Lv.${owned.level}`: ''}</div>${extra}</div></div>`;
}

function teamPower(): number {
// 实战口径：当前实际五格含缘分/图鉴（#131）。竞技匹配另用 personalTeamPower，不得混用。
return formationPowerBreakdown(save).total;
}
function personalTeamPower(): number {
return formationPowerBreakdown(save).personalPower;
}

const CHAPTERS = [...new Set(STAGES.map((st) => st.chapter))];
function claimableChapterChests(): number {
  return CHAPTERS.reduce((n, ch) => n + chapterStarProgress(save, ch).chests.filter((c) => c.claimable).length, 0);
}
function starRow(n: number): string {
  const star = (on: boolean) => `<svg class="stage-star${on ? ' on' : ''}" viewBox="0 0 24 24" width="15" height="15"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>`;
  return `<span class="stage-stars" title="关卡评价 ${n}/3 星">${[1, 2, 3].map((i) => star(i <= n)).join('')}</span>`;
}

function subDot(key: string): boolean {
  switch (key) {
    case 'main': return claimableChapterChests() > 0;
    case 'sevenday': return sevenDayStatus(save).claimableCount > 0;
    case 'battlepass': return battlePassStatus(save).claimableCount > 0;
    case 'mailbox': return mailboxStatus(save).hasRedDot;
    case 'boss': return bossView(save, Date.now()).pending.length > 0;
    case 'arena': return arenaSeasonStatus(save).hasRedDot;
    case 'expedition': return !!save.expedition?.run;
    case 'event': { const ev = eventState(save); return EVENT.tasks.some((task) => !ev.claimedTasks.includes(task.id) && eventMetric(save, task.metric) >= task.target); }
    case 'daily': return save.signIn.lastDate !== todayKey() || idleAccrual(save).coins > 0
      || DAILY.dailyTasks.some((task) => !save.daily.claimed.includes(task.id) && taskProgress(save, task.id) >= task.target);
    case 'activity': return activityState(save).chests.some((c) => c.claimable);
    case 'achievements': return achievementProgress(save).some((a) => a.claimable);
    case 'codex': return codexProgress(save).milestones.some((m) => m.ready);
    case 'roster': return Object.values(save.heroes).some((h) => {
      const sc = nextStarCost(h); const ac = nextAwakeningCost(h);
      return (sc !== null && h.shards >= sc) || (ac !== null && h.shards >= ac.shards && save.coins >= ac.coins);
    });
    case 'shop': { const state = shopState(save);
      if (state.monthlyCardUntil > Date.now() && state.monthlyCardLastClaim !== todayKey()) return true;
      if (vipLevel(save).perks.dailyExtraStamina > 0 && state.vipDailyLastClaim !== todayKey()) return true;
      return cumulativeStatus(save).some((tier) => tier.reached && !tier.claimed) || spendingStatus(save).hasRedDot; }
    default: return false;
  }
}
function focusNow() { return firstChapterFocus(save, Date.now(), returnStageId); }
function inFirstChapter(): boolean { return focusNow().kind !== 'normal'; }
function redDot(t: Tab): boolean {
  if (inFirstChapter()) return false;
  if (t === 'home') return claimableCount() > 0;
  if (t === 'campaign') return subDot('main') || subDot('boss') || subDot('expedition') || subDot('event') || subDot('arena');
  if (t === 'heroes') return subDot('roster') || subDot('codex');
  if (t === 'summon') return subDot('shop');
  if (t === 'more') return subDot('daily') || subDot('activity') || subDot('achievements') || subDot('sevenday') || subDot('battlepass') || subDot('mailbox');
  return false;
}

/** 今日可一键领取的奖励项数（签到/日常任务/挂机/月卡/成长基金/图鉴/活动任务）。 */
function claimableCount(): number {
  let n = 0;
  if (save.signIn.lastDate !== todayKey()) n++;
  n += DAILY.dailyTasks.filter((task) => !save.daily.claimed.includes(task.id) && taskProgress(save, task.id) >= task.target).length;
  const idle = idleAccrual(save);
  if (idle.coins + idle.ingots > 0) n++;
  const state = shopState(save);
  if (state.monthlyCardUntil > Date.now() && state.monthlyCardLastClaim !== todayKey()) n++;
  if (vipLevel(save).perks.dailyExtraStamina > 0 && state.vipDailyLastClaim !== todayKey()) n++;
  n += cumulativeStatus(save).filter((tier) => tier.reached && !tier.claimed).length;
  const fund = SHOP.offers.find((o) => o.id === 'growth_fund');
  if (fund && 'milestones' in fund && offerRemaining(save, 'growth_fund') === 0) {
    n += (fund.milestones ?? []).filter((m) => !state.growthFundClaimed.includes(m.chapter)
      && save.clearedStages.some((id) => Number(id.split('-')[0]) >= m.chapter)).length;
  }
  n += codexProgress(save).milestones.filter((m) => m.ready).length;
  const ev = eventState(save);
  n += EVENT.tasks.filter((task) => !ev.claimedTasks.includes(task.id) && eventMetric(save, task.metric) >= task.target).length;
  n += activityState(save).chests.filter((c) => c.claimable).length;
  n += achievementProgress(save).filter((a) => a.claimable).length;
  n += bossView(save, Date.now()).pending.length;
  n += claimableChapterChests();
  n += sevenDayStatus(save).claimableCount;
  n += battlePassStatus(save).claimableCount;
  if (arenaSeasonStatus(save).hasRedDot) n++;
  n += spendingStatus(save).claimableCount;
  n += mailboxStatus(save).claimable;
  return n;
}

function claimAll(): string {
  const got: string[] = [];
  let ingots = 0, coins = 0, tickets = 0, shardChoice = 0, stamina = 0, materials = 0, artifactShards = 0, tokens = 0, skillBooks = 0;
  const add = (r: { ingots?: number; coins?: number; tickets?: number; shardChoice?: number; stamina?: number; artifactMaterials?: number; artifactShards?: number; skillBooks?: number } | null, label: string) => {
    if (!r) return;
    ingots += r.ingots ?? 0; coins += r.coins ?? 0; tickets += r.tickets ?? 0;
    shardChoice += r.shardChoice ?? 0; stamina += r.stamina ?? 0; materials += r.artifactMaterials ?? 0;
    artifactShards += r.artifactShards ?? 0; skillBooks += r.skillBooks ?? 0;
    got.push(label);
  };
  add(signIn(save), '签到');
  for (const task of DAILY.dailyTasks) {
    const r = claimTask(save, task.id);
    if (r) eventState(save).dailyClaims++;
    add(r, '日常任务');
  }
  const idle = claimIdle(save);
  if (idle.coins + idle.ingots > 0) { coins += idle.coins; ingots += idle.ingots; got.push('挂机'); }
  add(claimMonthlyDaily(save), '月卡');
  const vipStamina = claimVipDaily(save);
  if (vipStamina) { stamina += vipStamina; got.push('VIP体力'); }
  for (const tier of cumulativeStatus(save).filter((t) => t.reached && !t.claimed)) {
    const claimed = claimCumulative(save, tier.amount);
    if (claimed) add(claimed.reward, '累充奖励');
  }
  const fund = SHOP.offers.find((o) => o.id === 'growth_fund');
  if (fund && 'milestones' in fund) for (const m of fund.milestones ?? []) {
    const claimed = claimGrowthMilestone(save, m.chapter);
    if (claimed) add(claimed.reward, '成长基金');
  }
  for (const m of codexProgress(save).milestones.filter((x) => x.ready)) {
    const result = claimCodex(save, m.id);
    if (result.ok) { save = result.save; add(result.reward, '图鉴里程碑'); }
  }
  for (const task of EVENT.tasks) if (claimEventTask(save, task.id)) {
    ingots += task.reward.ingots; coins += task.reward.coins; tokens += task.reward.tokens;
    got.push('活动任务');
  }
  for (const chest of activityState(save).chests.filter((c) => c.claimable)) {
    const claimed = claimActivityChest(save, chest.id);
    if (claimed) { save = claimed.save; add(claimed.reward, '活跃度宝箱'); }
  }
  for (const ach of achievementProgress(save).filter((a) => a.claimable)) {
    const claimed = claimAchievement(save, ach.id);
    if (claimed) { save = claimed.save; add(claimed.reward, '成就'); }
  }
  for (const pending of bossView(save, Date.now()).pending) {
    const claimed = claimBossReward(save, pending.date, Date.now());
    if (claimed) {
      save = claimed.save;
      add({ ingots: claimed.settlement.reward.ingots, coins: claimed.settlement.reward.coins,
        shardChoice: claimed.settlement.reward.shards, artifactMaterials: claimed.settlement.reward.materials }, '讨伐结算');
    }
  }
  for (const ch of CHAPTERS) for (const chest of chapterStarProgress(save, ch).chests.filter((c) => c.claimable)) {
    add(claimChapterStarChest(save, ch, chest.id), '章节宝箱');
  }
  for (const receipt of claimAllSevenDay(save, Date.now())) add(receipt.reward, '七日目标');
  { const now = Date.now(); for (const receipt of claimAllBattlePass(save, battlePassStatus(save, now).season, now)) add(receipt.reward, '战令'); }
  for (const tier of spendingStatus(save).tiers.filter((t) => t.claimable)) {
    const out = claimSpending(save, tier.amount);
    if (out.ok) { save = out.save; add(out.reward, '累消里程碑'); }
  }
  { const out = claimMail(save, null, Date.now()); if (out.ok) { save = out.save; add(out.reward, '邮箱附件'); } }
  { const now = Date.now(); const prev = arenaSeasonStatus(save, now).previous;
    if (prev?.claimable) { const out = claimArenaSeason(save, prev.season, now); if (out.ok) { save = out.save; add(out.reward, '竞技周结算'); } } }
  if (!got.length) return '现在没有可领取的奖励';
  const parts = [...new Set(got)].join('、');
  const extras = [tickets ? `招募券 +${tickets}` : '', shardChoice ? `自选碎片 +${shardChoice}` : '',
    stamina ? `体力 +${stamina}` : '', materials ? `神兵材料 +${materials}` : '',
    artifactShards ? `神兵碎片 +${artifactShards}` : '', skillBooks ? `技能书 +${skillBooks}` : '',
    tokens ? `${EVENT.currency.label} +${tokens}` : ''].filter(Boolean).join(' · ');
  return `一键领取（${parts}）：元宝 +${ingots} · 铜钱 +${fmt(coins)}${extras ? ` · ${extras}` : ''}`;
}

function render() {
if (corruptRaw!== null) return renderCorrupt();
// 滚动保持：页内操作（强化/购买/领奖等）重渲染后回到原位置；切页签才回顶部。
const prevScrollY = window.scrollY;
const prevSheet = document.querySelector<HTMLElement>('.sheet[data-scroll-key]');
const prevSheetKey = prevSheet?.dataset.scrollKey ?? '';
const prevSheetY = prevSheet?.scrollTop ?? 0;
const routeKey = `${tab}:${sub ?? ''}`;
const tabChanged = lastRenderedTab !== null && lastRenderedTab !== routeKey;
const detailOpened = detailHero !== null && lastDetailHero === null;
const detailClosed = detailHero === null && lastDetailHero !== null;
const tabs: [Tab, string][] = [['home', '大厅'], ['campaign', '战役'], ['heroes', '武将'], ['summon', '招募'], ['more', GM ? '更多·GM' : '更多']];
const TAB_ICON: Record<Tab, string> = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  campaign: '<path d="M5 19L17 7M14 4l6 6M19 5l-4 1 3 3 1-4zM5 15l4 4"/>',
  summon: '<path d="M12 3l2.2 5.6L20 10l-5.8 1.4L12 17l-2.2-5.6L4 10l5.8-1.4z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  heroes: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  more: '<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>',
};
const tabIcon = (t: Tab) => `<svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${TAB_ICON[t]}</svg>`;
app.innerHTML = `
<header><h1>三国江湖</h1>
<div class="res"><button class="res-cap" data-action="goto" data-id="more:daily" aria-label="体力，去日常补充">${curAmount('stamina', (() => { const st = staminaStatus(save); return st.reserve > 0 ? `${st.active}/${st.activeCap}·储备${fmt(st.reserve)}` : `${st.active}/${st.activeCap}`; })(), 14)}<i class="res-plus">+</i></button><button class="res-cap" data-action="goto" data-id="summon:shop" aria-label="元宝，去商城">${curAmount('ingot', fmt(save.ingots), 14)}<i class="res-plus">+</i></button><button class="res-cap" data-action="goto" data-id="more:exchange" aria-label="铜钱，去货币兑换">${curAmount('coin', fmt(save.coins), 14)}<i class="res-plus">+</i></button></div>
</header>
<main>${detailHero ? viewDetail(detailHero) : viewRoute()}</main>
<nav>${tabs.map(([t, label]) => `<button class="${tab === t && !detailHero ? 'on' : ''}" data-action="tab" data-id="${t}">${tabIcon(t)}<span>${label}</span>${redDot(t) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>
${equipView? viewEquipPopup(): ''}

${codexView? viewCodex(codexView.id, codexView.awk): ''}
${awakenShow? viewAwakenShow(awakenShow): ''}
${starShow? viewStarShow(starShow.id, starShow.star): ''}
${summonShow? viewSummonShow(): ''}
${rechargeFx? viewRechargeFx(): ''}
${battleView? `<div id="battle-root">${viewBattle()}</div>`: ''}
${packItem? viewPackDetail(): ''}
${gearShow? viewGearShow(): ''}`;
document.body.style.overflow = (equipView || packItem || gearShow || codexView || awakenShow || starShow || summonShow || battleView) ? 'hidden' : '';
lastRenderedTab = routeKey;
lastDetailHero = detailHero;
window.scrollTo(0, tabChanged || detailOpened ? 0 : detailClosed ? detailReturnScroll : prevScrollY);
const sheet = document.querySelector<HTMLElement>('.sheet[data-scroll-key]');
if (sheet && prevSheetKey && sheet.dataset.scrollKey === prevSheetKey) sheet.scrollTop = prevSheetY;
const log = document.getElementById('battle-log');
if (log) log.scrollTop = log.scrollHeight;
hydratePortraits();
const expRun = save.expedition?.run;
if (tab === 'campaign' && sub === 'expedition' && expRun && !battleView && ['battle', 'event', 'shop', 'draft', 'won', 'lost'].includes(expRun.phase)) {
  const key = `${expRun.seed}-${expRun.floor}-${expRun.phase}`;
  if (key !== lastExpScrollKey) {
    lastExpScrollKey = key;
    document.getElementById('exp-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
}

function viewRechargeFx(): string {
  const drops = Array.from({ length: 26 }, (_, i) =>
    `<span class="ingot-drop" style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.09}s">${curIcon('ingot', 18 + (i % 4) * 7)}</span>`).join('');
  return `<div class="recharge-fx">${drops}<div class="recharge-banner">${esc(rechargeFx!.text)}</div></div>`;
}

function showRechargeFx(text: string) {
  rechargeFx = { text, key: Date.now() };
  setTimeout(() => { rechargeFx = null; render(); }, 2100);
}

function renderCorrupt() {
app.innerHTML = `<main style="padding-top:40px"><div class="card">
<h2>存档读不出来</h2>
<p class="muted">旧存档没能迁移。我没有清掉它——先把下面的原始存档复制保存好，再决定重置。保存好这段存档码，之后可凭它恢复进度。</p>
<textarea readonly>${esc(corruptRaw?? '')}</textarea>
<div class="row" style="margin-top:12px"><button class="btn" data-action="reset-save">我已保存，重置存档</button></div>
</div></main>`;
}

function stageUnlocked(stage: StageDef): boolean {
const idx = STAGES.findIndex((s) => s.id === stage.id);
return idx === 0 || save.clearedStages.includes(STAGES[idx - 1].id);
}


function subPage(title: string, html: string): string {
  return `<div class="detail-bar"><button class="btn ghost small" data-action="sub-back">← 返回</button><span class="detail-bar-title">${title}</span></div>${html}
  <div class="row" style="margin:16px 0 4px"><button class="btn ghost" data-action="sub-back">← 返回上一层</button></div>`;
}
function segmented(items: [string, string][], current: string): string {
  return `<div class="segmented">${items.map(([id, label]) =>
    `<button class="${current === id ? 'on' : ''}" data-action="sub" data-id="${id}">${label}${subDot(id) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`;
}
function hubEntry(route: string, icon: string, name: string, status: string, dotKey?: string): string {
  return `<button class="lobby-entry hub-entry" data-action="goto" data-id="${route}"><span class="lobby-icon">${icon}</span><span class="lobby-name">${name}</span><span class="lobby-status">${status}</span>${dotKey && subDot(dotKey) ? '<i class="dot"></i>' : ''}</button>`;
}
function viewCampaignHub(): string {
  const nextStage = STAGES.find((st) => !save.clearedStages.includes(st.id) && stageUnlocked(st));
  const boss = bossView(save, Date.now());
  const dungeons = dungeonState(save);
  const dungeonLeft = dungeons.dungeons.reduce((n, d) => n + d.remaining, 0);
  const arenaLeft = Math.max(0, ARENA.dailyLimit - arenaDailyState(save.arena, Date.now()).challenges);
  const ev = eventState(save);
  const daysLeft = Math.max(0, Math.ceil((ev.startedAt + EVENT.durationDays * 86400000 - Date.now()) / 86400000));
  return `<div class="card row"><div class="grow"><div style="font-size:17px;font-weight:700">战役 · 阵容战力 ${fmt(teamPower())}</div>
  <div class="muted">${save.formation.filter(Boolean).length}/5 人上阵 · 已通关 ${save.clearedStages.length}/${STAGES.length} 关</div></div>
  <button class="btn ghost small" data-action="goto" data-id="heroes:formation">布阵</button></div>
  <div class="hub-grid">
    ${hubEntry('campaign:main', '⚔', '主线推图', (nextStage ? `下一关 ${esc(nextStage.name)}` : '主线已通关') + (claimableChapterChests() ? ` · ${claimableChapterChests()} 个章节宝箱可领` : ''), 'main')}
    ${hubEntry('campaign:elite', '精', '精英关', `已通 ${(save.eliteCleared ?? []).length}/${TOWER.eliteStages.length} 关 · 神兵碎片`)}
    ${hubEntry('campaign:dungeons', '材', '材料副本', `今日剩 ${dungeonLeft} 次`)}
    ${(() => { const w = weekendDungeonStatus(save); return hubEntry('campaign:weekend', '周', '周末三路会试', !w.unlocked ? `通关第 ${w.unlockChapter} 章开放` : w.claimedRoute ? '本周已领一箱 · 下周六再来' : w.open ? `开放中 · 剩 ${w.remaining} 次尝试 · 一周一箱按缺口选` : '周六 00:00 开门 · 一周一箱按缺口选'); })()}
    ${hubEntry('campaign:tower', '塔', '试炼塔', `已通 ${save.towerCleared ?? 0}/${TOWER.floors.length} 层`)}
    ${hubEntry('campaign:expedition', '历', '江湖历练', save.expedition?.run ? '进行中，点此继续' : `今日剩 ${expeditionLeft()} 次`, 'expedition')}
    ${hubEntry('campaign:boss', '讨', '讨伐首领', `${boss.boss.name} · 剩 ${boss.attemptsLeft} 刀${boss.pending.length ? ' · 结算待领' : ''}`, 'boss')}
    ${(() => { const ss = arenaSeasonStatus(save); return hubEntry('campaign:arena', '竞', 'AI 竞技场', `今日剩 ${arenaLeft} 次 · 本周 ${ss.matches}/${ss.minimumMatches} 场${ss.previous?.claimable ? ' · 上季结算可领' : ''}`, 'arena'); })()}
    ${hubEntry('campaign:event', '灯', EVENT.name, `剩 ${daysLeft} 天 · ${EVENT.currency.label} ${ev.tokens}`, 'event')}
  </div>
  <p class="muted" style="margin-top:12px">每日节奏：讨伐出刀 → 材料副本 → 历练/竞技 → 推图扫荡耗体力。</p>`;
}
// ===== 江湖行囊（背包）+ 装备仪式感演出 =====
type PackCat = 'gear' | 'material' | 'shard' | 'consume';
interface PackEntry {
  id: string; cat: PackCat; name: string; sub: string; count: number | null;
  color: string; icon: string; desc: string; source: string;
  badge?: string; goto?: string; gotoLabel?: string; heroId?: string;
  tier?: QualityTier; lv?: number; shard?: boolean;
}
// ===== 品质色语言（#104）：全游戏一套阶梯 绿<蓝<紫<橙<红<金 =====
// 武将 R=蓝 / SR=紫 / SSR=金；装备绿蓝紫橙红（红为顶级装饰层）；
// 神兵凡=蓝/灵=紫/仙=橙/神=金；材料/碎片/技能同阶梯。CSS 侧 .q-* 定义边框+同色深底+名字色。
export const QUALITY_LADDER = {
  green: '#57a773', blue: '#4da3ff', purple: '#b06ee8',
  orange: '#ff9d4d', red: '#ff5a5a', gold: '#ffd94d',
} as const;
type QualityTier = keyof typeof QUALITY_LADDER;
const RARITY_TIER: Record<string, QualityTier> = { R: 'blue', SR: 'purple', SSR: 'gold' };
const ARTIFACT_GRADE_TIER: QualityTier[] = ['blue', 'purple', 'orange', 'gold'];
const PACK_TIER = { common: QUALITY_LADDER.green, rare: QUALITY_LADDER.blue, epic: QUALITY_LADDER.purple, legend: QUALITY_LADDER.gold, mythic: QUALITY_LADDER.red };
function packEntries(): PackEntry[] {
  const out: PackEntry[] = [];
  // 装备：背包未穿戴 + 全员已穿戴（标识归属），按品质/评分排序
  const worn: PackEntry[] = [];
  for (const hero of Object.values(save.heroes)) {
    for (const slot of GEAR.slots) {
      const piece = hero.equip?.[slot.id];
      if (!piece) continue;
      const q = qualityDef(piece.quality);
      worn.push({
        id: `worn:${hero.id}:${slot.id}`, cat: 'gear', name: pieceName(slot.id, piece),
        sub: `${slot.name} · ${q.name}装 +${piece.level}${piece.ascensionTier ? ` · 精炼${'I'.repeat(piece.ascensionTier)}` : ''}`,
        count: null, color: q.color, tier: piece.quality as QualityTier, lv: piece.level, icon: gearIcon(slot.id, q.color), badge: heroDef(hero.id).name,
        desc: `${STAT_LABEL[slot.stat]} +${pctText(pieceBonus(slot.id, piece))}${piece.refinement?.affix ? `，副词条 ${affixText(piece.refinement.affix)}` : ''}。${GEAR.sets.find((x) => x.id === piece.setId)?.name}套装件，强化/洗练/升阶都在武将详情的装备页里。`,
        source: '推图、精英关、历练、试炼塔掉落，或商城装备匣开出。',
        heroId: hero.id, gotoLabel: `去${heroDef(hero.id).name}详情强化`,
      });
    }
  }
  const bag = [...save.equipment.bag]
    .sort((a, b) => pieceScore(b.slot, b) - pieceScore(a.slot, a))
    .map((item): PackEntry => {
      const q = qualityDef(item.quality);
      const slot = GEAR.slots.find((x) => x.id === item.slot)!;
      return {
        id: `bag:${item.uid}`, cat: 'gear', name: pieceName(item.slot, item),
        sub: `${slot.name} · ${q.name}装 +${item.level}${item.ascensionTier ? ` · 精炼${'I'.repeat(item.ascensionTier)}` : ''}`,
        count: null, color: q.color, tier: item.quality as QualityTier, lv: item.level, icon: gearIcon(item.slot, q.color),
        badge: item.locked ? '已锁定' : item.refinement?.pending ? '待选词条' : undefined,
        desc: `${STAT_LABEL[slot.stat]} +${pctText(pieceBonus(item.slot, item))}${item.refinement?.affix ? `，副词条 ${affixText(item.refinement.affix)}` : ''}。${GEAR.sets.find((x) => x.id === item.setId)?.name}套装件，还在行囊里候着——去武将详情穿戴、洗练，或分解换铜钱。`,
        source: '推图、精英关、历练、试炼塔掉落，或商城装备匣开出。',
        goto: 'heroes:roster', gotoLabel: '去武将详情穿戴',
      };
    });
  out.push(...bag, ...worn);
  // 神兵：已锻造的进装备类
  for (const def of availableArtifacts(save.heroes)) {
    if (!isArtifactOwned(save.artifacts, def.id)) continue;
    const grade = save.artifacts.grades[def.id] ?? 0;
    const star = save.artifacts.stars[def.id] ?? 0;
    const lv = save.artifacts.levels[def.id] ?? 0;
    const gradeColors = ARTIFACT_GRADE_TIER.map((t) => QUALITY_LADDER[t]);
    const equippedBy = Object.entries(save.artifacts.equippedByHero).find(([, v]) => v === def.id)?.[0];
    out.push({
      id: `art:${def.id}`, cat: 'gear', name: def.name,
      sub: `神兵 · ${ARTIFACT.grades[grade].name} · ${star} 星 · Lv.${lv}`,
      count: null, color: gradeColors[Math.min(grade, 3)], tier: ARTIFACT_GRADE_TIER[Math.min(grade, 3)], lv: lv, icon: artifactIcon(grade, true, 40),
      badge: equippedBy ? heroDef(equippedBy).name : '未装备',
      desc: `${def.heroId ? `${heroDef(def.heroId).name}专属神兵` : '通用神兵'}。强化、升星、升格都在武将详情的神兵区，升星还解锁专属技能倍率阶梯。`,
      source: '神兵碎片 + 神兵材料锻造，材料来自推图、精英关、历练与材料副本。',
      heroId: equippedBy ?? def.heroId ?? undefined, goto: 'heroes:roster', gotoLabel: '去武将详情养成神兵',
    });
  }
  const stack = (e: PackEntry) => { if ((e.count ?? 0) > 0) out.push(e); };
  // 材料
  stack({ id: 'mat:artifactMaterial', cat: 'material', name: '神兵材料（玄铁）', sub: '神兵 · 洗练', count: save.expedition.materials, color: PACK_TIER.epic, tier: 'purple', icon: curIcon('artifactMaterial', 40),
    desc: '神兵锻造、升星、升格与装备洗练的通用材料。洗练一次吃 4 个，留够神兵升星的量再洗。', source: '历练结算、铁雨坞材料副本、讨伐结算、神秘商店。', goto: 'campaign:dungeons', gotoLabel: '去材料副本刷' });
  stack({ id: 'mat:artifactShard', cat: 'material', name: '神兵碎片', sub: '锻造 · 升星', count: save.artifactShards, color: PACK_TIER.rare, tier: 'blue', icon: curIcon('artifactShard', 40),
    desc: '锻造神兵与神兵升星的碎片。专属神兵锻造要 30 个，通用 15 个。', source: '推图掉落、精英关、试炼塔、历练、铁雨坞、周末会试。', goto: 'campaign:elite', gotoLabel: '去精英关刷' });
  stack({ id: 'mat:skillBook', cat: 'material', name: '技能书', sub: '升级武将技能', count: save.skillBooks, color: PACK_TIER.rare, tier: 'blue', icon: curIcon('skillBook', 40),
    desc: '在武将详情升级专属技能，提升技能倍率；SSR 技能升级到档位还有质变效果。', source: '演武场材料副本、活跃度/成就/战令/邮箱附件。', goto: 'campaign:dungeons', gotoLabel: '去演武场刷' });
  stack({ id: 'mat:training', cat: 'material', name: '教习札', sub: '抵升级铜钱', count: save.dungeons.trainingCredits, color: PACK_TIER.common, tier: 'green', icon: curIcon('silver', 40),
    desc: '材料副本演武场产出，在材料副本页给武将训练升级，抵扣升级铜钱。', source: '演武场材料副本。', goto: 'campaign:dungeons', gotoLabel: '去材料副本使用' });
  const giftMeta: [string, string, string][] = [
    ['travel-tea', '行旅茶', '蜀偏好'], ['whetstone', '砺刃石', '魏偏好'],
    ['river-note', '江灯笺', '吴偏好'], ['old-score', '旧谱签', '群偏好'],
  ];
  for (const [gid, label, pref] of giftMeta) {
    stack({ id: `gift:${gid}`, cat: 'material', name: label, sub: `好感 · ${pref}`, count: save.affinity.bag[gid as keyof typeof save.affinity.bag] ?? 0, color: PACK_TIER.epic, tier: 'purple', icon: curIcon('eventToken', 40),
      desc: '赠予武将涨好感：常礼 +8、阵营偏好 +12，全队每天最多送 2 份，解锁剧情与微小生命/防御加成。', source: '通关 3-8 后，每日首次材料本成功附赠一份（四本共享）。', goto: 'heroes:roster', gotoLabel: '去武将详情赠礼' });
  }
  // 碎片
  stack({ id: 'shard:choice', cat: 'shard', name: '自选武将碎片', sub: '升星 · 突破', count: save.shardChoice, color: PACK_TIER.legend, tier: 'gold', shard: true, icon: curIcon('shardChoice', 40),
    desc: '在任意武将详情里兑换成该武将碎片，升星、突破通用。优先留给主力 SSR。', source: '拓影谷材料副本、讨伐结算、成就/战令/累充累消。', goto: 'heroes:roster', gotoLabel: '去武将详情兑换' });
  for (const hero of Object.values(save.heroes).filter((h) => h.shards > 0)
    .sort((a, b) => b.shards - a.shards)) {
    const d = heroDef(hero.id);
    const tier = RARITY_TIER[d.rarity]; const color = QUALITY_LADDER[tier];
    out.push({
      id: `shard:${hero.id}`, cat: 'shard', name: `${d.name}碎片`, sub: `${d.faction} · ${d.rarity} · ${starOf(hero)} 星`,
      count: hero.shards, color, tier, shard: true, icon: curIcon('shard', 40),
      desc: `${d.name}升星与突破（觉醒换立绘）的材料。${nextStarCost(hero) !== null ? `下一星还差 ${Math.max(0, nextStarCost(hero)! - hero.shards)} 个` : '已满星，多余碎片可在货币兑换回收'}。`,
      source: '招募重复转化、挂机收益、自选碎片兑换。', heroId: hero.id, gotoLabel: `去${d.name}详情升星`,
    });
  }
  // 消耗品 / 货币
  stack({ id: 'use:ticket', cat: 'consume', name: '招募券', sub: '单抽优先消耗 · 10 张十连', count: save.tickets, color: PACK_TIER.legend, tier: 'gold', icon: curIcon('ticket', 40),
    desc: '招募时优先于元宝消耗，攒够 10 张可直接十连，保底照常累计。', source: '活跃度、成就、战令、累充累消、竞技周结算。', goto: 'summon:gacha', gotoLabel: '去招募' });
  const ev = eventState(save);
  stack({ id: 'use:eventToken', cat: 'consume', name: EVENT.currency.label, sub: `${EVENT.name}兑换`, count: ev.tokens, color: PACK_TIER.epic, tier: 'purple', icon: curIcon('eventToken', 40),
    desc: `在${EVENT.name}活动页兑换奖励，活动结束不结转，记得花完。`, source: `${EVENT.name}活动任务与活动关。`, goto: 'campaign:event', gotoLabel: '去活动兑换' });
  const st = staminaStatus(save);
  out.push({ id: 'use:stamina', cat: 'consume', name: '体力', sub: `当前 ${st.active}/${st.activeCap}${st.reserve ? ` · 储备 ${fmt(st.reserve)}` : ''}`, count: st.active + st.reserve, color: QUALITY_LADDER.green, tier: 'green', icon: curIcon('stamina', 40),
    desc: '推图、扫荡、材料本、历练都吃体力。自然恢复只到上限，溢出奖励进储备，消耗先扣当前槽。', source: '自然恢复、签到/任务、好友赠送、元宝购买、VIP 每日。', goto: 'campaign:main', gotoLabel: '去推图耗体力' });
  out.push({ id: 'use:ingot', cat: 'consume', name: '元宝', sub: '招募/礼包/买体力', count: save.ingots, color: PACK_TIER.legend, tier: 'gold', icon: curIcon('ingot', 40),
    desc: '硬通货：招募、商城礼包、买体力、神秘商店元宝格。模拟充值 1 元 = 10 元宝，假钱随便充。', source: '推图、签到任务、挂机、成就、模拟充值。', goto: 'summon:shop', gotoLabel: '去商城' });
  out.push({ id: 'use:coin', cat: 'consume', name: '铜钱', sub: '升级/强化/突破', count: save.coins, color: QUALITY_LADDER.orange, tier: 'orange', icon: curIcon('coin', 40),
    desc: '武将升级、装备强化、突破、洗练、神兵强化的日常货币，永远不够花。', source: '推图扫荡、照夜金山材料本、挂机收益、装备分解。', goto: 'campaign:dungeons', gotoLabel: '去金山刷铜钱' });
  return out;
}
const PACK_CATS: ['all' | PackCat, string][] = [['all', '全部'], ['gear', '装备'], ['material', '材料'], ['shard', '碎片'], ['consume', '消耗品']];
const PACK_EMPTY: Record<string, string> = {
  all: '行囊空空如也。去推图、打材料本，江湖的家当会一点点攒起来。',
  gear: '还没有装备。推图、精英关、历练都会掉，商城装备匣也能开出好货。',
  material: '暂无材料。材料副本四本分别产铜钱、技能书、自选碎片与神兵材料，每日各 2 次。',
  shard: '暂无碎片。招募抽到重复武将会转碎片，拓影谷材料本产自选碎片。',
  consume: '暂无消耗品。签到、日常任务与活跃度宝箱是招募券的主要来源。',
};
function viewBackpack(): string {
  const entries = packEntries();
  const shown = packCat === 'all' ? entries : entries.filter((e) => e.cat === packCat);
  const bagCount = save.equipment.bag.length;
  const wornCount = entries.filter((e) => e.id.startsWith('worn:')).length;
  const chips = PACK_CATS.map(([id, label]) => {
    const n = id === 'all' ? entries.length : entries.filter((e) => e.cat === id).length;
    return `<button class="pack-chip${packCat === id ? ' on' : ''}" data-action="pack-cat" data-id="${id}">${label}<span>${n}</span></button>`;
  }).join('');
  const cells = shown.map((e, i) => `<button class="pack-cell q-${e.tier ?? 'green'}${e.tier === 'red' || e.tier === 'gold' ? ' q-top' : ''}" data-action="pack-item" data-id="${esc(e.id)}" style="--qc:${e.color};animation-delay:${Math.min(i, 24) * 28}ms">
    ${e.badge ? `<span class="pack-badge">${esc(e.badge)}</span>` : ''}
    ${e.lv !== undefined ? `<span class="pack-lv">+${e.lv}</span>` : ''}
    ${e.shard ? '<span class="pack-shard">碎片</span>' : ''}
    <span class="pack-icon">${e.icon}</span>
    <span class="pack-name">${esc(e.name)}</span>
    <span class="pack-sub">${esc(e.sub)}</span>
    ${e.count !== null ? `<span class="pack-count">×${fmt(e.count)}</span>` : ''}
  </button>`).join('');
  return `<div class="pack-head">
    <div class="pack-title">江湖行囊</div>
    <div class="muted">装备 ${bagCount} 件在囊中 · ${wornCount} 件已穿戴 · 材料、碎片、消耗品一处看全，点格子看详情与去向。</div>
    <div class="pack-chips">${chips}</div>
  </div>
  ${shown.length ? `<div class="pack-grid">${cells}</div>` : `<div class="card pack-empty">${PACK_EMPTY[packCat]}</div>`}
  <p class="muted" style="margin-top:10px">已穿戴装备标着武将名字；锁定件不会被一键穿戴换下或分解。行囊只是把散在各系统的家当收拢展示，不改变任何数值与存档。</p>`;
}
function viewPackDetail(): string {
  const e = packEntries().find((x) => x.id === packItem);
  if (!e) return '';
  return `<div class="modal pack-modal" data-action="close-pack"><div class="sheet pack-sheet" data-stop="1">
    <div class="sheet-head"><button class="btn ghost small" data-action="close-pack">← ${battleView?.dropUid && e.id === `bag:${battleView.dropUid}` ? '回战果' : '返回行囊'}</button><span class="muted">物品详情</span></div>
    <div class="pack-detail-top">
      <span class="pack-detail-icon q-${e.tier ?? 'green'}${e.tier === 'red' || e.tier === 'gold' ? ' q-top' : ''}" style="--qc:${e.color}">${e.icon}</span>
      <div class="grow"><div class="pack-detail-name" style="color:${e.color}">${esc(e.name)}</div>
      <div class="muted">${esc(e.sub)}${e.badge ? ` · ${esc(e.badge)}` : ''}${e.count !== null ? ` · 持有 ×${fmt(e.count)}` : ''}</div></div>
    </div>
    <div class="card" style="margin-top:12px"><b>用途</b><div class="muted" style="margin-top:4px">${esc(e.desc)}</div></div>
    <div class="card"><b>来源</b><div class="muted" style="margin-top:4px">${esc(e.source)}</div></div>
    ${battleView?.dropUid && e.id === `bag:${battleView.dropUid}` ? (() => {
      const heroes = save.formation.filter((x): x is string => !!x && !!save.heroes[x]);
      const sel = dropEquipHero && heroes.includes(dropEquipHero) ? dropEquipHero : heroes[0];
      const prev = sel ? previewBattleDropEquip(save, battleView!.dropUid!, sel) : null;
      return `<div class="card" style="margin-top:12px"><b>穿给谁（先对比，确认才穿）</b>
      <div class="row wrap" style="margin-top:8px">${heroes.map((hid) => `<button class="btn ${hid === sel ? '' : 'ghost'} small" data-action="drop-equip-hero" data-id="${hid}">${esc(heroDef(hid).name)}</button>`).join('')}</div>
      ${prev && prev.ok ? `<div class="muted" style="margin-top:8px">${GEAR.slots.find((x) => x.id === prev.slot)?.name}：${prev.current ? esc(prev.current.name) : '（空）'} → ${esc(prev.proposedName)}<br/>战力 ${fmt(prev.before.power)} → ${fmt(prev.after.power)}${prev.addsStarterGear ? '（含补齐起始装）' : ''}<br/>套装：${prev.before.sets.map((x) => `${x.name}${x.active4 ? '4件' : '2件'}`).join('、') || '无激活'} → ${prev.after.sets.map((x) => `${x.name}${x.active4 ? '4件' : '2件'}`).join('、') || '无激活'}</div>
      <button class="btn" style="margin-top:10px" data-action="drop-equip-confirm" data-id="${sel}">确认穿给 ${esc(heroDef(sel!).name)}</button>`
      : `<div class="muted" style="margin-top:8px">${prev ? BATTLE_DROP_REASON[prev.reason] : '先布阵上阵武将'}</div>`}
      </div>`;
    })() : ''}
    <div class="row wrap">
      ${e.heroId ? `<button class="btn" data-action="pack-hero" data-id="${e.heroId}">${esc(e.gotoLabel ?? '查看武将')}</button>` : ''}
      ${e.goto ? `<button class="btn ${e.heroId ? 'ghost' : ''}" data-action="goto" data-id="${e.goto}">${esc(e.gotoLabel ?? '去使用')}</button>` : ''}
      <button class="btn ghost" data-action="close-pack">关闭</button>
    </div>
  </div></div>`;
}
function showGearShow(show: NonNullable<typeof gearShow>) {
  gearShow = show;
  playSound(show.intensity >= 3 ? 'crit' : show.intensity === 2 ? 'forge' : 'equip');
  buzz(show.intensity >= 3 ? [30, 50, 30, 50, 60] : show.intensity === 2 ? [25, 40, 35] : 25);
}
function viewGearShow(): string {
  const g = gearShow!;
  const particles = Array.from({ length: g.intensity * 8 }, (_, i) =>
    `<i style="left:${(i * 41 + 7) % 100}%;animation-delay:${(i % 7) * 0.16}s"></i>`).join('');
  return `<div class="gear-show i${g.intensity}" data-action="close-gear-show" style="--qc:${g.color}">
    <div class="gear-show-rays"></div>
    ${g.intensity >= 2 ? '<div class="gear-show-pillar left"></div><div class="gear-show-pillar right"></div>' : ''}
    <span class="sparkles">${particles}</span>
    <div class="gear-show-title">${esc(g.title)}</div>
    <div class="gear-show-ring"><span class="gear-show-icon">${gearIcon(g.slot, g.color)}</span></div>
    <div class="gear-show-name">${esc(g.name)}</div>
    <div class="gear-show-lines">${g.lines.map((l, i) => `<div style="animation-delay:${0.35 + i * 0.22}s">${esc(l)}</div>`).join('')}</div>
    ${g.powerDelta !== 0 ? `<div class="gear-show-power ${g.powerDelta > 0 ? 'up' : 'down'}">战力 ${g.powerDelta > 0 ? '+' : ''}${fmt(g.powerDelta)}</div>` : ''}
    <div class="summon-skip">点击任意处继续</div>
  </div>`;
}

function viewMoreHub(): string {
  const activity = activityState(save);
  const sd = sevenDayStatus(save);
  const bp = battlePassStatus(save);
  const achClaimable = achievementProgress(save).filter((a) => a.claimable).length;
  return `<h2>更多</h2><div class="hub-grid">
    ${hubEntry('more:backpack', '囊', '江湖行囊', `装备 ${save.equipment.bag.length} 件在囊中 · 材料/碎片/消耗品一处看全`)}
    ${sd.visible ? hubEntry('more:sevenday', '七', '新手七日目标', `第 ${sd.day}/7 天${sd.claimableCount ? ` · ${sd.claimableCount} 项可领取` : ''}`, 'sevenday') : ''}
    ${hubEntry('more:battlepass', '令', '江湖战令', bp.upcoming ? `${new Date(bp.startsAt).getMonth() + 1}月${new Date(bp.startsAt).getDate()}日开门 · 双周一期` : `第 ${bp.season + 1} 期 · ${bp.level}/6 级 · ${bp.xp}/${bp.xpMax} XP${bp.claimableCount ? ` · ${bp.claimableCount} 项可领取` : ''}`, 'battlepass')}
    ${(() => { const mb = mailboxStatus(save); return hubEntry('more:mailbox', '信', '江湖邮箱', mb.unread ? `${mb.unread} 封未读${mb.claimable ? ` · ${mb.claimable} 份附件可领` : ''}` : mb.claimable ? `${mb.claimable} 份附件可领` : mb.rows.length ? `${mb.rows.length} 封信件 · 无未读` : '版本与结算通知 · 暂无信件', 'mailbox'); })()}
    ${(() => { const g = guildStatus(save); return hubEntry('more:guild', '军', '照夜军', !g.unlocked ? '通关 4-8 开放 · 单机模拟军团' : !g.joined ? '8 名模拟成员 · 点进来加入' : `Lv.${g.level} · 军团币 ${g.guildCoins} · 我的贡献 ${g.contribution}`); })()}
    ${(() => { const w = worldChannelStatus(save); return hubEntry('more:channel', '闻', '江湖频道', !w.unlocked ? `通关 ${w.unlockStage} 开放 · 每日一刊传闻闲聊` : `单机模拟 · 今日「${w.theme ?? ''}」刊 · 传闻与闲聊`); })()}
    ${hubEntry('more:mystery', '秘', '神秘商店', mysteryShopStatus(save).unlocked ? '每日三格折扣货 · 每天换货' : '通关第 1 章开放')}
    ${hubEntry('more:daily', '日', '日常', save.signIn.lastDate === todayKey() ? '今日已签到 · 任务/挂机/体力' : '今日未签到 · 任务/挂机/体力', 'daily')}
    ${hubEntry('more:activity', '活', '每日活跃度', `${activity.points}/100 点${activity.chests.some((c) => c.claimable) ? ' · 宝箱可领' : ''}`, 'activity')}
    ${hubEntry('more:achievements', '成', '成就', achClaimable ? `${achClaimable} 项可领取` : '135 项长线目标 · 纪念点只记荣誉', 'achievements')}
    ${(() => { const lb = aiLeaderboardStatus(save); return hubEntry('more:leaderboard', '榜', '江湖风云榜', `单机模拟 · 战力第 ${lb.boards.power.playerRank} 名 · 塔第 ${lb.boards.tower.playerRank} 名`); })()}
    ${(() => { const fs = friendStatus(save); const ready = fs.people.filter((x) => x.inbox === 'ready').length; return hubEntry('more:friends', '友', '好友模拟', !fs.unlocked ? `通关 ${fs.unlockStage} 开放` : `单机模拟 · 好友 ${fs.people.filter((x) => x.friend).length}/${fs.maxFriends}${ready ? ` · ${ready} 封体力可领` : ''}`); })()}
    ${hubEntry('more:exchange', '兑', '货币兑换', '固定汇率 · 碎片回收')}
    ${hubEntry('more:settings', '设', '存档与设置', '导出/导入 · 音效 · 关于' + (GM ? ' · GM' : ''))}
  </div>`;
}
function viewRoute(): string {
  if (tab === 'home') return viewHome();
  if (tab === 'campaign') {
    switch (sub) {
      case 'main': return subPage('主线推图', viewStages('main'));
      case 'elite': return subPage('精英关', viewStages('elite'));
      case 'tower': return subPage('试炼塔', viewStages('tower'));
      case 'dungeons': return subPage('材料副本', viewDungeons());
      case 'weekend': return subPage('周末三路会试', viewWeekendDungeon());
      case 'expedition': return subPage('江湖历练', viewExpedition());
      case 'boss': return subPage('讨伐首领', viewBoss());
      case 'arena': return subPage('AI 竞技场', viewArena('arena'));
      case 'event': return subPage(EVENT.name, viewArena('event'));
      default: return viewCampaignHub();
    }
  }
  if (tab === 'heroes') {
    const cur = sub === 'formation' || sub === 'codex' ? sub : 'roster';
    return segmented([['roster', '我的武将'], ['formation', '布阵'], ['codex', '图鉴']], cur)
      + (cur === 'formation' ? viewFormation() : cur === 'codex' ? viewHeroes('codex') : viewHeroes('roster'));
  }
  if (tab === 'summon') {
    const cur = sub === 'shop' ? 'shop' : 'gacha';
    return segmented([['gacha', '招募'], ['shop', '商城']], cur) + (cur === 'shop' ? viewShop() : viewGacha());
  }
  switch (sub) {
    case 'sevenday': return subPage('新手七日目标', viewSevenDay());
    case 'battlepass': return subPage('江湖战令', viewBattlePass());
    case 'mailbox': return subPage('江湖邮箱', viewMailbox());
    case 'guild': return subPage('照夜军', viewGuild());
    case 'channel': return subPage('江湖频道', viewWorldChannel());
    case 'mystery': return subPage('神秘商店', viewMysteryShop());
    case 'daily': return subPage('日常', viewDaily());
    case 'activity': return subPage('每日活跃度', viewActivity());
    case 'achievements': return subPage('成就', viewAchievements());
    case 'leaderboard': return subPage('江湖风云榜', viewLeaderboard());
    case 'friends': return subPage('好友模拟', viewFriends());
    case 'backpack': return subPage('江湖行囊', viewBackpack());
    case 'exchange': return subPage('货币兑换', viewExchange());
    case 'settings': return subPage('存档与设置', viewMore());
    default: return viewMoreHub();
  }
}

function viewHome(): string {
  const owned = Object.values(save.heroes).sort((a, b) => heroPower(b) - heroPower(a));
  const featured = owned[0];
  const vip = vipLevel(save);
  const claimable = claimableCount();
  const idle = idleAccrual(save);
  const arenaLeft = Math.max(0, ARENA.dailyLimit - arenaDailyState(save.arena, Date.now()).challenges);
  const nextStage = STAGES.find((s) => !save.clearedStages.includes(s.id) && stageUnlocked(s));
  const focus = focusNow();
  const firstCh = focus.kind !== 'normal';
  const entry = (route: string, icon: string, name: string, status: string, dotKey?: string) =>
    `<button class="lobby-entry" data-action="goto" data-id="${route}"><span class="lobby-icon">${icon}</span><span class="lobby-name">${name}</span><span class="lobby-status">${status}</span>${!firstCh && dotKey && subDot(dotKey) ? '<i class="dot"></i>' : ''}</button>`;
  const gotoEntry = entry;
  // v1.8.8 大厅定版（F 成熟手游骨架+G 字阶克制）：功能入口围四边，
  // 统一深蓝底座+描金边+金色线图标+白字标签+角标/红点，状态进 aria-label，红点口径不变
  const FN_ICON: Record<string, string> = {
    daily: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M8 15h3"/>',
    pack: '<path d="M5 8h14l-1.5 12h-11z"/><path d="M9 8V6a3 3 0 0 1 6 0v2M9 13h6"/>',
    shop: '<path d="M4 9l1.5-4h13L20 9M4 9v11h16V9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M9.5 20v-6h5v6"/>',
    heroes: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.6 4-5.4 7-5.4s5.6 1.8 7 5.4"/>',
    recruit: '<path d="M12 3l2.2 5.6L20 10l-5.8 1.4L12 17l-2.2-5.6L4 10l5.8-1.4z"/>',
    campaign: '<path d="M5 19L17 7M14 4l6 6M19 5l-4 1 3 3 1-4zM5 15l4 4"/>',
    formation: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="8.5" y="13" width="7" height="7" rx="1.5"/>',
    guild: '<path d="M5 21V4"/><path d="M5 5h12l-3 3.5L17 12H5"/>',
  };
  const fnEntry = (route: string, icon: string, name: string, status: string, dotKey?: string, badge?: string) =>
    `<button class="fn-entry" data-action="goto" data-id="${route}" aria-label="${name} · ${status.replace(/<[^>]+>/g, '')}"><span class="fn-base"><svg class="fn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${FN_ICON[icon]}</svg></span><span class="fn-name">${name}</span>${badge ? `<i class="fn-badge">${badge}</i>` : (!firstCh && dotKey && subDot(dotKey) ? '<i class="dot"></i>' : '')}</button>`;
  const guild = guildStatus(save);
  const boss = bossView(save, Date.now());
  const activity = activityState(save);
  const dungeons = dungeonState(save);
  const dungeonLeft = dungeons.dungeons.reduce((n, d) => n + d.remaining, 0);
  const ident = identityStatus(save);
  const mainCta = focus.kind !== 'normal' ? (() => { const st = STAGES.find((x) => x.id === focus.stageId)!;
      if (focus.kind === 'formation') return `<button class="btn scene-cta" data-action="home-fill-formation" data-id="${st.id}">${esc(st.name)} · 已上阵 ${focus.deployed}/5<small>补齐上阵 →</small></button>`;
      if (focus.kind === 'reward') return `<button class="btn scene-cta" data-action="goto" data-id="more:daily">去领 ${fmt(focus.reward.coins)} 铜钱 · 给${esc(heroDef(focus.upgradeHeroId).name)}升一级<small>${esc(st.name)} · 已上阵 ${focus.deployed}/5 · 还差 ${fmt(focus.shortBy)} 铜钱</small></button>`;
      if (focus.reason === 'stamina_short') return `<button class="btn scene-cta" data-action="recruit-place-return" data-id="${st.id}">${esc(st.name)} · 还差 ${focus.staminaCost - focus.stamina} 体力<small>查看关卡 →</small></button>`;
      return `<button class="btn scene-cta" data-action="recruit-place-return" data-id="${st.id}">${focus.reason === 'retry' ? `回到 ${esc(st.name)}` : focus.deployed < 5 ? `前往 ${esc(st.name)}` : `继续 ${esc(st.name)}`}<small>已上阵 ${focus.deployed}/5</small></button>`; })()
    : nextStage ? (() => { const deployed = save.formation.filter(Boolean).length; const bench = Object.keys(save.heroes).filter((id) => !save.formation.includes(id)).length;
      return deployed < 5 && bench > 0
        ? `<button class="btn scene-cta" data-action="home-fill-formation" data-id="${nextStage.id}">${esc(nextStage.name)} · 已上阵 ${deployed}/5<small>补齐上阵 →</small></button>`
        : `<button class="btn scene-cta" data-action="goto" data-id="campaign:main">${deployed < 5 ? `前往 ${esc(nextStage.name)}` : `继续 ${esc(nextStage.name)}`}<small>已上阵 ${deployed}/5 · 阵容战力 ${fmt(teamPower())}</small></button>`; })()
    : '<span class="badge scene-cta-badge">主线已通关 · 江湖任逍遥</span>';
  return `${dayRolledOver ? `<div class="card row daily-reset"><div class="grow"><b>新的一天，江湖刷新</b>
    <div class="muted">签到、每日任务、竞技场与历练次数、VIP/月卡每日奖励都已重置，先一键领取再出发。</div></div>
    <button class="btn ghost small" data-action="dismiss-daily">知道了</button></div>` : ''}
  <div class="scene" ${ident.frame?.color ? `style="box-shadow:0 0 26px ${ident.frame.color}66,inset 0 0 0 2px ${ident.frame.color}88"` : ''}>
    <img class="scene-bg" data-scene="lobby" alt="" style="opacity:0" />
    <div class="scene-shade"></div>
    <div class="scene-top">
      <div class="scene-lordbox">
        <span class="scene-avatar" ${ident.frame?.color ? `style="border-color:${ident.frame.color};box-shadow:0 0 12px ${ident.frame.color}88"` : ''}>${featured ? portraitImg(displayPortraitId(featured.id)) : '<span class="scene-avatar-empty">主</span>'}</span>
        <span class="scene-lordmeta"><span class="scene-lord">主公 · VIP ${vip.level}${ident.title ? ` <span class="title-badge">${esc(ident.title.name)}</span>` : ''}${ident.frame ? ` <span class="badge" style="border:1px solid ${ident.frame.color ?? 'currentColor'}">${esc(ident.frame.name)}</span>` : ''}</span>
        <span class="scene-power"><small>战力</small> <b>${fmt(teamPower())}</b> · ${owned.length}/${HEROES.length} 将 · 通关 ${save.clearedStages.length}/${STAGES.length}</span></span>
      </div>
    </div>
    ${featured ? `<div class="scene-ring" aria-hidden="true"></div><div class="scene-hero" data-action="detail" data-id="${featured.id}">${portraitSVG(heroDef(featured.id))}${portraitImg(displayPortraitId(featured.id))}</div>
    <div class="scene-hero-plate"><span class="scene-hero-name">${esc(heroDef(featured.id).name)}${awakeningRank(featured) >= 1 ? ' <span class="badge awk-badge-inline">觉醒</span>' : ''}</span>
    <span class="scene-hero-sub">${heroDef(featured.id).faction} · ${heroDef(featured.id).rarity} · Lv.${featured.level} · ${starOf(featured)} 星 · 战力 ${fmt(heroPower(featured))}</span></div>`
    : '<div class="scene-hero-plate"><span class="scene-hero-name">江湖未启</span><span class="scene-hero-sub">还没有武将，去酒馆招募吧</span></div>'}
    <div class="scene-places left">
      ${fnEntry('more:daily', 'daily', '日常', save.signIn.lastDate === todayKey() ? '今日已签到' : '今日未签到', 'daily', !firstCh && claimable > 0 ? String(claimable) : undefined)}
      ${fnEntry('more:backpack', 'pack', '行囊', `装备 ${save.equipment.bag.length} 件`)}
      ${fnEntry('summon:shop', 'shop', '商城', `VIP ${vip.level} · 累充 ¥${shopState(save).totalSpent}${cumulativeStatus(save).some((t) => t.reached && !t.claimed) ? ' · 累充可领' : ''}${spendingStatus(save).claimableCount ? ` · 累消 ${spendingStatus(save).claimableCount} 档可领` : ''}`, 'shop')}
      ${fnEntry('heroes:roster', 'heroes', '武将', `${owned.length} 名在麾下`, 'roster')}
    </div>
    <div class="scene-places right">
      ${fnEntry('summon:gacha', 'recruit', '招募', `最迟 ${mainPityStatus(save).ssr.remaining} 抽必出 SSR`, undefined, !firstCh && mainPityStatus(save).ssr.remaining <= 10 ? '!' : undefined)}
      ${fnEntry('campaign', 'campaign', '战役', `历练 ${expeditionLeft()} · 竞技 ${arenaLeft}${nextStage ? ` · 下一关 ${esc(nextStage.name)}` : ' · 主线通关'}`, undefined, !firstCh && arenaLeft > 0 ? String(arenaLeft) : undefined)}
      ${fnEntry('heroes:formation', 'formation', '布阵', `战力 ${fmt(teamPower())}`)}
      ${fnEntry('more:guild', 'guild', '军团', !guild.unlocked ? '通关 4-8 开放 · 单机模拟' : !guild.joined ? '8 名模拟成员等你加入' : `照夜军 Lv.${guild.level} · 军团币 ${guild.guildCoins}`)}
    </div>
    <div class="scene-foot">
      <div class="scene-today"><span class="scene-today-text"><b>今日待办</b> ${claimable > 0 ? `${claimable} 项奖励可领` : '奖励都领完了'}${idle.coins > 0 ? ` · 挂机 ${idle.hours.toFixed(1)} 小时` : ''}<br/><small>讨伐剩 ${boss.attemptsLeft} 刀${boss.pending.length ? ` · ${boss.pending.length} 份结算待领` : ''} · 活跃度 ${activity.points}/100 · 材料本剩 ${dungeonLeft} 次</small></span>
      <button class="btn ${firstCh ? 'ghost small' : 'small'}" data-action="claim-all" ${claimable > 0 ? '' : 'disabled'}>一键领取</button></div>
      ${mainCta}
    </div>
  </div>
  <div class="row wrap" style="margin:12px 0">
    <button class="btn ghost small" data-action="goto" data-id="more:daily">签到/任务${!firstCh && subDot('daily') ? ' ●' : ''}</button>
    <button class="btn ghost small" data-action="goto" data-id="more:activity">活跃度 ${activity.points}/100${!firstCh && subDot('activity') ? ' ●' : ''}</button>
    <button class="btn ghost small" data-action="goto" data-id="campaign:boss">讨伐 ${boss.attemptsLeft} 刀${!firstCh && subDot('boss') ? ' ●' : ''}</button>
    <button class="btn ghost small" data-action="goto" data-id="campaign:dungeons">材料本 ${dungeonLeft} 次</button>
    <button class="btn ghost small" data-action="goto" data-id="more">更多 · 成就/兑换/存档</button>
  </div>
  <h2>江湖新事</h2>
  <div class="lobby-grid">
    ${sevenDayStatus(save).visible ? gotoEntry('more:sevenday', '七', '新手七日目标', `第 ${sevenDayStatus(save).day}/7 天${sevenDayStatus(save).claimableCount ? ` · ${sevenDayStatus(save).claimableCount} 项可领取` : ' · 领齐拿大奖'}`, 'sevenday') : ''}
    ${(() => { const bp = battlePassStatus(save); return gotoEntry('more:battlepass', '令', '江湖战令', bp.upcoming ? `${new Date(bp.startsAt).getMonth() + 1}月${new Date(bp.startsAt).getDate()}日开门` : `第 ${bp.season + 1} 期 ${bp.level}/6 级${bp.claimableCount ? ` · ${bp.claimableCount} 项可领取` : ` · ${bp.xp}/${bp.xpMax} XP`}`, 'battlepass'); })()}
    ${(() => { const mb = mailboxStatus(save); return gotoEntry('more:mailbox', '信', '江湖邮箱', mb.unread ? `${mb.unread} 封未读${mb.claimable ? ` · ${mb.claimable} 份附件可领` : ''}` : mb.claimable ? `${mb.claimable} 份附件可领` : '版本信与周结算通知', 'mailbox'); })()}
    ${(() => { const g = guildStatus(save); return gotoEntry('more:guild', '军', '照夜军', !g.unlocked ? '通关 4-8 开放 · 单机模拟' : !g.joined ? '8 名模拟成员等你加入' : `Lv.${g.level} · 军团币 ${g.guildCoins} · 捐献换周货架`); })()}
    ${(() => { const w = worldChannelStatus(save); return gotoEntry('more:channel', '闻', '江湖频道', !w.unlocked ? `通关 ${w.unlockStage} 开放 · 单机模拟` : `单机模拟 · 今日「${w.theme ?? ''}」刊`); })()}
    ${gotoEntry('more:mystery', '秘', '神秘商店', mysteryShopStatus(save).unlocked ? '今日三格折扣货 · 每天换货' : '通关第 1 章开放')}
    ${gotoEntry('campaign:boss', '讨', '讨伐首领', `${boss.boss.name} · 剩 ${boss.attemptsLeft} 刀${boss.rank ? ` · 第 ${boss.rank} 名` : ''}`, 'boss')}
    ${gotoEntry('campaign:dungeons', '材', '材料副本', `今日剩 ${dungeonLeft} 次 · 教习札 ${dungeons.trainingCredits}`)}
    ${(() => { const w = weekendDungeonStatus(save); return gotoEntry('campaign:weekend', '周', '周末三路会试', !w.unlocked ? `通关第 ${w.unlockChapter} 章开放` : w.claimedRoute ? '本周已领一箱' : w.open ? `开放中 · 剩 ${w.remaining} 次 · 缺哪种选哪路` : '周六开门 · 一周一箱按缺口选'); })()}
    ${(() => { const lb = aiLeaderboardStatus(save); return gotoEntry('more:leaderboard', '榜', '江湖风云榜', `单机模拟 · 战力第 ${lb.boards.power.playerRank} · 竞技第 ${lb.boards.arena.playerRank}`); })()}
    ${(() => { const fs = friendStatus(save); const ready = fs.people.filter((x) => x.inbox === 'ready').length; return gotoEntry('more:friends', '友', '好友模拟', !fs.unlocked ? `通关 ${fs.unlockStage} 开放` : ready ? `${ready} 封体力可一键领 · 历练可借将` : `好友 ${fs.people.filter((x) => x.friend).length}/${fs.maxFriends} · 送体力/历练借将`); })()}
    ${gotoEntry('more:activity', '活', '活跃度', `${activity.points}/100 点${activity.chests.some((c) => c.claimable) ? ' · 宝箱可领' : ''}`, 'activity')}
    ${gotoEntry('more:achievements', '成', '成就', `${achievementProgress(save).filter((a) => a.claimable).length} 项可领取`, 'achievements')}
  </div>
  <p class="muted" style="margin-top:12px">每日节奏：大厅一键领取 → 讨伐出刀 → 材料副本 → 历练/竞技 → 推图扫荡耗体力 → 养成主力。</p>`;}
function viewMailbox(): string {
  const mb = mailboxStatus(save);
  const fmtT = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const head = `<div class="card"><div class="row"><div class="grow"><b>江湖邮箱 · ${mb.rows.length}/${mb.capacity} 封</b>${mb.unread ? ` <span class="badge" style="color:var(--gold)">${mb.unread} 封未读</span>` : ''}${mb.claimable ? ` <span class="badge" style="color:var(--gold)">${mb.claimable} 份附件可领</span>` : ''}
    <div class="muted">单机系统信件：版本公告与竞技周结算通知。读信不领附件，领取附件会自动置已读；签到、战令、竞技赛季等奖励仍从原页面领取，周结算信只是通知、不发周奖。信件到期自动清理，未领附件过期不补发；最多保留 ${mb.capacity} 封，未过期待领附件不会被挤掉。</div>
    ${mb.clockBlocked ? '<div class="muted" style="color:var(--red,#e66);margin-top:6px">检测到设备时间早于上次同步，投递、读信与领取暂停；把时间调回正常后重新进入邮箱。</div>' : ''}</div>
    <button class="btn" data-action="claim-mail-all" ${mb.claimable ? '' : 'disabled'}>一键领附件${mb.claimable ? `（${mb.claimable}）` : ''}</button></div></div>`;
  if (!mb.rows.length) return head + `<div class="card muted">暂无信件。通关 4-8 后会收到本期版本信（附 1 本技能书，14 天有效）；竞技周结算后也会在这里收到通知（7 天有效，无附件）。旧档不补发历史信件。</div>`;
  return head + mb.rows.map((row) => `<div class="card${row.read && !row.claimable ? ' bp-locked' : ''}">
    <div class="row"><div class="grow"><b>${esc(row.title)}</b>
    ${!row.read ? ' <span class="badge" style="color:var(--gold)">未读</span>' : ' <span class="badge">已读</span>'}
    ${row.attachment ? (row.claimed ? ' <span class="badge">附件已领</span>' : ` <span class="badge" style="color:var(--gold)">附件 ${curIcon('skillBook', 14)}技能书 ×${row.attachment.skillBooks} 待领</span>`) : ' <span class="badge">通知 · 无附件</span>'}
    <div class="muted">${fmtT(row.deliveredAt)} 送达 · ${fmtT(row.expiresAt)} 到期（本地时间）</div>
    ${row.read ? `<div style="margin-top:6px">${esc(row.body)}</div>` : '<div class="muted" style="margin-top:6px">未读信件，点「读信」查看正文；附件可直接领取，不必先读。</div>'}
    </div></div>
    <div class="row wrap" style="margin-top:10px">
    ${!row.read ? `<button class="btn ghost small" data-action="read-mail" data-id="${esc(row.id)}" ${mb.clockBlocked ? 'disabled' : ''}>读信</button>` : ''}
    ${row.attachment && !row.claimed ? `<button class="btn small" data-action="claim-mail" data-id="${esc(row.id)}" ${row.claimable ? '' : 'disabled'}>领附件 · 技能书 ×${row.attachment.skillBooks}</button>` : ''}
    ${row.destination ? `<button class="btn ghost small" data-action="goto" data-id="${esc(row.destination)}">去竞技场领周奖</button>` : ''}
    </div></div>`).join('');
}


function viewGuild(): string {
  const g = guildStatus(save);
  const quoteId = g.quote ? `${g.quote.date}:${g.quote.revision}` : '';
  const reasonText = (r: string | null) => r === 'level' ? '军团等级未到' : r === 'daily_limit' ? '今日已捐' : r === 'weekly_limit' ? '本周已兑' : r === 'balance' ? '余额不足' : r === 'clock' ? '时间回拨冻结' : r === 'not_joined' ? '先入团' : r === 'locked_stage' ? '通关 4-8 开放' : '';
  const head = `<div class="card"><div class="row"><div class="grow"><b>照夜军 · Lv.${g.level}</b> <span class="badge">单机模拟 · 非真实玩家</span>
    <div class="muted">${g.joined ? `军团经验 ${g.xp}${g.nextXp ? ` / ${g.nextXp}（升 Lv.${g.level + 1}）` : '（已满级）'} · 我的贡献 ${g.contribution} · 成员累计 ${g.npcXp} · 军团币 ${g.guildCoins}` : '8 名模拟成员（风云榜同一批江湖人物），通关 4-8 后可手动加入；不联网、不聊天、不踢人、没有每日强制任务。'}</div>
    <div class="muted" style="margin-top:4px">成员每天各自贡献（只记你到访当天，不补历史、不看你的充值）；你捐献得军团币与贡献，军团币在固定周货架换材料（每周一刷新、每格一次、余额可跨周攒）。捐献不计累消/活跃/战令，元宝档纯自愿。</div>
    ${g.clockBlocked ? '<div class="muted" style="color:var(--red,#e66);margin-top:6px">检测到设备时间早于军团记录，捐献与兑换冻结；把时间调回正常后重新进入。</div>' : ''}</div>
    ${g.unlocked && !g.joined ? `<button class="btn" data-action="join-guild" ${g.clockBlocked ? 'disabled' : ''}>加入照夜军</button>` : ''}</div></div>`;
  const members = `<h2>模拟成员 · 今日贡献 ${g.npcToday}</h2><div class="card">${g.members.map((m) => `<div class="row"><div class="grow">${esc(m.name)}</div><span class="muted">今日 +${m.contribution}</span></div>`).join('')}</div>`;
  const donations = `<h2>今日捐献</h2>` + g.donations.map((d) => `<div class="card${d.reason ? ' bp-locked' : ''}"><div class="row"><div class="grow"><b>${d.currency === 'coins' ? '铜钱捐献' : '元宝捐献'}</b> <span class="badge">Lv.${d.level} 解锁</span>
    <div class="muted">支付 ${d.currency === 'coins' ? curIcon('coin', 14) + '铜钱' : curIcon('ingot', 14) + '元宝'} ${fmt(d.cost)}（你现有 ${fmt(d.currency === 'coins' ? save.coins : save.ingots)}）→ 军团币 +${d.guildCoins} · 贡献 +${d.contribution} · 每日一次${d.reason ? ` · ${reasonText(d.reason)}` : ''}</div></div>
    <button class="btn small" data-action="donate-guild" data-id="${d.id}:${quoteId}" ${d.reason ? 'disabled' : ''}>${d.reason === 'daily_limit' ? '今日已捐' : '捐献'}</button></div></div>`).join('');
  const shelf = `<h2>军团商店 · 本周货架</h2>` + g.shelf.map((o) => `<div class="card${o.reason ? ' bp-locked' : ''}"><div class="row"><div class="grow"><b>${esc(o.name)} ×${o.quantity}</b> <span class="badge">Lv.${o.level} 解锁</span>
    <div class="muted">军团币 ${o.cost}（你现有 ${g.guildCoins}）· 每周限兑 1 次 · 周一刷新不补货${o.reason ? ` · ${reasonText(o.reason)}` : ''}</div></div>
    <button class="btn small" data-action="buy-guild" data-id="${o.id}:${quoteId}" ${o.reason ? 'disabled' : ''}>${o.reason === 'weekly_limit' ? '本周已兑' : '兑换'}</button></div></div>`).join('');
  return head + members + donations + shelf;
}

function viewWorldChannel(): string {
  const w = worldChannelStatus(save);
  const head = `<div class="card"><div class="row"><div class="grow"><b>江湖频道${w.theme ? ` · 今日「${esc(w.theme)}」刊` : ''}</b> <span class="badge">单机模拟 · 非真实玩家</span>
    <div class="muted">${w.unlocked ? `${w.date ?? ''} · 开档第 ${w.day ?? '-'} 天 · 每日一刊：2 条传闻、4 条闲聊、2 条与你进度（${esc(w.milestone.label)}）呼应的话，本地午夜换刊、离线不补旧刊。发言人是风云榜同一批具名江湖人物；这里不联网、不能发言点赞、没有在线人数，也没有任何奖励——纯看江湖人气。` : `通关 ${w.unlockStage} 后开放：每日一刊江湖传闻与具名人物闲聊，纯氛围、无奖励。`}</div>
    ${w.clockBlocked && w.unlocked ? '<div class="muted" style="color:var(--red,#e66);margin-top:6px">检测到设备日期早于上次记录，继续显示上次刊期；把时间调回正常后重新进入即换当期刊。</div>' : ''}</div></div></div>`;
  if (!w.unlocked) return head + `<div class="card muted">尚未开放。先通关 ${w.unlockStage}，江湖频道自会开张。</div>`;
  if (!w.messages.length) return head + `<div class="card muted">今日暂无刊期（设备日期异常时不生成更早的刊）。把时间调回正常后重新进入。</div>`;
  const kindBadge = (m: typeof w.messages[number]) => m.kind === 'rumor' ? '传闻' : m.kind === 'progress' ? (m.tone === 'congratulation' ? '祝贺' : '试阵邀请') : '闲聊';
  return head + w.messages.map((m) => `<div class="card${m.kind === 'progress' ? '" style="border-color:var(--gold)' : ''}">
    <div class="row"><div class="grow"><b>${esc(m.author.name)}</b>${m.author.simulated ? ' <span class="badge">模拟人物</span>' : ''} <span class="badge">${kindBadge(m)}</span>
    <div style="margin-top:6px">${esc(m.text)}</div></div></div></div>`).join('')
    + `<p class="muted" style="margin-top:12px">明日午夜换下一期（八期主题轮转）。频道只记你最近打开的日期，不保存发言，也不影响任何进度。</p>`;
}

function viewSevenDay(): string {
  const sd = sevenDayStatus(save, Date.now());
  if (!sd.visible) return `<div class="card muted">${sd.status === 'expired' ? '七日目标已结束，已领取的奖励不会收回。' : '七日目标大奖已领取，初入江湖，礼成。'}</div>`;
  const ends = sd.endsAt ? new Date(sd.endsAt) : null;
  const endsText = ends ? `${ends.getMonth() + 1}月${ends.getDate()}日 00:00` : '';
  const row = (g: typeof sd.goals[number]) => `<div class="card">
    <div class="row"><div class="grow"><b>第 ${g.day} 天 · ${esc(g.title)}</b>${g.claimed ? ' <span class="badge">已领取</span>' : g.claimable ? ' <span class="badge">可领取</span>' : !g.unlocked ? ` <span class="badge">第 ${g.day} 天解锁</span>` : ''}
    <div class="muted">${esc(g.description)} · 进度 ${Math.min(g.value, g.target)}/${g.target} · 奖励 ${rewardText(g.reward)}</div>
    <div class="star-bar" style="margin-top:6px"><i style="width:${Math.round(Math.min(g.value, g.target) / g.target * 100)}%"></i></div></div>
    ${g.claimable ? `<button class="btn small" data-action="claim-sevenday" data-id="${g.id}">领取</button>`
      : !g.claimed && g.unlocked && !g.completed ? `<button class="btn ghost small" data-action="goto" data-id="${g.destination}">去完成</button>` : ''}</div></div>`;
  const gp = sd.grandPrize;
  return `<div class="card row"><div class="grow"><b>初入江湖 · 第 ${sd.day}/7 天</b>
    <div class="muted">每天解锁一个目标，提前达成的到那天即可领，往期目标在第 7 天结束前都能补领；第 7 天领齐七项拿大奖。截止 ${endsText}（本地时间），过期不补发。</div></div>
    <button class="btn" data-action="claim-sevenday-all" ${sd.claimableCount ? '' : 'disabled'}>一键领取${sd.claimableCount ? `（${sd.claimableCount}）` : ''}</button></div>
  ${sd.goals.map(row).join('')}
  <div class="card" style="border-color:var(--gold)"><div class="row"><div class="grow"><b>大奖 · ${esc(gp.title)}</b>${gp.claimed ? ' <span class="badge">已领取</span>' : gp.claimable ? ' <span class="badge">可领取</span>' : ''}
    <div class="muted">${esc(gp.description)} · 已领 ${gp.value}/${gp.target} 项 · 奖励 ${rewardText(gp.reward)}${gp.unlocked ? '' : ' · 第 7 天解锁'}</div>
    <div class="star-bar" style="margin-top:6px"><i style="width:${Math.round(gp.value / gp.target * 100)}%"></i></div></div>
    ${gp.claimable ? `<button class="btn small" data-action="claim-sevenday" data-id="${gp.id}">领取大奖</button>` : ''}</div></div>`;
}

function viewBattlePass(): string {
  const bp = battlePassStatus(save, Date.now());
  const fmtDate = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日 00:00`; };
  if (bp.upcoming) return `<div class="card"><b>江湖战令 · ${fmtDate(bp.startsAt)}开门</b>
    <div class="muted" style="margin-top:6px">每两周一期（周一本地时间 00:00 换期），共 6 级、每级 90 XP。经验来自每日活跃度：签到、日常任务、推图/扫荡、招募、历练、竞技的活跃点数 1 点 = 1 XP，每天约 45～55 点，约 10～12 天满级。免费轨与 ¥18 模拟付费轨双轨奖励（模拟标价，不扣任何货币、不计累充/VIP）。开门后做日常即可自动涨经验。</div></div>`;
  const trackCell = (level: number, track: 'free' | 'paid', cell: typeof bp.levels[number]['free']) => {
    const locked = track === 'paid' && !bp.paidUnlocked;
    const state = cell.claimed ? '<span class="badge">已领取</span>'
      : cell.claimable ? `<button class="btn small" data-action="claim-battlepass" data-id="${bp.season}:${level}:${track}">领取</button>`
      : locked ? '<span class="badge">未解锁</span>' : '<span class="badge">未达成</span>';
    return `<div class="bp-cell${track === 'paid' ? ' paid' : ''}"><span class="muted">${track === 'free' ? '免费' : '付费轨'}</span><span>${rewardText(cell.reward)}</span>${state}</div>`;
  };
  return `<div class="card"><div class="row"><div class="grow"><b>第 ${bp.season + 1} 期 · 战令 ${bp.level}/6 级</b>${bp.paidUnlocked ? ' <span class="badge">付费轨已解锁</span>' : ''}
    <div class="muted">${fmtDate(bp.startsAt)} – ${fmtDate(bp.endsAt)}（本地时间），到期未领失效。经验 ${bp.xp}/${bp.xpMax} XP · 今日活跃 ${bp.activityPoints} 点（1 点 = 1 XP，签到/任务/推图/招募/历练/竞技自动计入，不用领活跃箱）。</div>
    <div class="star-bar" style="margin-top:6px"><i style="width:${Math.round(bp.xp / bp.xpMax * 100)}%"></i></div></div></div>
    <div class="row wrap" style="margin-top:10px">
    ${bp.paidUnlocked ? '' : `<button class="btn" data-action="unlock-battlepass" data-id="${bp.season}">解锁付费轨 ¥${bp.priceFakeYuan}（模拟）</button>`}
    <button class="btn ${bp.paidUnlocked ? '' : 'ghost'}" data-action="claim-battlepass-all" data-id="${bp.season}" ${bp.claimableCount ? '' : 'disabled'}>一键领取${bp.claimableCount ? `（${bp.claimableCount}）` : ''}</button></div>
    <div class="muted" style="margin-top:6px">付费轨为游戏内模拟标价：不扣元宝、不计累充/VIP、不自动续期；解锁只给资格，奖励仍要逐项领取。全期双轨共 3 招募券 / 14 自选碎片 / 12 神兵碎片 / 12 技能书。</div></div>
  ${bp.levels.map((row) => `<div class="card${row.reached ? '' : ' bp-locked'}"><div class="row"><b>${row.level} 级</b><span class="muted">${row.xp} XP${row.reached ? ' · 已达成' : ` · 还差 ${row.xp - bp.xp} XP`}</span></div>
    <div class="bp-grid">${trackCell(row.level, 'free', row.free)}${trackCell(row.level, 'paid', row.paid)}</div></div>`).join('')}`;
}

function viewMysteryShop(): string {
  const now = Date.now();
  if (visitMysteryShop(save, now)) persist();
  const ms = mysteryShopStatus(save, now);
  if (!ms.unlocked) return `<div class="card"><b>神秘商店 · 通关第 ${ms.unlockChapter} 章开放</b>
    <div class="muted" style="margin-top:6px">开店后每天三格随机折扣货（铜钱格 / 元宝格 / 混合格），本地 00:00 自动换货、每格限购一次、不手动刷新。先把第 1 章打完再来逛。</div></div>`;
  if (ms.clockBlocked) return `<div class="card"><b>神秘商店 · 今日暂不开门</b>
    <div class="muted" style="margin-top:6px">检测到设备时间回拨，为防重复刷货今日货架锁定；把时间调回正常后重新进入即可。</div></div>`;
  const itemIcon: Record<string, string> = { tickets: 'ticket', shardChoice: 'shardChoice', artifactShards: 'artifactShard', skillBooks: 'skillBook', artifactMaterials: 'artifactMaterial', stamina: 'stamina' };
  const slotName: Record<string, string> = { supplies: '铜钱格', treasure: '元宝格', wildcard: '混合格' };
  const refresh = new Date(ms.nextRefreshAt);
  return `<div class="card"><div class="row"><div class="grow"><b>今日货架 · ${ms.date}</b>
    <div class="muted">每天三格、每格限购一次，${refresh.getMonth() + 1}月${refresh.getDate()}日 00:00（本地时间）自动换货，不手动刷新、不亮红点。折扣价不低于固定兑换/招募底价；按缺口选购，不必买齐。</div></div></div>
    <div class="muted" style="margin-top:6px">余额：${curIcon('coin')}铜钱 ${fmt(save.coins)} · ${curIcon('ingot')}元宝 ${fmt(save.ingots)}</div></div>
  ${ms.slots.map((slot) => `<div class="card${slot.bought ? ' bp-locked' : ''}"><div class="row">
    <div class="grow"><b>${curIcon(itemIcon[slot.item] as never, 20)} ${esc(slot.title)} ×${slot.amount}</b> <span class="badge">${slotName[slot.slotId] ?? slot.slotId}</span>${slot.discountPct > 0 ? ` <span class="badge" style="color:var(--gold)">省 ${slot.discountPct}%</span>` : ''}
    <div class="muted">标价 <s>${fmt(slot.listPrice)}</s> → <b>${curIcon(slot.currency === 'coins' ? 'coin' : 'ingot')} ${fmt(slot.price)} ${slot.currency === 'coins' ? '铜钱' : '元宝'}</b>${slot.bought ? ' · 今日已购' : slot.reserveBlocked ? ' · 储备体力偏多，先消耗再买' : slot.affordable ? '' : ' · 余额不足'}${slot.item === 'stamina' && slot.stamina && !slot.bought ? ` · 到账：当前槽 +${slot.stamina.activeAdded}${slot.stamina.reserveAdded ? `、储备 +${slot.stamina.reserveAdded}` : ''}` : ''}</div></div>
    ${slot.bought ? '<span class="badge">已购</span>' : `<button class="btn small" data-action="buy-mystery" data-id="${ms.date}:${slot.slotId}:${slot.id}" ${slot.canBuy ? '' : 'disabled'}>购买</button>`}
    </div></div>`).join('')}
  <p class="muted">货架由存档与日期决定：同日重进不会重抽，跨午夜自动换新；旧页面按钮跨日后不可下单。</p>`;
}

function viewWeekendDungeon(): string {
  const now = Date.now();
  if (visitWeekendDungeon(save, now)) persist();
  const w = weekendDungeonStatus(save, now);
  const fmtT = (t?: number) => { if (!t) return ''; const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日 00:00`; };
  const head = `<div class="card"><div class="row"><div class="grow"><b>一周一箱，按缺口选</b>${w.open && !w.claimedRoute ? ' <span class="badge" style="color:var(--gold)">开放中</span>' : ''}${w.claimedRoute ? ' <span class="badge">本周已领</span>' : ''}
    <div class="muted">通关第 ${w.unlockChapter} 章开放；本地周六 00:00 开门、周一 00:00 关门。三路共用 ${w.maxAttempts} 次尝试、只领首胜一箱，每战 ${curIcon('stamina', 14)}${w.staminaCost} 体力（当前槽优先、储备补差），输了也扣次数可换路重试；不扫荡、不扣材料本次数、不计活跃/战令、不亮红点，错过没有追赶债务。</div>
    <div class="muted" style="margin-top:6px">${!w.unlocked ? `尚未开放：先通关第 ${w.unlockChapter} 章。` : w.clockBlocked ? '检测到设备时间回拨，本周入口锁定；把时间调回正常后重新进入。' : w.claimedRoute ? `本周已战胜「${esc(w.routes.find((r) => r.id === w.claimedRoute)?.name ?? '')}」并领箱，下次 ${fmtT(w.calendar?.nextOpensAt)}（本地时间）开门。` : w.open ? `本周剩 ${w.remaining}/${w.maxAttempts} 次尝试，${fmtT(w.calendar?.closesAt)} 关门；阵容战力 ${fmt(teamPower())}。` : `现在是工作日，下次 ${fmtT(w.calendar?.nextOpensAt)}（本地时间）开门；可先看三路阵容与奖励磨阵。`}${w.open && !w.canAfford ? ' 体力不足，去「更多-日常」补体力。' : ''}</div></div></div></div>`;
  const cards = w.routes.map((r) => {
    const claimed = w.claimedRoute === r.id;
    const disabled = !w.canChallenge || !!w.claimedRoute;
    return `<div class="card${w.claimedRoute && !claimed ? ' bp-locked' : ''}"><div class="row"><div class="grow">
      <b>${esc(r.name)}</b>${claimed ? ' <span class="badge" style="color:var(--gold)">本周已领</span>' : ''} <span class="badge">奖励 ${rewardText(r.reward)}</span>
      <div class="muted">敌军 Lv.${r.enemyLevel}：${r.enemies.map((id) => esc(heroDef(id).name)).join('、')}<br/>${esc(r.hint)}</div></div>
      <button class="btn small" data-action="weekend-fight" data-id="${r.id}:${w.calendar?.week ?? ''}:${w.used}" ${disabled ? 'disabled' : ''}>${claimed ? '已领' : w.claimedRoute ? '本周已选' : !w.unlocked ? '未开放' : !w.open ? '周六开门' : `开战 ${curIcon('stamina', 14)}${w.staminaCost}`}</button>
      </div></div>`;
  }).join('');
  return head + cards + `<p class="muted">三路奖励只取其一：技能书 / 自选碎片 / 神兵碎片，缺哪种选哪路；周常产量只占对应材料本周供给的一小部分，不替代每日材料本。</p>`;
}

function viewLeaderboard(): string {
  const now = Date.now();
  if (visitAiLeaderboard(save, now)) persist();
  const lb = aiLeaderboardStatus(save, now);
  const meta: Record<AiBoard, { name: string; unit: string; hint: string }> = {
    power: { name: '战力榜', unit: '战力', hint: '只算当前上阵阵容（含神兵与图鉴加成），换上主力立刻变' },
    tower: { name: '试炼塔榜', unit: '层', hint: '只看已通最高层，推塔即涨' },
    arena: { name: '竞技榜', unit: '分', hint: '读竞技场真实积分与段位；榜中人物只标参考流派，不可约战' },
  };
  const board = lb.boards[leaderboardBoard];
  const m = meta[leaderboardBoard];
  const val = (v: number) => leaderboardBoard === 'tower' ? `${v} 层` : leaderboardBoard === 'arena' ? `${fmt(v)} 分` : fmt(v);
  const rowHtml = (r: typeof board.rows[number]) => `<div class="card${r.isPlayer ? ' lb-me' : ''}" style="padding:10px 14px"><div class="row">
    <span class="lb-rank${r.rank <= 3 ? ' top' : ''}">${r.rank}</span>
    <div class="grow"><b>${r.isPlayer ? '你（主公）' : esc(r.name)}</b>${r.isPlayer && identityStatus(save).title ? ` <span class="title-badge">${esc(identityStatus(save).title!.name)}</span>` : ''}${r.isPlayer && identityStatus(save).frame ? ` <span class="badge" style="border:1px solid ${identityStatus(save).frame!.color ?? 'currentColor'}">${esc(identityStatus(save).frame!.name)}</span>` : ''}${r.isPlayer ? ' <span class="badge" style="color:var(--gold)">我的名次</span>' : ''}${r.division ? ` <span class="badge">${esc(r.division)}</span>` : ''}
    ${leaderboardBoard === 'arena' && r.template ? `<div class="muted">参考流派：${esc(r.template.name)}（示意编队，非实战对手）</div>` : ''}</div>
    <b>${val(r.value)}</b></div></div>`;
  const top5 = board.rows.slice(0, 5);
  const meInTop = board.playerRank <= 5;
  const gapText = board.ahead
    ? `还差 <b>${val(board.gapToPass)}</b> 追平「${esc(board.ahead.name)}」，超过它就升到第 ${board.playerRank - 1} 名${board.behind ? `；身后「${esc(board.behind.name)}」${val(board.behind.value)}` : ''}。`
    : `当前第一，榜首就是你${board.behind ? `；第二名「${esc(board.behind.name)}」${val(board.behind.value)}` : ''}。`;
  return `<div class="card"><div class="row"><div class="grow"><b>江湖风云榜</b> <span class="badge">${lb.label}</span>
    <div class="muted">与讨伐首领同一批 ${lb.aiCount} 位江湖人物，随开档天数各自成长（第 ${lb.day + 1} 天 · 榜日 ${lb.effectiveDate}），不读你的充值与战力动态抬高。纯展示：无奖励、无红点、不用打榜。${lb.frozen ? '<br/>设备时间较早，继续显示上次榜日，人物数值冻结，你的真实值照常更新。' : ''}</div></div></div>
    <div class="segmented" style="margin-top:10px">${(Object.keys(meta) as AiBoard[]).map((k) => `<button class="${leaderboardBoard === k ? 'on' : ''}" data-action="leaderboard-board" data-id="${k}">${meta[k].name} · 第 ${lb.boards[k].playerRank} 名</button>`).join('')}</div>
    <div class="muted" style="margin-top:8px">${m.hint}。你的成绩 <b>${val(board.player.value)}</b>，第 <b>${board.playerRank}</b>/${board.rows.length} 名；${gapText}</div></div>
  ${top5.map(rowHtml).join('')}
  ${meInTop ? '' : `<div class="muted" style="text-align:center;margin:2px 0">···</div>${rowHtml(board.player)}`}
  <details class="card"><summary style="cursor:pointer"><b>完整榜单（${board.rows.length} 人）</b><span class="muted"> 点开看全部名次</span></summary>
  <div style="margin-top:10px">${board.rows.map(rowHtml).join('')}</div></details>
  <p class="muted">三榜同一批人、不同口径：战力看阵容、塔看进度、竞技看积分，不合成总分。人物成长有快有慢、擅长不同，名次会自然互换；重新进页不会重抽。</p>`;
}

const FRIEND_REASON: Record<string, string> = {
  not_unlocked: '通关 4-8 后开放好友模拟', clock: '设备时间回拨，好友账本冻结，调回正常时间后重新进入',
  stale_date: '日期已刷新，请按新日期重新操作', unknown_friend: '没有这位江湖人物', already_friend: '已经是好友了',
  friends_full: '好友册已满（12 位）', add_limit: '今日新增好友已达上限，明天再加', not_friend: '先把他加为好友',
  already_sent: '今天已经赠过他了', send_limit: '今日赠送已满额', nothing_to_claim: '没有待领的体力',
  borrow_limit: '今日助战已用完，明天再借', invalid_slot: '选一名已上阵武将替换（至少两人上阵）',
  duplicate_hero: '本阵已有同名武将，不能重复借', expedition_unavailable: '历练开不起来（已有进行中历练或次数/阵容限制），未扣助战',
};

function viewFriends(): string {
  const now = Date.now();
  if (visitFriends(save, now)) persist();
  const fs = friendStatus(save, now);
  if (!fs.unlocked) return `<div class="card"><b>好友模拟</b> <span class="badge">${fs.label}</span>
    <div class="muted">通关 ${fs.unlockStage} 后开放：与风云榜同一批江湖人物交友，每日互赠体力，历练可借招牌将助战。不联网、不聊天、不亮红点。</div></div>`;
  const friends = fs.people.filter((x) => x.friend);
  const candidates = fs.people.filter((x) => !x.friend);
  const ready = friends.filter((x) => x.inbox === 'ready');
  const personCard = (x: typeof fs.people[number]) => `<div class="card" style="padding:10px 14px"><div class="row">
    <div class="grow"><b>${esc(x.name)}</b>${x.inbox === 'ready' ? ' <span class="badge" style="color:var(--gold)">体力待领</span>' : x.inbox === 'claimed' ? ' <span class="badge">体力已领</span>' : ''}${x.sent ? ' <span class="badge">今日已赠</span>' : ''}
    <div class="muted">招牌将 ${esc(x.heroName)} · ${esc(x.role)} · Lv.${x.level} · ${x.star} 星</div></div>
    ${x.friend ? `<button class="btn ghost small" data-action="friend-send" data-id="${x.id}:${fs.date}" ${x.sent || fs.remaining.sends <= 0 || fs.frozen ? 'disabled' : ''}>赠体力</button>
    <button class="btn small" data-action="friend-assist" data-id="${x.id}" ${fs.remaining.borrows <= 0 ? 'disabled' : ''}>历练助战</button>`
    : `<button class="btn small" data-action="friend-add" data-id="${x.id}:${fs.date}" ${fs.remaining.adds <= 0 || fs.frozen ? 'disabled' : ''}>加好友</button>`}
    </div></div>`;
  return `<div class="card"><div class="row"><div class="grow"><b>好友模拟</b> <span class="badge">${fs.label}</span>
    <div class="muted">好友 ${friends.length}/${fs.maxFriends} · 今日还可加 ${fs.remaining.adds} 位、赠 ${fs.remaining.sends} 次、历练借将 ${fs.remaining.borrows} 次。每天至少一位好友送 ${fs.staminaPerGift} 体力，昨天赠过的人可能回赠一封，未领不累积；赠送不扣你的体力。借将只在历练替换一名上阵武将，不进图鉴/缘分/合击，助战局不记历练与合击成就。${fs.frozen ? '<br/>设备时间回拨，账本冻结显示上次日期。' : ''}</div></div></div>
    <div class="row" style="margin-top:10px"><button class="btn" data-action="friend-claim-all" data-id="${fs.date}" ${ready.length && !fs.frozen ? '' : 'disabled'}>${ready.length ? `一键领体力（${ready.length} 封 · +${ready.length * fs.staminaPerGift}）` : '今日体力已领完'}</button></div></div>
  <h2>我的好友（${friends.length}）</h2>
  ${friends.map(personCard).join('')}
  <details class="card"><summary style="cursor:pointer"><b>结交新朋友（${candidates.length} 位）</b><span class="muted"> 每日最多加 2 位，好友册上限 ${fs.maxFriends}，加了不能删，挑招牌将合用的</span></summary>
  <div style="margin-top:10px">${candidates.map(personCard).join('')}</div></details>
  <p class="muted">借将的价值在补缺口：阵容缺治疗或前排时再借，完整阵容硬借未必划算；不借直接开历练完全一样。</p>`;
}

function viewStages(part: 'main' | 'elite' | 'tower' = 'main'): string {
let html = `<div class="card row"><div class="grow"><div style="font-size:17px;font-weight:700">阵容战力 ${fmt(teamPower())}</div>
<div class="muted">${save.formation.filter(Boolean).length}/5 人上阵 · 已通关 ${save.clearedStages.length}/${STAGES.length} 关</div></div>
<button class="btn ghost small" data-action="goto" data-id="heroes:formation">布阵</button></div>`;
if (part === 'main') {
const sweepVip = vipLevel(save).perks.sweepBonusPct;
let lastChapter = 0;
let nodeIdx = 0;
for (const stage of STAGES) {
if (stage.chapter!== lastChapter) {
  if (lastChapter !== 0) html += '</div>';
  nodeIdx = 0;
  lastChapter = stage.chapter;
  const prog = chapterStarProgress(save, stage.chapter);
  const nextChest = prog.chests.find((c) => !c.claimed && !c.claimable);
  html += `<h2>${esc(stage.chapterName)} <span class="chapter-star-count">${prog.stars}/${prog.maxStars} 星</span></h2>
  <div class="card chapter-stars"><div class="star-bar"><i style="width:${Math.round(prog.stars / prog.maxStars * 100)}%"></i></div>
  <div class="muted" style="margin:6px 0">三星条件：通关 · 无人倒下 · 达成各关目标。已通即可扫荡，三星额外 +${THREE_STAR_SWEEP_COPPER_PCT}% 基础扫荡铜钱；实战再战可补星。${nextChest ? `距下一箱还差 ${nextChest.stars - prog.stars} 星。` : prog.chests.every((c) => c.claimed) ? '本章宝箱已全部领取。' : ''}</div>
  <div class="chest-row">${prog.chests.map((c) => `<button class="chest-btn${c.claimable ? ' claimable' : ''}" data-action="claim-chapter-chest" data-id="${stage.chapter}:${c.id}" ${c.claimable ? '' : 'disabled'}>
    <span class="chest-stars">${c.stars} 星宝箱</span><span class="muted">${rewardText(c.reward)}</span>
    <span class="chest-state">${c.claimed ? '已领取' : c.claimable ? '点击领取' : `还差 ${c.stars - prog.stars} 星`}</span></button>`).join('')}</div></div><div class="chapter-map">`;
}
const cleared = save.clearedStages.includes(stage.id);
const unlocked = stageUnlocked(stage);
const foes = stage.enemies.map((id) => heroDef(id).name).join('、');
const isNext = unlocked && !cleared;
const starGoal = stageStarGoal(stage.id)!;
const sweepQuote = cleared ? stageSweepReward(save, stage.id, sweepVip) : null;
const guide = unlocked ? stagePowerGuidance(save, stage) : null;
const probeSig = `${save.formation.join(',')}|${teamPower()}|${personalTeamPower()}`;
const probe = stageProbe && stageProbe.stageId === stage.id && stageProbe.sig === probeSig ? stageProbe : null;
html += `<div class="stage map-node ${nodeIdx % 2 ? 'map-r' : 'map-l'} ${unlocked? '': 'locked'} ${cleared ? 'map-done' : ''} ${isNext ? 'map-next' : ''}" id="stage-${stage.id}">
<span class="map-pin">${cleared ? '✓' : stage.name.split('-')[1] ?? ''}</span>
<div class="grow"><div class="nm">${stage.name} ${cleared ? starRow(getStageStars(save, stage.id)) : unlocked ? '' : '<svg class="lock-ic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</div>
<div class="muted">敌军 Lv.${stage.enemyLevel}：${esc(foes)}<br/>奖励 铜钱 ${fmt(stage.rewards.coins)} · 元宝 ${stage.rewards.ingots}${cleared ? '' : ` · 首通额外 铜钱 ${fmt(stage.firstClear.coins)} · 元宝 ${stage.firstClear.ingots}`}${unlocked ? `<br/>三星：无人倒下 · ${starGoal.text}` : ''}${sweepQuote?.starCopper ? `<br/>三星扫荡每次额外铜钱 +${fmt(sweepQuote.starCopper)}` : ''}${guide ? `<br/>我方实战 ${fmt(guide.playerPower)} · 推荐参考 ${fmt(guide.recommendedPower)}${guide.referenceSource === 'stage' ? '' : '（参考）'} · 敌面板 ${fmt(guide.enemyPower)}${guide.ratio !== null ? ` · 为推荐的 ${guide.ratio.toFixed(2)} 倍` : ''}（推荐是校准参考，不是胜率）` : ''}${probe ? `<br/>抽样提示：16 次中 ${probe.wins} 次胜${probe.timeouts ? `、${probe.timeouts} 次超时未分胜负` : ''}（${probe.band === 'dominant' ? '占优倾向' : probe.band === 'hard' ? '苦战倾向' : '势均倾向'}，独立种子只读模拟，不扣体力、非保证${probe.timeouts >= 8 ? '；超时多说明输出不足，试试换输出/技能/站位' : ''}）` : ''}</div></div>
<div class="row" style="flex-direction:column;gap:6px"><button class="btn small" data-action="challenge" data-id="${stage.id}" ${unlocked ? '' : 'disabled'}>${cleared ? '再战' : '出战'} ${curIcon('stamina',14)}${DAILY.stamina.stageCost}</button>${cleared ? `<button class="btn ghost small" data-action="sweep" data-id="${stage.id}">扫荡 ${curIcon('stamina',14)}${DAILY.stamina.sweepCost}</button><button class="btn ghost small" data-action="sweep10" data-id="${stage.id}">扫荡×10</button>` : ''}${unlocked && guide && guide.slots ? `<button class="btn ghost small" data-action="stage-probe" data-id="${stage.id}">抽样提示</button>` : ''}</div></div>`;
nodeIdx++;
}
html += '</div>';
return html; }
if (part === 'elite') {
html += '<h2>精英关</h2><p class="muted">每章两关，通关对应主线章解锁；每胜神兵碎片 +3，首通额外 +5。</p>';
for (const elite of TOWER.eliteStages) {
  const unlocked = eliteUnlocked(save, elite.id);
  const cleared = (save.eliteCleared ?? []).includes(elite.id);
  html += `<div class="stage ${unlocked ? '' : 'locked'}"><div class="grow">
    <div class="nm">${elite.name}${elite.boss ? ' · BOSS' : ''} ${cleared ? '✓' : unlocked ? '' : '<svg class="lock-ic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</div>
    <div class="muted">第${elite.chapter}章精英 · 敌军 Lv.${elite.enemyLevel}：${elite.enemies.map((id) => heroDef(id).name).join('、')}<br/>
    奖励 铜钱 ${fmt(elite.rewards.coins)} · 元宝 ${elite.rewards.ingots}${cleared ? '' : ` · 首通额外 元宝 ${elite.firstClear.ingots}`}${unlocked ? '' : ` · 通关第${elite.chapter}章解锁`}</div></div>
    <button class="btn small" data-action="challenge-elite" data-id="${elite.id}" ${unlocked ? '' : 'disabled'}>出战 ${curIcon('stamina',14)}${DAILY.stamina.stageCost}</button></div>`;
}
return html; }
const chapter = highestClearedChapter(save);
html += `<h2>试炼塔（已通 ${save.towerCleared ?? 0}/${TOWER.floors.length} 层）</h2>`;
if (chapter < TOWER.minClearedChapter) {
  html += `<div class="card muted">通关第 ${TOWER.minClearedChapter} 章后解锁试炼塔。</div>`;
} else {
  const next = (save.towerCleared ?? 0) + 1;
  for (const floor of TOWER.floors) {
    if (floor.floor > next + 2) break;
    const cleared = floor.floor <= (save.towerCleared ?? 0);
    const unlocked = floor.floor <= next;
    html += `<div class="stage ${unlocked ? '' : 'locked'}"><div class="grow">
      <div class="nm">第 ${floor.floor} 层${floor.boss ? ' · BOSS' : ''} ${cleared ? '✓' : unlocked ? '' : '<svg class="lock-ic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</div>
      <div class="muted">敌军 Lv.${floor.enemyLevel}：${floor.enemies.map((id) => heroDef(id).name).join('、')}${cleared ? '' : `<br/>首通 铜钱 ${fmt(floor.firstClear.coins)} · 元宝 ${floor.firstClear.ingots}`}</div></div>
      <button class="btn small" data-action="challenge-tower" data-id="${floor.floor}" ${unlocked ? '' : 'disabled'}>${cleared ? '再战' : '挑战'}</button></div>`;
  }
}
return html;
}

function viewGacha(): string {
const pity = mainPityStatus(save);
const free = freeRecruitStatus(save);
const now = Date.now();
const up = currentUpPool(now);
const pct = (v: number, digits = 2) => `${(v * 100).toFixed(digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')}%`;
const endText = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(up.endsAt);
const remainMs = Math.max(0, up.endsAt - now);
const remainText = remainMs >= 86400000 ? `还剩 ${up.daysRemaining} 天` : `还剩 ${Math.floor(remainMs / 3600000)} 小时 ${Math.floor(remainMs % 3600000 / 60000)} 分`;
let html = `<div class="gacha-banner"><div class="t">招贤纳士</div>
<div class="up-pool"><div class="up-title">本周 UP · ${up.featured.map((h) => esc(h.name)).join(' / ')}</div>
<div class="up-cards">${up.featured.map((h) => `<div class="up-card">${heroCard(h.id, `<div class="sub">本周 UP · ${h.faction} · ${h.role}</div>`)}</div>`).join('')}</div>
<p class="muted">${remainText} · ${endText}（日本时间）换池，每周一 00:00 轮换两名 SSR，六周覆盖全部 12 名<br/>
UP 合计占 <b>SSR 结果的 ${pct(up.featuredSsrShare, 0)}</b>（各 ${pct(up.perFeaturedGivenSsr, 0)}）；非保底单抽基础 SSR 仍是 ${pct(up.baseSsrRate, 0)}，其中 UP 合计 ${pct(up.baseFeaturedRate)}（各 ${pct(up.baseFeaturedRate / up.featured.length)}）<br/>
保底跨周继承不重置；没有「歪了下次必中 UP」的额外保底</p></div>
<p class="muted">SSR ${GACHA.rates.SSR * 100}% · SR ${GACHA.rates.SR * 100}% · R ${GACHA.rates.R * 100}%<br/>
保底进度：最迟再 ${pity.ssr.remaining} 抽必出 SSR · 最迟再 ${pity.srOrHigher.remaining} 抽必出 SR 或更高（也可能提前出；两条同时触线时 SSR 优先，不保证各出一张；免费招募不推进保底）· 重复武将转碎片</p>
<div class="row" style="justify-content:center">
<button class="btn ghost" data-action="pull" data-id="1" ${save.ingots < GACHA.singleCost && save.tickets < 1? 'disabled': ''}>单抽 ${save.tickets >= 1 ? '招募券×1' : `${curIcon('ingot',14)}${GACHA.singleCost}`}</button>
<button class="btn" data-action="pull" data-id="10" ${save.ingots < GACHA.tenCost && save.tickets < 10? 'disabled': ''}>十连 ${save.tickets >= 10 ? '招募券×10' : `${curIcon('ingot',14)}${GACHA.tenCost}`}</button>
<button class="btn ghost" data-action="gacha-history">抽卡记录</button>
</div>
<p class="muted">招募券 ${save.tickets} 张（单抽优先用券，攒够 10 张可十连）· 自选碎片 ${save.shardChoice} 枚（武将详情兑换）</p>
${save.ingots < GACHA.singleCost && save.tickets < 1? '<p class="muted">元宝不够了——去上方「商城」子页任意金额充值（假钱），或推图首通拿元宝。</p>': ''}
</div>`;
html += `<div class="card"><div class="nm">每日免费低阶招募</div>
<div class="muted" style="margin:6px 0">通关 1-8 后本地自然日每日 1 次，不积攒、无付费补抽：85% 已有 R/SR 本将碎片 +1 · 12% R 武将 · 3% SR 武将 · 不出 SSR；重复 R 转碎片 1、重复 SR 转碎片 2。不推进主池保底/UP，不计招募任务。</div>
${free.available ? '<button class="btn" data-action="free-recruit">免费招募 1 次</button>'
  : free.reason === 'locked' ? '<div class="muted">通关 1-8 后开放。</div>'
  : free.reason === 'claimed' ? '<div class="muted">今日已领，明日本地 00:00 刷新。</div>'
  : '<div class="muted">日期异常，暂不能领取（不消耗次数）。</div>'}
${lastFreeRecruit ? `<div style="margin-top:8px">${esc(lastFreeRecruit)}</div>` : ''}</div>`;
if (gachaShowHistory) {
  const history = gachaHistory(save);
  const fmtTime = (at: number) => new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(at);
  html += `<h2>抽卡记录（最近 ${history.length} 抽）</h2>` + (history.length
    ? `<div class="card gacha-history">${history.map((e) => { const d = heroDef(e.heroId); return `<div class="hist-row"><span class="hist-rarity r-${e.rarity}">${e.rarity}</span><span class="grow">${esc(d.name)}${e.isUpHit ? ' <span class="up-badge">UP 命中</span>' : ''}</span><span class="muted">${fmtTime(e.at)}</span></div>`; }).join('')}</div><p class="muted">只保留最近 100 抽；UP 命中按抽到当时那一周的池子记录，换池后不重算。</p>`
    : `<div class="card muted">还没有记录——抽一发之后，这里会记下最近 100 抽和当时是否命中 UP。老存档不补造历史。</div>`);
}
if (lastPull) {
html += `<h2>招募结果</h2><div class="hero-grid reveal">${lastPull.map((r, i) =>
      `<div class="reveal-item${r.hero.rarity === 'SSR' ? ' reveal-ssr' : ''}" style="animation-delay:${i * 0.14}s">${heroCard(r.hero.id,
        `<div class="sub">${r.isNew ? '新武将' : `碎片 +${r.shardsGained}`}${r.viaPity ? ' · 保底' : ''}${r.isUpHit ? ' · <span class="up-badge">UP 命中</span>' : ''}</div>`)}
        ${r.isNew ? (save.formation.includes(r.hero.id)
          ? '<div class="sub" style="text-align:center;margin-top:6px">已上阵</div>'
          : `<button class="btn small" style="width:100%;margin-top:6px" data-action="recruit-place" data-id="${r.hero.id}">用到阵里</button>`) : ''}</div>`).join('')}</div>`;
} else if (!gachaShowHistory) {
html += `<div class="card muted">卡池共 ${HEROES.length} 名武将：魏、蜀、吴、群雄与江湖侠客。开局送的 ${fmt(BALANCE.starting.ingots)} 元宝正好够一次十连。</div>`;
}
return html;
}

function viewHeroes(part: 'roster' | 'codex' = 'roster'): string {
const ownedAll = Object.values(save.heroes).sort((a, b) => heroPower(b) - heroPower(a));
const owned = heroFilter === '全部' ? ownedAll : ownedAll.filter((h) => heroDef(h.id).faction === heroFilter);
if (part === 'codex') return `${viewCollection()}
<h2>图鉴里程碑</h2>
${codexProgress(save).milestones.map((m) => `<div class="stage"><div class="grow"><div class="nm">${m.metric === 'owned' ? `收集 ${m.target} 名武将` : m.metric === 'stars' ? `全队总星数 ${m.target}` : `全队总突破 ${m.target} 阶`}</div>
<div class="muted">${Math.min(m.progress, m.target)}/${m.target} · 元宝 +${m.reward.ingots} · 铜钱 +${fmt(m.reward.coins)}</div></div>
<button class="btn small" data-action="claim-codex" data-id="${m.id}" ${m.ready ? '' : 'disabled'}>${m.claimed ? '已领取' : '领取'}</button></div>`).join('')}
<h2>武将图鉴（${ownedAll.length}/${HEROES.length}）</h2>
<div class="hero-grid">${HEROES.map((d) => save.heroes[d.id]
  ? heroCard(d.id, `<div class="sub">已拥有 · 点开看立绘</div>`, 'codex-view')
  : heroCard(d.id, '<div class="sub">未拥有 · 点开看立绘</div>', 'codex-view', ' unowned')).join('')}</div>
<p class="muted" style="margin-top:10px">点任意图鉴卡看大图，基础立绘与觉醒立绘可切换对比。</p>`;
return `<h2>我的武将（${ownedAll.length}/${HEROES.length}）</h2>
<div class="row wrap" style="margin-bottom:10px">${['全部', '魏', '蜀', '吴', '群'].map((f) => `<button class="btn ${heroFilter === f ? '' : 'ghost'} small" data-action="hero-filter" data-id="${f}">${f === '群' ? '群雄/江湖' : f}</button>`).join('')}</div>
${owned.length ? `<div class="hero-grid">${owned.map((h) => heroCard(h.id, `<div class="sub">战力 ${fmt(heroPower(h))}${h.shards? ` · 碎片 ${h.shards}`: ''}</div>`)).join('')}</div>`
  : `<div class="card muted">麾下还没有${heroFilter}阵营的武将——去「招募」页抽卡，或切回「全部」看看。</div>`}
<p class="muted" style="margin-top:12px">点卡面看详情：升级、升星、突破、装备、神兵都在里面。图鉴与收集加成在上方「图鉴」子页。</p>`;
}


function viewRecruitPlace(): string {
  if (!recruitPlace) return '';
  const heroId = recruitPlace.heroId;
  if (!save.heroes[heroId]) { recruitPlace = null; return ''; }
  const def = heroDef(heroId);
  const deployed = save.formation.filter(Boolean).length;
  const returnStage = STAGES.find((st) => st.id === (returnStageId ?? nextStageId()));
  const recommendFront = def.role === '护卫' || def.role === '猛将' || def.role === '坦克';
  const slotBtn = (i: number) => {
    const cur = save.formation[i];
    const sel = recruitPlace!.slot === i;
    return `<button class="btn ${sel ? '' : 'ghost'} small" data-action="recruit-place-slot" data-id="${i}">${i + 1} 号槽 · ${i < 2 ? '前排' : '后排'}：${cur ? esc(heroDef(cur).name) : '空位'}${(i < 2) === recommendFront ? ' · 推荐' : ''}</button>`;
  };
  const order = [0,1,2,3,4].sort((a,b) => Number(!!save.formation[a]) - Number(!!save.formation[b]));
  let previewHtml = '<div class="muted" style="margin-top:8px">先点一个槽位看预览：空位直接补上，满阵会明示换下谁、战力与治疗变化，确认前不写档。前排更容易先挨打，适合坦克/护卫/猛将；后排适合输出/治疗。</div>';
  if (recruitPlace.slot !== null) {
    const out = previewRecruitPlacement(save, heroId, recruitPlace.slot);
    if (!out.ok) previewHtml = `<div class="muted" style="margin-top:8px">${RECRUIT_PLACE_REASON[out.reason]}</div>`;
    else {
      recruitPlace.quote = out.quote;
      const q = out.quote;
      const healerNames = (ids: readonly string[]) => ids.map((id) => esc(heroDef(id).name)).join('、');
      previewHtml = `<div style="margin-top:10px"><b>${q.slot + 1} 号槽 · ${q.row === 'front' ? '前排' : '后排'}</b>：${q.replacedId ? `${esc(heroDef(q.replacedId).name)} → ${esc(def.name)}（换下者回替补，不转移装备/养成，不写预设）` : `空位 → ${esc(def.name)}`}
      <div class="muted">阵容战力 ${fmt(q.before.power)} → ${fmt(q.after.power)}（既有估算，不是胜率）· 治疗：${q.after.healers.length ? healerNames(q.after.healers) : '无'}</div>
      ${q.losesHealing ? `<div style="color:var(--red,#e66);margin-top:6px">该方案失去治疗：原先由 ${healerNames(q.before.healers)} 治疗。仍可确认，或换别的槽。</div>` : ''}
      <div class="row wrap" style="margin-top:10px"><button class="btn" data-action="recruit-place-confirm">${q.replacedId ? '确认替换' : '确认上阵'}</button>
      <button class="btn ghost" data-action="recruit-place-slot" data-id="-1">换别的槽</button></div></div>`;
    }
  }
  return `<div class="card" style="border-color:var(--gold)"><div class="row"><div class="grow"><b>把 ${esc(def.name)} 用到阵里</b> <span class="badge">${def.faction} · ${def.role}${def.skill.kind === 'heal' ? ' · 带治疗技能' : ''}</span>
  <div class="muted">已上阵 ${deployed}/5${returnStage ? ` · 待打关 ${esc(returnStage.name)}` : ''}。点槽位预览、确认才落档；补完可继续补下一位新将，或回待打关（不自动开战）。</div></div>
  <button class="btn ghost small" data-action="recruit-place-close">先不换</button></div>
  <div class="row wrap" style="margin-top:10px">${order.map(slotBtn).join('')}</div>
  ${previewHtml}
  ${returnStage ? `<div class="row wrap" style="margin-top:12px"><button class="btn ghost" data-action="recruit-place-return" data-id="${returnStage.id}">前往 ${esc(returnStage.name)}（已上阵 ${deployed}/5，不自动开战）</button></div>` : ''}
  </div>`;
}

function viewFormation(): string {
const slotHtml = (i: number) => {
const id = save.formation[i];
return `<div><div class="slot ${selectedSlot === i? 'sel': ''}" data-action="slot" data-id="${i}">${id? heroCard(id): '<span>空位<br/>点选后从下方选将</span>'}</div>
<div class="slot-label">${i < 2? '前排': '后排'} ${i + 1}</div></div>`;
};
const bench = Object.values(save.heroes).sort((a, b) => heroPower(b) - heroPower(a));
const presets = formationPresetsOf(save);
const presetNames = presetNamesOf(save);
const presetPower = (preset: (string | null)[]) => preset.reduce((sum, id) => sum + (id && save.heroes[id] ? heroPower(save.heroes[id]) : 0), 0);
return `${viewRecruitPlace()}${!recruitPlace && returnStageId ? (() => { const st = STAGES.find((x) => x.id === returnStageId); return st ? `<div class="card row" style="border-color:var(--gold)"><div class="grow"><b>阵容已就绪（${save.formation.filter(Boolean).length}/5）</b><div class="muted">回到 ${esc(st.name)} 继续，不自动开战、不扣体力。</div></div><button class="btn" data-action="recruit-place-return" data-id="${st.id}">返回 ${esc(st.name)}</button></div>` : ''; })() : ''}<h2>阵容预设</h2>
<div class="preset-row">${presets.map((preset, i) => {
  const members = preset.filter((id): id is string => !!id);
  const current = isCurrentPreset(save, i);
  return `<div class="preset-card ${current ? 'current' : ''}">
    <div class="nm" style="font-weight:800">${esc(presetNames[i])}${current ? ' <span class="badge ach-ready">使用中</span>' : ''}</div>
    <div class="muted">${members.length ? members.map((id) => esc(HERO_BY_ID.get(id)?.name ?? id)).join('、') : '空阵容'}<br/>战力 ${fmt(presetPower(preset))}</div>
    <div class="row" style="margin-top:8px">
      <button class="btn small" data-action="preset-apply" data-id="${i}" ${members.length && !current ? '' : 'disabled'}>启用</button>
      <button class="btn ghost small" data-action="preset-save" data-id="${i}">存当前</button>
    </div>
    <div class="row" style="margin-top:6px"><input id="preset-name-${i}" maxlength="12" value="${esc(presetNames[i])}" placeholder="预设名" style="flex:1;min-width:0" />
      <button class="btn ghost small" data-action="preset-rename" data-id="${i}">改名</button></div>
    <div class="row wrap" style="margin-top:6px">${PRESET_TAGS.map((t) => `<button class="btn ghost small" data-action="preset-tag" data-id="${i}:${t}">${t}</button>`).join('')}</div></div>`;
}).join('')}</div>
<p class="muted">推图、竞技、讨伐、材料本可各存一套：布好阵容点「存当前」，点用途标签或改名标记这套干什么用，要用时点「启用」一键切换。</p>
<h2>布阵 · 战力 ${fmt(teamPower())}</h2>
<div class="slots"><div></div>${slotHtml(0)}${slotHtml(1)}</div>
<div class="slots">${slotHtml(2)}${slotHtml(3)}${slotHtml(4)}</div>
<div class="row wrap" style="margin:6px 0 14px">
<button class="btn small" data-action="auto-formation">一键最强阵容</button>
<button class="btn ghost small" data-action="clear-slot">清空选中槽位</button>
</div>
<h2>选将上阵（点武将填入选中槽位）</h2>
<div class="hero-grid">${bench.map((h) => heroCard(h.id, `<div class="sub">${save.formation.includes(h.id)? '已上阵': `战力 ${fmt(heroPower(h))}`}</div>`)).join('')}</div>
<h2>装备套装</h2>
<div class="card">${save.formation.filter((id): id is string => !!id && !!save.heroes[id]).map((id) => {
  const sets = setStatus(save.heroes[id].equip);
  const text = sets.length ? sets.map((x) => `${x.set.name} ${x.count}/4${x.active4 ? '（4件套已激活）' : x.active2 ? '（2件套已激活）' : ''}`).join(' · ') : '未穿装备';
  return `<div class="muted"><b style="color:var(--ink)">${esc(heroDef(id).name)}</b>：${text}</div>`;
}).join('') || '<div class="muted">尚未上阵</div>'}
<div class="muted">套装加成战斗中真实生效；在武将详情里一键穿戴最强/强化装备。</div></div>
<h2>兵种与合击</h2>
<div class="card"><div class="muted">兵种克制：骑兵克弓兵、弓兵克步兵、步兵克骑兵，克制方伤害 +12%（与阵营克制叠加，敌我同规则）。谋士/医师不参与克制。技能由怒气决定：普攻/普疗 +50、存活受击 +5，满 100 在自己下一次行动释放并清零（被集火的前排可能第 2 回合先放，没挨打的后排第 3 回合放）；合击独立冷却、不增不耗怒气，第 2–3 回合起自动释放（各组不同），同组冷却 5 回合。</div>
<div style="margin-top:6px">${previewTroops(save.formation).map((x) => `<span class="badge">${esc(heroDef(x.id).name)} · ${x.troop ?? '—'}</span>`).join('') || '<span class="muted">尚未上阵</span>'}</div></div>
${previewCombos(save.formation).slice().sort((a, b) => Number(b.ready) - Number(a.ready) || b.members.length - a.members.length).map((c) => `<div class="stage"><div class="grow"><div class="nm">合击「${c.name}」${c.ready ? '<span style="color:var(--gold)"> 已就绪</span>' : ''}</div>
<div class="muted">${c.tag} ${c.members.map((id) => heroDef(id).name).join('、') || '无成员上阵'}（${c.members.length}/${c.minMembers}）· 战斗中第 ${c.firstRound} 回合起自动释放，冷却 ${c.cooldown} 回合</div></div></div>`).join('')}
<h2>阵容缘分</h2>
${bondProgress(save.formation).slice().sort((a, b) => Number(b.active) - Number(a.active) || b.members.length - a.members.length).map((b) => `<div class="stage"><div class="grow"><div class="nm">${b.name} ${b.active ? '<span style="color:var(--gold)">已激活</span>' : ''}</div>
<div class="muted">${b.members.map((id) => heroDef(id).name).join('、') || '无成员上阵'}（${b.members.length}/${b.minMembers}）· ${Object.entries(b.bonus).map(([k, v]) => `${k === 'atk' ? '攻击' : k === 'hp' ? '生命' : '防御'} +${Math.round((v ?? 0) * 100)}%`).join(' ')}</div></div></div>`).join('')}
<p class="muted">前排先挨近战的打：坦克、猛将放前面；谋士、射手、医师放后排。缘分只加成参与其中的上阵武将。</p>`;
}

function rewardText(r: { ingots?: number; coins?: number; stamina?: number; tickets?: number; shardChoice?: number; artifactMaterials?: number; artifactShards?: number; skillBooks?: number; equip?: { quality: string; count: number }; title?: string; frame?: string }): string {
  const qualityName = (q: string) => GEAR.qualities.find((x) => x.id === q)?.name ?? q;
  return [
    r.ingots ? `${curIcon('ingot')}元宝 +${fmt(r.ingots)}` : '', r.coins ? `${curIcon('coin')}铜钱 +${fmt(r.coins)}` : '',
    r.stamina ? `${curIcon('stamina')}体力 +${r.stamina}` : '', r.tickets ? `${curIcon('ticket')}招募券 +${r.tickets}` : '',
    r.shardChoice ? `${curIcon('shardChoice')}自选碎片 +${r.shardChoice}` : '', r.artifactMaterials ? `${curIcon('artifactMaterial')}神兵材料 +${r.artifactMaterials}` : '',
    r.artifactShards ? `${curIcon('artifactShard')}神兵碎片 +${r.artifactShards}` : '',
    r.skillBooks ? `${curIcon('skillBook')}技能书 +${r.skillBooks}` : '',
    r.equip ? `${qualityName(r.equip.quality)}装 ×${r.equip.count}` : '',
    r.title ? `称号「${r.title}」` : '',
    r.frame ? SHOP.frames.find((f) => f.id === r.frame)?.name ?? '头像框' : '',
  ].filter(Boolean).join(' · ');
}

function perkText(perks: ReturnType<typeof vipLevel>['perks']): string {
  return [
    perks.dailyExtraStamina ? `每日体力 +${perks.dailyExtraStamina}` : '',
    perks.expeditionExtraEntries ? `历练次数 +${perks.expeditionExtraEntries}` : '',
    perks.sweepBonusPct ? `扫荡铜钱/元宝 +${Math.round(perks.sweepBonusPct * 100)}%` : '',
    perks.shopDiscountPct ? `礼包 ${Math.round(perks.shopDiscountPct * 100)}% 折扣` : '',
    perks.staminaBuyExtra ? `买体力次数 +${perks.staminaBuyExtra}` : '',
  ].filter(Boolean).join(' · ') || '暂无特权，充值任意金额升 VIP1';
}

function viewShop(): string {
  const vip = vipLevel(save);
  const state = shopState(save);
  const monthlyActive = state.monthlyCardUntil > Date.now();
  const monthlyClaimed = state.monthlyCardLastClaim === todayKey();
  const discount = vip.perks.shopDiscountPct;
  const nextVip = SHOP.vip.find((v) => v.level === vip.level + 1);
  const vipProgress = vip.nextThreshold
    ? Math.min(100, Math.round(state.totalSpent / vip.nextThreshold * 100)) : 100;
  let html = `<h2>商城（假钱，随便充）</h2>
  <div class="card vip-card"><div style="font-size:20px;font-weight:900">VIP ${vip.level}${identityStatus(save).title ? ` <span class="title-badge">${esc(identityStatus(save).title!.name)}</span>` : ''}
    <span class="muted" style="font-size:13px;font-weight:400">累计充值 ¥${fmt(state.totalSpent)}${vip.nextThreshold ? ` · 距 VIP${vip.level + 1} 还差 ¥${fmt(vip.nextThreshold - state.totalSpent)}` : ' · 已满级'}</span></div>
  <div class="vip-bar"><i style="width:${vipProgress}%"></i></div>
  <div class="muted">当前特权：${perkText(vip.perks)}${nextVip ? `<br/>VIP${nextVip.level} 特权：${perkText(nextVip.perks as typeof vip.perks)}` : ''}</div>
  ${vip.perks.dailyExtraStamina > 0 ? `<div class="row" style="margin-top:8px"><button class="btn small" data-action="claim-vip-daily" ${state.vipDailyLastClaim === todayKey() ? 'disabled' : ''}>${state.vipDailyLastClaim === todayKey() ? '今日 VIP 体力已领' : `领取 VIP 每日体力 +${vip.perks.dailyExtraStamina}`}</button></div>` : ''}
  </div>`;

  // 任意金额充值
  const custom = Number(customTopup);
  const customValid = Number.isInteger(custom) && custom >= SHOP.topup.customMin && custom <= SHOP.topup.customMax;
  const customDoubled = customValid && SHOP.topup.tiers.includes(custom) && !state.topupFirstUsed.includes(custom);
  html += `<h2>充值元宝（1 元 = ${SHOP.topup.ingotsPerYuan} 元宝 · 每档首充双倍）</h2>
  <div class="topup-grid">${SHOP.topup.tiers.map((tier) => {
    const first = !state.topupFirstUsed.includes(tier);
    return `<button class="topup-tier" data-action="topup-tier" data-id="${tier}">
      ${first ? '<span class="first-badge">首充双倍</span>' : ''}
      <span class="topup-yuan">¥${tier}</span>
      <span class="topup-ingots">${curAmount('ingot', fmt(tier * SHOP.topup.ingotsPerYuan * (first ? 2 : 1)))}</span>
      <span class="muted">${first ? `原 ${fmt(tier * SHOP.topup.ingotsPerYuan)}，双倍到账` : '点充到账'}</span></button>`;
  }).join('')}</div>
  <div class="card"><div class="row"><input type="number" id="custom-topup" inputmode="numeric" min="${SHOP.topup.customMin}" max="${SHOP.topup.customMax}"
    placeholder="自定义金额（¥${SHOP.topup.customMin}–${fmt(SHOP.topup.customMax)}）" value="${esc(customTopup)}" style="flex:1" />
    <button class="btn" data-action="topup-custom" ${customValid ? '' : 'disabled'}>充值</button></div>
  <div class="muted" id="custom-topup-preview" style="margin-top:6px">${customValid
    ? `¥${custom} → ${curIcon('ingot',14)} ${fmt(custom * SHOP.topup.ingotsPerYuan * (customDoubled ? 2 : 1))}${customDoubled ? '（撞上预设档位，首充双倍）' : ''}，同时计入累充与 VIP`
    : '想充多少充多少，自定义金额同样计入累充与 VIP；金额恰为预设档位时享受该档首充双倍。'}</div></div>`;

  // 累充阶梯
  html += '<h2>累充奖励</h2>' + cumulativeStatus(save).map((tier) => {
    const ready = tier.reached && !tier.claimed;
    return `<div class="stage ${ready ? 'claimable' : ''}"><div class="grow">
      <div class="nm">累计充值 ¥${fmt(tier.amount)} ${ready ? '<i class="dot-inline"></i>' : ''}</div>
      <div class="muted">${rewardText(tier.rewards)}${tier.reached ? '' : ` · 还差 ¥${fmt(tier.amount - state.totalSpent)}`}</div></div>
      <button class="btn small" data-action="claim-cumulative" data-id="${tier.amount}" ${ready ? '' : 'disabled'}>${tier.claimed ? '已领取' : ready ? '领取' : '未达成'}</button></div>`;
  }).join('');

  // 累消里程碑（游戏内元宝实付，与模拟 ¥ 累充分开）
  const spend = spendingStatus(save);
  html += `<h2>累消里程碑</h2><div class="card"><div class="row"><div class="grow"><b>已累计实付 ${curIcon('ingot', 16)} ${fmt(spend.total)} 元宝</b>
    <span class="muted">${spend.next ? `· 距下一档 ${fmt(spend.next.amount)} 还差 ${fmt(spend.next.remaining)}` : '· 八档已全部达成'}</span></div>
    ${spend.claimableCount ? `<span class="badge">${spend.claimableCount} 档可领</span>` : ''}</div>
    <div class="vip-bar"><i style="width:${spend.next ? Math.min(100, Math.round(spend.total / spend.next.amount * 100)) : 100}%"></i></div>
    <div class="muted">仅统计更新后实付的游戏内元宝：元宝招募、元宝装备匣、买体力、神秘商店元宝货架（折后价）计入；招募券/铜钱消费、货币兑换回收、模拟 ¥ 充值与失败扣款不计。八档一次性、长期有效、不重置、无倒计时，正常游玩顺手领即可，不必为填进度多花。</div></div>`
    + spend.tiers.map((tier) => `<div class="stage ${tier.claimable ? 'claimable' : ''}"><div class="grow">
      <div class="nm">累计实付 ${fmt(tier.amount)} 元宝 ${tier.claimable ? '<i class="dot-inline"></i>' : ''}</div>
      <div class="muted">${rewardText(tier.reward)}${tier.reached ? '' : ` · 还差 ${fmt(tier.amount - spend.total)}`}</div></div>
      <button class="btn small" data-action="claim-spending" data-id="${tier.amount}" ${tier.claimable ? '' : 'disabled'}>${tier.claimed ? '已领取' : tier.claimable ? '领取' : '未达成'}</button></div>`).join('');

  // 称号 / 头像框（统一入口，与成就页同一 setter）
  html += identitySection();

  // 礼包
  html += '<h2>礼包</h2>';
  for (const offer of SHOP.offers) {
    const remaining = offerRemaining(save, offer.id);
    const periodLabel = offer.limit.period === 'day' ? '每日限购' : offer.limit.period === 'week' ? '每周限购' : offer.limit.period === 'month' ? '每月限购' : '限购一次';
    const paid = Math.max(1, Math.round(offer.price * (1 - discount)));
    let extra = '';
    if (offer.id === 'monthly_card') {
      extra = monthlyActive
        ? `<div class="muted">月卡生效中，剩 ${Math.ceil((state.monthlyCardUntil - Date.now()) / 86400000)} 天 · 每日元宝 +300</div>
           <button class="btn small" data-action="claim-monthly" ${monthlyClaimed ? 'disabled' : ''}>${monthlyClaimed ? '今日已领' : '领取今日月卡'}</button>`
        : '<div class="muted">立即元宝 +300，之后 30 天每天元宝 +300</div>';
    }
    if (offer.id === 'growth_fund' && 'milestones' in offer) {
      extra = (offer.milestones ?? []).map((m) => {
        const claimed = state.growthFundClaimed.includes(m.chapter);
        const reached = save.clearedStages.some((id) => Number(id.split('-')[0]) >= m.chapter);
        const ownedFund = offerRemaining(save, 'growth_fund') === 0;
        return `<div class="row" style="margin-top:6px"><span class="grow muted">通关第 ${m.chapter} 章：${rewardText(m.rewards)}</span>
          <button class="btn ghost small" data-action="claim-growth" data-id="${m.chapter}" ${ownedFund && reached && !claimed ? '' : 'disabled'}>${claimed ? '已领取' : reached ? '领取' : '未达成'}</button></div>`;
      }).join('');
    }
    html += `<div class="stage"><div class="grow"><div class="nm">${offer.name}</div>
      <div class="muted">${rewardText(offer.rewards) || '见下方里程碑'} · ${periodLabel}（剩 ${remaining}）</div>${extra}</div>
      <button class="btn small" data-action="buy-offer" data-id="${offer.id}" ${remaining <= 0 ? 'disabled' : ''}>${discount > 0 ? `<s>¥${offer.price}</s> ` : ''}¥${paid} 购买</button></div>`;
  }

  // 元宝装备匣
  html += `<h2>装备匣（元宝兑换）</h2><div class="topup-grid">${SHOP.equipBoxes.map((box) => {
    const q = GEAR.qualities.find((x) => x.id === box.quality)!;
    return `<button class="topup-tier" data-action="buy-equip-box" data-id="${box.quality}" ${save.ingots < box.priceIngots ? 'disabled' : ''} style="border-color:${q.color}">
      <span class="topup-yuan" style="color:${q.color}">${box.name}</span>
      <span class="topup-ingots">${curAmount('ingot', fmt(box.priceIngots))}</span>
      <span class="muted">随机${q.name}装 1 件进背包</span></button>`;
  }).join('')}</div>
  <p class="muted">所有价格都是游戏内假钱，点购买/充值直接到账，不产生真实支付。装备也可以从推图、精英关、历练结算掉落。</p>`;
  return html;
}

function applyStats(base: ReturnType<typeof statsAt>, owned: SaveData['heroes'][string]) {
  const { applyArtifactAndAwakening } = artifactModule;
  return applyArtifactAndAwakening(base, awakeningBonuses(owned).stats, artifactBonuses(save.artifacts, owned.id));
}


const NODE_META: Record<string, { icon: string; label: string; desc: string }> = {
  battle: { icon: '战', label: '战斗', desc: '胜后三选一增益' },
  elite: { icon: '精', label: '精英', desc: '更强敌军，银两更多' },
  event: { icon: '事', label: '事件', desc: '江湖抉择，有得有失' },
  shop: { icon: '店', label: '商店', desc: '花银两买增益' },
  rest: { icon: '休', label: '休息', desc: '恢复精力' },
  chest: { icon: '箱', label: '宝箱', desc: '银两 + 三选一增益' },
  boss: { icon: '王', label: 'BOSS', desc: '最后一层，通关结算' },
};
const BOOST_KIND: Record<string, string> = { atk: '攻击', def: '防御', hp: '生命', speed: '速度', skill: '技能倍率', bond: '缘分武将攻击', revive: '战败复活并恢复精力', silver: '银两' };
const RARITY_LABEL: Record<string, string> = { common: '普通', rare: '稀有', legendary: '传说' };
function boostDesc(b: { kind: string; value: number }): string {
  if (b.kind === 'revive') return `${BOOST_KIND[b.kind]} +${b.value}`;
  if (b.kind === 'silver') return `${BOOST_KIND[b.kind]} +${b.value}`;
  return `全队${BOOST_KIND[b.kind]} +${Math.round(b.value * 100)}%`;
}
function expeditionDailyLimit(): number {
  return EXPEDITION.dailyEntries + vipLevel(save).perks.expeditionExtraEntries;
}
function expeditionLeft(): number {
  const st = save.expedition;
  return st.date === todayKey() ? Math.max(0, expeditionDailyLimit() - st.started) : expeditionDailyLimit();
}
let settleShardPick: string | null = null;
let lastExpScrollKey = '';

function viewFriendAssist(left: number): string {
  const now = Date.now();
  if (visitFriends(save, now)) persist();
  const fs = friendStatus(save, now);
  if (!fs.unlocked) return `<p class="muted">通关 ${fs.unlockStage} 后开放好友助战：历练可借好友招牌将替换一名上阵武将。</p>`;
  if (fs.remaining.borrows <= 0) return `<div class="card muted">今日好友助战已用完，明天再借；不借直接开始历练一样。</div>`;
  const friends = fs.people.filter((x) => x.friend);
  const pick = friendAssistPick && friends.some((x) => x.id === friendAssistPick!.id) ? friendAssistPick : null;
  const formation = save.formation.map((id, slot) => ({ id, slot })).filter((x) => x.id && save.heroes[x.id]);
  let previewHtml = '';
  if (pick && pick.slot !== null) {
    const pv = previewFriendAssist(save, pick.id, pick.slot, fs.date, now);
    previewHtml = pv.ok
      ? `<div class="muted" style="margin-top:8px">借 <b>${esc(pv.value.friendName)}</b> 的 ${esc(pv.value.guest.name)}（${esc(heroDef(pv.value.guest.id).role)} Lv.${pv.value.guest.level} · ${pv.value.guest.star ?? 0} 星，攻 ${fmt(pv.value.guest.atk)} / 血 ${fmt(pv.value.guest.maxHp)} / 防 ${fmt(pv.value.guest.def)} / 速 ${pv.value.guest.speed}）替换 ${esc(pv.value.removed.name)}（攻 ${fmt(pv.value.removed.atk)} / 血 ${fmt(pv.value.removed.maxHp)} / 防 ${fmt(pv.value.removed.def)} / 速 ${pv.value.removed.speed}）。敌军仍按借前原阵缩放，客将不参加缘分/合击。</div>
      <div class="row wrap" style="margin-top:8px"><button class="btn" data-action="exp-start-friend" data-id="${pick.id}:${pick.slot}:${fs.date}" ${left <= 0 ? 'disabled' : ''}>借将开局（今日 1 次）</button>
      <button class="btn ghost small" data-action="friend-assist-clear">取消借将</button></div>`
      : `<div class="muted" style="margin-top:8px">${esc(FRIEND_REASON[pv.reason] ?? pv.reason)}</div>`;
  }
  return `<div class="card"><b>好友助战（可选 · 今日剩 ${fs.remaining.borrows} 次）</b> <span class="badge">${fs.label}</span>
    <div class="muted">当前缺治疗还是前排？借好友招牌将替换一名已上阵武将，仅本局历练；开局成功才扣次数，放弃不退。完整阵容硬借未必划算，不借直接开始完全一样。</div>
    <div class="row wrap" style="margin-top:8px">${friends.map((x) => `<button class="btn small ${pick?.id === x.id ? '' : 'ghost'}" data-action="friend-assist" data-id="${x.id}">${esc(x.name)} · ${esc(x.heroName)}（${esc(x.role)}）</button>`).join('')}</div>
    ${pick ? `<div class="muted" style="margin-top:8px">替换谁上阵：</div><div class="row wrap" style="margin-top:6px">${formation.map((x) => `<button class="btn small ${pick.slot === x.slot ? '' : 'ghost'}" data-action="friend-assist-slot" data-id="${x.slot}">${x.slot < 2 ? '前排' : '后排'} ${esc(heroDef(x.id!).name)}</button>`).join('')}</div>` : ''}
    ${previewHtml}</div>`;
}

function viewExpedition(): string {
  const st = save.expedition;
  const run = st.run;
  let html = '<h2>江湖历练</h2>';
  if (!run) {
    const left = expeditionLeft();
    html += `<div class="card">
      <div style="font-size:18px;font-weight:800">六层江湖路，每局构筑不同</div>
      <div class="muted">选路线推进：战斗/精英/事件/商店/休息/宝箱，胜后增益三选一，第六层打 BOSS。精力决定全队血量，银两在局内花。通关有碎片、神兵材料与装备掉落（通关 2 件），走多远结算多少。</div>
      <div class="muted" style="margin:8px 0">今日剩余 ${left}/${expeditionDailyLimit()} 次${vipLevel(save).perks.expeditionExtraEntries ? `（含 VIP +${vipLevel(save).perks.expeditionExtraEntries}）` : ''} · ${curAmount('artifactMaterial', String(st.materials))} 神兵材料（可兑铜钱 ${EXPEDITION.settlement.materialCopperValue}/个）</div>
      <div class="row wrap"><button class="btn" data-action="exp-start" ${left <= 0 ? 'disabled' : ''}>${left > 0 ? '开始历练' : '今日次数用完'}</button>
      ${st.materials > 0 ? `<button class="btn ghost small" data-action="exp-redeem">材料全兑铜钱 +${fmt(st.materials * EXPEDITION.settlement.materialCopperValue)}</button>` : ''}</div></div>`;
    html += viewFriendAssist(left);
    return html;
  }
  const boosts = run.boosts.map((id) => EXPEDITION.boosts.find((b) => b.id === id)).filter(Boolean);
  html += `<div class="card">
    <div class="row"><div class="grow" style="font-size:17px;font-weight:800">第 ${Math.max(1, run.floor)}/${EXPEDITION.floors} 层 · 精力 ${run.vigor} · 银两 ${run.silver}</div>
    <button class="btn ghost small" data-action="exp-abandon">放弃本局</button></div>
    <div class="hpbar" style="margin-top:8px"><i style="width:${run.vigor}%"></i></div>
    <div class="muted">${boosts.length ? '已选增益：' + boosts.map((b) => `${b!.name}（${boostDesc(b!)}）`).join('、') : '尚未选择增益，打赢战斗后三选一'}</div>
    <div class="muted" style="margin-top:4px">出战：${run.squad.map((u) => `${esc(u.name)}${u.borrowedFrom ? ' <span class="badge" style="color:var(--gold)">助战</span>' : ''}`).join('、')}${run.assist ? ' · 助战局不记历练/合击成就，碎片只给自己的武将' : ''}</div></div>`;
  // 地图
  const choices = new Set(expeditionChoices(run).map((n) => n.id));
  html += '<div class="exp-map">' + run.map.map((floorNodes, fi) => {
    const cells = floorNodes.map((n) => {
      const meta = NODE_META[n.kind];
      const isChoice = choices.has(n.id);
      const isCurrent = run.nodeId === n.id && run.floor === n.floor;
      const passed = n.floor < run.floor || (n.floor === run.floor && !isCurrent && run.phase !== 'route');
      return `<button class="exp-node ${isChoice ? 'choice' : ''} ${isCurrent ? 'current' : ''} ${passed ? 'passed' : ''}" ${isChoice ? `data-action="exp-node" data-id="${n.id}"` : 'disabled'}>
        <span class="exp-icon k-${n.kind}">${meta.icon}</span><span>${meta.label}</span>
        ${isChoice ? `<small>${meta.desc}</small>` : ''}</button>`;
    }).join('');
    return `<div class="exp-floor"><div class="exp-floor-label">${fi + 1}层</div><div class="exp-cells">${cells}</div></div>`;
  }).join('') + '</div>';
  // 阶段面板
  if (run.phase === 'route') {
    html += '<p class="muted" style="text-align:center">点亮着的节点选路线</p>';
  } else if (run.phase === 'battle') {
    const node = run.map[run.floor - 1]?.find((n) => n.id === run.nodeId);
    html += `<div class="card" id="exp-panel" style="text-align:center">
      <div style="font-size:18px;font-weight:800">${node?.kind === 'boss' ? 'BOSS 战' : node?.kind === 'elite' ? '精英战' : '战斗'}${run.retry ? '（复活再战）' : ''}</div>
      <div class="muted">敌军：${(node?.enemies ?? []).map((id) => heroDef(id).name).join('、')}</div>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn" data-action="exp-battle" style="flex:1;padding:14px">出战</button></div></div>`;
  } else if (run.phase === 'event') {
    const scene = expeditionScene(run);
    if (scene) {
      html += `<div class="card" id="exp-panel"><div style="font-size:18px;font-weight:800">${esc(scene.name)}</div>
        <p class="muted">${esc(scene.description)}</p>
        <div class="row" style="flex-direction:column;align-items:stretch">
        ${scene.options.map((o, i) => `<button class="btn ghost" data-action="exp-event" data-id="${i}" ${run.silver + o.silver < 0 ? 'disabled' : ''}>${esc(o.label)}<small style="display:block;opacity:.85">${[o.silver ? `银两 ${o.silver > 0 ? '+' : ''}${o.silver}` : '', o.vigor ? `精力 ${o.vigor > 0 ? '+' : ''}${o.vigor}` : '', o.draft ? '得增益三选一' : ''].filter(Boolean).join(' · ') || '无消耗'}</small></button>`).join('')}
        </div></div>`;
    }
  } else if (run.phase === 'shop') {
    html += `<div class="card" id="exp-panel" style="text-align:center"><div style="font-size:18px;font-weight:800">江湖商店</div>
      <div class="muted">银两 ${run.silver} · 花 ${EXPEDITION.shopPrice} 银两买一次增益三选一</div>
      <div class="row" style="margin-top:10px"><button class="btn" data-action="exp-buy" style="flex:1" ${run.silver < EXPEDITION.shopPrice ? 'disabled' : ''}>购买增益（${EXPEDITION.shopPrice} 银两）</button>
      <button class="btn ghost" data-action="exp-leave">离开</button></div></div>`;
  } else if (run.phase === 'draft') {
    html += `<h2 id="exp-panel">选择增益（三选一）</h2><div class="exp-draft">` + run.draft.map((id) => {
      const b = EXPEDITION.boosts.find((x) => x.id === id)!;
      return `<button class="exp-boost r-${b.rarity}" data-action="exp-boost" data-id="${b.id}">
        <div class="exp-boost-name">${esc(b.name)}</div>
        <div class="exp-boost-rarity">${RARITY_LABEL[b.rarity]}</div>
        <div class="muted">${boostDesc(b)}</div></button>`;
    }).join('') + '</div>';
  } else if (run.phase === 'won' || run.phase === 'lost') {
    const won = run.phase === 'won';
    const t = EXPEDITION.settlement;
    const coins = t.perFloor.coins * run.cleared + (won ? t.final.coins : 0);
    const ingots = t.perFloor.ingots * run.cleared + (won ? t.final.ingots : 0);
    const shards = won ? t.final.shards : Number(run.cleared >= t.lossFloorShards);
    const materials = won ? t.final.materials : 0;
    const localSquad = run.squad.filter((u) => !u.borrowedFrom);
    const pick = settleShardPick && localSquad.some((u) => u.id === settleShardPick) ? settleShardPick : localSquad[0]?.id;
    html += `<div class="card" id="exp-panel" style="text-align:center">
      <div class="${won ? 'win' : 'lose'}">${won ? '历练通关' : '历练结束'}</div>
      <p class="muted">走完 ${run.cleared} 层 · 结算：铜钱 +${fmt(coins)} · 元宝 +${ingots}${shards ? ` · 碎片 +${shards}` : ''}${materials ? ` · 神兵材料 +${materials}` : ''} · 神兵碎片 +${run.phase === 'won' ? ARTIFACT.drops.expeditionWin : ARTIFACT.drops.expeditionLoss}</p>
      ${shards ? `<div class="muted">碎片给谁：</div><div class="row wrap" style="justify-content:center;margin:8px 0">${localSquad.map((u) => `<button class="btn small ${pick === u.id ? '' : 'ghost'}" data-action="exp-shard-pick" data-id="${u.id}">${esc(u.name)}</button>`).join('')}</div>` : ''}
      <div class="row" style="justify-content:center"><button class="btn" data-action="exp-settle" style="flex:1;padding:14px">领取结算</button></div></div>`;
  }
  return html;
}

function expStep(action: ExpeditionAction, after?: (phase: string) => void) {
  const step = stepExpedition(save, action);
  if (!step) { toast('这一步走不通'); return; }
  save = step.save;
  persist();
  after?.(save.expedition.run?.phase ?? '');
  render();
}

const pct2 = (v: number) => `${(v * 100).toFixed(2).replace(/0$/, '')}%`;
function progressBar(value: number, max: number, cls = ''): string {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return `<div class="pbar ${cls}"><i style="width:${pct}%"></i></div>`;
}
const BOSS_TRAIT: Record<string, { label: string; desc: string; icon: string }> = {
  shield: { label: '坚壳', desc: '皮糙肉厚，技能横扫前排', icon: '<path d="M12 3l7 2v7c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V5l7-2z"/><path d="M8 12h8M12 8v8"/>' },
  fury: { label: '狂怒', desc: '攻击凶猛，技能专挑弱处', icon: '<path d="M12 3c1 4-4 6-4 11a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.4C13.6 8.6 13.4 5.6 12 3z"/>' },
  summons: { label: '召随从', desc: '带两名随从，技能波及全体', icon: '<circle cx="12" cy="8" r="3.4"/><circle cx="5" cy="17" r="2.6"/><circle cx="19" cy="17" r="2.6"/><path d="M9.5 10.5 6.5 15M14.5 10.5l3 4.5"/>' },
};
function bossEmblem(trait: string, size = 76): string {
  const meta = BOSS_TRAIT[trait] ?? BOSS_TRAIT.shield;
  return `<div class="boss-emblem" style="width:${size}px;height:${size}px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${meta.icon}</svg></div>`;
}

function viewBoss(): string {
  const view = bossView(save, Date.now());
  const boss = view.boss;
  const trait = BOSS_TRAIT[boss.trait] ?? BOSS_TRAIT.shield;
  const killed = view.worldHp <= 0;
  const top = view.leaderboard.slice(0, 10);
  const me = view.leaderboard.find((r) => r.isPlayer);
  const showMe = me && view.rank !== null && view.rank > 10;
  const rankRow = (r: typeof view.leaderboard[number]) =>
    `<div class="rank-row ${r.isPlayer ? 'me' : ''}"><span class="rank-no">${r.rank}</span><span class="grow">${esc(r.name)}${r.isPlayer ? '（你）' : ''}</span><span>${fmt(r.damage)}</span></div>`;
  let html = `<h2 id="boss-section">讨伐首领 <span class="badge">单机模拟</span></h2>
  <div class="card boss-card">
    <div class="row">${bossEmblem(boss.trait)}
      <div class="grow"><div style="font-size:20px;font-weight:900">${esc(boss.name)} <span class="badge">${trait.label}</span></div>
      <div class="muted">${trait.desc} · 技能「${esc(boss.skill)}」${boss.adds.length ? ` · 随从 ${boss.adds.map(esc).join('、')}` : ''}</div>
      <div class="muted">每日轮换一位首领，与江湖同道（模拟）一起讨伐；只算打在首领身上的伤害，排名次日定榜领奖。</div></div>
    </div>
    <div class="row" style="margin-top:10px"><span class="grow muted">${killed ? '首领已被击杀，继续出刀冲排名' : '全江湖合力血条'}</span><b>${fmt(view.worldHp)} / ${fmt(view.worldMaxHp)}</b></div>
    ${progressBar(view.worldHp, view.worldMaxHp, 'boss-hp')}
    <div class="row wrap" style="margin-top:10px">
      <span class="badge">今日出刀 ${view.attemptsUsed}/${view.attemptLimit}</span>
      <span class="badge">我的总伤害 ${fmt(view.damage)}</span>
      ${view.rank ? `<span class="badge">当前第 ${view.rank} 名</span>` : '<span class="badge">还没出刀</span>'}
      ${view.damageByAttempt.length ? `<span class="badge">每刀 ${view.damageByAttempt.map((d) => fmt(d)).join(' / ')}</span>` : ''}
    </div>
    <div class="row" style="margin-top:12px">
      <button class="btn" data-action="boss-challenge" style="flex:1;padding:14px" ${view.attemptsLeft > 0 ? '' : 'disabled'}>${view.attemptsLeft > 0 ? `出刀讨伐（剩 ${view.attemptsLeft} 次）` : '今日次数用完，明天再来'}</button>
      <button class="btn ghost small" data-action="boss-refresh">刷新榜单</button>
    </div>
    <div class="muted" style="margin-top:8px">定榜奖励按名次档位发元宝/铜钱/自选碎片/神兵材料；全江湖击杀首领另有击杀奖。VIP 历练次数可多出 1 刀（封顶）。</div>
  </div>`;
  for (const p of view.pending) {
    html += `<div class="stage"><div class="grow"><div class="nm">${p.date} 讨伐结算 · 第 ${p.rank} 名${p.killed ? ' · 已击杀' : ''}</div>
      <div class="muted">总伤害 ${fmt(p.damage)} · 元宝 +${p.reward.ingots} · 铜钱 +${fmt(p.reward.coins)} · 自选碎片 +${p.reward.shards} · 神兵材料 +${p.reward.materials}</div></div>
      <button class="btn small" data-action="boss-claim" data-id="${p.date}">领取</button></div>`;
  }
  html += `<div class="card"><div class="nm" style="font-weight:800;margin-bottom:6px">今日伤害榜 <span class="badge">模拟同道，随时间推进</span></div>
    ${top.map(rankRow).join('')}${showMe && me ? `<div class="rank-row muted" style="justify-content:center">···</div>${rankRow(me)}` : ''}
  </div>`;
  return html;
}

const DUNGEON_META: Record<string, { icon: string; loot: string }> = {
  gold: { icon: 'coin', loot: '铜钱' },
  training: { icon: 'skillBook', loot: '教习札 + 技能书' },
  shards: { icon: 'shardChoice', loot: '自选碎片' },
  artifact: { icon: 'artifactShard', loot: '神兵碎片 + 神兵材料' },
};
function dungeonRewardText(r: { coins: number; trainingCredits: number; shardChoice: number; artifactMaterials: number; skillBooks: number; artifactShards: number }): string {
  return [
    r.coins ? `${curIcon('coin', 14)}铜钱 +${fmt(r.coins)}` : '',
    r.trainingCredits ? `教习札 +${r.trainingCredits}` : '',
    r.skillBooks ? `${curIcon('skillBook', 14)}技能书 +${r.skillBooks}` : '',
    r.shardChoice ? `${curIcon('shardChoice', 14)}自选碎片 +${r.shardChoice}` : '',
    r.artifactShards ? `${curIcon('artifactShard', 14)}神兵碎片 +${r.artifactShards}` : '',
    r.artifactMaterials ? `${curIcon('artifactMaterial', 14)}神兵材料 +${r.artifactMaterials}` : '',
  ].filter(Boolean).join(' · ');
}
function viewDungeons(): string {
  const state = dungeonState(save);
  let html = `<h2 id="dungeon-section">材料副本</h2>
  <p class="muted">四本各打各的：每本每日 ${state.dungeons[0]?.dailyLimit ?? 2} 次、每次 ${curIcon('stamina', 14)}${state.dungeons[0]?.staminaCost ?? 6} 体力，输了也扣次数。实战首胜后该档可扫荡（扫荡铜钱吃 VIP 加成）。通关章节越高，档位越好。${save.clearedStages.includes('3-8') ? '通关 3-8 已开放好感礼物：每天首次实战胜利或扫荡成功任一材料本，附赠该本礼物 1 份（四本共享一份，可囤积，在武将详情赠礼）。' : '通关 3-8 后，材料本每日首次成功还会附赠好感礼物。'}</p>`;
  for (const d of state.dungeons) {
    const meta = DUNGEON_META[d.id] ?? { icon: 'coin', loot: '' };
    const selId = dungeonTierSel[d.id];
    const tier = d.tiers.find((t) => t.id === selId && t.unlocked)
      ?? [...d.tiers].reverse().find((t) => t.unlocked) ?? d.tiers[0];
    html += `<div class="card dungeon-card">
      <div class="row"><span class="dungeon-icon">${curIcon(meta.icon as never, 30)}</span>
        <div class="grow"><div class="nm" style="font-size:17px;font-weight:800">${esc(d.name)} <span class="badge">${meta.loot}</span></div>
        <div class="muted">${esc(d.description)}</div></div>
        <span class="badge">今日剩 ${d.remaining}/${d.dailyLimit} 次</span></div>
      <div class="row wrap" style="margin:10px 0 6px">${d.tiers.map((t) =>
        `<button class="btn small ${t.id === tier.id ? '' : 'ghost'}" data-action="dungeon-tier" data-id="${d.id}:${t.id}" ${t.unlocked ? '' : 'disabled'}>${t.name}${t.cleared ? ' ✓' : ''}${t.unlocked ? '' : `（通关第${t.unlockChapter}章）`}</button>`).join('')}
      </div>
      <div class="muted">敌军 Lv.${tier.enemyLevel}：${tier.enemies.map((id) => heroDef(id).name).join('、')}<br/>奖励 ${dungeonRewardText(tier.reward)}${d.giftOffer ? `<br/><span style="color:var(--gold)">今日好感礼物：首次胜利/扫荡成功附赠「${esc(d.giftOffer.label)}」×1（四本共享一份）</span>` : ''}</div>
      <div class="row" style="margin-top:10px">
        <button class="btn small" data-action="dungeon-fight" data-id="${d.id}:${tier.id}" ${d.remaining > 0 && tier.unlocked ? '' : 'disabled'}>实战 ${curIcon('stamina', 14)}${d.staminaCost}</button>
        <button class="btn ghost small" data-action="dungeon-sweep" data-id="${d.id}:${tier.id}" ${d.remaining > 0 && tier.sweepable ? '' : 'disabled'}>${tier.sweepable ? `扫荡 ${curIcon('stamina', 14)}${d.staminaCost}` : '实战首胜后可扫荡'}</button>
      </div></div>`;
  }
  const credits = state.trainingCredits;
  const heroes = Object.values(save.heroes).sort((a, b) => a.level - b.level || heroPower(b) - heroPower(a));
  const pick = heroes.find((h) => h.id === trainHeroPick) ?? heroes[0];
  html += `<div class="card"><div class="nm" style="font-weight:800">教习札抵升级 <span class="badge">持有 ${credits} 份</span></div>
    <div class="muted">演武场产出，1 份抵 1 铜钱升级费。选一位武将，用教习札抵掉下一级升级费（不够的部分付铜钱）。</div>`;
  if (pick) {
    const cap = heroLevelCap(save);
    const maxed = pick.level >= cap;
    const cost = heroLevelStatus(save, pick.id)?.cost ?? 0;
    const use = Math.min(credits, cost);
    html += `<div class="row wrap" style="margin:8px 0">${heroes.slice(0, 12).map((h) =>
      `<button class="btn small ${h.id === pick.id ? '' : 'ghost'}" data-action="train-pick" data-id="${h.id}">${esc(heroDef(h.id).name)} Lv.${h.level}</button>`).join('')}</div>
    <div class="row"><span class="grow muted">${maxed ? `${esc(heroDef(pick.id).name)} 已达当前上限 Lv.${cap}。${levelCapHint()}` : `升到 Lv.${pick.level + 1} 需铜钱 ${fmt(cost)}，教习札抵 ${fmt(use)}，实付铜钱 ${fmt(cost - use)}`}</span>
    <button class="btn small" data-action="train-hero" ${!maxed && use > 0 && save.coins >= cost - use ? '' : 'disabled'}>抵升级</button></div>`;
  }
  html += '</div>';
  return html;
}

const ACTIVITY_LABEL: Record<string, string> = {
  signIn: '签到', dailyTask: '领取每日任务奖励', stage: '推图 / 扫荡 / 精英关',
  recruit: '招募', expedition: '历练结算（至少走完一层）', arena: '竞技场挑战',
};
function viewActivity(): string {
  const state = activityState(save);
  return `<h2 id="activity-section">每日活跃度 <span class="badge">${state.points}/${state.maxPoints} 点</span></h2>
  <div class="card">
    ${progressBar(state.points, state.maxPoints, 'activity-bar')}
    <div class="chest-row">${state.chests.map((c) => `
      <div class="chest ${c.claimed ? 'claimed' : c.claimable ? 'ready' : ''}">
        <div class="chest-points">${c.points} 点</div>
        <div class="muted">${rewardText(c.reward).split(' · ').join('<br/>')}</div>
        <button class="btn small" data-action="claim-activity" data-id="${c.id}" ${c.claimable ? '' : 'disabled'}>${c.claimed ? '已领取' : c.claimable ? '领取' : '未达成'}</button>
      </div>`).join('')}</div>
    <div style="margin-top:10px">${state.sources.map((src) => `
      <div class="rank-row"><span class="grow">${ACTIVITY_LABEL[src.kind] ?? src.kind}</span>
      <span class="muted">${src.count}/${src.cap} 次</span><b>+${src.points} 点</b></div>`).join('')}</div>
    <div class="muted" style="margin-top:6px">签到 + 推图扫荡 + 招募 + 领日常奖励约 54 点；再打竞技、结算历练、领满日常任务可到 100 点。</div>
  </div>`;
}

const IDENTITY_TIER: Record<IdentityEntry['tier'], string> = { early: '前期', mid: '中期', late: '后期', archive: '档案' };
const AFFINITY_LEVEL_NAMES = ['初识', '相谈', '相知', '相托', '同心', '知己'];
function identityProgressText(e: IdentityEntry): string {
  if (e.metric === 'stage') return e.current >= e.required ? '已通关' : e.unlocked ? '旧藏品已归档解锁' : '尚未通关';
  if (e.metric === 'affinity') return `当前最高 ${AFFINITY_LEVEL_NAMES[e.current] ?? e.current} / 需 ${AFFINITY_LEVEL_NAMES[e.required] ?? e.required}`;
  if (e.metric === 'arenaRank') return `当前证据 ${fmt(e.current)} 分 / 宗师 ${fmt(e.required)} 分（现状展示，非永久解锁）`;
  if (e.metric === 'recharge') return e.unlocked && e.current < e.required ? '旧藏品已归档解锁' : `模拟累充 ¥${fmt(e.current)} / ¥${fmt(e.required)}`;
  if (e.metric === 'coinCollection') return '已收藏';
  if (e.metric === 'ingots') return `累计实付 ${fmt(e.current)} / ${fmt(e.required)} 元宝`;
  return `${fmt(e.current)} / ${fmt(e.required)}`;
}

function coinCollectionSection(): string {
  const cc = coinCollectionStatus(save);
  const gateText = cc.unlocked ? '已开放' : `未开放：${!cc.chapterCleared ? '需完整通关前 4 章' : ''}${!cc.chapterCleared && !cc.oldEnough ? '；' : ''}${!cc.oldEnough ? '需存档满 14 整天（第 15 天起）' : ''}`;
  const blockedText = (i: typeof cc.items[number]) => i.owned ? '已收藏 · 在上方手动佩戴'
    : i.blocked === 'not_unlocked' ? gateText
    : i.blocked === 'insufficient_coins' ? `铜钱不够，还差 ${fmt(i.price - cc.coins)}`
    : i.blocked === 'reserve' ? `买后须保留 ${fmt(cc.reserve)}（100 万安全垫 + 主力升至当前上限预留 ${fmt(cc.growthReserve)}），还差 ${fmt(i.reserveShortfall ?? 0)}`
    : i.blocked === 'invalid_balance' ? '铜钱余额异常，暂不可买' : '';
  return `<h3 style="margin:14px 0 6px">江湖雅藏 <span class="badge">后期铜钱收藏 · ${cc.ownedCount}/${cc.total} 已收藏</span></h3>
  <div class="card"><div class="muted">完全自选的纯外观收藏：3 称号 + 3 头像框，每件终身一次、无每日/随机/红点/属性、不自动佩戴。开放条件：完整通关前 4 章且存档满 14 整天（当前：${gateText}）。购买后余额须保留 ${fmt(cc.reserve)} 铜钱（100 万安全垫 + 当前上阵主力升至已开放等级上限的预留 ${fmt(cc.growthReserve)}）；这只是购买条件、不冻结铜钱，也不预知之后新开的等级上限/突破/升格花费——近期有培养计划就先别买。当前铜钱 ${fmt(cc.coins)}。</div></div>
  ${cc.items.map((i) => `<div class="stage ${i.owned ? 'claimable' : ''}"><div class="grow">
    <div class="nm">${'color' in i && i.color ? `<span class="badge" style="border:2px solid ${i.color};color:${i.color}">框</span> ` : ''}${esc(i.name)} <span class="badge">${i.kind === 'title' ? '称号' : '头像框'}</span>${i.owned ? ' <span class="badge ach-ready">已收藏</span>' : ''}</div>
    <div class="muted">${esc(i.description)} · ${fmt(i.price)} 铜钱${i.owned ? '' : ` · 买后余 ${i.after !== null ? fmt(i.after) : '—'}`} ${blockedText(i) ? ` · ${blockedText(i)}` : ''}</div></div>
    <button class="btn small ${i.owned ? 'ghost' : ''}" data-action="buy-coin-collection" data-id="${i.id}" ${i.canBuy ? '' : 'disabled'}>${i.owned ? '已收藏' : '收藏'}</button></div>`).join('')}`;
}

function identitySection(): string {
  const st = identityStatus(save);
  const chosen: Record<IdentityKind, string | null> = { title: save.identity?.titleId ?? null, frame: save.identity?.frameId ?? null };
  const row = (kind: IdentityKind, e: IdentityEntry) => {
    const hidden = chosen[kind] === e.id && !e.unlocked;
    return `<div class="stage ${e.selected ? 'claimable' : ''}"><div class="grow">
      <div class="nm">${e.color ? `<span class="badge" style="border:2px solid ${e.color};color:${e.color}">框</span> ` : ''}${esc(e.name)} <span class="badge">${IDENTITY_TIER[e.tier]}</span>${e.selected ? ' <span class="badge ach-ready">佩戴中</span>' : ''}${hidden ? ' <span class="badge">已选 · 资格暂缺，暂隐藏</span>' : ''}</div>
      <div class="muted">${esc(e.condition)} · ${identityProgressText(e)}${e.unlocked ? '' : ' · 未解锁'}</div>
      ${e.metric === 'stage' ? '' : progressBar(Math.min(e.current, e.required), e.required, 'ach-bar')}</div>
      <button class="btn small ${e.selected ? 'ghost' : ''}" data-action="equip-${kind}" data-id="${e.id}" ${e.unlocked && !e.selected ? '' : 'disabled'}>${e.selected ? '佩戴中' : e.unlocked ? '佩戴' : '未解锁'}</button></div>`;
  };
  const group = (kind: IdentityKind, name: string, list: IdentityEntry[], effective: IdentityEntry | null) => `
    <h3 style="margin:14px 0 6px">${name} <span class="badge">${list.filter((e) => e.unlocked).length}/${list.length} 已解锁</span>
    ${chosen[kind] ? `<button class="btn ghost small" data-action="equip-${kind}" data-id="">卸下${effective ? `「${esc(effective.name)}」` : '已选外观'}</button>` : '<span class="muted">未佩戴</span>'}</h3>
    ${list.map((e) => row(kind, e)).join('')}`;
  return `<h2 id="identity-section">称号与头像框 <span class="badge">纯外观 · 无属性无红点</span></h2>
  <div class="card"><div class="muted">按已有进度直接解锁（主线/试炼塔/图鉴/好感/突破/竞技/累消实付），旧档达标即可佩戴，不用先领成就奖励；累充相关项只是既有模拟档位的档案展示，不是新增门槛。称号在大厅、商城 VIP 卡与风云榜「我的」行展示，头像框给大厅立绘描边。两种外观可分别佩戴、分别卸下，不自动佩戴。擂台宗师按当前积分或仍保留的上季结算判定，资格消失时暂隐藏、恢复后重新显示。</div></div>
  ${group('title', '称号', st.titles, st.title)}
  ${group('frame', '头像框', st.frames, st.frame)}
  ${coinCollectionSection()}`;
}

function viewAchievements(): string {
  const all = achievementProgress(save);
  const sum = achievementSummary(save);
  const groups = ['全部', ...new Set(all.map((a) => a.group))];
  const claimable = all.filter((a) => a.claimable);
  const filtered = achFilter === '全部' ? all : all.filter((a) => a.group === achFilter);
  // 默认按 metric 折叠三档阶梯：最高已达成 + 下一档；可领经济项永不藏。展开全部看 135 项。
  let list = filtered;
  if (!achShowAll) {
    const ladders = new Map<string, typeof filtered>();
    for (const a of filtered) { const arr = ladders.get(a.metric) ?? []; arr.push(a); ladders.set(a.metric, arr); }
    list = [...ladders.values()].flatMap((ladder) => {
      const sorted = ladder.slice().sort((x, y) => x.tier - y.tier);
      const shown = new Set<string>();
      for (const a of sorted) if (a.claimable) shown.add(a.id);
      const achieved = sorted.filter((a) => a.achieved);
      if (achieved.length) shown.add(achieved[achieved.length - 1].id);
      const next = sorted.find((a) => !a.achieved);
      if (next) shown.add(next.id);
      if (!shown.size) shown.add(sorted[0].id);
      return sorted.filter((a) => shown.has(a.id));
    });
  }
  list = list.slice().sort((a, b) => Number(b.claimable) - Number(a.claimable) || Number(a.claimed) - Number(b.claimed));
  const row = (a: typeof all[number]) => `<div class="stage ${a.claimed ? 'ach-done' : ''}"><div class="grow">
      <div class="nm">${esc(a.name)} <span class="badge">${a.group}</span> <span class="badge">${a.kind === 'record' ? '荣誉' : '奖励'} · 第${a.tier}档 · ${a.points}点</span>${a.claimable ? ' <span class="badge ach-ready">可领取</span>' : ''}${a.kind === 'record' && a.claimed ? ' <span class="badge ach-ready">已记录</span>' : ''}</div>
      <div class="muted">${esc(a.description)} · ${Math.min(a.displayValue, a.target)}/${a.target} · ${a.kind === 'record' ? (a.claimed ? `已记录 · +${a.points} 纪念点` : `达成自动记录 · +${a.points} 纪念点（不发资源、不用点领取）`) : rewardText(a.reward)}</div>
      ${progressBar(Math.min(a.displayValue, a.target), a.target, 'ach-bar')}</div>
      ${a.kind === 'record' ? `<span class="badge">${a.claimed ? '已记录' : '未达成'}</span>` : `<button class="btn small" data-action="claim-achievement" data-id="${a.id}" ${a.claimable ? '' : 'disabled'}>${a.claimed ? '已领取' : '领取'}</button>`}</div>`;
  return `<h2 id="achievement-section">成就 <span class="badge">已达成 ${sum.achieved}/${sum.total} · 已记分 ${sum.points}/${sum.maxPoints}</span></h2>
  <div class="card"><div class="muted">135 项分两类：原 45 项奖励成就原 ID、原目标、原奖量不变，达成后点领取（红点与一键领取只看这 45 项）；新增 90 项荣誉成就只记纪念点（10/20/30 点、总上限 2,670，不能花、不能换物、不加战力），达成自动记录、不用逐项点领取，也不亮红点。周期类荣誉记录后跨日/跨周保留；旧档只按存档现能核对的进度回溯，不补造历史。</div></div>
  <div class="row wrap" style="margin-bottom:10px">${groups.map((g) =>
    `<button class="btn small ${achFilter === g ? '' : 'ghost'}" data-action="ach-filter" data-id="${g}">${g}</button>`).join('')}
    <button class="btn small ghost" data-action="ach-toggle-all">${achShowAll ? '折叠阶梯' : '展开全部'}</button>
    <button class="btn small" data-action="claim-achievements-all" ${claimable.length ? '' : 'disabled'}>一键领取${claimable.length ? `（${claimable.length} 项）` : ''}</button></div>
  ${list.map(row).join('')}
  ${identitySection()}`;
}

function viewCollection(): string {
  const bonus = collectionBonus(save);
  const tracks = collectionProgress(save);
  const trackDesc: Record<string, string> = {
    owned: '拥有武将数', stars: '全队总星数', awakened: '突破至少 1 阶的武将数',
  };
  return `<h2>图鉴收集加成</h2>
  <div class="card">
    <div class="muted">收集、升星、突破都会给<b style="color:var(--ink)">上阵全队</b>加攻击与生命，战斗与战力都真实生效。当前全队攻击 +${pct2(bonus.atk)} · 生命 +${pct2(bonus.hp)}（三线拉满各 +3.8%）。</div>
    ${tracks.map((t) => {
      const nextBonus = t.next ? `下一档 ${t.next.target}：攻击 +${pct2(t.next.atk)} · 生命 +${pct2(t.next.hp)}，还差 ${t.remaining}` : '已拉满';
      const cur = t.current ? `当前档 ${t.current.target}：攻击 +${pct2(t.current.atk)} · 生命 +${pct2(t.current.hp)}` : '尚未达成第一档';
      const max = t.tiers[t.tiers.length - 1].target;
      return `<div style="margin-top:10px"><div class="row"><b class="grow">${t.name} · ${trackDesc[t.metric] ?? ''} ${t.value}</b><span class="muted">${cur}</span></div>
      ${progressBar(Math.min(t.value, max), max, 'ach-bar')}
      <div class="muted">${nextBonus}</div></div>`;
    }).join('')}
  </div>`;
}

const EXCHANGE_META: Record<string, { icon: string; label: string }> = {
  coins: { icon: 'coin', label: '铜钱' },
  ingots: { icon: 'ingot', label: '元宝' },
  artifactMaterials: { icon: 'artifactMaterial', label: '神兵材料' },
  artifactShards: { icon: 'artifactShard', label: '神兵碎片' },
  shardChoice: { icon: 'shardChoice', label: '自选碎片' },
  heroShards: { icon: 'shard', label: '满星武将碎片' },
};
function exchangeBalance(kind: string): number {
  if (kind === 'artifactMaterials') return save.expedition.materials;
  if (kind === 'coins') return save.coins;
  if (kind === 'ingots') return save.ingots;
  if (kind === 'artifactShards') return save.artifactShards ?? 0;
  if (kind === 'shardChoice') return save.shardChoice;
  return 0;
}
function viewExchange(): string {
  const maxStarHeroes = Object.values(save.heroes).filter((h) => starOf(h) >= MAX_STAR);
  const recyclePick = maxStarHeroes.find((h) => h.id === recycleHeroPick)
    ?? maxStarHeroes.find((h) => recyclableHeroShards(save, h.id) >= 5) ?? maxStarHeroes[0];
  let html = `<h2 id="exchange-section">货币兑换</h2>
  <div class="card"><div class="row wrap">
    <span class="badge">${curAmount('coin', fmt(save.coins), 14)}</span>
    <span class="badge">${curAmount('ingot', fmt(save.ingots), 14)}</span>
    <span class="badge">${curAmount('artifactMaterial', String(save.expedition.materials), 14)}</span>
    <span class="badge">${curAmount('artifactShard', String(save.artifactShards ?? 0), 14)}</span>
    <span class="badge">${curAmount('shardChoice', String(save.shardChoice), 14)}</span>
    <span class="badge">${curAmount('skillBook', String(save.skillBooks ?? 0), 14)}</span>
  </div>
  <div class="muted" style="margin-top:6px">固定汇率、买卖有价差：兑换是处理囤积的回收口，日常产出还是靠推图、副本与活动。每笔最多 ${EXCHANGE.maxUnitsPerTrade} 份。</div></div>`;
  for (const route of EXCHANGE.routes) {
    const from = EXCHANGE_META[route.from];
    const to = EXCHANGE_META[route.to];
    const units = Math.max(1, Math.min(EXCHANGE.maxUnitsPerTrade, exchangeUnits[route.id] ?? 1));
    const isRecycle = route.from === 'heroShards';
    const heroId = isRecycle ? recyclePick?.id : undefined;
    const quote = exchangeQuote(save, route.id, units, heroId);
    const avail = isRecycle
      ? (recyclePick ? recyclableHeroShards(save, recyclePick.id) : 0)
      : exchangeBalance(route.from);
    html += `<div class="stage"><div class="grow">
      <div class="nm">${curIcon(from.icon as never, 16)} ${from.label} → ${curIcon(to.icon as never, 16)} ${to.label}</div>
      <div class="muted">每份：${from.label} ${fmt(route.cost)} 换 ${to.label} ${fmt(route.reward)} · 可用 ${fmt(avail)}${isRecycle && recyclePick ? (() => { const rs = shardRecycleStatus(save, recyclePick.id); return `（${esc(heroDef(recyclePick.id).name)}：可回收 ${rs.available}、突破预留 ${rs.reserved}、最多换 ${rs.maxTradeUnits} 份；自选碎片先留给未满星武将）`; })() : ''}</div>
      ${isRecycle ? (maxStarHeroes.length
        ? `<div class="row wrap" style="margin-top:6px">${maxStarHeroes.map((h) =>
            `<button class="btn small ${recyclePick && h.id === recyclePick.id ? '' : 'ghost'}" data-action="recycle-pick" data-id="${h.id}">${esc(heroDef(h.id).name)} 可回收 ${recyclableHeroShards(save, h.id)}</button>`).join('')}</div>`
        : '<div class="muted">还没有满星武将，满星后多余碎片可在这里回收。</div>') : ''}
      <div class="row" style="margin-top:8px">
        <button class="btn ghost small" data-action="exchange-step" data-id="${route.id}:-1" ${units <= 1 ? 'disabled' : ''}>−</button>
        <span class="badge" style="font-size:14px;padding:4px 12px">${units} 份</span>
        <button class="btn ghost small" data-action="exchange-step" data-id="${route.id}:1" ${units >= EXCHANGE.maxUnitsPerTrade ? 'disabled' : ''}>＋</button>
        <span class="muted grow">${quote.ok ? `付 ${from.label} ${fmt(quote.spent)}，得 ${to.label} ${fmt(quote.received)}` : quote.reason === 'max_star_required' ? '需要满星武将' : '余额不够'}</span>
      </div></div>
      <button class="btn small" data-action="exchange-do" data-id="${route.id}" ${quote.ok ? '' : 'disabled'}>兑换</button></div>`;
  }
  return html;
}

function viewArena(part: 'arena' | 'event' = 'arena'): string {
  const now = Date.now();
  if (visitArenaSeason(save, now)) persist();
  const arena = arenaDailyState(save.arena, now);
  save.arena = arena;
  const season = arenaSeasonStatus(save, now);
  const ev = eventState(save);
  const daysLeft = Math.max(0, Math.ceil((ev.startedAt + EVENT.durationDays * 86400000 - now) / 86400000));
  const fmtDay = (ms: number | null) => ms === null ? '' : `${new Date(ms).getMonth() + 1}月${new Date(ms).getDate()}日`;
  const prev = season.previous;
  let html = `<h2>AI 竞技场</h2><div class="card"><div style="font-size:18px;font-weight:800">${season.rank.label} · ${season.points} 分 · ${arena.wins}胜${arena.losses}负</div>
  <div class="muted">今日剩余 ${Math.max(0, ARENA.dailyLimit - arena.challenges)}/${ARENA.dailyLimit} 次 · 胜 +${ARENA.points.win} 分，负 -${ARENA.points.loss} 分</div>
  <div class="muted" style="margin-top:6px">本周赛季（${fmtDay(season.startsAt)}周一 00:00 – ${fmtDay(season.endsAt)}周一 00:00）：已打 ${season.matches}/${season.minimumMatches} 场${season.matches >= season.minimumMatches ? '，已达结算门槛' : `，还差 ${season.minimumMatches - season.matches} 场（胜负都算）`}；按当前段位周结算预览 ${rewardText(season.currentReward)}；下周开局保留 ${season.nextStartPoints} 分（300 分以上部分保留 80%，最多掉一段，无局空周不扣）</div>
  ${season.clockBlocked ? '<div class="muted" style="color:var(--red,#c0392b);margin-top:6px">系统日期早于竞技场存档，请校准后重试（未扣次数）</div>' : ''}
  ${prev ? `<div class="row" style="margin-top:8px"><div class="grow"><b>上季结算</b> <span class="muted">${prev.season} 周 · ${prev.rank.label} ${prev.points} 分 · ${prev.matches} 场 · ${rewardText(prev.reward)}${prev.claimed ? ' · 已领取' : ' · 本周内领取，过期不补'}</span></div>
  <button class="btn small" data-action="claim-arena-season" data-id="${prev.season}" ${prev.claimable ? '' : 'disabled'}>${prev.claimed ? '已领取' : '领取周结算'}</button></div>` : ''}
  </div>`;
  const choices = arenaOpponentChoices(personalTeamPower());
  html += `<div class="muted" style="margin:4px 2px 8px">按个人战力总和 ${fmt(personalTeamPower())} 分档匹配（不含缘分，与结算同口径；大厅实战战力 ${fmt(teamPower())} 含缘分，不用于匹配）；对手战力为面板值，阵容结构也会影响实战，挑顺手的打。</div>`;
  for (const row of choices.opponents) {
    const opp = row.opponent;
    html += `<div class="stage"${row.approach ? ' style="border-color:var(--gold,#c9a227)"' : ''}><div class="grow"><div class="nm">${opp.name} <span class="muted">战力 ${fmt(row.power)}</span>${row.approach ? ' <span class="badge">进阶试锋</span>' : ''}</div>
    <div class="muted">${opp.formation.map((f) => `${heroDef(f.heroId).name} Lv.${f.level}${f.star ? ` ${f.star}星` : ''}`).join('、')}</div>
    ${row.approach ? `<div class="muted">${esc(row.approach)}</div>` : ''}</div>
    <button class="btn small" data-action="challenge-arena" data-id="${opp.id}" ${arena.challenges >= ARENA.dailyLimit || season.clockBlocked ? 'disabled' : ''}>挑战</button></div>`;
  }
  if (part === 'arena') return html;
  html = `<h2>限时活动 · ${EVENT.name}（剩 ${daysLeft} 天）</h2>
  <div class="card row"><div class="grow"><b>${EVENT.currency.label} ${ev.tokens}</b><div class="muted">活动关卡首通和活动任务产出，兑换商店消耗，过期清零重开</div></div></div>`;
  for (const stage of EVENT.stages) {
    const cleared = ev.cleared.includes(stage.id);
    html += `<div class="stage"><div class="grow"><div class="nm">${stage.name} ${cleared ? '✓' : ''}</div>
    <div class="muted">敌军 Lv.${stage.enemyLevel}：${stage.enemies.map((id) => heroDef(id).name).join('、')}${cleared ? '' : `<br/>首通 ${EVENT.currency.label} +${stage.firstClear.tokens} · 元宝 +${stage.firstClear.ingots} · 铜钱 +${fmt(stage.firstClear.coins)}`}</div></div>
    <button class="btn small" data-action="challenge-event" data-id="${stage.id}">${cleared ? '再战' : '出战'}</button></div>`;
  }
  html += '<h2>活动任务</h2>';
  for (const task of EVENT.tasks) {
    const prog = Math.min(eventMetric(save, task.metric), task.target);
    const claimed = ev.claimedTasks.includes(task.id);
    html += `<div class="stage"><div class="grow"><div class="nm">${task.label}</div>
    <div class="muted">${prog}/${task.target} · ${EVENT.currency.label} +${task.reward.tokens} · 元宝 +${task.reward.ingots} · 铜钱 +${fmt(task.reward.coins)}</div></div>
    <button class="btn small" data-action="claim-event-task" data-id="${task.id}" ${prog >= task.target && !claimed ? '' : 'disabled'}>${claimed ? '已领取' : '领取'}</button></div>`;
  }
  html += '<h2>活动商店</h2>';
  for (const item of EVENT.shop) {
    const bought = ev.exchanged[item.id] ?? 0;
    html += `<div class="stage"><div class="grow"><div class="nm">${item.name}</div>
    <div class="muted">${rewardText(item.reward)} · 限兑 ${item.limit}（已兑 ${bought}）</div></div>
    <button class="btn small" data-action="exchange-event" data-id="${item.id}" ${ev.tokens >= item.tokenCost && bought < item.limit ? '' : 'disabled'}>${EVENT.currency.label} ${item.tokenCost} 兑换</button></div>`;
  }
  return html;
}

function viewDaily(): string {
  refreshStamina(save);
  const stStatus = staminaStatus(save);
  const stBuy = staminaPurchaseStatus(save, Date.now(), vipLevel(save).perks.staminaBuyExtra);
  const signed = save.signIn.lastDate === todayKey();
  const nextReward = DAILY.signInRewards[save.signIn.totalDays % DAILY.signInRewards.length];
  const idle = idleAccrual(save);
  let html = `<h2>挂机收益</h2><div class="card row"><div class="grow">
    <div style="font-size:17px;font-weight:700">${idle.tierChapter > 0 ? `已积累 ${idle.hours.toFixed(1)} 小时` : '通关第 1 章后解锁挂机'}</div>
    <div class="muted">${idle.tierChapter > 0 ? `铜钱 +${fmt(idle.coins)} · 元宝 +${idle.ingots} · 碎片银行 +${idle.shards.toFixed(1)}（离线封顶 ${IDLE.maxOfflineHours} 小时）` : '挂机按已通关最高章节产出铜钱、元宝和碎片'}</div></div>
    <button class="btn small" data-action="claim-idle" ${idle.coins + idle.ingots > 0 ? '' : 'disabled'}>领取</button></div>
  <h2>体力</h2><div class="card row"><div class="grow"><div style="font-size:17px;font-weight:700">${curAmount('stamina', `${stStatus.active}/${stStatus.activeCap}${stStatus.reserve > 0 ? ` · 储备 ${fmt(stStatus.reserve)}` : ''}`, 20)}</div>
    <div class="muted">每 ${DAILY.stamina.regenMinutesPerPoint} 分钟恢复 1 点（只恢复到 ${stStatus.activeCap}）· 推图/扫荡每次 ${DAILY.stamina.stageCost} 点，先扣当前槽、不够自动用储备。奖励超过上限的部分进储备，不会白丢；储备偏多时元宝买体力会暂停，先消耗再买。今日已买 ${stBuy.used}/${stBuy.limit} 次${stBuy.reason === 'reserve_limit' ? ' · 当前储备偏多，暂不可买' : ''}</div></div>
    <button class="btn small" data-action="buy-stamina" ${stBuy.canBuy ? '' : 'disabled'}>${curIcon('ingot',14)}${DAILY.stamina.buyWithIngots.cost} 买 ${DAILY.stamina.buyWithIngots.amount} 体力</button>
${vipLevel(save).perks.dailyExtraStamina > 0 ? `<button class="btn ghost small" data-action="claim-vip-daily" ${shopState(save).vipDailyLastClaim === todayKey() ? 'disabled' : ''}>${shopState(save).vipDailyLastClaim === todayKey() ? 'VIP 体力已领' : `领 VIP 体力 +${vipLevel(save).perks.dailyExtraStamina}`}</button>` : ''}</div>
  <h2>签到（已签 ${save.signIn.totalDays} 天）</h2><div class="card">
    <div class="row wrap">${DAILY.signInRewards.map((r, i) => `<span class="badge" style="${i === save.signIn.totalDays % 7 && !signed ? 'border-color:var(--gold);color:var(--gold)' : ''}">第${i + 1}天 ${rewardText(r)}</span>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn" data-action="signin" ${signed ? 'disabled' : ''}>${signed ? '今日已签到' : `签到领 ${rewardText(nextReward)}`}</button></div></div>
  <h2>每日任务</h2>`;
  for (const task of DAILY.dailyTasks) {
    const prog = Math.min(taskProgress(save, task.id), task.target);
    const claimed = save.daily.claimed.includes(task.id);
    const done = prog >= task.target;
    html += `<div class="stage"><div class="grow"><div class="nm">${task.name}</div>
      <div class="muted">${prog}/${task.target} · 奖励 ${rewardText(task.reward)}</div></div>
      <button class="btn small" data-action="claim-task" data-id="${task.id}" ${done && !claimed ? '' : 'disabled'}>${claimed ? '已领取' : '领取'}</button></div>`;
  }
  html += `<p class="muted">阵营克制：魏克蜀、蜀克吴、吴克魏，克制方伤害 +${DAILY.factionCounter.bonus * 100}%，群雄不参与克制。</p>`;
  return html;
}

function viewMore(): string {
let html = `<h2>存档</h2><div class="card">
<p class="muted">存档存在本机浏览器。换手机/电脑时导出存档码，再在另一台导入。</p>
<div class="row wrap"><button class="btn small" data-action="export">导出存档码</button></div>
<textarea id="save-code" placeholder="导出后显示在这里；导入时把存档码粘贴到这里" style="margin-top:10px"></textarea>
<div class="row wrap" style="margin-top:10px"><button class="btn ghost small" data-action="import">导入存档码</button>
<button class="btn ghost small" data-action="reset-save">重置存档</button></div></div>
<h2>设置</h2><div class="card row"><div class="grow">音效</div>
<button class="btn ghost small" data-action="toggle-sound">${isMuted() ? '已静音，点开' : '已开启，点关'}</button></div>
<div class="card row"><div class="grow">战斗直接结算（自动跳过动画）</div>
<button class="btn ghost small" data-action="toggle-auto-skip">${autoSkipBattle ? '已开启，点关' : '已关闭，点开'}</button></div>
<div class="card row"><div class="grow">震动反馈<span class="muted">（按钮/出 SSR/养成成功时轻震，iPhone Safari 不支持则无感）</span></div>
<button class="btn ghost small" data-action="toggle-vibrate">${vibrateOn ? '已开启，点关' : '已关闭，点开'}</button></div>
<h2>关于</h2><div class="card muted">
<b style="color:var(--ink)">三国江湖 v${GAME_VERSION}</b> · 存档版本 v${save.version} · 单人假钱爽玩，全部数据存在本机。<br/>
添加到主屏幕后以 App 模式运行（无浏览器地址栏）；底部页签与返回按钮在任何页面都可达。更新日志见下。</div>
<h2>更新日志</h2><div class="card muted">
<b>v1.8.11 战力口径校准 · 构成同源</b>：接 G1 审计（Dot PR #132）——大厅/布阵/战役的阵容战力改为当前实际五格的实战口径（含已激活缘分与图鉴，与开战四维同源）；武将详情四维补上图鉴加成（此前详情漏算、与战斗不一致），新增「战力构成」逐层拆分（基础→等级→星级→装备→天赋→好感→突破→神兵→缘分→图鉴，精确勾稽到总战力，技能倍率与合击不折假分）；主线关卡卡新增我方实战 / 推荐参考 / 敌面板三数（推荐由 48 关独立训练阵校准、留出验证，不是敌面板也不是胜率，第一章多为参考值），点「抽样提示」才用 16 个独立种子只读模拟当前阵容（不扣体力、不动存档与随机数、非必胜保证，超时多会提示换输出/站位）。竞技场匹配与结算保持原个人战力口径不变、页面已分标。战斗伤害、权重、奖励、价格与存档（仍 v33）全不变。<br/>
<b>v1.8.10 江湖雅藏 · 后期铜钱收藏</b>：铜钱早缺晚多、不统一涨价——「更多-成就」页身份收藏区新增安静的后期出口：3 称号 + 3 头像框（16 万–64 万铜钱、共 228 万），完全自选、每件终身一次、无每日/随机/红点/属性、不自动佩戴。开放条件：完整通关前 4 章且存档满 14 整天；购买后余额须保留 100 万安全垫 + 当前上阵主力升至已开放等级上限的预留（只作购买条件、不冻结铜钱，差 1 也不行），近期有培养计划先别买。买到的在称号/头像框列表手动佩戴。离线对照（200 人×28 天六群）六章节奏与神兵里程碑逐项不变；高压培养下收藏会挤占未来等级投入，所以不做首页推荐。存档仍 v33。<br/>
<b>v1.8.9 洗练玄铁预留护栏</b>：洗练卡新增一行只读提醒——按你的神兵自选目标（没选时参考当前主力）算下一星（含未锻造的锻造费）与三星还差多少玄铁，洗这一次后缺口变大、或原本够变不够会明确标出；只提醒不拦截、不预留扣款、不改洗练价格与保底，取消不扣钱，确认仍走原洗练。离线对照（200 人×28 天）显示避开警告洗练能让零氪两周五星 195→200 人，但少洗也有战斗机会成本，所以不硬拦。存档仍 v33。<br/>
<b>v1.8.8 大厅视觉定版 · 成熟手游骨架</b>：大厅按「成熟数值卡牌手游构成 + 克制字阶」重做——夜景场景全屏、最强武将居中站场（下半羽化融入场景、脚下金色光圈、名牌标觉醒与战力），左上头像框+主公/VIP+细衬线大字战力，顶栏资源改胶囊带加号（体力去日常、元宝去商城、铜钱去兑换）；功能入口围四边：左日常/行囊/商城/武将、右招募/战役/布阵/军团，统一深蓝底座+描金边+金色线图标+白字标签，日常/招募/战役带数量角标、其余红点口径不变；今日待办活动横幅与底部大号金色「继续推图」主按钮保留原逻辑（补齐上阵/领铜钱升级/体力不足/回原关四种状态不变），场景下方快捷行与「江湖新事」入口一个不少。只改大厅呈现与顶栏/页签质感，数值、红点判定与存档不变（仍 v33）；这套视觉语言后续推广到其他页面。<br/>
<b>v1.8.7 主力神兵自选引导</b>：接材料经济审计后续（Dot PR #126）——上阵五名主力在武将详情神兵区新增「主力自选引导」：本人专属、通用兜底、已装备/已有通用优先展示，共享通用被队友装备时明示占用者且不可抢装；点选一件只做预览（当前战力→装备后战力可为负、锻造/升星单步缺口、三星/五星/三星+灵品剩余总预算），不自动锻造、装备、升星或花任何资源，升格/强化仍在下方神兵卡自主操作。没有专属的主力可用通用兜底成型；切换目标只换预览，已投入的通用不拆、不迁移、不退款。选择只存在本次打开期间，不写存档、不加红点，存档仍 v33。<br/>
<b>v1.8.6 成就扩容 45→135 项</b>：接借鉴审计 B10 最后一项（Dot PR #122）——长线目标密度补齐：原 45 项奖励成就原 ID、原目标、原奖量全部不变（全奖池铜钱 139,500 / 元宝 3,900 / 自选碎片 465 / 技能书 315 / 神兵碎片 420 / 招募券 15 逐项守恒，已领不重发、老未领照旧领）；新增 90 项荣誉成就（29 条三档阶梯 + 3 条周常路线胜记，覆盖精英/三星/招募/阵营/五星/突破/Lv.40·50/技能/好感/红装/洗炼/升阶/神兵/竞技/材料本/好友/军团/签到/日常/活跃/战令/周常），只记 10/20/30 纪念点（总上限 2,670，不能花、不能换物、不加战力），达成在存档落盘时自动记录，不用逐项点领取、不亮红点；周期类记录后跨日/跨周不撤回，旧档只回溯现能核对的进度。成就页顶部明示已达成与已记分，默认按阶梯折叠（最高已达成 + 下一档，可领项不藏），可展开全部 135 项；红点与一键领取仍只看原 45 项经济成就。存档仍 v33、无新字段，借鉴审计 B1–B10 至此收官。<br/>
<b>v1.8.5 分段等级上限 30→40→50</b>：接借鉴审计 B9（Dot PR #120）——等级线不再 30 一次到顶：完整通关第六章后全体武将上限开放 40；再任一同一武将达到 Lv.40 且突破二阶，全账号开放 50（不是人人都要突破）。新段每级成长为原段 25%（30→40）、12.5%（40→50），Lv.40 裸属性相对 Lv.30 约 +6.6%、Lv.50 约 +9.9%，升级费为原价 ×2 / ×3（单将两段合计约 104 万铜钱）；原 1–30 级属性、价格与「达到 Lv.30」成就全部不变。武将详情、教习札、败战整队升级与确认都按当前动态上限报价，未解锁段位明示下一门槛，不再误报「已满级」。存档升 v33（旧档无损保留，合法 40/50 级可导出导入；损坏越界档拒绝不静默降级）。<br/>
<b>v1.8.4 免费低阶池 · 保底进度明示</b>：接借鉴审计 B7（Dot PR #111）——通关 1-8 后招募页开放每日免费低阶招募：本地自然日每天 1 次、不积攒无付费补抽，85% 已有 R/SR 本将碎片 +1、12% R、3% SR、不出 SSR（重复 R/SR 转碎片 1/2），不推进主池保底/UP、不计招募任务，大厅不加红点。招募页保底进度明示：最迟再 X 抽必出 SSR、最迟再 Y 抽必出 SR 或更高（可能提前出，两条同时触线 SSR 优先、不保证各出一张）；大厅招募招牌同步同一口径。存档不变（只加免费领取日期，旧档按未领）。<br/>
<b>v1.8.3 关卡产出修复 · 三星扫荡加成</b>：接借鉴审计 B6（Dot PR #110）——修首通铜钱倒挂：第四至六章首通额外铜钱逐关抬到至少第三章同序水平（每章 10,000 起、末关原价不降，三章首通合计最多多得 157,500；已领过的不回填、没打的按新价，关卡节点明示首通铜钱）。已通关一星即可扫荡不变，三星关卡每次扫荡额外 +5% 基础铜钱（与 VIP 加成相加不相乘，元宝/掉装不加，扫荡×10 按实际次数，地图与扫荡提示明示额外额）。评星第三条件多样化：四至六章第 2/4/6 关改耐久目标——全队剩余总血量 ≥70%（可慢打护血线），其余关仍看回合；无人倒下仍独立计星，旧三星与章节宝箱账本不回退。存档不变。<br/>
<b>v1.8.2 装备强化后段平滑</b>：接借鉴审计 B5（Dot PR #109）——强化 +1~+5 原价不变，+6 起每级只小涨一档，不再陡峭翻倍：红装最后一级 105,248→16,066 铜钱，单件红装满强化约 136.9 万→33.4 万（不算暴击跳级）；已强化等级与属性原样保留，已付费用不追溯。单次与一键强化同一报价。套装说明同步修正：百分比显示小数（如青锋 2 件攻击 +2.4%），并明示四件套在两件套之上额外叠加。存档不变。<br/>
<b>v1.8.1 稀有度成长 · 突破改价</b>：接借鉴审计 B4（Dot PR #108）——等级成长按稀有度分档：R 每级 11% 不变、SR 11.25%、SSR 11.50%（一级全不变，Lv.30 战力 SR 约 +1.6~1.75%、SSR 约 +3.4~3.5%，同稀有度敌将同涨，旧档直接重算不扣资源）。突破总价改少铜钱多碎片：铜钱合计 60,000→45,000，本将碎片 135→150（前两阶碎片不变，三至五阶增加）；已完成阶数不追扣，未来阶按新价，满星碎片回收预留也按新价留足——可回收变少是预留变多，不是库存被扣。武将详情突破区明示本将成长率与新报价。存档不变。<br/>
<b>v1.8.0 怒气系统 · 战斗演出</b>：接借鉴审计 B1/B8（Dot PR #107 + Muse #105）——技能不再固定第 3 回合全场齐放，改由怒气决定：每人 0 起步、普攻/医师普疗 +50、存活受击 +5（每次行动至多充能一次，暴击不翻倍、合击不增不耗），满 100 在自己下一次行动释放技能并清零；被集火的慢前排有机会第 2 回合抢先放，没挨打的后排仍第 3 回合放。敌我、竞技 AI、Boss、历练借将同规则，治疗技能同样耗怒。战斗画面每人血条下新增怒气条（橙条渐满、满怒金光+「怒满」标，跳过与播完条值一致），技能释放横幅保留、合击横幅独立，伤害数字按占目标生命比例分档（≥15% 放大金字、<3% 缩小，暴击/治疗原样）。伤害/奖励表与存档不变。<br/>
<b>v1.7.9 界面质变 · 大厅场景化 + 品质色语言</b>：接借鉴审计 B2/B3（#103/#104）——大厅不再是卡片列表：全屏国风江湖夜景场景（自制生图）+ 麾下最强武将大立绘主视觉占屏，推图/招募/武将/布阵/战役/行囊/日常/商城改成场景两侧的地点招牌（城门/酒馆/演武场/点将台/擂台/驿站/茶棚/市集），主公信息、今日待办横幅与主 CTA 融入场景；功能、红点与首章单 CTA 口径不变，江湖新事在场景下方。主线章节改地图节点构成：关卡沿道路左右交替、节点徽记标关号/已通，下一关金边脉冲。品质色全游戏统一一套阶梯（绿&lt;蓝&lt;紫&lt;橙&lt;红&lt;金）：武将 R=蓝、SR=紫（不再银紫两说）、SSR=金，装备绿蓝紫橙红、神兵凡蓝/灵紫/仙橙/神金，材料/碎片/技能同阶梯——边框色+同色深底+名字色三件套贯穿武将卡、装备槽、行囊格子与技能卡，顶级品质（红装/SSR/神品）加光晕流光装饰层；行囊格子改品质底色+切角，装备格右上标强化等级，碎片有斜角标与整件区分。只改呈现，数值与存档不变。<br/>
<b>v1.7.8 五星技能形态</b>：接专属技能质变（Dot PR #106）——单体/前排/后排共 22 位武将的五星形态把三星的溅射从一名扩到至多两名，但共用原来那一份 22% 预算（两人各 11%、只剩一名额外目标时仍给满 22%，主击与星级倍率不变，不叠第二层倍率）；全敌与群疗维持原有五星控制/护援，不再叠群伤群疗。武将详情技能卡改为「当前形态 + 下一形态预告」（含形态名，如赵云「双锋追击」），升到 3/5 星的演出同步报形态名。竞技带星 AI 敌我同规则，普通敌人与 Boss 不开启。碎片与存档不变。<br/>
<b>v1.7.7 首章只置顶一个目标</b>：接审计修复 5（Dot PR #96）——第一章未通时大厅首屏只给一个高强调动作：有替补先补齐上阵；否则只有现成免费铜钱奖励恰好补齐一次上阵武将升级时才置顶去领（明示来源与给谁升级，不自动领、不自动升级）；体力不足只定位关卡说明恢复、不推购买；其余直接回当前关/首败原关，章节宝箱等可领奖励不拦路。首章期间大厅与底栏的聚合红点退下（具体领取处的状态与一键领取照旧，不吞奖），通关 1-8 或老档已有后章进度立刻恢复原大厅与红点。存档版本不变。<br/>
<b>v1.7.6 奖励衔接到下一战</b>：接审计修复 4（Dot PR #94）——主线胜利掉装在结算页直接「查看这件」（按背包唯一 UID 定位，不猜同名；已穿戴/分解诚实提示），行囊详情里选上阵武将先对比部位/现装/战力/套装激活，确认才走现有穿戴演出，锁定/待选词条不快捷替换，穿完回同一战果。章节宝箱在结算页就地领取（与主线页、大厅一键领同一账本防重复），不再提示去主线页找。补阵补满后保留「返回原关」按钮并定位到该关卡（不自动开战）。存档版本不变。<br/>
<b>v1.7.5 招到的人立即上阵</b>：接审计修复 2（Dot PR #92）——招募结果里新将卡直接给「用到阵里」（已上阵只标注、全重复不打扰），点开在同一布阵面板顶部选槽：空位先列、推荐前后排、点槽先预览（换下谁、战力前后、治疗名单；会失去最后一位治疗时红字明示原治疗者，仍可确认或换槽），确认才落档，不自动下将、不动预设/装备/养成。首十连补完一位留在同一面板继续补下一位新将；面板可直达待打关（不自动开战）。败北页「去补齐/调整」现在保留原关目标，布阵后能回原关。大厅主动作合成「待打关 · 已上阵 x/5 → 补齐上阵」，没有替补或已满阵则直达待打关，不强制满五人才开战。存档版本不变。<br/>
<b>v1.7.4 首败有处方</b>：按新档试玩审计（Dot PR #90）修败北结算——战败不再只给一句泛建议，而是摆出战报证据（第几回合谁击倒我军首位、敌军还剩几人约多少生命、是不是近败），再给一个现在就能做的动作：阵上有空位先补齐上阵；满阵且铜钱够时一键把全员升到目标等级（明示总价、确认后才扣）；无医师时提示换治疗上场。不推抽卡、不承诺必胜。败北页可直接「回到原关再战」。武将详情新增「升到 Lv.+4」档位，空阵挑战不再误扣体力。不降难度、不增入口，存档版本不变。<br/>
<b>v1.7.3 江湖频道</b>：新增单机模拟世界频道「江湖频道」（大厅「江湖新事」与「更多」入口）——通关 1-3 后开放，每日本地午夜换一刊：2 条江湖传闻、4 条具名江湖人物闲聊、2 条与你已达进度呼应的话（祝贺/邀你试阵各一）。八期主题轮转（渡口/试炼塔/行囊/拓影谷/照夜军/竞技/汉中/茶棚，共 96 条文案），当天六位发言人来自风云榜同一批 36 位具名人物；同日重进不变、离线不补旧刊。固定标注「单机模拟 · 非真实玩家」：不联网、无发言/点赞/在线人数、无红点、无任何奖励或战力效果，纯看个江湖人气。老存档首开直接看当期。存档升 v32。<br/>
<b>v1.7.2 照夜军</b>：新增单机模拟军团「照夜军」（大厅「江湖新事」与「更多」入口）——通关 4-8 后手动加入，8 名成员是风云榜同一批江湖人物（固定标注单机模拟，不联网、不聊天、不踢人、无红点）。成员每天各自贡献推军团经验（只记你到访当天，不补历史、与充值无关），110/300 经验升 2/3 级。你每天可捐一档铜钱（900 铜钱，Lv.1）与一档元宝（90 元宝，Lv.2，纯自愿），各得 10 军团币 + 8 贡献；捐献不计累消/活跃/战令。军团商店固定周货架：技能书×2（38 币，Lv.1）、自选武将碎片×1（45 币，Lv.2）、神兵碎片×1（55 币，Lv.3），每格每周一次、周一刷新、军团币可跨周攒（买齐一周需 138 币，单捐铜钱一周最多 70 币，按缺口攒）。老存档不补历史贡献。存档升 v31。<br/>
<b>v1.7.1 游戏感第一批 · 行囊与装备演出</b>：新增「江湖行囊」背包（大厅与「更多」入口）——装备（含已穿戴标识与神兵）、材料（神兵材料/碎片、技能书、教习札、好感礼物）、武将碎片与自选碎片、消耗品（招募券、灯会令、体力、元宝、铜钱）统一进格子背包，稀有度框、数量角标、分类页签，点格子看用途、来源与去使用跳转。装备穿戴、一键换装、强化（暴击更隆重）、一键强化、精炼升阶、洗练采用新词条都有全屏演出：光柱射线、装备大图标、属性变化与战力增减逐行浮现，点任意处关闭，不再只是一闪而过的提示。界面质感同步提升：底部页签选中态、按钮按压、卡片与格子入场、弹窗出入动画、顶栏资源质感。数值与存档不变。<br/>
<b>v1.7.0 江湖邮箱</b>：新增游戏内邮箱（大厅「江湖新事」与「更多」入口）——单机系统信件，只收版本公告与竞技周结算通知，不联网、不收玩家邮件。通关 4-8 后收到本期版本信「邮箱开张」，附 1 本技能书（每档一次、14 天有效，过期未领不补发）；竞技周结算后收到通知信（7 天有效、无附件，周奖仍去竞技场原入口领，信里有直达按钮）。读信与领附件分开，附件可单领也可一键领（并入大厅一键领取），未读或附件待领时亮红点。邮箱最多 12 封，未过期待领附件不会被挤掉；旧档不补发历史信件。存档升 v30。<br/>
<b>v1.6.9 称号与头像框</b>：新增 12 个称号、10 个头像框，全部按已有进度直接解锁（主线/试炼塔/图鉴收集/武将好感与突破/竞技胜场/累消实付），旧档达标即可佩戴、不用先领成就奖励；在「更多-成就」页末尾或商城里佩戴、分别卸下，称号显示在大厅主公信息条、商城 VIP 卡与风云榜「我的」行，头像框给大厅立绘描边。纯外观：无属性、无奖励、无红点、不自动佩戴；累充相关项只是既有模拟档位的档案展示，旧商城已佩戴的汉中凯旋与三色框自动迁移保留。擂台宗师按当前竞技积分或仍保留的上季结算判定，资格消失时暂隐藏、恢复后重新显示，不是永久赛季奖。存档升 v29。<br/>
<b>v1.6.8 装备精炼升阶</b>：通关 5-8 后开放——橙装、红装可在装备详情里精炼升阶（各两档，不变色）：逐档消耗 1 / 2 件同品质未投资背包装（0 级、未锁、无洗练记录，槽位套装不限，自己手选、默认不勾），主属性累计橙装 +0.80 / +1.60 个百分点、红装 +1.00 / +2.00 个百分点（乘槽位系数前，已计入面板与战力）。已穿装备可作目标；锁定或有待选洗练时先处理。升阶不可撤销、分解不加价也不退材料，好套装先留够再喂。无新货币、无随机、无红点。老存档装备原样保留。存档升 v28。<br/>
<b>v1.6.7 武将好感度</b>：通关 3-8 后开放——每天首次打赢或扫荡成功任一材料本，附赠一份礼物（照夜金山行旅茶/演武场砺刃石/拓影谷江灯笺/铁雨坞旧谱签，四本共享一份、可囤积、不补发）。在武将详情赠礼涨好感：常礼 +8、阵营偏好 +12，每天全队最多送 2 份。好感分初识/相谈/相知/相托/同心/知己六级，相谈、相托、知己各解锁一段剧情可反复点阅；相知起给微小生命/防御加成（知己最高生命 +0.80% / 防御 +0.60%，已计入面板）。没有付费礼物、没有红点，好感跟武将本人走，无损换将不交换。老存档从空礼袋、0 好感起算。存档升 v27。<br/>
<b>v1.6.6 累消里程碑</b>：商城新增与累充分开的「累消里程碑」——累计实付游戏内元宝达 6,000 / 15,000 / 30,000 / 60,000 / 120,000 / 240,000 / 480,000 / 960,000 八档，逐档返还招募券/自选碎片/神兵碎片/技能书（全领合计 20 券/25 自选/25 神兵碎片/37 技能书），花出去的元宝也有可见回报。只统计更新后实付：元宝招募、元宝装备匣、买体力、神秘商店元宝货架（折后价）计入；招募券/铜钱消费、货币兑换回收、模拟 ¥ 充值、失败扣款都不计，老存档从 0 起算（历史消费无法区分券/元宝，不推算误发）。八档一次性、长期有效、不重置、无倒计时，可领时商城与招募页签亮红点并进一键领取；商城卡明示已累计、下一档还差多少与计入口径。存档升 v26。<br/>
<b>v1.6.5 竞技场周赛季</b>：AI 竞技场新增每周结算——本地周一 00:00 开季、下周一同一时刻结束；每周至少打 3 场（胜负都算，0 分青铜也发招募券 1 张），按周末段位发周奖（青铜 1 券；白银加技能书/元宝；黄金再加自选碎片；白玉/宗师再加神兵碎片，宗师 1 券/2 自选/2 神兵碎片/3 技能书/45 元宝）。结算在紧接的一周内领取，过期不补；可领时战役页签与竞技入口亮红点，也进一键领取。换季积分保留：300 分及以下原值，300 分以上部分保留 80%（最多掉一段），没打的空周不扣、离线多周只降一次。日常 5 次、胜 +24/负 −12、日常奖励与终生战绩不变；竞技页明示本周场次/门槛、当前段位周奖预览与下周开局分。老存档从首次进竞技页或打完一场开始记当周，不回算旧局、不补发旧季。存档升 v25。<br/>
<b>v1.6.4 好友模拟</b>：通关 4-8 后开放——与风云榜同一批 36 位江湖人物交友（初始 3 位，每日最多加 2 位、上限 12 位，加了不能删，挑招牌将合用的）。每天至少一位好友送 2 体力，昨天赠过的人可能回赠一封（最多 2 封/4 体力，未领不累积，一键领取，溢出进储备）；你每天可免费赠 2 位好友（不扣你的体力）。历练开局前可借好友招牌将助战（每日 1 次，替换一名已上阵武将、最高 2 星，敌军按借前原阵缩放；客将不参加缘分/合击、不进图鉴，助战局不记历练与合击成就，碎片只给自己的武将）——缺治疗或前排时再借，完整阵容硬借未必划算，不借完全一样。固定标注「单机模拟 · 非真实玩家」：不联网、不聊天、不亮红点。大厅「江湖新事」与「更多」有入口。老存档默认无好友状态。存档升 v24。<br/>
<b>v1.6.3 天赋命格</b>：通关 6-6 后开放——每名武将可在详情里三选一命格，也可以不选：攻·破阵（攻击 +2%、生命 −2.5%）、防·守势（生命 +3.5%、防御 +1%、攻击 −2%）、技（速度 +2%、攻击 −2%，再按技能类型给单点/范围/治疗技能系数 +4.5%~5%，名字随技能变点破/连策/回春）。首次免费选，换想法花 2,400 铜钱重置再选（会先确认，不重复扣费）；没有默认必选，按阵容里的活儿选。命格跟武将本人走，无损换将不交换、阵容预设共用当前命格。老存档默认未选。存档升 v23。<br/>
<b>v1.6.2 装备洗练</b>：通关 4-8 后开放——在武将详情点任意装备（穿戴或背包）即可洗练，每次 4 神兵材料 + 1,800 铜钱，随机出一条非主属性副词条（攻击/生命/防御/速度，品质越高上限越高，红装单件至多 +3%、速度 +1.35%）。先出预览再二选一：采用新词条或保留旧词条（保留不退本次材料，旧词条决议前一直生效），关掉弹窗预览也不会丢；待选时不能分解或新锁定。第 12 次保底可任选一项直接满值，拒绝保底不浪费资格，进度跟着这件装备走。洗练与神兵升级共用神兵材料，首条够用就可收手。老存档装备原样保留。存档升 v22。<br/>
<b>v1.6.1 竞技场后期衔接</b>：修竞技场最高档的入门对手——「铁羽玄旗」原为双前排+群疗+三星质变的强阵，面板战力看着最低、实战却比中位对手更难打，零氪后期选它反而持续掉分。现调为 20–22 级全二星（中高位两队不变，仍是三星/四星强阵），竞技页标为「进阶试锋」，想稳段位可先挑战这一队；三队都显示面板战力与星级。若挑战时阵容战力已换档，会提示重新选择且不扣次数。积分、奖励、段位与存档均不变。<br/>
<b>v1.6.0 江湖风云榜</b>：新增 AI 玩家生态三榜——与讨伐首领同一批 36 位江湖人物（桥下半壶、霜瓦客等），随开档天数各自成长、擅长不同，战力/试炼塔/竞技三榜分开排，你的阵容战力、塔层与竞技积分实时插入名次，页面明示还差多少超过谁。固定标注「单机模拟 · 非真实玩家」：不联网、无奖励、无红点、不用打榜，竞技榜人物只标参考流派不可约战。大厅「江湖新事」与「更多」有入口。老存档直接按开档年龄看榜。存档升 v21。<br/>
<b>v1.5.9 周末三路会试</b>：通关第 2 章开放的周常副本——本地周六 00:00 开门、周一 00:00 关门，三路任选一箱（4 技能书 / 2 自选碎片 / 8 神兵碎片，缺哪种选哪路），三路共用两次尝试、只领首胜一箱，每战 6 体力（储备可补差），输了可换路重试；不扫荡、不扣材料本次数、不计活跃/战令、不亮红点，错过不欠债。战役枢纽与大厅「江湖新事」有入口，工作日可先看阵容磨阵。老存档不补旧周。存档升 v20。<br/>
<b>v1.5.8 体力储备与满星碎片回收</b>：体力奖励超过 120 上限的部分不再白丢，自动进「储备」——顶栏与日常页显示「当前/120 · 储备 N」，推图/扫荡/材料本先扣当前槽、不够自动用储备；自然恢复仍只到 120。元宝买体力与神秘商店体力格在储备偏多时会暂停出售（不扣款），有储备就不必再买体力包；VIP 每日体力与已购礼包照常全额到账。满星武将多余碎片在「更多-货币兑换」按 5:1 回收自选碎片，页面明示可回收、突破预留与最多可换份数，突破所需碎片不会被回收掉。老存档超过 120 的体力完整转入储备。存档升 v19。<br/>
<b>v1.5.7 专属技能质变</b>：武将升到 3 星 / 5 星，专属技能发生形态变化，不只是倍率变大——单体/前排/后排技能三星追加溅射补刀（原倍率 22%），全体技能三星起给最快敌人减速（五星减速两名），群疗三星净化队友减速、五星额外护援减伤；五星各型再强化一档。武将详情技能区可看两档质变说明与解锁进度，升至 3/5 星演出会提示，战报会标注质变效果。普通敌人没有质变，竞技场带星对手同规则。存档不变。<br/>
<b>v1.5.6 神秘商店</b>：通关第 1 章后开放，每天三格随机折扣货（铜钱格/元宝格/混合格：技能书、神兵材料、招募券、自选碎片、神兵碎片、体力），本地 00:00 自动换货、每格限购一次、不手动刷新、不亮红点；成交价不低于固定兑换与招募底价，按缺口选购即可，不必买齐。大厅「江湖新事」与「更多」有入口。老存档从今天的货架开始，不补历史。<br/>
<b>v1.5.5 江湖战令</b>：双周一期（周一本地时间 00:00 换期，首期 12 月 21 日开门），共 6 级；经验来自每日活跃度（签到/日常任务/推图扫荡/招募/历练/竞技，1 点 = 1 XP，做日常自动涨，不用领活跃箱），约 10～12 天满级。免费轨与 ¥18 模拟付费轨双轨奖励（招募券/自选碎片/神兵碎片/技能书；模拟标价不扣任何货币、不计累充/VIP，解锁后逐项领取），到期未领失效。大厅「江湖新事」与「更多」有入口，可领时亮红点并进一键领取。老存档不补记历史活跃，只从今天起计。<br/>
<b>v1.5.4 新手七日目标</b>：开档起七天每天解锁一个目标（推图/招募/练将/签到/竞技/三星/通第二章），提前达成到那天即可领、往期可补领到第 7 天结束，第 7 天领齐七项拿大奖（招募券/自选碎片/神兵碎片/技能书）；大厅与「更多」有入口，可领时亮红点并进一键领取。老存档按原开档日算窗口，已过七天的不重开、不补发。<br/>
<b>v1.5.3 UP 池周轮换与抽卡记录</b>：招募页新增本周 UP 横幅——每周一日本时间 00:00 轮换两名 SSR（六周覆盖全部 12 名），横幅显示两名 UP 立绘、换池倒计时与概率口径（UP 合计占 SSR 结果的 20%，非保底单抽中 UP 合计 0.60%）；保底跨周继承不重置。新增「抽卡记录」：保留最近 100 抽的时间、武将、稀有度与当时是否命中 UP，换池后不重算历史；招募结果与 SSR 演出也会标「UP 命中」。老存档记录从空开始，不补造历史。<br/>
<b>v1.5.2 关卡三星与章节宝箱</b>：主线每关三星评价——通关一星、无人倒下与回合达标（各章上限不同）各一星，关卡列表直接显示星数，战报会告诉你差哪一星；每章累计 8/16/24 星开宝箱（神兵碎片/元宝/自选碎片/招募券），宝箱可领时战役页签与大厅推图入口亮红点，也进一键领取。老存档已通关的关卡自动补一星，实战再战补星，扫荡不改星。<br/>
<b>v1.5.1 无损换将与装备细节</b>：武将详情新增「无损换将」——与任意已拥有武将互换等级/星级/突破/技能等级与整套装备，阵位跟着主力走，碎片与神兵不动，抽到新主力不用重练，对调可再换回；装备背包新增槽位/品质/锁定筛选与锁装（锁定件不会被一键穿戴换下、不会被分解，手动穿戴保留锁）；一键强化改为收益优先（武器＞饰品＞防具＞战靴集中强化，不再平摊给战靴）；主线/精英/试炼塔/扫荡/挂机掉落统一走种子随机流。<br/>
<b>v1.5.0 导航大改</b>：底部 9 页签收口为 5 个（大厅/战役/武将/招募/更多）；战役页是入口卡片网格（主线/精英/材料副本/试炼塔/历练/讨伐/竞技场/限时活动各进独立子页，带状态与红点）；武将页内切换我的武将/布阵/图鉴，招募页内切换招募/商城；日常/活跃度/成就/兑换/存档设置收进「更多」，大厅今日待办可直达签到任务与活跃度。长页拆短，不再划四五屏找功能。<br/>
<b>v1.4.2 奖励体感大改</b>：材料副本奖励全面上调——照夜金山成高产铜钱本（最高档 2 万铜钱），演武场教习札与技能书、拓影谷自选碎片、铁雨坞神兵碎片/材料都加量；每日活跃度宝箱与成就奖励换成招募券/自选碎片/神兵碎片/技能书为主，做满活跃度有招募券，终局成就给招募券+大额材料；图鉴收集加成提到满收藏全队攻血各约 +3.8%，收集真正有感；阵容预设可重命名并打用途标签（推图/竞技/讨伐/材料本/历练）；诸葛亮技能倍率上调。<br/>
<b>v1.4.1 五大新玩法</b>：讨伐首领（每日轮换、模拟同道伤害榜、出刀冲排名、次日定榜领奖）；成就 45 项 + 每日活跃度宝箱；材料副本四本（铜钱/演武场/碎片/神兵，实战首胜后扫荡，教习札抵升级，演武场产技能书）；武将技能可升级（技能书提升技能倍率）；图鉴收集加成（名册/星录/觉醒志三线全队攻血）与货币兑换（固定汇率、满星碎片回收）。大厅新增入口与待办，一键领取覆盖新奖励。<br/>
<b>v1.4.1 缘分合击与阵容预设</b>：缘分补全至 14 组覆盖全部武将（含汉中星火、青崖行旅），合击同步 14 组且第 2–3 回合提前触发、兵种克制加强到 +12%；精英关扩到第 6 章（每章两关，通关对应主线章解锁）；SSR/SR/R 技能倍率分档校准；布阵页新增三套阵容预设，一键保存/切换。<br/>
<b>v1.3.1 体验修复</b>：扫荡与精英关计入限时活动进度；图鉴收集数修正；神兵未装备也显示当前实际加成；竞技页签红点只在有活动奖励可领或历练进行中时亮；一键领取汇总与实际到账一致；战斗中切换倍速立即生效；累充中高档回报加强（¥648 起追加招募券/神兵碎片/自选碎片，充了立刻看得见）；战后新增伤害/治疗/承伤统计。<br/>
<b>v1.3.0 神兵与货币图标</b>：全部货币/材料图标重做（元宝/铜钱/体力/招募券/碎片/神兵碎片/神兵材料/活动令，国风 SVG 金属质感，顶栏/商城/奖励统一）；神兵改为锻造获取（神兵碎片+材料，推图/精英/历练/商城产出），可升星（解锁专属技能倍率阶梯）与升格（凡品→灵品→仙品→神品，边框特效升级）；旧存档已强化/已装备神兵折算保留并补偿碎片。<br/>
<b>v1.2.0 演出与 App 化</b>：SSR 招募全屏演出（暗场光柱→立绘亮相→鎏金名字，点任意处跳过）、SR 银色简化演出；三档卡框金属质感重做（SSR 鎏金/SR 银/R 铜，云纹角饰）；武将详情改为页内视图+吸顶返回条，底部页签永远可达，修好主屏幕 App 里进详情出不去的问题；安全区/防误触/页签图标；战力飘字、升星演出、资源不足指引、数字万/亿格式化、每日重置提示、震动开关。<br/>
<b>商城/装备大改</b>：任意金额充值（每档首充双倍）+累充阶梯（自选碎片/招募券/神兵材料/称号/头像框）+VIP 0–10 特权真实生效；装备有名字图标品质套装，推图/精英/历练掉落，一键穿戴/一键强化/强化暴击；所有操作不再跳回页面顶部。<br/>
<b>大厅与打磨</b>：主界面大厅（最强武将立绘展示+系统入口+今日待办）、一键领取、武将详情一站式（技能/缘分/下一级预览）、红点补全；<br/>
<b>玩法扩充</b>：江湖历练（roguelite 节点模式，每日 2 次）、合击技、兵种克制、全武将国风立绘。<br/>
<b>玩法扩充二</b>：挂机收益、试炼塔 30 层、精英关、突破/觉醒、专属神兵。<br/>
<b>玩法扩充一</b>：立绘与整体动效、升星、装备强化、缘分、阵营克制、模拟商城与 VIP（假钱随便充）、签到、每日任务、体力与扫荡。<br/>
<b>开服</b>：招募（含保底）、武将、5 人布阵、自动战斗、推图、升级。<br/>
iPhone 上用 Safari 打开后「分享 → 添加到主屏幕」即可当 App 玩。</div>`;
if (GM) {
html += `<h2>GM 面板</h2><div class="card"><div class="row wrap">
<button class="btn small" data-action="gm-ingots">+10000 元宝</button>
<button class="btn small" data-action="gm-coins">+100000 铜钱</button>
<button class="btn small" data-action="gm-heroes">全武将解锁</button>
<button class="btn small" data-action="gm-level">全员满级</button>
<button class="btn small" data-action="gm-stages">全关卡解锁</button>
<button class="btn small" data-action="gm-expedition">历练次数重置</button>
<button class="btn small" data-action="gm-max">全员满星满突破</button>
<button class="btn small" data-action="gm-equip">背包塞橙/红装各4件</button>
<button class="btn small" data-action="gm-artifact">+200 神兵碎片/材料</button>
<button class="btn small" data-action="gm-skillbooks">+200 技能书/教习札</button>
</div><p class="muted">GM 只在网址带?gm=1 时出现。</p></div>`;
}
return html;
}

const STAT_LABEL: Record<string, string> = { atk: '攻击', hp: '生命', def: '防御', speed: '速度' };
const pctText = (v: number) => `${(v * 100).toFixed(Math.abs(v * 100) < 10 ? 1 : 0)}%`;
const affixText = (a: { stat: string; bp: number }) => `${STAT_LABEL[a.stat]} +${(refineRatio(a as { stat: StatKey; bp: number }) * 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`;
const GEAR_ICON: Record<string, string> = {
  weapon: '<path d="M14 3h7v7L9.5 21.5a2.1 2.1 0 0 1-3-3L14 3z"/><path d="M5 14l5 5M3 21l3-3"/>',
  armor: '<path d="M12 3l7 2v7c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V5l7-2z"/><path d="M12 7v10"/>',
  accessory: '<path d="M7 4h10l4 6-9 11L3 10l4-6z"/><path d="M3 10h18M12 21L8.5 10 12 4l3.5 6L12 21"/>',
  boots: '<path d="M8 3h6v9l6 4v5H8V3z"/><path d="M8 17h12"/>',
};
function gearIcon(slot: string, color: string): string {
  return `<svg class="gear-icon" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${GEAR_ICON[slot] ?? ''}</svg>`;
}
function gearSlotHtml(heroId: string, slotId: string): string {
  const slot = GEAR.slots.find((x) => x.id === slotId)!;
  const piece = save.heroes[heroId].equip?.[slotId];
  if (!piece) {
    return `<button class="gear-slot empty" data-action="equip-slot" data-id="${slotId}">
      ${gearIcon(slotId, '#a89878')}<span class="gear-name">${slot.name}（空）</span>
      <span class="gear-sub">推图掉落或从背包穿戴</span></button>`;
  }
  const q = qualityDef(piece.quality);
  const fx = enhanceFx && enhanceFx.slot === slotId && detailHero === heroId
    ? `<span class="enhance-fx">${esc(enhanceFx.text)}</span>` : '';
  return `<button class="gear-slot q-${piece.quality}${piece.quality === 'red' ? ' q-top' : ''}" data-action="equip-slot" data-id="${slotId}" style="--qc:${q.color}">
    ${fx}<span class="gear-lv" style="background:${q.color}">+${piece.level}</span>
    ${gearIcon(slotId, q.color)}
    <span class="gear-name" style="color:${q.color}">${esc(pieceName(slotId, piece))}</span>
    <span class="gear-sub">${q.name}装 · ${STAT_LABEL[slot.stat]} +${pctText(pieceBonus(slotId, piece))}${piece.refinement?.affix ? ` · 副 ${affixText(piece.refinement.affix)}` : ''}${piece.refinement?.pending ? ' · 待选词条' : ''}${piece.ascensionTier ? ` · 精炼${'I'.repeat(piece.ascensionTier)}` : ''}${piece.locked ? ' · 已锁定' : ''}</span></button>`;
}

function viewGearSection(heroId: string): string {
  const hero = save.heroes[heroId];
  const sets = setStatus(hero.equip);
  const bagAll = save.equipment.bag;
  const bag = filterBag(save, { slot: bagFilter.slot || undefined, quality: (bagFilter.quality || undefined) as QualityId | undefined, locked: bagFilter.locked === '' ? undefined : bagFilter.locked === '1' })
    .sort((a, b) => pieceScore(b.slot, b) - pieceScore(a.slot, a));
  const bagRows = bag.slice(0, 30).map((item) => {
    const q = qualityDef(item.quality);
    const worn = hero.equip?.[item.slot];
    const diff = Math.round((pieceBonus(item.slot, item) - (worn ? pieceBonus(item.slot, worn) : 0)) * 1000) / 10;
    const arrow = diff > 0 ? `<span class="up">▲ +${diff}%</span>` : diff < 0 ? `<span class="down">▼ ${diff}%</span>` : '<span class="muted">—</span>';
    return `<div class="stage gear-row q-${item.quality}${item.quality === 'red' ? ' q-top' : ''}" style="--qc:${q.color}"><span class="gear-row-icon">${gearIcon(item.slot, q.color)}</span>
      <div class="grow"><div class="nm" style="color:${q.color}">${esc(pieceName(item.slot, item))} +${item.level}${item.ascensionTier ? ` <span class="badge">精炼${'I'.repeat(item.ascensionTier)}</span>` : ''}${item.locked ? ' <span class="badge">已锁定</span>' : ''}</div>
      <div class="muted">${GEAR.slots.find((x) => x.id === item.slot)?.name} · ${q.name}装 · ${GEAR.sets.find((x) => x.id === item.setId)?.name}${item.refinement?.affix ? ` · 副 ${affixText(item.refinement.affix)}` : ''}${item.refinement?.pending ? ' · <span class="up">待选词条</span>' : ''} · 与当前穿戴 ${arrow}</div></div>
      <div class="row" style="flex-direction:column;gap:6px">
      <button class="btn small" data-action="equip-from-bag" data-id="${item.uid}">穿戴</button>
      <button class="btn ghost small" data-action="bag-item" data-id="${item.uid}">详情</button>
      <button class="btn ghost small" data-action="gear-lock" data-id="${item.uid}">${item.locked ? '解锁' : '锁定'}</button></div></div>`;
  }).join('');
  return `<div class="gear-grid">${GEAR.slots.map((slot) => gearSlotHtml(heroId, slot.id)).join('')}</div>
  <div class="muted" style="margin:8px 0">${sets.length
    ? sets.map((x) => `${x.set.name} ${x.count}/4：2件套${x.active2 ? '已激活' : '未激活'}（${Object.entries(x.set.bonus2).map(([k, v]) => `${STAT_LABEL[k]} +${((v as number) * 100).toFixed(1).replace(/\.0$/, '')}%`).join(' ')}）· 4件套（在2件上额外叠加）${x.active4 ? '已激活' : '未激活'}（${Object.entries(x.set.bonus4).map(([k, v]) => `${STAT_LABEL[k]} +${((v as number) * 100).toFixed(1).replace(/\.0$/, '')}%`).join(' ')}）`).join('<br/>')
    : '尚未穿戴装备'}<br/>强化暴击概率 ${Math.round((GEAR.crit.chance + GEAR.crit.bigChance) * 100)}% 跳级，品质越高强化上限越高（绿${GEAR.qualities[0].maxLevel}/蓝${GEAR.qualities[1].maxLevel}/紫${GEAR.qualities[2].maxLevel}/橙${GEAR.qualities[3].maxLevel}/红${GEAR.qualities[4].maxLevel}）。强化 +1~+5 原价，+6 起每级只小涨（红装末次约 1.6 万铜钱）。点装备看详情、强化、卸下。</div>
  <div class="row wrap">
    <button class="btn small" data-action="equip-best">一键穿戴最强</button>
    <button class="btn small" data-action="enhance-all">一键强化全部</button>
    ${bagAll.some((i) => !i.locked && (i.quality === 'green' || i.quality === 'blue')) ? '<button class="btn ghost small" data-action="dismantle-low">一键分解绿/蓝装</button>' : ''}
  </div>
  <div class="muted" style="margin-top:6px">一键强化收益优先：武器＞饰品＞防具＞战靴集中强化，不再平摊。锁定装备不会被一键穿戴换下、不会被分解（手动穿戴/卸下保留锁）。</div>
  <h2>装备背包（${bagAll.length} 件${bag.length !== bagAll.length ? `，筛选后 ${bag.length} 件` : ''}）</h2>
  <div class="row wrap" style="margin-bottom:6px">
    <button class="btn ${bagFilter.slot === '' ? '' : 'ghost'} small" data-action="bag-filter" data-id="slot:">全部槽位</button>
    ${GEAR.slots.map((x) => `<button class="btn ${bagFilter.slot === x.id ? '' : 'ghost'} small" data-action="bag-filter" data-id="slot:${x.id}">${x.name}</button>`).join('')}
  </div>
  <div class="row wrap" style="margin-bottom:6px">
    <button class="btn ${bagFilter.quality === '' ? '' : 'ghost'} small" data-action="bag-filter" data-id="quality:">全部品质</button>
    ${GEAR.qualities.map((x) => `<button class="btn ${bagFilter.quality === x.id ? '' : 'ghost'} small" data-action="bag-filter" data-id="quality:${x.id}" style="color:${x.color}">${x.name}装</button>`).join('')}
    <button class="btn ${bagFilter.locked === '' ? '' : 'ghost'} small" data-action="bag-filter" data-id="locked:">锁：全部</button>
    <button class="btn ${bagFilter.locked === '1' ? '' : 'ghost'} small" data-action="bag-filter" data-id="locked:1">已锁定</button>
    <button class="btn ${bagFilter.locked === '0' ? '' : 'ghost'} small" data-action="bag-filter" data-id="locked:0">未锁定</button>
  </div>
  ${bag.length ? bagRows + (bag.length > 30 ? `<p class="muted">只显示最强的 30 件，其余 ${bag.length - 30} 件分解或穿戴后可见。</p>` : '')
    : bagAll.length ? '<div class="card muted">筛选条件下没有装备，换个筛选试试。</div>'
    : '<div class="card muted">背包空空。推图、精英关、历练结算会掉装备，商城礼包和装备匣也能开出。</div>'}`;
}

function reserveLineHtml(): string {
  const q = refinementReserveQuote(save, 1, artifactFocus);
  if (!q.target || !q.affordable) return '';
  const t = q.target;
  const gapText = (label: string, g: { required: number; missingBefore: number; missingAfter: number | null }) => g.missingAfter === 0 ? `${label}需 ${g.required} 玄铁，洗后仍够` : `${label}需 ${g.required} 玄铁，洗后还差 ${g.missingAfter}（现差 ${g.missingBefore}）`;
  const src = q.targetSource === 'session_focus' ? '你的自选目标' : '参考主力';
  const warn = q.warning === 'loses_coverage' ? '<span style="color:#ff9a8a">注意：这一洗会让原本够的玄铁变不够。</span>' : q.warning === 'larger_shortfall' ? '<span style="color:var(--gold)">提醒：这一洗会让缺口变大。</span>' : '';
  return `<div class="muted" style="margin-top:6px">${src}：${esc(heroDef(t.heroId).name)}「${esc(t.artifactName)}」${t.star} 星 · ${gapText(`下一星${t.nextStar.includesForge ? '（含锻造）' : ''}`, t.nextStar)}；${t.threeStar.reached ? '三星已达成' : gapText('三星', t.threeStar)}。只提醒不拦截、不预留扣款，洗不洗你定。${warn}</div>`;
}

function refineCardHtml(view: { heroId: string; slot: string; uid: string | null }, bagItem: BagItem | undefined, piece: EquipPiece): string {
  const target = bagItem ? { uid: bagItem.uid } : { heroId: view.heroId, slot: view.slot };
  const st = refinementStatus(save, target);
  const reasonText: Record<string, string> = {
    locked: '已锁定，先解锁再洗练', not_unlocked: `通关 ${st.unlockStage} 后开放洗练`,
    insufficient_materials: `神兵材料不足（现有 ${save.expedition.materials}）`,
    insufficient_coins: `铜钱不足（现有 ${fmt(save.coins)}）`, pending: '先处理已有预览', no_piece: '装备不存在',
  };
  const head = `<b>装备洗练</b> <span class="muted">副词条：${st.old ? `<span style="color:var(--gold)">${affixText(st.old)}</span>` : '无'} · 本品质上限 攻击/生命/防御 +${(st.capBp / 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}% / 速度 +${(st.capBp * 0.45 / 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}%</span>
    <div class="muted">每次 ${curIcon('artifactMaterial', 14)}神兵材料 ${st.cost.artifactMaterials} + ${curIcon('coin', 14)}铜钱 ${fmt(st.cost.coins)}（现有材料 ${save.expedition.materials} · 铜钱 ${fmt(save.coins)}）；随机一条非主属性副词条，旧词条在决议前一直生效。${st.untilGuarantee === 1 ? '<span class="up">本次是第 12 次保底：任选一项直接满值。</span>' : `距保底还差 ${st.untilGuarantee} 次（第 12 次可任选满值，进度随这件装备）。`}</div>${st.pending ? '' : reserveLineHtml()}`;
  if (st.pending) {
    return `<div class="card" style="border-color:var(--gold)">${head}
    <div style="margin-top:8px">新词条预览：<b style="color:var(--gold)">${affixText(st.pending.affix)}</b>${st.pending.guaranteed ? ' <span class="badge">保底满值</span>' : ''}<span class="muted">（旧词条 ${st.old ? affixText(st.old) : '无'} 仍生效中，二选一不重复扣费）</span></div>
    <div class="row wrap" style="margin-top:8px">
      <button class="btn ghost" data-action="refine-keep" data-id="${st.pending.id}">保留旧词条（本次材料已消耗）</button>
      <button class="btn" data-action="refine-adopt" data-id="${st.pending.id}">采用新词条</button>
    </div></div>`;
  }
  if (st.reason) {
    return `<div class="card">${head}<div class="row wrap" style="margin-top:8px"><button class="btn" disabled>${reasonText[st.reason] ?? '暂不可洗练'}</button></div></div>`;
  }
  if (st.untilGuarantee === 1) {
    return `<div class="card">${head}<div class="row wrap" style="margin-top:8px">${st.availableStats.map((s) => `<button class="btn" data-action="refine-start" data-id="${s}">保底洗练：${STAT_LABEL[s]}满值</button>`).join('')}</div></div>`;
  }
  return `<div class="card">${head}<div class="row wrap" style="margin-top:8px"><button class="btn" data-action="refine-start" data-id="">洗练（${st.cost.artifactMaterials} 神兵材料 + ${fmt(st.cost.coins)} 铜钱）</button></div></div>`;
}


function ascendCardHtml(view: { heroId: string; slot: string; uid: string | null }, bagItem: BagItem | undefined, piece: EquipPiece): string {
  if (piece.quality !== 'orange' && piece.quality !== 'red') return '';
  const target = bagItem ? { uid: bagItem.uid } : { heroId: view.heroId, slot: view.slot };
  const st = gearAscensionStatus(save, target);
  const slot = GEAR.slots.find((x) => x.id === view.slot)!;
  const tierText = st.tier ? `精炼${'I'.repeat(st.tier)}` : '未升阶';
  const head = `<b>装备精炼升阶</b> <span class="muted">当前 ${tierText} · ${STAT_LABEL[slot.stat]} +${pctText(st.currentBonus)}${st.nextBonus !== null ? ` → 下一档 +${pctText(st.nextBonus)}` : ''}</span>
    <div class="muted">通关 ${GEAR_ASCENSION.unlockStage} 后开放，橙/红装各两档、不变色；逐档消耗同品质未投资背包装（0 级、未锁、无洗练记录，槽位套装不限），不花铜钱元宝。升阶不可撤销，分解不加价也不退材料——好套装先留够，不要有材料就升。</div>`;
  const reasonText: Record<string, string> = {
    locked_stage: `通关 ${GEAR_ASCENSION.unlockStage} 后开放升阶`, quality: '仅限橙装、红装',
    locked: '已锁定，先解锁再升阶', pending: '先处理待选洗练', max_tier: '已达精炼II上限',
    materials: `合规耗材不足：需 ${st.required} 件同品质未投资背包装，现有 ${st.eligibleUids.length} 件`, no_piece: '装备已不在原位置',
  };
  if (st.reason) return `<div class="card">${head}<div class="row wrap" style="margin-top:8px"><button class="btn" disabled>${reasonText[st.reason] ?? '暂不可升阶'}</button></div></div>`;
  ascendPick = ascendPick.filter((uid) => st.eligibleUids.includes(uid));
  const mats = st.eligibleUids.map((uid) => save.equipment.bag.find((i) => i.uid === uid)!).filter(Boolean);
  const rows = mats.map((item) => {
    const picked = ascendPick.includes(item.uid);
    return `<div class="stage" ${picked ? 'style="border-color:var(--gold)"' : ''}><div class="grow">
      <div class="nm">${esc(pieceName(item.slot, item))}</div>
      <div class="muted">${GEAR.slots.find((x) => x.id === item.slot)?.name} · ${GEAR.sets.find((x) => x.id === item.setId)?.name} · 分解可得 ${fmt(qualityDef(item.quality).dismantleCoins)} 铜钱</div></div>
      <button class="btn ${picked ? '' : 'ghost'} small" data-action="ascend-pick" data-id="${item.uid}">${picked ? '已选作耗材' : '选作耗材'}</button></div>`;
  }).join('');
  const ready = ascendPick.length === st.required;
  return `<div class="card">${head}
    <div style="margin-top:8px">升到精炼${'I'.repeat(st.nextTier!)}：手选 ${st.required} 件耗材（已选 ${ascendPick.length}/${st.required}，默认不勾）</div>
    ${rows}
    <div class="row wrap" style="margin-top:8px"><button class="btn" data-action="ascend-confirm" ${ready ? '' : 'disabled'}>${ready ? `确认升阶（消耗所选 ${st.required} 件，不可撤销）` : `还差 ${st.required - ascendPick.length} 件耗材`}</button></div></div>`;
}

function viewEquipPopup(): string {
  const view = equipView!;
  const hero = save.heroes[view.heroId];
  const bagItem = view.uid ? save.equipment.bag.find((i) => i.uid === view.uid) : undefined;
  const piece: EquipPiece | undefined = bagItem ?? hero?.equip?.[view.slot];
  const slot = GEAR.slots.find((x) => x.id === view.slot)!;
  if (!hero || !piece) return '';
  const q = qualityDef(piece.quality);
  const set = GEAR.sets.find((x) => x.id === piece.setId)!;
  const worn = hero.equip?.[view.slot];
  const bonusPct = Math.round(pieceBonus(view.slot, piece) * 100);
  const compare = bagItem
    ? (() => {
        const wornPct = worn ? Math.round(pieceBonus(view.slot, worn) * 100) : 0;
        const diff = bonusPct - wornPct;
        return `<div class="muted">当前穿戴：${worn ? `${esc(pieceName(view.slot, worn))} +${worn.level}（${STAT_LABEL[slot.stat]} +${wornPct}%）` : '无'}<br/>
        对比：${diff > 0 ? `<span class="up">▲ ${STAT_LABEL[slot.stat]} +${diff}%</span>` : diff < 0 ? `<span class="down">▼ ${STAT_LABEL[slot.stat]} ${diff}%</span>` : '与当前穿戴持平'}</div>`;
      })()
    : '';
  const cost = enhanceCostFor(piece);
  const setCount = Object.values(hero.equip ?? {}).filter((x) => x.setId === piece.setId).length;
  return `<div class="modal equip-modal" data-action="close-equip"><div class="sheet equip-sheet" data-stop="1" data-scroll-key="equip">
    <div class="sheet-head"><button class="btn ghost small" data-action="close-equip">← 返回</button><span class="muted">装备详情</span></div>
    <div class="row"><span class="gear-row-icon big q-${piece.quality}${piece.quality === 'red' ? ' q-top' : ''}" style="--qc:${q.color}">${gearIcon(view.slot, q.color)}</span>
    <div class="grow"><div style="font-size:19px;font-weight:900;color:${q.color}">${esc(pieceName(view.slot, piece))} +${piece.level}</div>
    <div class="muted">${slot.name} · ${q.name}装 · ${set.name} · 强化上限 +${q.maxLevel}</div></div>
    <button class="btn ghost small" data-action="close-equip">关闭</button></div>
    <div class="card" style="margin-top:12px"><b>${STAT_LABEL[slot.stat]} +${bonusPct}%</b>
    <div class="muted">品质基础 +${Math.round(q.base * slot.rate * 100)}%，每强化一级 +${(q.perLevel * slot.rate * 100).toFixed(1)}%${cost !== null ? `，下一级 +${Math.round(pieceBonus(view.slot, { ...piece, level: piece.level + 1 }) * 100)}%` : '（已满级）'}</div>
    ${compare}</div>
    ${ascendCardHtml(view, bagItem, piece)}
    ${refineCardHtml(view, bagItem, piece)}
    <div class="card"><b>${set.name}</b> <span class="muted">（${esc(heroDef(view.heroId).name)}身上 ${setCount}/4 件）</span>
    <div class="muted">2件套：${Object.entries(set.bonus2).map(([k, v]) => `${STAT_LABEL[k]} +${((v as number) * 100).toFixed(1).replace(/\.0$/, '')}%`).join(' ')}${setCount >= 2 ? ' <span class="up">已激活</span>' : ''}<br/>
    4件套（在2件上额外叠加）：${Object.entries(set.bonus4).map(([k, v]) => `${STAT_LABEL[k]} +${((v as number) * 100).toFixed(1).replace(/\.0$/, '')}%`).join(' ')}${setCount >= 4 ? ' <span class="up">已激活</span>' : ''}</div></div>
    <div class="row wrap">
    ${bagItem
      ? `<button class="btn" data-action="equip-from-bag" data-id="${bagItem.uid}">穿戴到${esc(heroDef(view.heroId).name)}</button>
         <button class="btn ghost" data-action="gear-lock" data-id="${bagItem.uid}" ${piece.refinement?.pending && !piece.locked ? 'disabled' : ''}>${piece.refinement?.pending && !piece.locked ? '待选词条，先决议再锁定' : piece.locked ? '解锁' : '锁定'}</button>
         <button class="btn ghost" data-action="dismantle" data-id="${bagItem.uid}" ${piece.locked || piece.refinement?.pending ? 'disabled' : ''}>${piece.refinement?.pending ? '待选词条，不可分解' : piece.locked ? '已锁定，不可分解' : `分解 ${curIcon('coin',14)}${fmt(q.dismantleCoins + piece.level * 100)}`}</button>`
      : `<button class="btn" data-action="enhance" data-id="${view.slot}" ${cost === null || save.coins < cost ? 'disabled' : ''}>${cost === null ? '已满级' : `强化 ${curIcon('coin',14)}${fmt(cost)}`}</button>
         <button class="btn ghost" data-action="gear-lock" data-id="slot:${view.slot}" ${piece.refinement?.pending && !piece.locked ? 'disabled' : ''}>${piece.refinement?.pending && !piece.locked ? '待选词条，先决议再锁定' : piece.locked ? '解锁' : '锁定'}</button>
         <button class="btn ghost" data-action="unequip" data-id="${view.slot}">卸下</button>`}
    </div>
    ${!bagItem && cost !== null && save.coins < cost ? '<div class="hint">铜钱不够强化——去推图扫荡、日常页领挂机收益，或历练结算刷铜钱。</div>' : ''}
    ${enhanceFx && !bagItem ? `<div class="muted" style="margin-top:8px;color:var(--gold)">${esc(enhanceFx.text)}</div>` : ''}
  </div></div>`;
}


const TALENT_LABEL: Record<TalentBranch, string> = { attack: '攻', guard: '防', tech: '技' };
function talentEffectsText(effects: object): string {
  const label: Record<string, string> = { atk: '攻击', hp: '生命', def: '防御', speed: '速度', skill: '技能系数' };
  return Object.entries(effects as Record<string, number | undefined>).filter(([, v]) => v).map(([k, v]) => `${label[k]} ${v! > 0 ? '+' : '−'}${Math.abs(v! * 100).toFixed(1).replace(/\.0$/, '')}%`).join(' · ');
}
function talentNameOf(heroId: string, branch: TalentBranch | null): string {
  return branch ? `${TALENT_LABEL[branch]} · ${talentOption(heroDef(heroId), branch).name}` : '未选';
}
function talentCardHtml(id: string): string {
  const st = talentStatus(save, id);
  const head = `<h2>天赋命格</h2>`;
  if (!st.unlocked) return `${head}<div class="stage"><div class="grow"><div class="nm">通关 ${st.unlockStage} 后开放</div>
    <div class="muted">每名武将可任选一条命格（攻/防/技三选一，增益与代价并存），也可以不选；首次免费，之后花 ${curIcon('coin',14)}${fmt(st.resetCoins)} 可重置再选。命格跟武将本人走，无损换将不交换。</div></div></div>`;
  const cards = st.options.map((o) => {
    const current = st.branch === o.id;
    return `<div class="stage" ${current ? 'style="border-color:var(--gold)"' : ''}><div class="grow">
      <div class="nm">${TALENT_LABEL[o.id]} · ${esc(o.name)}${current ? ' <span style="color:var(--gold)">当前命格</span>' : ''}</div>
      <div class="muted">${talentEffectsText(o.effects)}${o.effects.skill ? '<br/>技能系数加成不直接显示在面板战力里，看实际技能倍率' : ''}</div></div>
      ${current ? '' : `<button class="btn small" data-action="talent-select" data-id="${o.id}" ${st.selectBlocked ? 'disabled' : ''}>${st.branch ? '先重置' : '选这条（免费）'}</button>`}
      </div>`;
  }).join('');
  const reset = st.branch ? `<div class="row wrap" style="margin-top:8px">
    <button class="btn ghost small" data-action="talent-reset" data-id="${st.branch}" ${st.resetBlocked ? 'disabled' : ''}>重置命格 ${curIcon('coin',14)}${fmt(st.resetCoins)}</button>
    <span class="muted">持有铜钱 ${fmt(st.coins)}${st.resetBlocked === 'insufficient_coins' ? `，还差 ${fmt(st.resetCoins - st.coins)}` : ''}；重置后回到未选，可再免费任选</span></div>` : '';
  return `${head}<div class="muted" style="margin-bottom:8px">三选一，没有默认必选——按这名武将在阵容里的活儿选，也可以先不选。命格跟武将本人走，无损换将不交换、不收费。</div>${cards}${reset}`;
}

const AFFINITY_STORY_TITLE: Record<string, string> = { meet: '初见江湖', trust: '托付后背', promise: '知己之约' };
function affinityStoryText(id: string, key: string): string {
  const d = heroDef(id);
  const tag = d.tags[0] ?? '江湖';
  if (key === 'meet') return `营火边，${d.name}把「${d.skill.name}」的来历讲了一半便停住，只说${d.faction}营中旧事不值一提。你没有追问，添了块柴。对方看着火苗，低声道：下回打完这一仗，再讲完。`;
  if (key === 'trust') return `夜袭那晚，${d.name}把最薄弱的一侧交给了你守，自己迎着敌锋站到最前。战后拍了拍你的肩：「${tag}这条路上，能托付后背的人不多，你算一个。」`;
  return `临行前，${d.name}留下一句不像承诺的承诺：「他日江湖再见，无论你站在哪一营，先与我喝一杯，再谈刀兵。」说完转身，身影没入晨雾——知己二字，大抵如此。`;
}
function affinityCardHtml(id: string): string {
  const st = affinityStatus(save, id);
  const head = `<h2>好感度</h2>`;
  if (!st.unlocked) return `${head}<div class="stage"><div class="grow"><div class="nm">通关 ${st.unlockStage} 后开放</div>
    <div class="muted">之后每天首次打赢或扫荡成功任一材料本，附赠一份礼物（四本共享、可囤积）；在武将详情赠礼涨好感，解锁剧情与微小生命/防御加成。无付费礼物、无红点。</div></div></div>`;
  const bonusText = (st.bonuses.hp || st.bonuses.def)
    ? `当前加成：生命 +${(st.bonuses.hp * 100).toFixed(2)}% · 防御 +${(st.bonuses.def * 100).toFixed(2)}%（已计入面板）`
    : '当前加成：暂无（相知起生命 +0.20%，知己最高生命 +0.80% / 防御 +0.60%）';
  const progress = st.next
    ? `${progressBar(st.xp, st.next.xp)}<div class="muted">距「${esc(st.next.name)}」还差 ${st.next.remaining} 好感（${st.xp}/${st.next.xp}）</div>`
    : `<div class="muted">已满级 · 知己</div>`;
  const gifts = st.gifts.map((g) => `<div class="stage"><div class="grow">
      <div class="nm">${esc(g.label)}${g.preferred ? ' <span style="color:var(--gold)">偏好</span>' : ''} <span class="badge">持有 ${g.count}</span></div>
      <div class="muted">赠予 +${g.xp} 好感${g.preferred ? '（阵营偏好）' : ''}</div></div>
      <button class="btn small" data-action="affinity-give" data-id="${g.id}|${st.date}|${st.used}" ${g.count > 0 && !st.maxed && !st.clockBlocked && st.used < st.dailyLimit ? '' : 'disabled'}>赠礼</button></div>`).join('');
  const stories = st.stories.map((story) => {
    const open = affinityStoryOpen === story.id;
    return `<div class="stage"><div class="grow"><div class="nm">${story.unlocked ? '✓' : '○'} ${AFFINITY_STORY_TITLE[story.key] ?? story.key}${story.unlocked ? '' : ` <span class="muted">好感 ${story.level} 级解锁</span>`}</div>
      ${story.unlocked && open ? `<div class="muted" style="margin-top:6px;line-height:1.7">${esc(affinityStoryText(id, story.key))}</div>` : ''}</div>
      ${story.unlocked ? `<button class="btn ghost small" data-action="affinity-story" data-id="${story.id}">${open ? '收起' : '点阅'}</button>` : ''}</div>`;
  }).join('');
  return `${head}<div class="stage"><div class="grow">
    <div class="nm">${esc(heroDef(id).name)} · ${esc(st.title)}（${st.level} 级） <span class="badge">好感 ${st.xp}</span></div>
    ${progress}<div class="muted">${bonusText}<br/>今日已赠 ${st.used}/${st.dailyLimit} 份（全队共享）${st.clockBlocked ? ' · <span style="color:var(--red,#e66)">日期回拨中，赠礼暂停</span>' : ''}；礼物来自材料本每日首次成功，可囤积，好感跟武将本人走、无损换将不交换。</div>
    </div></div>${gifts}${stories}`;
}

function viewDetail(id: string): string {
const d = heroDef(id);
const owned = save.heroes[id];
if (!owned) return '';
const personalBd = heroPowerBreakdown(save, id, 'personal')!;
const activeBd = heroPowerBreakdown(save, id)!;
const s = personalBd.stats;
const cap = heroLevelCap(save);
const maxed = owned.level >= cap;
const cost1 = heroLevelStatus(save, id)?.cost ?? 0;
const to10 = Math.min(cap, owned.level + 10);
const cost10 = heroLevelQuote(save, [id], to10)?.cost ?? 0;
return `<div class="detail-page">
<div class="detail-bar"><button class="btn ghost small" data-action="close-detail">← 返回</button>
<span class="detail-bar-title">${esc(d.name)} · ${d.rarity}</span>
<span class="muted">战力 ${fmt(heroPower(owned))}</span></div>
<div class="row"><div style="width:110px">${heroCard(id, '', 'codex-view')}</div>
<div class="grow"><div style="font-size:20px;font-weight:800" class="${awakeningRank(owned) >= MAX_AWAKENING ? 'nm-gold' : ''}">${esc(d.name)} <span class="badge">${d.faction}</span><span class="badge">${d.rarity}</span><span class="badge">${d.role}</span>${awakeningRank(owned) >= 1 ? '<span class="badge awk-badge-inline">觉醒立绘已解锁</span>' : ''}</div>
<div class="muted">Lv.${owned.level}/${cap} · ${'★'.repeat(starOf(owned))}${'☆'.repeat(MAX_STAR - starOf(owned))} · 战力 ${fmt(heroPower(owned))} · 碎片 ${owned.shards}<br/>
攻击 ${s.atk} · 生命 ${s.hp} · 防御 ${s.def} · 速度 ${s.speed}<br/>
技能「${esc(d.skill.name)}」${d.skill.kind === 'heal' ? '治疗' : '伤害'} ×${d.skill.multiplier} · ${d.skill.target === 'all' ? '全体' : d.skill.target === 'front' ? '前排' : d.skill.target === 'back' ? '后排' : '单体'}（怒气满 100 释放：普动 +50、存活受击 +5）${d.tags.length ? `<br/>${d.tags.map(esc).join(' · ')}` : ''}${maxed ? '' : `<br/>升到 Lv.${owned.level + 1}：攻击 ${heroPanelStats({ ...owned, level: owned.level + 1 }, save.artifacts, collectionBonus(save)).atk} · 生命 ${heroPanelStats({ ...owned, level: owned.level + 1 }, save.artifacts, collectionBonus(save)).hp}`}</div></div></div>
${(() => { const myBonds = BONDS.filter((b) => d.tags.includes(b.tag)); return myBonds.length ? `<h2>缘分</h2>${myBonds.map((b) => { const prog = bondProgress(save.formation).find((x) => x.id === b.id)!; const mates = HEROES.filter((h) => h.tags.includes(b.tag) && h.id !== id).map((h) => `${esc(h.name)}${save.heroes[h.id] ? '' : '（未拥有）'}`).join('、'); return `<div class="stage"><div class="grow"><div class="nm">${b.name} ${prog.active ? '<span style="color:var(--gold)">已激活</span>' : `<span class="muted">上阵 ${prog.members.length}/${b.minMembers}</span>`}</div><div class="muted">同缘：${mates} · ${Object.entries(b.bonus).map(([k, v]) => `${k === 'atk' ? '攻击' : k === 'hp' ? '生命' : '防御'} +${Math.round((v ?? 0) * 100)}%`).join(' ')}</div></div></div>`; }).join('')}` : ''; })()}
${(() => { const L: Record<string, string> = { base: '基础', level: '等级', star: '星级', equipment: '装备（含套装/洗练/升阶）', talent: '天赋', affinity: '好感', awakening: '突破', artifact: '神兵', bond: '当前缘分', collection: '图鉴' }; const rows = activeBd.layers.filter((l) => l.power !== 0 || l.key === 'base').map((l) => `<div class="stage"><div class="grow"><div class="nm">${L[l.key]}</div><div class="muted">攻 ${l.stats.atk >= 0 ? '+' : ''}${l.stats.atk} · 血 ${l.stats.hp >= 0 ? '+' : ''}${l.stats.hp} · 防 ${l.stats.def >= 0 ? '+' : ''}${l.stats.def} · 速 ${l.stats.speed >= 0 ? '+' : ''}${l.stats.speed}</div></div><span class="badge">${l.power >= 0 ? '+' : ''}${fmt(l.power)}</span></div>`).join(''); return `<h2>战力构成</h2><div class="card"><div class="muted">个人战力 ${fmt(personalBd.total)}（含图鉴、不含缘分，四维与上方一致）${activeBd.scope === 'deployed' ? ` · 当前阵容实战 ${fmt(activeBd.total)}（含已激活缘分${activeBd.total !== personalBd.total ? `，比个人高 ${fmt(activeBd.total - personalBd.total)}` : ''}）` : ' · 未上阵，不计当前阵容缘分'}。逐层按真实累计四维勾稽，相加等于总战力；技能倍率 ×${activeBd.skill.multiplier.toFixed(2)} 与合击不折成静态战力，另行生效。</div></div>${rows}`; })()}
<div class="row wrap" style="margin-top:16px">
<button class="btn" data-action="levelup" data-id="1" ${maxed || save.coins < cost1? 'disabled': ''}>${maxed? (cap >= 50 ? '已满级' : `已达上限 Lv.${cap}`): `升 1 级 ${curIcon('coin',14)}${fmt(cost1)}`}</button>
${(() => { const to4 = Math.min(cap, owned.level + 4); const cost4 = heroLevelQuote(save, [id], to4)?.cost ?? 0; return to4 < to10 ? `<button class="btn ghost" data-action="levelup" data-id="4" ${maxed || save.coins < cost4? 'disabled': ''}>升到 Lv.${to4} ${curIcon('coin',14)}${fmt(cost4)}</button>` : ''; })()}
${to10 > owned.level + 1 ? `<button class="btn ghost" data-action="levelup" data-id="10" ${maxed || save.coins < cost10? 'disabled': ''}>升到 Lv.${to10} ${curIcon('coin',14)}${fmt(cost10)}</button>` : ''}
<button class="btn ghost" data-action="codex-view" data-id="${id}">立绘大图</button>
</div>
<div class="hint">${levelCapHint()}Lv.30 后新段每级成长为原段 25%（30→40）、12.5%（40→50），升级费分别为原价 ×2 / ×3；原 1–30 级属性与价格不变。</div>
${!maxed && save.coins < cost1 ? '<div class="hint">铜钱不够升级——去推图扫荡、日常页领挂机收益，或历练结算刷铜钱。</div>' : ''}
<div class="row wrap" style="margin-top:10px">${nextStarCost(owned) === null
  ? '<span class="badge">已满星</span>'
  : `<button class="btn small" data-action="star-up" ${owned.shards < (nextStarCost(owned) ?? 0) ? 'disabled' : ''}>升星（碎片 ${owned.shards}/${nextStarCost(owned)}）</button>`}</div>
${nextStarCost(owned) !== null && owned.shards < (nextStarCost(owned) ?? 0) ? `<div class="hint">碎片还差 ${(nextStarCost(owned) ?? 0) - owned.shards}——重复抽卡转化、精英关/历练结算掉落，或用自选碎片兑换（累充/礼包产出）。</div>` : ''}
${save.shardChoice > 0 ? `<div class="row wrap" style="margin-top:10px"><span class="badge">自选碎片 ${save.shardChoice} 枚</span>
<button class="btn ghost small" data-action="use-shard-choice" data-id="1">兑换 ${esc(d.name)}碎片 +1</button>
<button class="btn ghost small" data-action="use-shard-choice" data-id="10">兑换 +10</button></div>` : ''}
<h2>突破</h2>
<div class="stage"><div class="grow"><div class="nm">突破 ${awakeningRank(owned)}/${MAX_AWAKENING} 阶</div>
<div class="muted">${nextAwakeningCost(owned) ? `下一阶：碎片 ${owned.shards}/${nextAwakeningCost(owned)!.shards} · 铜钱 ${curIcon('coin',14)}${fmt(nextAwakeningCost(owned)!.coins)}，全属性与技能倍率提升` : '已满阶'}</div></div>
<button class="btn small" data-action="awaken" ${nextAwakeningCost(owned) && owned.shards >= nextAwakeningCost(owned)!.shards && save.coins >= nextAwakeningCost(owned)!.coins ? '' : 'disabled'}>突破</button></div>
<div class="hint">${d.rarity} 成长：每升一级攻/血/防按一级底数 +${(BALANCE.rarityGrowthPerLevel[d.rarity] * 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%（R 11% · SR 11.25% · SSR 11.50%）。突破已完成阶不变、不追扣；未来阶少铜钱、多本将碎片，满星回收预留按新价留足。</div>
${(() => {
  const st = skillTrainingStatus(save, id)!;
  const talentSkill = isTalentBranch(owned.talent) ? talentOption(d, owned.talent).effects.skill ?? 0 : 0;
  const effNow = d.skill.multiplier * (1 + awakeningBonuses(owned).skill + artifactSkillBonus(save.artifacts, id) + st.bonus + talentSkill);
  const effNext = st.next ? d.skill.multiplier * (1 + awakeningBonuses(owned).skill + artifactSkillBonus(save.artifacts, id) + st.next.bonus + talentSkill) : null;
  return `<h2>技能升级</h2>
  <div class="stage skill-card q-${RARITY_TIER[d.rarity]}${d.rarity === 'SSR' ? ' q-top' : ''} ${skillFx === id ? 'skill-fx' : ''}"><div class="grow">
    <div class="nm">「${esc(d.skill.name)}」技能 Lv.${st.level}/10${st.bonus ? ` · 训练加成 +${Math.round(st.bonus * 100)}%` : ''}</div>
    <div class="muted">当前实际倍率 ×${effNow.toFixed(2)}（基础 ×${d.skill.multiplier}，含突破/神兵/训练${talentSkill ? '/命格' : ''}加成）${effNext ? `<br/>升到 Lv.${st.next!.level}：训练加成 +${Math.round(st.next!.bonus * 100)}%，实际倍率 ×${effNext.toFixed(2)}` : '<br/>技能已满级'}<br/>持有 ${curAmount('skillBook', String(st.books))} 技能书（折柳演武场产出）</div></div>
    <button class="btn small" data-action="upgrade-skill" ${st.canUpgrade ? '' : 'disabled'}>${st.next ? `升级 ${curIcon('skillBook', 14)}${st.next.books}` : '已满级'}</button></div>
  ${st.next && !st.canUpgrade ? `<div class="hint">技能书还差 ${st.next.books - st.books}——去推图页材料副本打折柳演武场。</div>` : ''}
  ${(() => { const sig = signatureSkillStatus(owned); return sig ? `<div class="stage skill-card q-${RARITY_TIER[d.rarity]}${d.rarity === 'SSR' ? ' q-top' : ''}"><div class="grow">
    <div class="nm">专属技能形态 · 当前「${esc(sig.current.name)}」${sig.currentTier ? `（${sig.currentTier} 星档）` : ''}</div>
    <div class="muted">${esc(sig.current.text)}${sig.next ? `<br/>○ ${sig.next.star} 星「${esc(sig.next.name)}」：${esc(sig.next.text)}（还差 ${sig.next.star - sig.star} 星）` : '<br/>✓ 已是最终形态'}</div></div></div>` : ''; })()}
  ${talentCardHtml(id)}${affinityCardHtml(id)}`;
})()}
<h2>专属神兵（额外槽）</h2>
<p class="muted">神兵不再随武将自动到手：集齐${curIcon('artifactShard',14)}神兵碎片 + ${curIcon('artifactMaterial',14)}神兵材料锻造获得；升星解锁专属技能倍率阶梯，升格（凡品→灵品→仙品→神品）整体放大。碎片产出：推图掉落、精英关、历练结算、商城礼包/累充。当前持有 ${curAmount('artifactShard', String(save.artifactShards ?? 0))} · ${curAmount('artifactMaterial', String(save.expedition.materials))}</p>
${(() => {
  const guide = artifactFocusGuide(save, artifactFocus?.heroId === id ? artifactFocus : null);
  const member = guide.members.find((m) => m.heroId === id);
  if (!member) return `<div class="card muted">主力自选引导只看当前上阵五格：${esc(heroDef(id).name)}未上阵时不替你选目标，下方专属/通用神兵仍可手动锻造；上阵后再来点选预览。</div>`;
  const kindLabel: Record<string, string> = { equipped: '已装备', owned_generic: '已有通用', signature: '本人专属', generic_fallback: '通用兜底', optional_generic: '可选通用', occupied: '队友占用' };
  const costText = (c: { shards: number; materials: number; coins: number } | null) => !c ? '—' : [c.shards ? `碎片 ${c.shards}` : '', c.materials ? `玄铁 ${c.materials}` : '', c.coins ? `铜钱 ${fmt(c.coins)}` : ''].filter(Boolean).join(' + ') || '无';
  const sel = guide.selection.selected;
  const hintBtn = !sel || guide.selection.status !== 'active' ? '' :
    sel.primaryHint === 'forge' ? `<button class="btn small" data-action="forge-artifact" data-id="${sel.artifactId}" ${sel.steps.forge.canAct ? '' : 'disabled'}>锻造 ${costText(sel.steps.forge.cost)}</button>` :
    sel.primaryHint === 'equip' ? `<button class="btn small" data-action="equip-artifact" data-id="${sel.artifactId}" ${sel.canEquip ? '' : 'disabled'}>装备「${esc(sel.artifactName)}」</button>` :
    sel.primaryHint === 'star' ? `<button class="btn small" data-action="star-artifact" data-id="${sel.artifactId}" ${sel.steps.star.canAct ? '' : 'disabled'}>升星 ${costText(sel.steps.star.cost)}</button>` : '';
  const stepLine = (label: string, q: typeof sel extends null ? never : NonNullable<typeof sel>['steps']['forge']) =>
    q.cost ? `${label}：需 ${costText(q.cost)}${q.missing && (q.missing.shards || q.missing.materials || q.missing.coins) ? `，还差 ${costText(q.missing)}` : '，材料已够'}` : `${label}：${q.status === 'already_forged' ? '已锻造' : '已满'}`;
  return `<div class="card"><b>主力自选引导</b> <span class="muted">上阵第 ${member.slot + 1} 格 · 只预览不自动花钱，点选一件看缺口与总预算</span>
  <div class="row wrap" style="margin-top:8px">${member.choices.map((c) => `<button class="btn ${sel?.artifactId === c.artifactId ? '' : 'ghost'} small" data-action="artifact-focus" data-id="${c.artifactId}">${esc(c.artifactName)} · ${kindLabel[c.guidance]}${c.owned ? ` ${c.star}星` : ''}</button>`).join('')}</div>
  ${sel ? `<div class="muted" style="margin-top:8px">${guide.selection.status === 'equipped_elsewhere' ? `「${esc(sel.artifactName)}」正由${esc(heroDef(sel.holderHeroId!).name)}装备，通用神兵全队只有一件，不抢装、不自动卸下；下方仍可看费用。` :
    sel.equipPreview ? `装备预览：战力 ${fmt(sel.equipPreview.currentPower)} → ${fmt(sel.equipPreview.ifEquippedPower)}（${sel.equipPreview.delta >= 0 ? '+' : ''}${fmt(sel.equipPreview.delta)}）${sel.equipPreview.requiresForge ? '，锻造并装备后才生效' : ''}${sel.equipPreview.replacesArtifactId ? '，会替换当前已装备神兵' : ''}。` : ''}
  <br/>${stepLine('锻造', sel.steps.forge)}；${stepLine('下一星', sel.steps.star)}。
  <br/>剩余总预算：三星 ${costText(sel.milestones.threeStar.cost)}${sel.milestones.threeStar.reached ? '（已达成）' : ''} · 五星 ${costText(sel.milestones.fiveStar.cost)}${sel.milestones.fiveStar.reached ? '（已达成）' : ''} · 三星+灵品 ${costText(sel.milestones.initialForm.cost)}${sel.milestones.initialForm.reached ? '（已达成）' : ''}（预算不是一键购买，升格/强化在下方自主展开）。
  </div>${hintBtn ? `<div class="row" style="margin-top:8px">${hintBtn}</div>` : ''}`
  : `<div class="muted" style="margin-top:8px">${member.hasSignature ? '有本人专属，也可改选通用；已投入的通用不会因专属可锻被拆掉。' : '没有本人专属神兵，可选一件通用兜底培养，星级/品格/强化都跟这件通用走。'}点上方任意一件看预览。</div>`}
  </div>`;
})()}
${availableArtifacts(save.heroes).filter((a) => a.heroId === null || a.heroId === id).map((a) => {
  const ownedArt = isArtifactOwned(save.artifacts, a.id);
  const equipped = save.artifacts.equippedByHero[id] === a.id;
  const lv = save.artifacts.levels[a.id] ?? 0;
  const star = save.artifacts.stars[a.id] ?? 0;
  const grade = save.artifacts.grades[a.id] ?? 0;
  const gradeDef = ARTIFACT.grades[grade];
  const cost = artifactUpgradeCost(save.artifacts, a.id);
  const forge = artifactForgeCost(a.id)!;
  const starCost = artifactStarCost(save.artifacts, a.id);
  const gradeCost = artifactGradeCost(save.artifacts, a.id);
  const bonus = artifactItemBonuses(save.artifacts, a.id);
  const bonusText = Object.entries(bonus).map(([k, v]) => `${{ atk: '攻击', hp: '生命', def: '防御', speed: '速度' }[k as 'atk']} +${Math.round((v ?? 0) * 100)}%`).join(' · ');
  const skillNow = Math.round((ARTIFACT.skillLadder[star] ?? 0) * (1 + grade * ARTIFACT.gradeStatMultiplierPerGrade) * 100);
  const skillNext = starCost ? Math.round((ARTIFACT.skillLadder[star + 1] ?? 0) * (1 + grade * ARTIFACT.gradeStatMultiplierPerGrade) * 100) : null;
  const canForge = (save.artifactShards ?? 0) >= forge.shards && save.expedition.materials >= forge.materials;
  const canStar = !!starCost && (save.artifactShards ?? 0) >= starCost.shards && save.expedition.materials >= starCost.materials;
  const canGrade = !!gradeCost && save.expedition.materials >= gradeCost.materials && save.coins >= gradeCost.coins;
  return `<div class="stage artifact-card grade-${grade} q-${ARTIFACT_GRADE_TIER[Math.min(grade, 3)]}${grade >= 3 ? ' q-top' : ''} ${ownedArt ? '' : 'unowned'}">
  <div class="artifact-ic">${artifactIcon(grade, ownedArt, 40)}</div>
  <div class="grow"><div class="nm">${a.name} <span class="badge" style="color:${gradeDef.color};border-color:${gradeDef.color}">${gradeDef.name}</span>${a.heroId ? ' · 专属' : ' · 通用'}${equipped ? ' <span style="color:var(--gold)">已装备</span>' : ''}</div>
  ${ownedArt ? `<div class="muted">强化 Lv.${lv}/${ARTIFACT.maxLevel} · <span class="art-stars">${'★'.repeat(star)}${'☆'.repeat(ARTIFACT.maxStar - star)}</span> · ${bonusText}${skillNow ? ` · 技能倍率 +${skillNow}%` : ''}${equipped ? '（生效中）' : '（未装备，装备后生效）'}</div>
  <div class="muted">${starCost ? `升星至 ${star + 1} 星：技能倍率 +${skillNow}% → +${skillNext}%` : '已满星，技能阶梯拉满'}${gradeCost ? ` · 升格至${ARTIFACT.grades[grade + 1].name}：属性与技能整体放大` : ' · 已神品'}</div>`
  : `<div class="muted">尚未锻造 · 锻造需 ${curAmount('artifactShard', `${Math.min(save.artifactShards ?? 0, forge.shards)}/${forge.shards}`)} · ${curAmount('artifactMaterial', `${Math.min(save.expedition.materials, forge.materials)}/${forge.materials}`)}</div>
  <div class="forge-bar"><i style="width:${Math.min(100, Math.round(((save.artifactShards ?? 0) / forge.shards) * 100))}%"></i></div>
  <div class="muted">锻造后：${bonusText}，升星解锁技能倍率最高 +${Math.round(ARTIFACT.skillLadder[ARTIFACT.maxStar] * 100)}%（神品再放大）</div>`}
  </div>
  <div class="row" style="flex-direction:column;gap:6px">
  ${ownedArt ? `<button class="btn small" data-action="equip-artifact" data-id="${equipped ? '' : a.id}">${equipped ? '卸下' : '装备'}</button>
  <button class="btn ghost small" data-action="upgrade-artifact" data-id="${a.id}" ${cost !== null && save.coins >= cost ? '' : 'disabled'}>${cost === null ? '强化满级' : `强化 ${curIcon('coin',14)}${fmt(cost)}`}</button>
  <button class="btn ghost small" data-action="star-artifact" data-id="${a.id}" ${canStar ? '' : 'disabled'}>${starCost ? `升星 ${curIcon('artifactShard',14)}${starCost.shards}+${curIcon('artifactMaterial',14)}${starCost.materials}` : '已满星'}</button>
  <button class="btn ghost small" data-action="grade-artifact" data-id="${a.id}" ${canGrade ? '' : 'disabled'}>${gradeCost ? `升格 ${curIcon('artifactMaterial',14)}${gradeCost.materials}+${curIcon('coin',14)}${fmt(gradeCost.coins)}` : '已神品'}</button>`
  : `<button class="btn small" data-action="forge-artifact" data-id="${a.id}" ${canForge ? '' : 'disabled'}>锻造 ${curIcon('artifactShard',14)}${forge.shards}+${curIcon('artifactMaterial',14)}${forge.materials}</button>`}
  </div></div>`;
}).join('')}
<h2>无损换将（养成互换）</h2>
${(() => {
  const others = Object.values(save.heroes).filter((h) => h.id !== id).sort((a, b) => heroPower(b) - heroPower(a));
  if (!others.length) return '<div class="card muted">还没有其他已拥有武将可互换。</div>';
  const pick = reassignPick && save.heroes[reassignPick] && reassignPick !== id ? reassignPick : null;
  const preview = pick ? previewReassignment(save, id, pick) : null;
  const line = (hId: string, adv: { level: number; star: number; awakening: number; skillLevel: number }) => `${esc(heroDef(hId).name)}：Lv.${adv.level} · ${adv.star}星 · 突破${adv.awakening}阶 · 技能Lv.${adv.skillLevel}`;
  return `<div class="muted" style="margin-bottom:8px">与另一名武将整套互换等级/星级/突破/技能等级与装备，阵位跟着主力走；各自碎片与神兵不动，不花任何资源，对调可再换回。已存阵容预设保留不刷新。</div>
  <div class="row wrap">${others.map((h) => `<button class="btn ${pick === h.id ? '' : 'ghost'} small" data-action="reassign-pick" data-id="${h.id}">${esc(heroDef(h.id).name)} Lv.${h.level} · 战力${fmt(heroPower(h))}</button>`).join('')}</div>
  ${preview && pick ? `<div class="card" style="margin-top:10px"><b>互换预览</b>
    <div class="muted">现在：${line(id, preview.before.from)}<br/>现在：${line(pick, preview.before.to)}<br/>
    互换后：${line(id, preview.after.from)}<br/>互换后：${line(pick, preview.after.to)}<br/>
    装备整套随养成互换${save.formation.includes(id) || save.formation.includes(pick) ? '，上阵位置随主力交换' : ''}；天赋命格与好感跟武将本人走不交换（${esc(heroDef(id).name)}保持「${talentNameOf(id, preview.retainedTalents.from)}」· 好感 ${preview.retainedAffinityXp.from}、${esc(heroDef(pick).name)}保持「${talentNameOf(pick, preview.retainedTalents.to)}」· 好感 ${preview.retainedAffinityXp.to}）；碎片、神兵、铜钱元宝都不动。</div>
    <div class="row wrap" style="margin-top:8px"><button class="btn" data-action="reassign-confirm" data-id="${pick}">确认互换</button>
    <button class="btn ghost" data-action="reassign-cancel">取消</button></div></div>` : ''}`;
})()}
<h2>装备（武器 / 防具 / 饰品 / 战靴）</h2>
${viewGearSection(id)}
<div class="row" style="margin-top:18px"><button class="btn ghost" data-action="close-detail" style="flex:1">← 返回武将列表</button></div>
</div>`;
}

function viewCodex(id: string, awk: boolean): string {
const d = heroDef(id);
const owned = save.heroes[id];
const rank = owned ? awakeningRank(owned) : 0;
const locked = awk && rank < 1;
return `<div class="modal" data-action="close-codex"><div class="sheet codex-sheet" data-stop="1" data-scroll-key="codex">
<div class="sheet-head"><button class="btn ghost small" data-action="close-codex">← 返回</button><span class="muted">武将图鉴</span></div>
<div class="row"><div class="grow" style="font-size:19px;font-weight:800">${esc(d.name)} <span class="badge">${d.faction}</span><span class="badge">${d.rarity}</span><span class="badge">${d.role}</span></div></div>
<div class="codex-art r-${d.rarity}${locked ? ' locked' : ''}">${portraitSVG(d)}${portraitImg(awk ? `${id}-awk` : id)}
${locked ? '<div class="codex-lock"><svg class="lock-ic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg> 突破至 1 阶解锁觉醒立绘</div>' : ''}</div>
<div class="row" style="justify-content:center;margin-top:12px">
<button class="btn ${awk ? 'ghost' : ''} small" data-action="codex-tab" data-id="base">基础立绘</button>
<button class="btn ${awk ? '' : 'ghost'} small" data-action="codex-tab" data-id="awk">觉醒立绘${rank >= 1 ? ' ✓' : ' <svg class="lock-ic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</button>
</div>
<p class="muted" style="text-align:center">${owned ? `当前突破 ${rank}/${MAX_AWAKENING} 阶 · ${starOf(owned)} 星` : '尚未拥有'}${awk && rank >= 1 ? ' · 觉醒立绘已在武将/布阵/战斗中生效' : ''}</p>
</div></div>`;
}

function viewSummonShow(): string {
  const show = summonShow!;
  const r = show.queue[show.idx];
  const d = r.hero;
  const isSSR = d.rarity === 'SSR';
  const nameChars = [...d.name].map((c, i) => `<span style="animation-delay:${(0.85 + i * 0.13).toFixed(2)}s">${esc(c)}</span>`).join('');
  return `<div class="summon ${isSSR ? 'ssr' : 'sr'}" data-action="summon-next">
  <div class="summon-rays"></div><div class="summon-pillar left"></div><div class="summon-pillar right"></div>
  ${sparkles}
  <div class="summon-art r-${d.rarity}">${portraitSVG(d)}${portraitImg(displayPortraitId(d.id))}<span class="frame"></span>${cornersHtml}</div>
  <div class="summon-badge">${d.rarity}${r.viaPity ? ' · 保底' : ''}${r.isUpHit ? ' · UP 命中' : ''}</div>
  <div class="summon-name">${nameChars}</div>
  <div class="summon-sub">${d.faction} · ${d.role} · ${r.isNew ? '新武将加入麾下' : `重复转化碎片 +${r.shardsGained}`}</div>
  <div class="summon-skip">${show.idx + 1 < show.queue.length ? `还有 ${show.queue.length - show.idx - 1} 位，点任意处继续` : '点任意处继续'}</div>
  </div>`;
}

function advanceSummon() {
  if (!summonShow) return;
  window.clearTimeout(summonTimer);
  if (summonShow.idx + 1 < summonShow.queue.length) {
    summonShow.idx++;
    render();
    scheduleSummonAuto();
  } else {
    summonShow = null;
    render();
  }
}
function scheduleSummonAuto() {
  window.clearTimeout(summonTimer);
  if (!summonShow) return;
  const isSSR = summonShow.queue[summonShow.idx].hero.rarity === 'SSR';
  summonTimer = window.setTimeout(advanceSummon, isSSR ? 2400 : 1500);
}

function viewStarShow(id: string, star: number): string {
  const d = heroDef(id);
  const stars = Array.from({ length: MAX_STAR }, (_, i) =>
    `<span class="${i < star ? 'star-on' : 'star-off'}" style="animation-delay:${(0.25 + i * 0.16).toFixed(2)}s">★</span>`).join('');
  return `<div class="modal star-modal" data-action="close-star"><div class="star-show">
  <div class="star-art r-${d.rarity}">${portraitSVG(d)}${portraitImg(displayPortraitId(id))}<span class="frame"></span>${cornersHtml}</div>
  <div class="star-title">${esc(d.name)} 升至 ${star} 星</div>
  <div class="star-row">${stars}</div>
  ${(star === 3 || star === 5) ? `<div class="muted" style="text-align:center;color:#ffe9a8;margin-top:8px">专属技能形态解锁「${esc(signatureSkillStatus({ id, star })?.current.name ?? '')}」：${esc(signatureSkillStatus({ id, star })?.current.text ?? '')}</div>` : ''}
  <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-action="close-star">继续养成</button></div>
  </div></div>`;
}

function viewAwakenShow(id: string): string {
const d = heroDef(id);
const owned = save.heroes[id];
return `<div class="modal awaken-modal" data-action="close-awaken"><div class="awaken-show">
<div class="awaken-rays"></div>
<div class="codex-art r-${d.rarity}">${portraitSVG(d)}${portraitImg(`${id}-awk`)}</div>
<div class="awaken-title">${esc(d.name)} · 突破 ${owned ? awakeningRank(owned) : 1} 阶</div>
<div class="muted" style="text-align:center;color:#ffe9a8">觉醒立绘亮相！</div>
<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-action="close-awaken">收下这份力量</button></div>
</div></div>`;
}

function battleStatsHtml(result: BattleResult): string {
  const stat = new Map<string, { name: string; dmg: number; heal: number; taken: number }>();
  for (const c of result.playerTeam) stat.set(`${c.side}-${c.slot}`, { name: c.name, dmg: 0, heal: 0, taken: 0 });
  for (const ev of result.events) {
    const actor = stat.get(`${ev.actorSide}-${ev.actorSlot}`);
    for (const h of ev.hits) {
      const target = stat.get(`${h.targetSide}-${h.targetSlot}`);
      if (h.heal) { if (actor) actor.heal += h.amount; }
      else { if (actor) actor.dmg += h.amount; if (target) target.taken += h.amount; }
    }
  }
  const rows = [...stat.values()].sort((a, b) => b.dmg - a.dmg);
  const max = Math.max(1, ...rows.map((r) => r.dmg));
  return `<div class="battle-stats"><div class="muted" style="margin-bottom:4px">战后统计（我军）</div>${rows.map((r) =>
    `<div class="bs-row"><span class="bs-name">${esc(r.name)}</span><span class="bs-bar"><i style="width:${Math.round((r.dmg / max) * 100)}%"></i></span><span class="bs-num">伤害 ${fmt(r.dmg)}${r.heal ? ` · 治疗 ${fmt(r.heal)}` : ''} · 承伤 ${fmt(r.taken)}</span></div>`).join('')}</div>`;
}

/** 败北诊断（#89 审计修复 1）：只陈述战报里的确定事实，给一个现在就能做的动作，不承诺必胜、不推抽卡。 */
function defeatAdvice(): { evidence: string; actionHtml: string } {
  const bv = battleView!;
  const result = bv.result;
  const nameOf = (side: string, slot: number) =>
    (side === 'player' ? result.playerTeam : result.enemyTeam).find((c) => c.slot === slot)?.name ?? '未知';
  let firstFall = '';
  outer: for (const ev of result.events) {
    for (const h of ev.hits) {
      if (h.targetSide === 'player' && !h.heal && h.hpAfter <= 0) {
        firstFall = `第 ${ev.round} 回合，${nameOf(ev.actorSide, ev.actorSlot)}击倒${nameOf(h.targetSide, h.targetSlot)}（我军首位倒下）`;
        break outer;
      }
    }
  }
  const finalHp = new Map<string, number>();
  for (const c of [...result.playerTeam, ...result.enemyTeam]) finalHp.set(`${c.side}-${c.slot}`, c.maxHp);
  for (const ev of result.events) for (const h of ev.hits) finalHp.set(`${h.targetSide}-${h.targetSlot}`, h.hpAfter);
  const enemyAlive = result.enemyTeam.filter((c) => (finalHp.get(`enemy-${c.slot}`) ?? 0) > 0);
  const enemyHpPct = Math.round(100 * enemyAlive.reduce((a, c) => a + Math.max(0, finalHp.get(`enemy-${c.slot}`) ?? 0), 0)
    / Math.max(1, result.enemyTeam.reduce((a, c) => a + c.maxHp, 0)));
  const closeness = enemyHpPct <= 25 ? '已经接近打穿，补一点战力或换个站位可能就够——但不保证。'
    : enemyHpPct >= 60 ? '这不是差一招的近败，原样再战多半还是输，先改变一件事再回来。'
    : '差距不小，先改变一件事再回来试。';
  const evidence = `${firstFall ? `${firstFall}；` : ''}终局敌军还剩 ${enemyAlive.length} 人、约 ${enemyHpPct}% 生命。${closeness}`;

  const formationIds = save.formation.filter((id): id is string => !!id && !!save.heroes[id]);
  const emptySlots = save.formation.length - formationIds.length;
  const bench = Object.keys(save.heroes).filter((id) => !formationIds.includes(id));
  let actionHtml: string;
  if (emptySlots > 0 && bench.length > 0) {
    actionHtml = `<div>下一步先试这个：阵上还有 <b>${emptySlots} 个空位</b>，麾下还有 ${bench.length} 位武将没上场——少打 ${emptySlots} 人是最亏的，先补齐再战。</div>
      <button class="btn" data-action="defeat-formation">去补齐上阵</button>`;
  } else if (bv.defeatLeveledTo) {
    actionHtml = `<div>已把全员升到 <b>Lv.${bv.defeatLeveledTo}</b>——先点下方「回到原关再战」验证这一招，别急着再花。</div>`;
  } else {
    const levels = formationIds.map((id) => save.heroes[id].level);
    const target = Math.min(heroLevelCap(save), Math.max(...levels, 1) + 4);
    const cost = heroLevelQuote(save, formationIds, target)?.cost ?? 0;
    const benchHealer = bench.find((id) => heroDef(id).role === '医师');
    const hasHealer = formationIds.some((id) => heroDef(id).role === '医师');
    if (cost > 0 && save.coins >= cost) {
      actionHtml = `<div>下一步先试这个：${emptySlots > 0 ? `阵上还有 <b>${emptySlots} 个空位</b>且暂无替补武将（招募到新将记得补上阵）；眼下能立刻做的是升级——` : ''}你有铜钱 ${save.coins.toLocaleString('zh-CN')}，足够把上阵 ${formationIds.length} 人全升到 <b>Lv.${target}</b>（共 ${cost.toLocaleString('zh-CN')} 铜钱）——不用等材料、不用再抽，升完回原关再试。</div>
        <button class="btn" data-action="defeat-level-team" data-id="${target}">全员升到 Lv.${target}（铜钱 ${cost.toLocaleString('zh-CN')}）</button>`;
    } else if (!hasHealer && benchHealer) {
      actionHtml = `<div>下一步先试这个：阵上没有医师，${esc(heroDef(benchHealer).name)} 还在场下——换上治疗再战，续航完全不同。</div>
        <button class="btn" data-action="defeat-formation">去调整阵容</button>`;
    } else if (cost > 0) {
      actionHtml = `<div>下一步先试这个：上阵全员升到 Lv.${target} 需铜钱 ${cost.toLocaleString('zh-CN')}，你还差 ${(cost - save.coins).toLocaleString('zh-CN')}——先扫荡已通关卡或领挂机收益补铜钱，或调整前后排再战。</div>
        <button class="btn" data-action="defeat-formation">去调整阵容</button>`;
    } else {
      actionHtml = `<div>下一步先试这个：调整前后排与上阵人选再战——前排站坦克/猛将，后排站输出与医师。</div>
        <button class="btn" data-action="defeat-formation">去调整阵容</button>`;
    }
  }
  return { evidence, actionHtml };
}

function viewBattle(): string {
  const bv = battleView!;
  const hp = new Map<string, number>();
  for (const c of [...bv.result.playerTeam, ...bv.result.enemyTeam]) hp.set(`${c.side}-${c.slot}`, c.maxHp);
  const rageMax = bv.result.rage?.threshold ?? 100;
  const rage = new Map<string, number>();
  if (bv.result.rage) for (const c of [...bv.result.playerTeam, ...bv.result.enemyTeam]) rage.set(`${c.side}-${c.slot}`, bv.result.rage.initial);
  let acting = '';
  let lastEvent = bv.step > 0 ? bv.result.events[bv.step - 1] : null;
  for (let i = 0; i < bv.step; i++) {
    const ev = bv.result.events[i];
    acting = `${ev.actorSide}-${ev.actorSlot}`;
    for (const h of ev.hits) hp.set(`${h.targetSide}-${h.targetSlot}`, h.hpAfter);
    for (const r of ev.rageChanges ?? []) rage.set(`${r.side}-${r.slot}`, r.after);
  }
  const hitMap = new Map<string, { amount: number; crit: boolean; heal: boolean }>();
  if (lastEvent && bv.step < bv.result.events.length + 1) {
    for (const h of lastEvent.hits) hitMap.set(`${h.targetSide}-${h.targetSlot}`, h);
  }
  const done = bv.step >= bv.result.events.length;
  const teamHtml = (team: typeof bv.result.playerTeam, label: string) => `
    <div class="muted" style="margin:6px 0">${label}</div><div class="team">
    ${[2, 3, 4, 0, 1].map((slot) => {
      const c = team.find((x) => x.slot === slot);
      if (!c) return '<div></div>';
      const cur = hp.get(`${c.side}-${c.slot}`) ?? c.maxHp;
      const d = HERO_BY_ID.get(c.id);
      const hit = hitMap.get(`${c.side}-${c.slot}`);
      const face = d
        ? `${portraitSVG(d)}${portraitImg(c.side === 'player' ? displayPortraitId(c.id) : c.id)}`
        : `<div class="boss-face">${bossEmblem(c.role === '随从' ? 'summons' : 'shield', 64)}</div>`;
      return `<div class="fighter ${cur <= 0 ? 'dead' : ''} ${acting === `${c.side}-${c.slot}` && !done ? 'act' : ''} ${hit && !done ? 'hit' : ''}">
        <div class="face ${d ? `f-${d.faction} r-${d.rarity}` : 'boss-fighter'}">${face}${hit && !done ? `<span class="float-num ${hit.heal ? 'heal' : ''} ${hit.crit ? 'crit' : ''} ${!hit.heal && hit.amount >= c.maxHp * 0.15 ? 'dmg-big' : !hit.heal && hit.amount < c.maxHp * 0.03 ? 'dmg-small' : ''}">${hit.heal ? '+' : '-'}${hit.amount}${hit.crit ? ' 暴击' : ''}</span>` : ''}</div>
        <div>${esc(c.name)} Lv.${c.level}</div>
        <div class="hpbar ${c.side === 'enemy' ? 'enemy' : ''}"><i style="width:${Math.max(0, (cur / c.maxHp) * 100)}%"></i></div>
        ${bv.result.rage ? (() => { const rv = rage.get(`${c.side}-${c.slot}`) ?? 0; const full = rv >= rageMax && cur > 0; return `<div class="ragebar ${full ? 'full' : ''}" title="怒气 ${rv}/${rageMax}${full ? ' · 下次放技能' : ''}"><i style="width:${Math.min(100, (rv / rageMax) * 100)}%"></i></div><div class="rage-num ${full ? 'full' : ''}">${full ? '怒满 · 下次放技能' : `怒气 ${rv}`}</div>`; })() : ''}
        <div class="muted">${fmt(cur)}/${fmt(c.maxHp)}</div></div>`;
    }).join('')}</div>`;
  const logHtml = bv.result.events.slice(0, bv.step).map((ev) =>
    `<div class="${ev.kind === 'combo' ? 'combo-log' : ev.skill ? 'skill' : ''}">[第${ev.round}回合] ${esc(ev.text)}${ev.signature ? ` <span style="color:var(--gold)">质变·${ev.signature.tier}星：${ev.signature.effects.map((e) => ({ splash: '溅射补刀', slow: '减速', guard: '护援减伤', cleanse: '净化减速' }[e.kind])).join('、')}</span>` : ''}</div>`).join('');
  return `<div class="modal"><div class="sheet battle-sheet">
    <div class="row"><div class="grow" style="font-size:17px;font-weight:800">${esc(bv.title)} · ${esc(bv.subtitle)}</div>
    ${done ? `<span class="${bv.result.win ? 'win' : 'lose'}">${bv.resultLabel ?? (bv.result.win ? '胜 利' : '败 北')}</span>` : `<span class="muted">第 ${bv.result.events[Math.min(bv.step, bv.result.events.length - 1)]?.round ?? 1} 回合</span>`}</div>
    <div class="arena" data-action="skip-battle" title="点任意处跳过">${lastEvent?.kind === 'combo' && !done ? `<div class="combo-banner"><div class="combo-title">合击 · ${esc(lastEvent.skillName ?? '')}</div><div class="combo-members">${(lastEvent.comboMembers ?? []).map((id) => esc(heroDef(id).name)).join(' × ')}</div></div>` : lastEvent?.skill && !done ? `<div class="skill-banner">${esc((lastEvent.actorSide === 'player' ? bv.result.playerTeam : bv.result.enemyTeam).find((c) => c.slot === lastEvent.actorSlot)?.name ?? '')} · ${esc(lastEvent.skillName ?? '')}</div>` : ''}${teamHtml(bv.result.enemyTeam, '敌军')}${teamHtml(bv.result.playerTeam, '我军')}</div>
    ${done && !bv.result.win && !bv.resultLabel ? (() => { const adv = defeatAdvice(); return `<div class="defeat-advice"><div class="defeat-title">这一战输在哪</div><div>${esc(adv.evidence)}</div>${adv.actionHtml}</div>`; })() : ''}
    <div class="log" id="battle-log">${logHtml || '<div class="muted">战斗开始…</div>'}</div>
    ${done ? battleStatsHtml(bv.result) : ''}
    ${done && bv.rewardText ? `<p style="text-align:center">${bv.rewardText}</p>` : ''}
    ${done && bv.result.win && bv.dropUid ? (() => { const f = findBattleDrop(save, bv.dropUid);
      return `<div class="row" style="justify-content:center;margin-top:8px">${bv.dropEquippedTo ? `<span class="badge">掉装已穿到 ${esc(bv.dropEquippedTo)}</span>` : f.ok ? `<button class="btn small" data-action="view-battle-drop">查看这件掉装</button>` : `<span class="muted">${BATTLE_DROP_REASON[f.reason]}</span>`}</div>`; })() : ''}
    ${done && bv.result.win && bv.chapter ? (() => { const claimable = chapterStarProgress(save, bv.chapter).chests.filter((c) => c.claimable);
      return claimable.length ? `<div class="card" style="margin-top:10px"><b>本章宝箱可领</b><span class="muted">（也可在大厅一键领，同一账本不重复）</span>${claimable.map((c) => `<div class="row" style="margin-top:8px"><span class="grow">${c.stars} 星宝箱 · ${rewardText(c.reward)}</span><button class="btn small" data-action="claim-chapter-chest" data-id="${bv.chapter}:${c.id}">领取</button></div>`).join('')}</div>` : ''; })() : ''}
    <div class="row battle-actions" style="justify-content:center;margin-top:12px">
      ${done ? `${bv.nextStageId ? `<button class="btn" data-action="next-stage" data-id="${bv.nextStageId}">下一关</button>` : ''}${!bv.result.win && bv.retryStageId ? `<button class="btn ${bv.nextStageId ? 'ghost' : ''}" data-action="retry-stage" data-id="${bv.retryStageId}">回到 ${esc(STAGES.find((x) => x.id === bv.retryStageId)?.name ?? '原关')} 再战（体力 ${DAILY.stamina.stageCost}）</button>` : ''}<button class="btn ghost" data-action="close-battle">收兵</button>` : `<button class="btn ghost" data-action="battle-speed">${battleSpeed}x 速度</button><button class="btn" data-action="skip-battle" style="flex:1;padding:14px">跳过战斗（点画面也行）</button>`}
    </div></div></div>`;
}

function startBattle(title: string, subtitle: string, enemies: string[], enemyLevel: number, onWin: (lootRng: Rng, result: BattleResult) => string, onLose?: () => string, enemyTeam?: ReturnType<typeof enemyFormation>, nextStageId?: string, retryStageId?: string, meta?: { stageId: string; chapter: number; dropUid?: () => string | undefined }): BattleResult | null {
  const ids = save.formation.filter((id): id is string => !!id && !!save.heroes[id]);
  if (!ids.length) { toast('先布阵上阵武将'); navigate('heroes', 'formation'); render(); return null; }
  const player = playerFormation(save);
  const enemy = enemyTeam ?? enemyFormation(enemies, enemyLevel);
  const seed = (Date.now() % 2147483647) ^ (title.charCodeAt(0) * 1000 + enemyLevel);
  const result = runBattle(player, enemy, mulberry32(seed));
  const rewardText = result.win ? onWin(actionRng(seed, 'loot'), result) : (onLose ? onLose() : '');
  persist();
  battleView = { title, subtitle, result, step: autoSkipBattle ? result.events.length : 0, rewardText, nextStageId: result.win ? nextStageId : undefined, retryStageId: result.win ? undefined : retryStageId, stageId: meta?.stageId, chapter: meta?.chapter, dropUid: result.win ? meta?.dropUid?.() : undefined };
  render();
  if (autoSkipBattle) { playSound(result.win ? 'win' : 'lose'); if (!result.win) scrollDefeatAdvice(); return result; }
  startBattleTimer();
  return result;
}

/** 真实战斗结算后记一次合击成就（动画回放/扫荡不调用）。 */
function recordBattle(result: BattleResult | null) {
  if (!result) return;
  save = recordAchievementBattle(save, result);
  persist();
}
function showCommittedBattle(title: string, subtitle: string, result: BattleResult, rewardText: string, resultLabel?: string) {
  battleView = { title, subtitle, result, step: autoSkipBattle ? result.events.length : 0, rewardText, resultLabel };
  render();
  if (autoSkipBattle) { playSound(result.win ? 'win' : 'lose'); return; }
  startBattleTimer();
}

function scrollDefeatAdvice() {
  window.setTimeout(() => document.querySelector('.defeat-advice')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
}
function startBattleTimer() {
  if (!battleView) return;
  clearInterval(battleView.timer);
  battleView.timer = window.setInterval(() => {
    if (!battleView) return;
    battleView.step++;
    if (battleView.step >= battleView.result.events.length) {
      clearInterval(battleView.timer);
      battleView.step = battleView.result.events.length;
      playSound(battleView.result.win ? 'win' : 'lose');
      if (!battleView.result.win) scrollDefeatAdvice();
    }
    // 只重绘战斗浮层，不全量重绘整页（真机体感待实测，找不到浮层时回退全量）
    const root = document.getElementById('battle-root');
    if (root) {
      root.innerHTML = viewBattle();
      const log = document.getElementById('battle-log');
      if (log) log.scrollTop = log.scrollHeight;
      hydratePortraits();
    } else render();
  }, 420 / battleSpeed);
}

function challenge(stage: StageDef) {
  if (!save.formation.some((id) => id && save.heroes[id])) { toast('先布阵上阵武将（未扣体力）'); navigate('heroes', 'formation'); render(); return; }
  if (!spendStamina(save, DAILY.stamina.stageCost)) { toast('体力不够，去「更多-日常」买体力或等恢复'); navigate('more', 'daily'); render(); return; }
  recordDaily(save, 'stages');
  eventState(save).mainBattles++;
  let dropUid: string | undefined;
  const result = startBattle(stage.name, stage.chapterName, stage.enemies, stage.enemyLevel, (lootRng, result) => {
    const first = !save.clearedStages.includes(stage.id);
    const coins = stage.rewards.coins + (first ? stage.firstClear.coins : 0);
    const ingots = stage.rewards.ingots + (first ? stage.firstClear.ingots : 0);
    save.coins += coins;
    save.ingots += ingots;
    if (first) save.clearedStages.push(stage.id);
    const stars = recordStageStars(save, stage.id, result);
    const { drop, aShards } = awardStageLoot(save, stage.chapter, first, lootRng);
    dropUid = drop?.uid;
    const miss = stageStarReview(stage.id, result).missing.join('、');
    const chestReady = chapterStarProgress(save, stage.chapter).chests.some((c) => c.claimable);
    return `${first ? '首通！' : ''}本场 ${stars.earned} 星${stars.best > stars.previous && !first ? '（新纪录）' : ''}${miss ? `，未达成：${miss}` : '，三星达成'}${chestReady ? ' · 本章宝箱可领（下方就地领）' : ''}<br/>获得 铜钱 +${fmt(coins)} · 元宝 +${ingots}${aShards ? ` · 神兵碎片 +${aShards}` : ''}${drop ? ` · 掉落装备「${pieceName(drop.slot, drop)}」(${qualityDef(drop.quality).name}装，进背包)` : ''}`;
  }, undefined, stageEnemyFormation(stage), STAGES[STAGES.findIndex((s) => s.id === stage.id) + 1]?.id, stage.id, { stageId: stage.id, chapter: stage.chapter, dropUid: () => dropUid });
  recordBattle(result);
}

function challengeTower(floorNum: number) {
  const floor = TOWER.floors.find((f) => f.floor === floorNum);
  if (!floor) return;
  const result = startBattle(`试炼塔 ${floor.floor} 层${floor.boss ? ' · BOSS' : ''}`, '试炼塔', floor.enemies, floor.enemyLevel, (lootRng) => {
    const first = (save.towerCleared ?? 0) < floor.floor;
    if (first) {
      save.towerCleared = floor.floor;
      save.coins += floor.firstClear.coins;
      save.ingots += floor.firstClear.ingots;
      const drop = rollDrop(save, lootRng, 'tower', 4);
      save.artifactShards = (save.artifactShards ?? 0) + ARTIFACT.drops.towerFirstClear;
      return `首通！获得 铜钱 +${fmt(floor.firstClear.coins)} · 元宝 +${floor.firstClear.ingots} · 神兵碎片 +${ARTIFACT.drops.towerFirstClear}${drop ? ` · 掉落装备「${pieceName(drop.slot, drop)}」` : ''}`;
    }
    return '已通关过这一层，无首通奖励';
  });
  recordBattle(result);
}

function challengeElite(eliteId: string) {
  const elite = TOWER.eliteStages.find((e) => e.id === eliteId);
  if (!elite || !eliteUnlocked(save, eliteId)) { toast('通关对应主线章后解锁'); return; }
  if (!save.formation.some((id) => id && save.heroes[id])) { toast('先布阵上阵武将（未扣体力）'); navigate('heroes', 'formation'); render(); return; }
  if (!spendStamina(save, DAILY.stamina.stageCost)) { toast('体力不够，去「更多-日常」买体力或等恢复'); navigate('more', 'daily'); render(); return; }
  recordDaily(save, 'stages');
  eventState(save).mainBattles++;
  const result = startBattle(elite.name, `第${elite.chapter}章精英`, elite.enemies, elite.enemyLevel, (lootRng) => {
    const reward = awardEliteVictory(save, elite.id, lootRng);
    if (!reward) return '精英关尚未解锁';
    const { first, coins, ingots, aShards, drop } = reward;
    return `${first ? '首通！' : ''}获得 铜钱 +${fmt(coins)} · 元宝 +${ingots} · 神兵碎片 +${aShards}${drop ? ` · 掉落装备「${pieceName(drop.slot, drop)}」(${qualityDef(drop.quality).name}装，进背包)` : ''}`;
  });
  recordBattle(result);
}
function autoFormation() {
  const sorted = Object.values(save.heroes).sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 5);
  const frontRoles = new Set(['坦克', '猛将']);
  const front = sorted.filter((h) => frontRoles.has(heroDef(h.id).role));
  const back = sorted.filter((h) => !frontRoles.has(heroDef(h.id).role));
  const ordered = [...front, ...back];
  save.formation = [ordered[0]?.id ?? null, ordered[1]?.id ?? null, ordered[2]?.id ?? null, ordered[3]?.id ?? null, ordered[4]?.id ?? null];
  persist();
  toast('已按战力布阵，前排优先坦克/猛将');
}

const POWER_ACTIONS = new Set(['upgrade-skill', 'train-hero', 'levelup', 'star-up', 'awaken', 'unequip', 'upgrade-artifact', 'equip-artifact', 'forge-artifact', 'star-artifact', 'grade-artifact', 'reassign-confirm', 'talent-select', 'talent-reset', 'affinity-give']);
const OWN_SOUND_ACTIONS = new Set(['pull', 'buy-offer', 'topup-tier', 'topup-custom', 'claim-cumulative', 'buy-equip-box', 'claim-all', 'exp-settle', 'summon-next', 'close-star', 'close-awaken', 'enhance', 'enhance-all', 'equip-best', 'equip-from-bag', 'ascend-confirm', 'refine-adopt', 'close-gear-show']);
function showPowerFx(delta: number) {
  document.getElementById('power-fx')?.remove();
  const el = document.createElement('div');
  el.id = 'power-fx';
  el.className = delta >= 0 ? 'power-fx' : 'power-fx down';
  el.textContent = `战力 ${delta >= 0 ? '+' : ''}${fmt(delta)}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

app.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!target) return;
  const action = target.dataset.action!;
  const id = target.dataset.id ?? '';
  const powerBefore = detailHero && save.heroes[detailHero] ? heroPower(save.heroes[detailHero]) : null;
  if (!OWN_SOUND_ACTIONS.has(action) && target.closest('button, .hero-card, .lobby-entry, .exp-node, .exp-boost')) {
    playSound('click');
    buzz(8);
  }
  if ((action === 'close-detail' || action === 'close-equip' || action === 'close-pack') && (e.target as HTMLElement).closest('[data-stop]') && target.classList.contains('modal')) return;

  switch (action) {
    case 'tab': navigate(id as Tab); render(); break;
    case 'sub': sub = id || null; detailHero = null; equipView = null; codexView = null; render(); break;
    case 'leaderboard-board': if (id === 'power' || id === 'tower' || id === 'arena') leaderboardBoard = id; render(); break;
    case 'sub-back': sub = null; detailHero = null; equipView = null; codexView = null; render(); break;
    case 'slot': selectedSlot = Number(id); render(); break;
    case 'detail': {
      if (tab === 'heroes' && sub === 'formation') {
        const slotEl = target.closest<HTMLElement>('.slot');
        if (slotEl) { selectedSlot = Number(slotEl.dataset.id); render(); break; }
        const existing = save.formation.indexOf(id);
        if (existing >= 0 && existing !== selectedSlot) save.formation[existing] = save.formation[selectedSlot];
        save.formation[selectedSlot] = id;
        persist(); render();
        toast(`${heroDef(id).name} 上阵到${selectedSlot < 2 ? '前排' : '后排'}`);
        break;
      }
      detailReturnScroll = window.scrollY;
      detailHero = id; reassignPick = null; render(); break;
    }
    case 'close-detail': detailHero = null; equipView = null; reassignPick = null; render(); break;
    case 'codex-view': codexView = { id, awk: !!save.heroes[id] && awakeningRank(save.heroes[id]) >= 1 }; render(); break;
    case 'codex-tab': if (codexView) { codexView.awk = id === 'awk'; render(); } break;
    case 'close-codex': codexView = null; render(); break;
    case 'close-awaken': awakenShow = null; render(); break;
    case 'summon-next': advanceSummon(); break;
    case 'close-star': starShow = null; render(); break;
    case 'dismiss-daily': dayRolledOver = false; render(); break;
    case 'toggle-vibrate':
      vibrateOn = !vibrateOn;
      localStorage.setItem('sanguo-vibrate', vibrateOn ? '1' : '0');
      if (vibrateOn) buzz(20);
      render();
      break;
    case 'levelup': {
      if (!detailHero) break;
      const owned = save.heroes[detailHero];
      const to = Math.min(heroLevelCap(save), owned.level + Number(id));
      const out = raiseHeroLevels(save, [detailHero], to);
      if (!out) { toast(owned.level >= heroLevelCap(save) ? `已达当前上限。${levelCapHint()}` : '铜钱不够升级'); break; }
      save = out.save;
      persist(); render();
      playSound('levelup');
      toast(`${heroDef(detailHero).name} 升到 Lv.${to}，战力 ${fmt(heroPower(save.heroes[detailHero]))}`);
      break;
    }
    case 'enhance': {
      if (!detailHero) break;
      const pieceBefore = save.heroes[detailHero].equip?.[id];
      const bonusBefore = pieceBefore ? pieceBonus(id, pieceBefore) : 0;
      const r = enhancePiece(save, detailHero, id, mulberry32(Date.now() % 2147483647));
      if (!r.ok) { toast(r.reason === 'max_level' ? '已达品质强化上限' : r.reason === 'insufficient_coins' ? '铜钱不够' : '这个槽位没有装备'); break; }
      const pieceAfter = save.heroes[detailHero].equip![id];
      const slotDef = GEAR.slots.find((x) => x.id === id)!;
      enhanceFx = { slot: id, text: r.critLevels > 0 ? `强化暴击！+${r.fromLevel} → +${r.toLevel}` : `强化成功 +${r.toLevel}` };
      showGearShow({
        title: r.critLevels > 0 ? '强化暴击！' : '强化成功',
        name: `${pieceName(id, pieceAfter)} +${r.toLevel}`,
        slot: id, color: qualityDef(pieceAfter.quality).color,
        lines: [`强化 +${r.fromLevel} → +${r.toLevel}${r.critLevels ? `（暴击跳级 +${r.critLevels}）` : ''}`,
          `${STAT_LABEL[slotDef.stat]} +${pctText(bonusBefore)} → +${pctText(pieceBonus(id, pieceAfter))}`,
          `${heroDef(detailHero).name} 战力 ${fmt(heroPower(save.heroes[detailHero]))}`],
        powerDelta: powerBefore !== null ? heroPower(save.heroes[detailHero]) - powerBefore : 0,
        intensity: r.critLevels > 0 ? 3 : 2,
      });
      persist(); render();
      setTimeout(() => { enhanceFx = null; }, 1600);
      break;
    }
    case 'enhance-all': {
      if (!detailHero) break;
      const r = enhanceAll(save, detailHero, mulberry32(Date.now() % 2147483647));
      if (r.times) {
        const topPiece = GEAR.slots.map((x) => save.heroes[detailHero!].equip?.[x.id]).filter(Boolean)
          .sort((a, b) => pieceScore('weapon', b!) - pieceScore('weapon', a!))[0];
        showGearShow({
          title: r.crits ? '一键强化 · 暴击！' : '一键强化完成',
          name: `${heroDef(detailHero).name} 全身装备`,
          slot: 'weapon', color: topPiece ? qualityDef(topPiece.quality).color : '#ffd94d',
          lines: [`强化 ${r.times} 次 · 共升 ${r.levels} 级${r.crits ? `（暴击跳级 ${r.crits} 级）` : ''}`,
            `消耗铜钱 ${fmt(r.cost)}`, `${heroDef(detailHero).name} 战力 ${fmt(heroPower(save.heroes[detailHero]))}`],
          powerDelta: powerBefore !== null ? heroPower(save.heroes[detailHero]) - powerBefore : 0,
          intensity: r.crits ? 3 : 2,
        });
      }
      persist(); render();
      if (!r.times) toast('铜钱不够或装备已全满级');
      break;
    }
    case 'equip-best': {
      if (!detailHero) break;
      const changed = equipBest(save, detailHero);
      if (changed) showGearShow({
        title: '换装完成', name: `${heroDef(detailHero).name} · ${changed} 件更强装备上身`,
        slot: 'armor', color: '#ffd94d',
        lines: [`换上 ${changed} 件`, `${heroDef(detailHero).name} 战力 ${fmt(heroPower(save.heroes[detailHero]))}`],
        powerDelta: powerBefore !== null ? heroPower(save.heroes[detailHero]) - powerBefore : 0, intensity: 1,
      });
      persist(); render();
      if (!changed) toast('身上已经是最强的了');
      break;
    }
    case 'equip-slot':
      if (detailHero) { equipView = { heroId: detailHero, slot: id, uid: null }; ascendPick = []; render(); }
      break;
    case 'bag-item': {
      const item = save.equipment.bag.find((i) => i.uid === id);
      if (detailHero && item) { equipView = { heroId: detailHero, slot: item.slot, uid: item.uid }; ascendPick = []; render(); }
      break;
    }
    case 'close-equip': equipView = null; ascendPick = []; render(); break;
    case 'pack-cat': packCat = id as typeof packCat; render(); break;
    case 'pack-item': packItem = id; render(); break;
    case 'close-pack': packItem = null; render(); break;
    case 'pack-hero': packItem = null; detailReturnScroll = window.scrollY; detailHero = id; render(); break;
    case 'close-gear-show': gearShow = null; render(); break;
    case 'equip-from-bag': {
      if (!detailHero) break;
      const item = save.equipment.bag.find((i) => i.uid === id);
      const oldWorn = item ? save.heroes[detailHero].equip?.[item.slot] : undefined;
      if (item && equipFromBag(save, detailHero, id)) {
        const slotDef = GEAR.slots.find((x) => x.id === item.slot)!;
        const diff = pieceBonus(item.slot, item) - (oldWorn ? pieceBonus(item.slot, oldWorn) : 0);
        equipView = null;
        showGearShow({
          title: '穿戴成功', name: `${pieceName(item.slot, item)} +${item.level}`,
          slot: item.slot, color: qualityDef(item.quality).color,
          lines: [`${heroDef(detailHero).name} 装备上${slotDef.name}`,
            `${STAT_LABEL[slotDef.stat]} +${pctText(pieceBonus(item.slot, item))}${oldWorn ? `（较原装备 ${diff >= 0 ? '+' : ''}${pctText(diff)}）` : ''}`,
            `${heroDef(detailHero).name} 战力 ${fmt(heroPower(save.heroes[detailHero]))}`],
          powerDelta: powerBefore !== null ? heroPower(save.heroes[detailHero]) - powerBefore : 0,
          intensity: item.quality === 'red' || item.quality === 'orange' ? 2 : 1,
        });
        persist(); render();
      }
      break;
    }
    case 'unequip':
      if (detailHero && unequip(save, detailHero, id)) { equipView = null; persist(); render(); toast('已卸下，进背包'); }
      break;
    case 'dismantle': {
      const coins = dismantle(save, id);
      equipView = null; persist(); render();
      toast(coins ? `分解得铜钱 +${fmt(coins)}` : '分解失败（锁定装备不可分解）');
      break;
    }
    case 'bag-filter': {
      const [k, v] = id.split(':');
      if (k === 'slot' || k === 'quality' || k === 'locked') bagFilter[k] = v ?? '';
      render(); break;
    }
    case 'gear-lock': {
      let ok = false; let nowLocked = false;
      if (id.startsWith('slot:') && detailHero) {
        const slot = id.slice(5);
        nowLocked = !save.heroes[detailHero]?.equip?.[slot]?.locked;
        ok = setGearLock(save, { heroId: detailHero, slot }, nowLocked);
      } else {
        nowLocked = !save.equipment.bag.find((i) => i.uid === id)?.locked;
        ok = setGearLock(save, { uid: id }, nowLocked);
      }
      if (ok) { persist(); render(); toast(nowLocked ? '已锁定：一键穿戴/分解不会动它' : '已解锁'); }
      break;
    }
    case 'ascend-pick': {
      if (!equipView) break;
      const target = equipView.uid ? { uid: equipView.uid } : { heroId: equipView.heroId, slot: equipView.slot };
      const st = gearAscensionStatus(save, target);
      if (!st.eligibleUids.includes(id)) { toast('这件装备已不是合规耗材，请重新选择'); ascendPick = ascendPick.filter((x) => x !== id); render(); break; }
      const wasPicked = ascendPick.includes(id);
      ascendPick = wasPicked ? ascendPick.filter((x) => x !== id)
        : ascendPick.length >= st.required ? ascendPick : [...ascendPick, id];
      if (!wasPicked && ascendPick.length >= st.required && !ascendPick.includes(id)) toast(`本档只需 ${st.required} 件耗材，先取消一件再换`);
      render(); break;
    }
    case 'ascend-confirm': {
      if (!equipView) break;
      const target = equipView.uid ? { uid: equipView.uid } : { heroId: equipView.heroId, slot: equipView.slot };
      const st = gearAscensionStatus(save, target);
      if (st.reason || !st.quote) { toast('暂不可升阶，请看装备详情里的提示'); ascendPick = []; render(); break; }
      if (ascendPick.length !== st.required) { toast(`请先手选 ${st.required} 件耗材`); break; }
      const names = ascendPick.map((uid) => { const i = save.equipment.bag.find((x) => x.uid === uid); return i ? `${pieceName(i.slot, i)}（${GEAR.sets.find((x) => x.id === i.setId)?.name}·${GEAR.slots.find((x) => x.id === i.slot)?.name}）` : uid; }).join('、');
      if (!confirm(`消耗 ${names}，把这件装备升到精炼${'I'.repeat(st.nextTier!)}？不可撤销，分解不退材料。`)) break;
      const r = ascendGear(save, target, st.quote, ascendPick);
      if (!r.ok) {
        toast(r.reason === 'stale' ? '装备已变动，请重新确认' : r.reason === 'invalid_materials' ? '所选耗材已变化或数量不符，请重新选择'
          : r.reason === 'locked' ? '已锁定，先解锁再升阶' : r.reason === 'pending' ? '先处理待选洗练'
          : r.reason === 'materials' ? '合规耗材不足' : r.reason === 'max_tier' ? '已达精炼II上限' : '升阶失败，请刷新后重试');
        ascendPick = []; render(); break;
      }
      save = r.save; ascendPick = [];
      {
        const view = equipView;
        const piece = view.uid ? save.equipment.bag.find((i) => i.uid === view.uid) : save.heroes[view.heroId].equip?.[view.slot];
        const slotDef = GEAR.slots.find((x) => x.id === view.slot)!;
        if (piece) showGearShow({
          title: '精炼升阶！', name: `${pieceName(view.slot, piece)} · 精炼${'I'.repeat(r.status.tier)}`,
          slot: view.slot, color: qualityDef(piece.quality).color,
          lines: [`精炼${'I'.repeat(r.status.tier - 1) || '未升阶'} → 精炼${'I'.repeat(r.status.tier)}`,
            `${STAT_LABEL[slotDef.stat]} +${pctText(pieceBonus(view.slot, piece))}（已计入面板）`,
            view.uid ? '还在行囊中，穿戴后生效' : `${heroDef(view.heroId).name} 战力 ${fmt(heroPower(save.heroes[view.heroId]))}`],
          powerDelta: !view.uid && powerBefore !== null ? heroPower(save.heroes[view.heroId]) - powerBefore : 0,
          intensity: 3,
        });
      }
      persist(); render();
      break;
    }
    case 'refine-start': {
      if (!equipView) break;
      const target = equipView.uid ? { uid: equipView.uid } : { heroId: equipView.heroId, slot: equipView.slot };
      const r = startRefinement(save, target, actionRng(Date.now() % 2147483647, 'refinement'), (id || undefined) as StatKey | undefined);
      if (!r.ok) { toast('洗练失败，请看装备详情里的提示'); break; }
      persist(); render();
      toast(r.status.pending ? `洗出新词条 ${affixText(r.status.pending.affix)}，请二选一` : '洗练完成');
      break;
    }
    case 'refine-keep':
    case 'refine-adopt': {
      if (!equipView) break;
      const target = equipView.uid ? { uid: equipView.uid } : { heroId: equipView.heroId, slot: equipView.slot };
      const r = settleRefinement(save, target, Number(id), action === 'refine-adopt' ? 'adopt' : 'keep');
      if (!r.ok) { toast('决议失败：预览已失效或装备已锁定'); break; }
      if (action === 'refine-adopt' && r.status.old && equipView) {
        const view = equipView;
        const piece = view.uid ? save.equipment.bag.find((i) => i.uid === view.uid) : save.heroes[view.heroId].equip?.[view.slot];
        if (piece) showGearShow({
          title: '洗练完成', name: pieceName(view.slot, piece),
          slot: view.slot, color: qualityDef(piece.quality).color,
          lines: [`新副词条 ${affixText(r.status.old)}`, '已计入面板与战力'],
          powerDelta: !view.uid && powerBefore !== null ? heroPower(save.heroes[view.heroId]) - powerBefore : 0,
          intensity: 2,
        });
      }
      persist(); render();
      if (action !== 'refine-adopt' || !r.status.old) toast('已保留旧词条');
      break;
    }
    case 'artifact-focus': artifactFocus = artifactFocus?.heroId === detailHero && artifactFocus.artifactId === id ? null : detailHero ? { heroId: detailHero, artifactId: id } : null; render(); break;
    case 'reassign-pick': reassignPick = reassignPick === id ? null : id; render(); break;
    case 'reassign-cancel': reassignPick = null; render(); break;
    case 'reassign-confirm': {
      if (!detailHero) break;
      const r = reassignHero(save, detailHero, id);
      if (!r) { toast('互换失败：武将数据异常'); break; }
      save = r.save; reassignPick = null; persist(); render();
      toast(`已与 ${heroDef(id).name} 互换养成，${heroDef(id).name} 现战力 ${fmt(heroPower(save.heroes[id]))}`);
      break;
    }
    case 'talent-select': {
      if (!detailHero || !isTalentBranch(id)) break;
      const r = selectTalent(save, detailHero, id);
      if (!r.ok) { toast(r.reason === 'not_unlocked' ? '通关 6-6 后才开放命格' : r.reason === 'already_chosen' ? '已有命格，先重置再选' : '命格选择失败，请刷新后重试'); break; }
      persist(); render();
      toast(`${heroDef(detailHero).name} 命格定为「${talentNameOf(detailHero, id)}」`);
      break;
    }
    case 'talent-reset': {
      if (!detailHero || !isTalentBranch(id)) break;
      const st = talentStatus(save, detailHero);
      if (!confirm(`支付 ${fmt(st.resetCoins)} 铜钱，清空 ${heroDef(detailHero).name} 当前命格「${talentNameOf(detailHero, id)}」？之后可免费再选。`)) break;
      const r = resetTalent(save, detailHero, id);
      if (!r.ok) { toast(r.reason === 'insufficient_coins' ? `铜钱不够重置，还差 ${fmt(st.resetCoins - st.coins)}` : r.reason === 'stale' ? '命格已变化，请刷新后重试' : '重置失败，请刷新后重试'); break; }
      persist(); render();
      toast(`${heroDef(detailHero).name} 命格已清空，可免费再选`);
      break;
    }
    case 'affinity-story': {
      affinityStoryOpen = affinityStoryOpen === id ? null : id; render(); break;
    }
    case 'affinity-give': {
      if (!detailHero) break;
      const [giftId, expectedDate, expectedUsed] = id.split('|');
      const r = giveAffinityGift(save, { heroId: detailHero, giftId, expectedDate, expectedUsed: Number(expectedUsed) });
      if (!r.ok) {
        toast(r.reason === 'clock' ? '日期回拨中，赠礼暂停'
          : r.reason === 'locked' ? '通关 3-8 后才开放好感度'
          : r.reason === 'stale' ? '状态已变化，请刷新后重试'
          : r.reason === 'daily_limit' ? '今日全队赠礼已满 2 份，明天再来'
          : r.reason === 'maxed' ? '已是知己满级，不再吃礼'
          : r.reason === 'no_gift' ? '这份礼物没有库存——去材料本每日首次成功获取'
          : '赠礼失败，请刷新后重试');
        break;
      }
      save = r.save; persist(); render(); playSound('levelup'); buzz([20, 40, 20]);
      const st = affinityStatus(save, detailHero);
      toast(r.level > r.previousLevel
        ? `${heroDef(detailHero).name} 好感 +${r.xpGained}，升为「${st.title}」${st.stories.some((x) => x.unlocked && x.level === r.level) ? '，新剧情已解锁可点阅' : ''}`
        : `${heroDef(detailHero).name} 好感 +${r.xpGained}（现 ${st.xp} · ${st.title}）`);
      break;
    }
    case 'dismantle-low': {
      const r = dismantleLow(save);
      persist(); render();
      toast(r.count ? `分解 ${r.count} 件绿/蓝装，铜钱 +${fmt(r.coins)}` : '背包里没有未锁定的绿/蓝装');
      break;
    }
    case 'use-shard-choice': {
      if (!detailHero) break;
      const use = Math.min(Number(id) || 1, save.shardChoice);
      if (use <= 0) break;
      save.shardChoice -= use;
      save.heroes[detailHero].shards += use;
      persist(); render();
      toast(`${heroDef(detailHero).name} 碎片 +${use}（现有 ${save.heroes[detailHero].shards}）`);
      break;
    }
    case 'gacha-history': {
      gachaShowHistory = !gachaShowHistory;
      render();
      break;
    }
    case 'free-recruit': {
      const nowMs = Date.now();
      const out = claimFreeRecruit(save, actionRng(nowMs, 'free-recruit'), nowMs);
      if (!out.ok) {
        toast(out.reason === 'locked' ? '通关 1-8 后开放免费招募' : out.reason === 'claimed' ? '今日免费招募已领，明日本地 00:00 刷新' : '日期异常，暂不能领取（未消耗次数）');
        render(); break;
      }
      const r = out.result;
      lastFreeRecruit = r.isNew ? `免费招募：新武将 ${r.hero.name}（${r.hero.rarity}）已入麾下`
        : r.kind === 'shards' ? `免费招募：${r.hero.name} 本将碎片 +${r.shardsGained}`
        : `免费招募：${r.hero.name}（${r.hero.rarity}）重复，转本将碎片 +${r.shardsGained}`;
      persist(); render(); toast(lastFreeRecruit); playSound('pull');
      break;
    }
    case 'pull': {
      const count = Number(id);
      const pullNow = Date.now();
      const out = recruit(save, count, mulberry32(pullNow % 2147483647), pullNow);
      if (!out.ok) { toast(out.reason === 'balance' ? '元宝和招募券都不够' : '招募次数无效'); break; }
      lastPull = out.pulls;
      recordDaily(save, 'pulls', count);
      persist();
      const ssr = lastPull.filter((r) => r.hero.rarity === 'SSR');
      const sr = lastPull.filter((r) => r.hero.rarity === 'SR');
      // 演出队列：SSR 逐个全屏演出；没有 SSR 时只演第一位 SR（简化版），R 直接翻牌不拖十连
      const queue = ssr.length ? ssr : sr.slice(0, 1);
      summonShow = queue.length ? { queue, idx: 0 } : null;
      render();
      if (summonShow) scheduleSummonAuto();
      playSound(ssr.length ? 'ssr' : sr.length ? 'sr' : 'pull');
      if (ssr.length) buzz([30, 50, 70]);
      break;
    }
    case 'stage-probe': {
      const stage = STAGES.find((st) => st.id === id);
      if (stage) {
        const g = stagePowerGuidance(save, stage, { probe: true });
        if (g.probe && g.probe.samples) stageProbe = { stageId: stage.id, sig: `${save.formation.join(',')}|${teamPower()}|${personalTeamPower()}`, wins: g.probe.wins, samples: g.probe.samples, timeouts: g.probe.timeouts, band: g.probe.band };
        render();
        document.getElementById(`stage-${stage.id}`)?.scrollIntoView({ block: 'center' });
      }
      break;
    }
    case 'challenge': {
      const stage = STAGES.find((s) => s.id === id);
      if (stage) challenge(stage);
      break;
    }
    case 'buy-offer': {
      const result = buyOffer(save, id);
      persist(); render();
      if ('error' in result) toast(result.error);
      else {
        playSound('buy');
        toast(`购买成功（¥${result.paid} 假钱），奖励已到账${result.items.length ? `：${result.items.map((i) => `「${pieceName(i.slot, i)}」`).join('、')}进背包` : ''}`);
      }
      break;
    }
    case 'topup-tier':
    case 'topup-custom': {
      const yuan = action === 'topup-tier' ? Number(id) : Number(customTopup);
      const result = topUp(save, yuan);
      if (typeof result === 'string') { toast(result); break; }
      if (action === 'topup-custom') customTopup = '';
      persist(); render();
      playSound('buy');
      showRechargeFx(`充值到账 元宝 +${fmt(result.ingots)}${result.doubled ? '（首充双倍！）' : ''}${result.vipAfter > result.vipBefore ? ` · VIP 升到 ${result.vipAfter}` : ''}`);
      render();
      break;
    }
    case 'claim-cumulative': {
      const claimed = claimCumulative(save, Number(id));
      if (!claimed) { toast('累充奖励还不能领'); break; }
      persist(); render();
      playSound('buy');
      toast(`累充奖励：${rewardText(claimed.reward)}${claimed.items.length ? `（${claimed.items.map((i) => `「${pieceName(i.slot, i)}」`).join('、')}进背包）` : ''}`);
      break;
    }
    case 'claim-spending': {
      const out = claimSpending(save, Number(id));
      if (!out.ok) { toast(out.reason === 'claimed' ? '这一档已经领过了' : out.reason === 'not_reached' ? '累消还没到这一档' : out.reason === 'overflow' ? '余额已达上限，先消耗一些再领' : '累消档位无效'); break; }
      save = out.save;
      persist(); render();
      playSound('buy');
      toast(`累消里程碑（累计实付 ${fmt(out.amount)} 元宝）：${rewardText(out.reward)}`);
      break;
    }
    case 'claim-vip-daily': {
      const amount = claimVipDaily(save);
      persist(); render();
      toast(amount ? `VIP 每日体力 +${amount}` : '今日已领或 VIP 等级不够');
      break;
    }
    case 'buy-equip-box': {
      const result = buyEquipBox(save, id);
      persist(); render();
      if ('error' in result) toast(result.error);
      else { playSound('buy'); toast(`开出「${pieceName(result.item.slot, result.item)}」(${qualityDef(result.item.quality).name}装)，已进背包`); }
      break;
    }
    case 'buy-coin-collection': {
      const cc = coinCollectionStatus(save);
      const item = cc.items.find((i) => i.id === id);
      if (!item) { toast('这件雅藏不存在'); break; }
      if (!item.canBuy) { toast(item.owned ? '已经收藏过了，不会重复扣钱' : item.blocked === 'not_unlocked' ? '江湖雅藏尚未开放（完整通关前 4 章且存档满 14 整天）' : item.blocked === 'reserve' ? `买后须保留 ${fmt(cc.reserve)} 铜钱（100 万安全垫+主力升级预留），还差 ${fmt(item.reserveShortfall ?? 0)}` : '铜钱不够'); break; }
      if (!confirm(`花 ${fmt(item.price)} 铜钱收藏${item.kind === 'title' ? '称号' : '头像框'}「${item.name}」？买后余 ${fmt(item.after ?? 0)} 铜钱（保留 ${fmt(cc.reserve)}：100 万安全垫 + 主力升至当前上限预留 ${fmt(cc.growthReserve)}）。纯外观，不增加属性、不自动佩戴；未来突破/升格/新等级上限仍需要铜钱。`)) break;
      const out = buyCoinCollection(save, id);
      if (!out.ok) { toast(out.reason === 'already_owned' ? '已经收藏过了，不会重复扣钱' : out.reason === 'not_unlocked' ? '江湖雅藏尚未开放' : out.reason === 'reserve' ? '买后保留额不够，未扣钱' : '铜钱不够，未扣钱'); break; }
      save = out.save;
      persist(); render();
      playSound('buy');
      toast(`已收藏「${item.name}」（-${fmt(out.receipt.cost)} 铜钱），在上方${item.kind === 'title' ? '称号' : '头像框'}列表手动佩戴`);
      break;
    }
    case 'equip-title':
    case 'equip-frame': {
      const kind: IdentityKind = action === 'equip-title' ? 'title' : 'frame';
      const result = setIdentity(save, kind, id || null);
      if (!result.ok) { toast(result.reason === 'locked' ? '尚未满足佩戴条件' : result.reason === 'unknown_id' ? '这个外观不存在' : '外观类别无效'); break; }
      save = result.save;
      if (result.changed) persist();
      render();
      const st = identityStatus(save);
      toast(id ? `${kind === 'title' ? '称号' : '头像框'}已佩戴：${(kind === 'title' ? st.title : st.frame)?.name ?? id}${kind === 'frame' ? '，去大厅看看' : ''}` : `${kind === 'title' ? '称号' : '头像框'}已卸下`);
      break;
    }
    case 'claim-monthly': {
      const reward = claimMonthlyDaily(save);
      if (reward) { persist(); render(); toast(`月卡今日奖励：${rewardText(reward)}`); }
      break;
    }
    case 'claim-growth': {
      const claimed = claimGrowthMilestone(save, Number(id));
      if (claimed) { persist(); render(); toast(`成长基金：${rewardText(claimed.reward)}`); }
      break;
    }
    case 'star-up': {
      if (!detailHero) break;
      const result = starUp(save.heroes[detailHero]);
      if (result.ok) {
        save.heroes[detailHero] = result.hero;
        starShow = { id: detailHero, star: starOf(result.hero) };
        persist(); render();
        playSound('star');
        buzz([20, 40, 20]);
      } else toast(result.reason === 'max_star' ? '已满星' : `碎片不够，还差 ${(result.required ?? 0) - save.heroes[detailHero].shards}——精英关/历练掉落，或用自选碎片兑换`);
      break;
    }
    case 'challenge-tower': challengeTower(Number(id)); break;
    case 'challenge-elite': challengeElite(id); break;
    case 'claim-idle': {
      const got = claimIdle(save);
      persist(); render();
      toast(`挂机收益：铜钱 +${fmt(got.coins)} · 元宝 +${got.ingots}${got.shardHero ? ` · ${heroDef(got.shardHero).name} 碎片 +1` : ''}`);
      break;
    }
    case 'awaken': {
      if (!detailHero) break;
      const result = awaken(save.heroes[detailHero], save.coins);
      if (result.ok) {
        save.heroes[detailHero] = result.hero;
        save.coins = result.coins;
        awakenShow = detailHero;
        persist(); render();
        playSound('ssr');
        buzz([30, 50, 70]);
        toast(`${heroDef(detailHero).name} 突破到 ${awakeningRank(result.hero)} 阶，战力 ${fmt(heroPower(result.hero))}`);
      } else toast(result.reason === 'max_rank' ? '已满阶' : result.reason === 'insufficient_shards' ? '碎片不够' : '铜钱不够');
      break;
    }
    case 'equip-artifact': {
      if (!detailHero) break;
      const result = equipArtifact(save.artifacts, save.heroes, detailHero, id || null);
      if (result.ok) { save.artifacts = result.state; persist(); render(); }
      else toast(result.reason === 'not_owned' ? '先锻造这件神兵再装备' : '这件神兵已被其他武将装备');
      break;
    }
    case 'upgrade-artifact': {
      const result = upgradeArtifact(save.artifacts, save.heroes, id, save.coins);
      if (result.ok) { save.artifacts = result.state; save.coins = result.coins; persist(); render(); toast('神兵强化成功'); }
      else toast(result.reason === 'max_level' ? '神兵已满级' : result.reason === 'not_owned' ? '先锻造这件神兵' : '铜钱不够');
      break;
    }
    case 'forge-artifact':
    case 'star-artifact':
    case 'grade-artifact': {
      const wallet = { shards: save.artifactShards ?? 0, materials: save.expedition.materials, coins: save.coins };
      const fn = action === 'forge-artifact' ? forgeArtifact : action === 'star-artifact' ? starUpArtifact : gradeUpArtifact;
      const result = fn(save.artifacts, save.heroes, id, wallet);
      if (result.ok) {
        save.artifacts = result.state;
        save.artifactShards = result.wallet.shards;
        save.expedition.materials = result.wallet.materials;
        save.coins = result.wallet.coins;
        persist(); render();
        playSound(action === 'forge-artifact' ? 'ssr' : 'levelup'); buzz([25, 40, 25]);
        const def = availableArtifacts(save.heroes).find((a) => a.id === id);
        toast(action === 'forge-artifact' ? `神兵「${def?.name}」锻造成功！点装备生效`
          : action === 'star-artifact' ? `「${def?.name}」升到 ${save.artifacts.stars[id]} 星，技能阶梯提升`
          : `「${def?.name}」升格为${ARTIFACT.grades[save.artifacts.grades[id] ?? 0].name}！`);
      } else toast(result.reason === 'insufficient_shards' ? '神兵碎片不够——推图/精英/历练/商城礼包产出'
        : result.reason === 'insufficient_materials' ? '神兵材料不够——历练结算/商城礼包产出'
        : result.reason === 'insufficient_coins' ? '铜钱不够'
        : result.reason === 'max_star' ? '已满星' : result.reason === 'max_grade' ? '已神品' : '操作失败');
      break;
    }
    case 'toggle-sound': toggleMuted(); render(); break;
    case 'toggle-auto-skip':
      autoSkipBattle = !autoSkipBattle;
      localStorage.setItem('sanguo-auto-skip', autoSkipBattle ? '1' : '0');
      render();
      break;
    case 'challenge-arena': {
      const now = Date.now();
      const seed = (Math.floor(now / 86400000) * 2654435761 ^ save.arena.challenges * 40503 ^ [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7)) | 0;
      const out = playArena(save, now, seed, id);
      if (!out.ok) { toast(out.reason === 'clock' ? '系统日期早于竞技场存档，请校准后重试（未扣次数）' : out.reason === 'daily_limit' ? '今日竞技场次数用完' : out.reason === 'opponent_unavailable' ? '阵容战力已换档，对手名单已刷新，请重新选择（未扣次数）' : '先布阵上阵武将'); if (out.reason === 'empty_formation') navigate('heroes', 'formation'); render(); break; }
      save = out.save; persist();
      showCommittedBattle(out.match.opponent.name, 'AI 竞技场', out.result,
        `${out.result.win ? '胜利' : '惜败'}：积分 ${out.delta > 0 ? '+' : ''}${out.delta}（${out.rank.label} ${out.state.points} 分）· 元宝 +${out.reward.ingots} · 铜钱 +${fmt(out.reward.coins)}`);
      break;
    }
    case 'claim-arena-season': {
      const out = claimArenaSeason(save, id, Date.now());
      if (out.ok) { save = out.save; persist(); render(); toast(`竞技周结算：${rewardText(out.reward)}`); playSound('buy'); }
      else { toast(out.reason === 'clock' ? '系统日期早于竞技场存档，请校准后重试' : out.reason === 'claimed' ? '上季结算已领取' : out.reason === 'stale' ? '该结算已过期或期号已变更，未领取' : '目前没有可领取的上季结算'); render(); }
      break;
    }
    case 'challenge-event': {
      const stage = EVENT.stages.find((s) => s.id === id);
      if (!stage) break;
      const result = startBattle(stage.name, EVENT.name, stage.enemies, stage.enemyLevel, () => {
        const ev = eventState(save);
        if (ev.cleared.includes(stage.id)) return '已首通过，无重复奖励';
        ev.cleared.push(stage.id);
        ev.tokens += stage.firstClear.tokens;
        save.ingots += stage.firstClear.ingots;
        save.coins += stage.firstClear.coins;
        return `首通！${EVENT.currency.label} +${stage.firstClear.tokens} · 元宝 +${stage.firstClear.ingots} · 铜钱 +${fmt(stage.firstClear.coins)}`;
      });
      recordBattle(result);
      break;
    }
    case 'claim-event-task':
      if (claimEventTask(save, id)) { persist(); render(); toast('活动任务奖励已领取'); }
      break;
    case 'exchange-event':
      if (exchangeEvent(save, id)) { persist(); render(); toast('兑换成功'); }
      break;
    case 'claim-sevenday': {
      const receipt = claimSevenDay(save, id, Date.now());
      if (receipt) { persist(); render(); toast(`七日目标：${rewardText(receipt.reward)}`); playSound('buy'); }
      break;
    }
    case 'claim-sevenday-all': {
      const receipts = claimAllSevenDay(save, Date.now());
      if (receipts.length) { persist(); render(); toast(`七日目标领取 ${receipts.length} 项`); playSound('buy'); }
      break;
    }
    case 'claim-battlepass': {
      const [season, level, track] = id.split(':');
      const receipt = claimBattlePass(save, Number(season), Number(level), track as 'free' | 'paid', Date.now());
      if (receipt) { persist(); render(); toast(`战令 ${receipt.level} 级${receipt.track === 'paid' ? '付费轨' : '免费轨'}：${rewardText(receipt.reward)}`); playSound('buy'); }
      break;
    }
    case 'claim-battlepass-all': {
      const receipts = claimAllBattlePass(save, Number(id), Date.now());
      if (receipts.length) { persist(); render(); toast(`战令领取 ${receipts.length} 项`); playSound('buy'); }
      break;
    }
    case 'read-mail': {
      const out = readMail(save, id, Date.now());
      if (!out.ok) { toast(MAIL_REASON[out.reason] ?? '读信失败，请刷新后重试'); render(); break; }
      save = out.save; if (out.changed) persist(); render();
      break;
    }
    case 'claim-mail':
    case 'claim-mail-all': {
      const out = claimMail(save, action === 'claim-mail-all' ? null : id, Date.now());
      if (!out.ok) { toast(MAIL_REASON[out.reason] ?? '领取失败，请刷新后重试'); render(); break; }
      save = out.save; persist(); render(); playSound('buy');
      toast(`邮箱附件到账：技能书 +${out.reward.skillBooks}`);
      break;
    }
    case 'join-guild': {
      const out = joinGuild(save, Date.now());
      if (!out.ok) { toast(GUILD_REASON[out.reason] ?? '加入失败，请刷新后重试'); render(); break; }
      save = out.save; persist(); render(); playSound('buy');
      toast('已加入照夜军：8 名模拟成员与你同行，今日成员贡献已记入');
      break;
    }
    case 'donate-guild':
    case 'buy-guild': {
      const [gid, qdate, qrev] = id.split(':');
      const quote: GuildQuote = { date: qdate, revision: Number(qrev) };
      if (action === 'donate-guild') {
        const out = donateGuild(save, gid, quote, Date.now());
        if (!out.ok) { toast(GUILD_REASON[out.reason] ?? '捐献失败，请刷新后重试'); render(); break; }
        save = out.save; persist(); render(); playSound('buy');
        toast(`捐献成功：${out.receipt.currency === 'coins' ? '铜钱' : '元宝'} -${out.receipt.cost} · 军团币 +${out.receipt.guildCoins} · 贡献 +${out.receipt.contribution}`);
      } else {
        const out = buyGuild(save, gid, quote, Date.now());
        if (!out.ok) { toast(GUILD_REASON[out.reason] ?? '兑换失败，请刷新后重试'); render(); break; }
        save = out.save; persist(); render(); playSound('buy');
        toast(`兑换成功：${{ skillBooks: '技能书', shardChoice: '自选武将碎片', artifactShards: '神兵碎片' }[out.receipt.item]} +${out.receipt.quantity}`);
      }
      break;
    }
    case 'unlock-battlepass': {
      const unlocked = unlockPaidBattlePass(save, Number(id), Date.now());
      if (unlocked) { persist(); render(); toast(`付费轨已解锁（¥${unlocked.priceFakeYuan} 模拟标价，未扣任何货币），已达等级的奖励可逐项领取`); playSound('buy'); }
      break;
    }
    case 'weekend-fight': {
      const [routeId, week, used] = id.split(':');
      const out = challengeWeekendDungeon(save, { routeId, week, expectedUsed: Number(used) }, Date.now());
      if (!out.ok) {
        render();
        toast(out.reason === 'stamina' ? '体力不够，去「更多-日常」买体力或等恢复'
          : out.reason === 'locked' ? '通关第 2 章后开放'
          : out.reason === 'closed' ? '周末才开门（本地周六 00:00 – 周一 00:00）'
          : out.reason === 'clock' ? '设备时间回拨，入口已锁定'
          : out.reason === 'cleared' ? '本周已经领过一箱了，下周六再来'
          : out.reason === 'attempt_limit' ? '本周两次尝试已用完'
          : out.reason === 'empty_formation' ? '先布阵上阵武将'
          : '页面已过期，请重新进入周常页');
        break;
      }
      save = out.save; persist();
      const routeName = weekendDungeonStatus(save).routes.find((r) => r.id === routeId)?.name ?? '周末会试';
      showCommittedBattle(routeName, '周末三路会试', out.battle,
        out.won && out.reward ? `胜利！本周一箱到账：${rewardText(out.reward)}。另两路本周关闭，下周六再来。` : '败北：体力与一次尝试已扣，无奖励。可调阵容或换一路再试（本周共两次）。');
      break;
    }
    case 'buy-mystery': {
      const [date, slotId, offerId] = id.split(':');
      const bought = buyMysteryShop(save, date, slotId, offerId, Date.now());
      if (bought) { persist(); render(); toast(`神秘商店：${rewardText(bought.reward)}${bought.stamina ? `（当前槽 +${bought.stamina.activeAdded}${bought.stamina.reserveAdded ? `、储备 +${bought.stamina.reserveAdded}` : ''}）` : ''}（花 ${fmt(bought.price)} ${bought.currency === 'coins' ? '铜钱' : '元宝'}）`); playSound('buy'); }
      else { render(); toast('货架已刷新、余额不足或储备体力偏多，未扣款'); }
      break;
    }
    case 'claim-chapter-chest': {
      const [ch, tier] = id.split(':');
      const reward = claimChapterStarChest(save, Number(ch), tier);
      if (reward) { persist(); render(); toast(`章节宝箱：${rewardText(reward)}`); playSound('buy'); }
      else { render(); toast('这个宝箱已领取或星数未达，未重复发放'); }
      break;
    }
    case 'claim-codex': {
      const result = claimCodex(save, id);
      if (result.ok) { save = result.save; persist(); render(); toast(`图鉴奖励：元宝 +${result.reward.ingots} · 铜钱 +${fmt(result.reward.coins)}`); }
      break;
    }
    case 'sweep10': {
      const stage = STAGES.find((s) => s.id === id);
      const payout = stage ? stageSweepReward(save, stage.id, vipLevel(save).perks.sweepBonusPct) : null;
      if (!stage || !payout) break;
      let times = 0, coins = 0, ingots = 0;
      const drops: BagItem[] = [];
      const lootRng = actionRng(Date.now(), 'sweep:' + stage.id);
      while (times < 10 && spendStamina(save, DAILY.stamina.sweepCost)) {
        times++;
        recordDaily(save, 'stages');
        eventState(save).mainBattles++;
        coins += payout.coins;
        ingots += payout.ingots;
        const drop = rollDrop(save, lootRng, 'sweep', stage.chapter);
        if (drop) drops.push(drop);
      }
      save.coins += coins; save.ingots += ingots;
      persist(); render();
      toast(times ? `扫荡 ${stage.name} ×${times}：铜钱 +${fmt(coins)}${payout.starCopper ? `（含三星额外 +${fmt(payout.starCopper * times)}）` : ''} · 元宝 +${ingots}${drops.length ? ` · 掉落装备 ${drops.map((d) => `「${pieceName(d.slot, d)}」`).join('、')}` : ''}` : '体力不够');
      break;
    }
    case 'hero-filter': heroFilter = id; render(); break;
    case 'sweep': {
      const stage = STAGES.find((s) => s.id === id);
      const payout = stage ? stageSweepReward(save, stage.id, vipLevel(save).perks.sweepBonusPct) : null;
      if (!stage || !payout) break;
      if (!spendStamina(save, DAILY.stamina.sweepCost)) { toast('体力不够，去「更多-日常」买体力或等恢复'); navigate('more', 'daily'); render(); break; }
      recordDaily(save, 'stages');
      eventState(save).mainBattles++;
      const { coins, ingots } = payout;
      save.coins += coins;
      save.ingots += ingots;
      const drop = rollDrop(save, actionRng(Date.now(), 'sweep:' + stage.id), 'sweep', stage.chapter);
      persist(); render();
      toast(`扫荡 ${stage.name}：铜钱 +${fmt(coins)}${payout.starCopper ? `（含三星额外 +${fmt(payout.starCopper)}）` : ''} · 元宝 +${ingots}${drop ? ` · 掉落装备「${pieceName(drop.slot, drop)}」` : ''}`);
      break;
    }
    case 'claim-all': { const msg = claimAll(); persist(); render(); toast(msg); playSound('buy'); break; }
    case 'signin': {
      const reward = signIn(save);
      if (reward) { persist(); render(); toast(`签到成功：${rewardText(reward)}`); }
      break;
    }
    case 'claim-task': {
      const reward = claimTask(save, id);
      if (reward) { eventState(save).dailyClaims++; persist(); render(); toast(`任务奖励：${rewardText(reward)}`); }
      break;
    }
    case 'buy-stamina': {
      const preview = staminaPurchaseStatus(save, Date.now(), vipLevel(save).perks.staminaBuyExtra);
      const err = buyStamina(save, Date.now(), vipLevel(save).perks.staminaBuyExtra);
      persist(); render();
      toast(err ?? `体力 +${DAILY.stamina.buyWithIngots.amount}（当前槽 +${preview.activeAdded}${preview.reserveAdded ? `、储备 +${preview.reserveAdded}` : ''}）`);
      break;
    }
    case 'battle-speed':
      battleSpeed = battleSpeed >= 3 ? 1 : battleSpeed + 1;
      localStorage.setItem('sanguo-battle-speed', String(battleSpeed));
      if (battleView && battleView.step < battleView.result.events.length) startBattleTimer();
      toast(`战斗速度 ${battleSpeed}x`);
      render();
      break;
    case 'next-stage': {
      const stage = STAGES.find((s) => s.id === id);
      battleView = null;
      if (stage) challenge(stage);
      break;
    }
    case 'skip-battle':
      if (battleView) { clearInterval(battleView.timer); battleView.step = battleView.result.events.length; render(); if (!battleView.result.win) scrollDefeatAdvice(); }
      break;
    case 'close-battle': battleView = null; render(); break;
    case 'retry-stage': {
      const stage = STAGES.find((x) => x.id === id);
      battleView = null;
      if (stage) challenge(stage);
      break;
    }
    case 'defeat-formation': returnStageId = battleView?.retryStageId ?? returnStageId; battleView = null; navigate('heroes', 'formation'); render(); break;
    case 'home-fill-formation': returnStageId = id; navigate('heroes', 'formation'); render(); break;
    case 'recruit-place': {
      if (save.formation.includes(id)) { toast('这位武将已上阵'); break; }
      returnStageId = returnStageId ?? nextStageId();
      recruitPlace = { heroId: id, slot: null, quote: null };
      navigate('heroes', 'formation'); render(); break;
    }
    case 'recruit-place-slot': {
      if (!recruitPlace) break;
      const slot = Number(id);
      recruitPlace.slot = slot >= 0 ? slot : null;
      recruitPlace.quote = null;
      render(); break;
    }
    case 'recruit-place-close': recruitPlace = null; render(); break;
    case 'recruit-place-return': { recruitPlace = null; const target = id; returnStageId = null; navigate('campaign', 'main'); render();
      window.setTimeout(() => document.getElementById(`stage-${target}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); break; }
    case 'view-battle-drop': {
      if (!battleView?.dropUid) break;
      const f = findBattleDrop(save, battleView.dropUid);
      if (!f.ok) { toast(BATTLE_DROP_REASON[f.reason]); render(); break; }
      dropEquipHero = null; packItem = f.packEntryId; render(); break;
    }
    case 'drop-equip-hero': dropEquipHero = id; render(); break;
    case 'drop-equip-confirm': {
      if (!battleView?.dropUid) break;
      const prev = previewBattleDropEquip(save, battleView.dropUid, id);
      if (!prev.ok) { toast(BATTLE_DROP_REASON[prev.reason]); render(); break; }
      const powerBefore = prev.before.power;
      if (!equipFromBag(save, id, battleView.dropUid)) { toast('这件装备已不在行囊，未穿戴'); render(); break; }
      persist();
      battleView.dropEquippedTo = heroDef(id).name;
      packItem = null;
      showGearShow({ title: '穿戴成功', name: prev.proposedName, slot: prev.slot, color: qualityDef(prev.item.quality).color,
        lines: [`已穿到 ${heroDef(id).name}`, prev.current ? `换下 ${prev.current.name}` : '填补空槽'], powerDelta: prev.after.power - powerBefore, intensity: 1 });
      render(); break;
    }
    case 'recruit-place-confirm': {
      if (!recruitPlace || recruitPlace.slot === null) break;
      const preview = previewRecruitPlacement(save, recruitPlace.heroId, recruitPlace.slot);
      if (!preview.ok) { toast(RECRUIT_PLACE_REASON[preview.reason]); recruitPlace.quote = null; render(); break; }
      const out = confirmRecruitPlacement(save, recruitPlace.quote ?? preview.quote);
      if (!out.ok) { toast(RECRUIT_PLACE_REASON[out.reason]); recruitPlace.quote = null; render(); break; }
      const placedName = heroDef(recruitPlace.heroId).name;
      save = out.save; persist(); playSound('equip');
      const nextNew = (lastPull ?? []).find((r) => r.isNew && !save.formation.includes(r.hero.id));
      if (nextNew && save.formation.filter(Boolean).length < 5) {
        recruitPlace = { heroId: nextNew.hero.id, slot: null, quote: null };
        toast(`${placedName} 已上阵，继续补 ${heroDef(nextNew.hero.id).name}`);
      } else {
        recruitPlace = null;
        toast(`${placedName} 已上阵（${save.formation.filter(Boolean).length}/5）`);
      }
      render(); break;
    }
    case 'defeat-level-team': {
      const target = Math.min(heroLevelCap(save), Number(id) || 0);
      const ids = save.formation.filter((x): x is string => !!x && !!save.heroes[x]);
      const quote = heroLevelQuote(save, ids, target);
      const cost = quote?.cost ?? 0;
      if (!ids.length || !quote || cost <= 0 || save.coins < cost) { toast('铜钱不够，或全员已达该等级'); break; }
      if (!window.confirm(`把上阵 ${ids.length} 人全升到 Lv.${target}，共花铜钱 ${fmt(cost)}（现有 ${fmt(save.coins)}）？`)) break;
      const powerBeforeTeam = teamPower();
      const out = raiseHeroLevels(save, ids, target);
      if (!out) { toast('铜钱不够，或全员已达该等级'); break; }
      save = out.save;
      if (battleView) battleView.defeatLeveledTo = target;
      persist(); render();
      playSound('levelup');
      toast(`全员升到 Lv.${target}，战力 ${fmt(powerBeforeTeam)} → ${fmt(teamPower())}，回原关再试`);
      break;
    }
    case 'preset-save': {
      const next = saveFormationPreset(save, Number(id));
      if (next) { save = next; persist(); render(); toast(`已把当前阵容存为「${presetNamesOf(save)[Number(id)]}」`); }
      break;
    }
    case 'preset-rename': {
      const input = document.getElementById(`preset-name-${id}`) as HTMLInputElement | null;
      const next = renameFormationPreset(save, Number(id), input?.value ?? '');
      if (next) { save = next; persist(); render(); toast(`预设已改名为「${presetNamesOf(save)[Number(id)]}」`); }
      break;
    }
    case 'preset-tag': {
      const [idx, tag] = id.split(':');
      const next = renameFormationPreset(save, Number(idx), tag);
      if (next) { save = next; persist(); render(); toast(`已标记为「${tag}」阵容`); }
      break;
    }
    case 'preset-apply': {
      const out = applyFormationPreset(save, Number(id));
      if (!out || !out.applied) { toast('这套预设是空的，先布阵再点「存当前」'); break; }
      save = out.save; persist(); render();
      toast(`已启用「${presetNamesOf(save)[Number(id)]}」（${out.applied} 人上阵，战力 ${fmt(teamPower())}）`);
      break;
    }
    case 'auto-formation': autoFormation(); render(); break;
    case 'clear-slot': save.formation[selectedSlot] = null; persist(); render(); break;
    case 'export': {
      const ta = document.getElementById('save-code') as HTMLTextAreaElement;
      ta.value = exportSaveCode(save);
      ta.select();
      navigator.clipboard?.writeText(ta.value).then(() => toast('存档码已复制')).catch(() => toast('存档码已生成，手动复制'));
      break;
    }
    case 'import': {
      const ta = document.getElementById('save-code') as HTMLTextAreaElement;
      try {
        save = importSaveCode(ta.value);
        corruptRaw = null;
        persist(); render();
        toast('存档导入成功');
      } catch (err) { toast(`导入失败：${(err as Error).message}`); }
      break;
    }
    case 'reset-save':
      if (corruptRaw !== null || confirm('确定重置存档？当前进度会清空。')) {
        save = newSave();
        corruptRaw = null;
        lastPull = null; recruitPlace = null; returnStageId = null;
        persist(); render();
        toast('已重置为新存档');
      }
      break;

    case 'friend-add': {
      const [fid, fdate] = id.split(':');
      const r = addFriend(save, fid, fdate);
      if (!r.ok) { toast(FRIEND_REASON[r.reason] ?? r.reason); render(); break; }
      persist(); render(); toast('已加为好友，今天起可赠体力、历练借将');
      break;
    }
    case 'friend-send': {
      const [fid, fdate] = id.split(':');
      const r = sendFriendStamina(save, fid, fdate);
      if (!r.ok) { toast(FRIEND_REASON[r.reason] ?? r.reason); render(); break; }
      persist(); render(); toast('已赠体力（不扣你的体力），他明天可能回赠');
      break;
    }
    case 'friend-claim-all': {
      const r = claimFriendStamina(save, id);
      if (!r.ok) { toast(FRIEND_REASON[r.reason] ?? r.reason); render(); break; }
      persist(); render();
      toast(`好友体力 +${r.value.stamina}（当前槽 +${r.value.activeAdded}${r.value.reserveAdded ? `、储备 +${r.value.reserveAdded}` : ''}）`);
      break;
    }
    case 'friend-assist': {
      friendAssistPick = { id, slot: friendAssistPick?.id === id ? friendAssistPick.slot : null };
      if (!(tab === 'campaign' && sub === 'expedition')) navigate('campaign', 'expedition');
      render();
      break;
    }
    case 'friend-assist-slot':
      if (friendAssistPick) friendAssistPick = { ...friendAssistPick, slot: Number(id) };
      render();
      break;
    case 'friend-assist-clear': friendAssistPick = null; render(); break;
    case 'exp-start-friend': {
      const [fid, slot, fdate] = id.split(':');
      const r = startFriendlyExpedition(save, (Date.now() % 2147483647) | 0, { id: fid, slot: Number(slot), date: fdate }, Date.now(), vipLevel(save).perks.expeditionExtraEntries);
      if (!r.ok) { toast(FRIEND_REASON[r.reason] ?? r.reason); render(); break; }
      save = r.value; settleShardPick = null; friendAssistPick = null; persist(); render();
      toast('助战历练开始，选第一层路线');
      break;
    }
    case 'exp-start': {
      const next = startExpedition(save, (Date.now() % 2147483647) | 0, Date.now(), vipLevel(save).perks.expeditionExtraEntries);
      if (!next) { toast(expeditionLeft() <= 0 ? '今日历练次数用完' : '先布阵上阵武将'); break; }
      save = next; settleShardPick = null; persist(); render();
      toast('历练开始，选第一层路线');
      break;
    }
    case 'exp-node': {
      const before = save.expedition.run;
      const node = before ? expeditionChoices(before).find((n) => n.id === id) : undefined;
      expStep({ type: 'node', id }, () => {
        if (node?.kind === 'rest') toast(`休息恢复精力 +${EXPEDITION.restVigor}`);
        else if (node?.kind === 'chest') toast(`开宝箱：银两 +${EXPEDITION.chestSilver}，选一个增益`);
      });
      break;
    }
    case 'exp-battle': {
      const step = stepExpedition(save, { type: 'battle' });
      if (!step?.battle) { toast('战斗开不起来'); break; }
      save = step.save; persist();
      const run = save.expedition.run!;
      const node = run.map[run.floor - 1]?.find((n) => n.id === run.nodeId);
      const kindLabel = node?.kind === 'boss' ? 'BOSS 战' : node?.kind === 'elite' ? '精英战' : '战斗';
      const rewardText = step.battle.win
        ? (run.phase === 'won' ? '击败 BOSS，历练通关！去领取结算' : `胜利！银两 +${node?.kind === 'elite' ? EXPEDITION.eliteSilver : EXPEDITION.regularSilver}，选一个增益`)
        : run.phase === 'battle' ? '战败触发复活增益，精力恢复后可再战' : '战败，历练结束，去领取结算';
      battleView = { title: '江湖历练', subtitle: `第 ${run.floor} 层 · ${kindLabel}`, result: step.battle, step: autoSkipBattle ? step.battle.events.length : 0, rewardText };
      render();
      if (autoSkipBattle) { playSound(step.battle.win ? 'win' : 'lose'); break; }
      startBattleTimer();
      break;
    }
    case 'exp-event': expStep({ type: 'event', index: Number(id) }); break;
    case 'exp-buy': expStep({ type: 'buy' }, () => toast('买到了，选一个增益')); break;
    case 'exp-leave': expStep({ type: 'leave' }); break;
    case 'exp-boost': {
      const b = EXPEDITION.boosts.find((x) => x.id === id);
      expStep({ type: 'boost', id }, () => { if (b) toast(`获得增益「${b.name}」：${boostDesc(b)}`); });
      break;
    }
    case 'exp-abandon':
      if (confirm('放弃本局？按已走完层数结算。')) expStep({ type: 'abandon' });
      break;
    case 'exp-shard-pick': settleShardPick = id; render(); break;
    case 'exp-settle': {
      const run = save.expedition.run;
      const pick = settleShardPick && run?.squad.some((u) => u.id === settleShardPick && !u.borrowedFrom) ? settleShardPick : run?.squad.find((u) => !u.borrowedFrom)?.id;
      const settled = settleExpedition(save, pick);
      if (!settled) { toast('结算失败'); break; }
      save = settled.save; settleShardPick = null; persist(); render();
      const r = settled.reward;
      playSound('buy');
      toast(`历练结算：铜钱 +${fmt(r.coins)} · 元宝 +${r.ingots}${r.shards ? ` · ${pick ? heroDef(pick).name : ''}碎片 +${r.shards}` : ''}${r.materials ? ` · 神兵材料 +${r.materials}` : ''}${r.artifactShards ? ` · 神兵碎片 +${r.artifactShards}` : ''}${r.equipment?.length ? ` · 装备 ${r.equipment.map((i) => `「${pieceName(i.slot, i)}」`).join('、')}进背包` : ''}`);
      break;
    }
    case 'exp-redeem': {
      const next = redeemExpeditionMaterials(save, save.expedition.materials);
      if (next) { const got = next.coins - save.coins; save = next; persist(); render(); toast(`神兵材料兑换铜钱 +${fmt(got)}`); }
      break;
    }
    case 'goto': {
      const [t, s2] = id.split(':');
      if (t === 'more' && s2 === 'mailbox') syncMailboxNow();
      if (t === 'more' && s2 === 'guild') visitGuildNow();
      if (t === 'more' && s2 === 'channel') visitWorldChannelNow();
      navigate(t as Tab, s2 ?? null); render();
      break;
    }
    case 'boss-refresh': render(); toast('榜单已刷新（模拟同道随时间推进）'); break;
    case 'boss-challenge': {
      const view = bossView(save, Date.now());
      if (view.attemptsLeft <= 0) { toast('今日讨伐次数用完，明天再来'); break; }
      const out = challengeBoss(save, Date.now());
      if (!out) { toast('先布阵上阵武将再讨伐'); navigate('heroes', 'formation'); render(); break; }
      save = out.save; persist();
      const after = out.view;
      showCommittedBattle(`讨伐 · ${after.boss.name}`, '单机模拟 · 只算首领伤害', out.battle,
        `本刀对首领造成 ${fmt(out.damage)} 伤害 · 总伤害 ${fmt(after.damage)} · 当前第 ${after.rank ?? '-'} 名 · 今日剩 ${after.attemptsLeft} 刀。次日定榜后领奖。`,
        out.battle.win ? '讨 伐 成 功' : '力 战 而 退');
      break;
    }
    case 'boss-claim': {
      const claimed = claimBossReward(save, id, Date.now());
      if (!claimed) { toast('这份讨伐结算还不能领'); break; }
      save = claimed.save; persist(); render(); playSound('buy');
      const r = claimed.settlement.reward;
      toast(`讨伐结算（第 ${claimed.settlement.rank} 名）：元宝 +${r.ingots} · 铜钱 +${fmt(r.coins)} · 自选碎片 +${r.shards} · 神兵材料 +${r.materials}`);
      break;
    }
    case 'claim-activity': {
      const claimed = claimActivityChest(save, id);
      if (!claimed) { toast('活跃度宝箱还不能领'); break; }
      save = claimed.save; persist(); render(); playSound('buy');
      toast(`活跃度宝箱：${rewardText(claimed.reward)}`);
      break;
    }
    case 'ach-filter': achFilter = id; render(); break;
    case 'ach-toggle-all': achShowAll = !achShowAll; render(); break;
    case 'claim-achievement': {
      const claimed = claimAchievement(save, id);
      if (!claimed) { toast('这项成就还没达成'); break; }
      save = claimed.save; persist(); render(); playSound('buy');
      toast(`成就奖励：元宝 +${claimed.reward.ingots} · 铜钱 +${fmt(claimed.reward.coins)}`);
      break;
    }
    case 'claim-achievements-all': {
      let ingots = 0, coins = 0, n = 0;
      for (const ach of achievementProgress(save).filter((a) => a.claimable)) {
        const claimed = claimAchievement(save, ach.id);
        if (claimed) { save = claimed.save; ingots += claimed.reward.ingots; coins += claimed.reward.coins; n++; }
      }
      persist(); render(); playSound('buy');
      toast(n ? `领取 ${n} 项成就：元宝 +${ingots} · 铜钱 +${fmt(coins)}` : '没有可领取的成就');
      break;
    }
    case 'dungeon-tier': {
      const [dungeonId, tierId] = id.split(':');
      dungeonTierSel[dungeonId] = tierId; render(); break;
    }
    case 'dungeon-fight':
    case 'dungeon-sweep': {
      const [dungeonId, tierId] = id.split(':');
      const mode = action === 'dungeon-fight' ? 'fight' : 'sweep';
      const out = challengeDungeon(save, { dungeonId, tierId, mode });
      if (!out.ok) {
        toast(out.reason === 'stamina' ? '体力不够，去「更多-日常」买体力或等恢复'
          : out.reason === 'daily_limit' ? '这本今日次数用完'
          : out.reason === 'not_cleared' ? '先实战首胜这一档，才能扫荡'
          : out.reason === 'empty_formation' ? '先布阵上阵武将'
          : out.reason === 'locked' ? '这一档还没解锁，通关更高章节' : '打不了这一本');
        if (out.reason === 'stamina') { navigate('more', 'daily'); render(); }
        break;
      }
      save = out.save; persist();
      const dungeonName = dungeonState(save).dungeons.find((d) => d.id === dungeonId)?.name ?? '材料副本';
      if (out.battle) {
        showCommittedBattle(dungeonName, mode === 'fight' ? '材料副本 · 实战' : '材料副本', out.battle,
          out.won && out.reward ? `胜利！奖励 ${dungeonRewardText(out.reward)}${out.gift ? ` · 好感礼物「${out.gift.label}」×1 已入袋` : ''}` : '败北：次数与体力已扣，无奖励。升战力或换低一档再来。');
      } else {
        render(); playSound('buy');
        toast(`扫荡 ${dungeonName}：${out.reward ? dungeonRewardText(out.reward) : ''}${out.gift ? ` · 好感礼物「${out.gift.label}」×1 已入袋` : ''}`);
      }
      break;
    }
    case 'train-pick': trainHeroPick = id; render(); break;
    case 'train-hero': {
      const heroes = Object.values(save.heroes).sort((a, b) => a.level - b.level || heroPower(b) - heroPower(a));
      const pick = heroes.find((h) => h.id === trainHeroPick) ?? heroes[0];
      if (!pick) break;
      const credits = Math.min(save.dungeons.trainingCredits, levelUpCost(pick.level));
      const next = trainDungeonHero(save, pick.id, credits);
      if (!next) { toast('教习札或铜钱不够，或已达当前等级上限'); break; }
      save = next; persist(); render(); playSound('levelup');
      toast(`${heroDef(pick.id).name} 用教习札抵 ${fmt(credits)} 铜钱，升到 Lv.${save.heroes[pick.id].level}`);
      break;
    }
    case 'upgrade-skill': {
      if (!detailHero) break;
      const out = upgradeSkill(save, detailHero);
      if (!out.ok) {
        toast(out.reason === 'max_level' ? '技能已满级' : '技能书不够——去推图页材料副本打折柳演武场');
        break;
      }
      save = out.save; skillFx = detailHero; persist(); render();
      playSound('levelup'); buzz([20, 40, 20]);
      toast(`${heroDef(detailHero).name} 技能升到 Lv.${out.level}（技能书 -${out.spent}）`);
      setTimeout(() => { skillFx = null; }, 1600);
      break;
    }
    case 'exchange-step': {
      const [routeId, delta] = id.split(':');
      const cur = exchangeUnits[routeId] ?? 1;
      exchangeUnits[routeId] = Math.max(1, Math.min(EXCHANGE.maxUnitsPerTrade, cur + Number(delta)));
      render(); break;
    }
    case 'recycle-pick': recycleHeroPick = id; render(); break;
    case 'exchange-do': {
      const route = EXCHANGE.routes.find((r) => r.id === id);
      if (!route) break;
      const units = exchangeUnits[id] ?? 1;
      const heroId = route.from === 'heroShards'
        ? (Object.values(save.heroes).find((h) => h.id === recycleHeroPick && starOf(h) >= MAX_STAR)?.id
          ?? Object.values(save.heroes).find((h) => starOf(h) >= MAX_STAR && recyclableHeroShards(save, h.id) >= route.cost * units)?.id)
        : undefined;
      const out = exchangeCurrency(save, id, units, heroId);
      if (!out.ok) {
        toast(out.reason === 'max_star_required' ? '先选一位满星武将回收碎片' : '余额不够，兑换失败');
        break;
      }
      save = out.save; persist(); render(); playSound('buy');
      const from = EXCHANGE_META[out.from]; const to = EXCHANGE_META[out.to];
      toast(`兑换成功：${from.label} -${fmt(out.spent)}，${to.label} +${fmt(out.received)}`);
      break;
    }
    case 'gm-skillbooks':
      save.skillBooks = (save.skillBooks ?? 0) + 200;
      save.dungeons = { ...save.dungeons, trainingCredits: save.dungeons.trainingCredits + 200 };
      persist(); render(); toast('技能书/教习札 +200'); break;
    case 'gm-expedition':
      save.expedition = { ...save.expedition, date: '', started: 0 };
      persist(); render(); toast('历练次数已重置');
      break;
    case 'gm-max':
      for (const h of Object.values(save.heroes)) { h.star = MAX_STAR; h.awakening = MAX_AWAKENING; }
      persist(); render(); toast('全员满星满突破'); break;
    case 'gm-equip': {
      const rng = mulberry32(Date.now() % 2147483647);
      grantEquipment(save, rng, 'orange', 4);
      grantEquipment(save, rng, 'red', 4);
      persist(); render(); toast('装备已进背包，去武将详情一键穿戴');
      break;
    }
    case 'gm-artifact': save.artifactShards = (save.artifactShards ?? 0) + 200; save.expedition.materials += 200; persist(); render(); toast('神兵碎片/材料 +200'); break;
    case 'gm-ingots': save.ingots += 10000; persist(); render(); break;
    case 'gm-coins': save.coins += 100000; persist(); render(); break;
    case 'gm-heroes':
      for (const h of HEROES) if (!save.heroes[h.id]) save.heroes[h.id] = { id: h.id, level: 1, shards: 0, equip: starterEquip(h.id) };
      persist(); render(); toast('全武将已解锁'); break;
    case 'gm-level': {
      const cap = heroLevelCap(save);
      for (const h of Object.values(save.heroes)) h.level = Math.max(h.level, cap);
      persist(); render(); toast(`全员升到当前上限 Lv.${cap}`); break;
    }
    case 'gm-stages':
      save.clearedStages = STAGES.map((s) => s.id);
      persist(); render(); break;
  }
  if (powerBefore !== null && detailHero && save.heroes[detailHero] && POWER_ACTIONS.has(action)) {
    const delta = heroPower(save.heroes[detailHero]) - powerBefore;
    if (delta !== 0) { showPowerFx(delta); if (delta > 0) buzz(18); }
  }
});

app.addEventListener('input', (e) => {
  const target = e.target as HTMLInputElement;
  if (target.id !== 'custom-topup') return;
  customTopup = target.value;
  const preview = document.getElementById('custom-topup-preview');
  const button = document.querySelector<HTMLButtonElement>('[data-action="topup-custom"]');
  const yuan = Number(customTopup);
  const valid = Number.isInteger(yuan) && yuan >= SHOP.topup.customMin && yuan <= SHOP.topup.customMax;
  const doubled = valid && SHOP.topup.tiers.includes(yuan) && !shopState(save).topupFirstUsed.includes(yuan);
  if (button) button.disabled = !valid;
  if (preview) preview.innerHTML = valid
    ? `¥${yuan} → ${curIcon('ingot',14)} ${fmt(yuan * SHOP.topup.ingotsPerYuan * (doubled ? 2 : 1))}${doubled ? '（撞上预设档位，首充双倍）' : ''}，同时计入累充与 VIP`
    : '想充多少充多少，自定义金额同样计入累充与 VIP；金额恰为预设档位时享受该档首充双倍。';
});

// 切回前台时刷新：UP 池跨周、每日重置等时间状态即时生效
document.addEventListener('visibilitychange', () => { if (!document.hidden && !battleView && !summonShow) { syncMailboxNow(); render(); } });

render();
