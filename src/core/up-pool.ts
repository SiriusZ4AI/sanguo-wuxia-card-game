import config from '../../config/up-pool.json';
import { GACHA, HERO_BY_ID, HEROES } from './data';
import type { HeroDef } from './types';

export const UP_POOL = config;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEK_MS = 7 * DAY_MS;
const epoch = Date.parse(UP_POOL.anchorMonday);
const ssrs = HEROES.filter((hero) => hero.rarity === 'SSR');
const rotation = UP_POOL.rotation.map((ids) => {
  if (ids.length !== 2 || ids[0] === ids[1]) throw new Error('UP 轮换每周须配置两名不同 SSR');
  return ids.map((id) => {
    const hero = HERO_BY_ID.get(id);
    if (hero?.rarity !== 'SSR') throw new Error(`UP 轮换配置不是 SSR: ${id}`);
    return hero;
  });
});
if (!Number.isFinite(epoch) || !rotation.length || ssrs.length <= 2
  || !(UP_POOL.featuredSsrShare > 2 / ssrs.length && UP_POOL.featuredSsrShare < 1)
  || !Number.isSafeInteger(UP_POOL.historyLimit) || UP_POOL.historyLimit < 1) {
  throw new Error('UP 池配置无效');
}
const common = rotation.map((featured) => ssrs.filter((hero) => !featured.includes(hero)));

/** 周一 00:00（配置时区）换池。返回绝对时间，跨端显示可自选时区。 */
export function currentUpPool(now = Date.now()) {
  const week = Math.floor((now - epoch) / WEEK_MS);
  const index = ((week % rotation.length) + rotation.length) % rotation.length;
  const startsAt = epoch + week * WEEK_MS;
  const endsAt = startsAt + WEEK_MS;
  const featured = rotation[index];
  const featuredSsrShare = UP_POOL.featuredSsrShare;
  return {
    index, startsAt, endsAt,
    daysRemaining: Math.ceil((endsAt - now) / DAY_MS),
    featured: [...featured] as ReadonlyArray<HeroDef>,
    featuredSsrShare,
    perFeaturedGivenSsr: featuredSsrShare / featured.length,
    perOtherGivenSsr: (1 - featuredSsrShare) / common[index].length,
    baseSsrRate: GACHA.rates.SSR,
    baseFeaturedRate: GACHA.rates.SSR * featuredSsrShare,
  };
}

/** 沿用原本人选这一枚随机数：先按常驻槽取样，只把非 UP 槽中等比例的一段转给当周 UP。 */
export function pickWeeklySsr(index: number, roll: number) {
  const featured = rotation[index];
  const slots = roll * ssrs.length;
  const slot = Math.floor(slots);
  const base = ssrs[slot];
  if (featured.includes(base)) return { hero: base, isUpHit: true };
  const baseShare = featured.length / ssrs.length;
  const redirected = (UP_POOL.featuredSsrShare - baseShare) / (1 - baseShare);
  const insideSlot = slots - slot;
  if (insideSlot >= redirected) return { hero: base, isUpHit: false };
  const featuredIndex = Math.min(featured.length - 1, Math.floor(insideSlot / redirected * featured.length));
  return { hero: featured[featuredIndex], isUpHit: true };
}
