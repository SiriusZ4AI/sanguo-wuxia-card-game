import config from '../../config/signature-skills.json';
import { HERO_BY_ID } from './data';
import { starOf } from './stars';
import type { OwnedHero } from './types';

export const SIGNATURE_SKILLS = config;
export type SignatureStyle = 'single' | 'front' | 'back' | 'all' | 'heal';
export type SignatureTier = 0 | 3 | 5;

export function signatureTier(star: number): SignatureTier {
  return star >= 5 ? 5 : star >= 3 ? 3 : 0;
}

export function signatureStyle(id: string): SignatureStyle | undefined {
  const skill = HERO_BY_ID.get(id)?.skill;
  if (!skill) return undefined;
  if (skill.kind === 'heal') return 'heal';
  switch (skill.target) {
    case 'all': case 'front': case 'back': return skill.target;
    default: return 'single';
  }
}

const percent = (value: number) => Math.round(value * 100) + '%';
const splash = `追加命中一个原技能未选中的存活敌人，按原倍率的 ${percent(config.splashFraction)} 结算，不暴击`;
const slow = `下回合速度降低 ${percent(config.damageSlowFraction)}`;
const guard = `本回合余下时间和下回合减伤 ${percent(config.guardFraction)}`;

const descriptions: Record<SignatureStyle, [string, string]> = {
  single: [`${splash}（优先血量比例最低）`, `使原目标若存活则${slow}`],
  front: [`${splash}（优先后排）`, `为一名血量比例最低的队友提供${guard}`],
  back: [`${splash}（优先前排）`, `使原目标中最快的存活敌人${slow}`],
  all: [`使最快的一名存活敌人${slow}`, `减速目标扩大至最快的两名存活敌人（不与三星叠加）`],
  heal: ['全队治疗后，解除一名受减速影响的队友的减速（优先血量比例最低）', `额外为最多 ${config.guardExtraAllies} 名血量比例最低的队友提供${guard}`],
};

/** Only reads existing hero id and star, suitable for render and upgrade previews. */
export function signatureSkillStatus(hero: Pick<OwnedHero, 'id' | 'star'>) {
  const style = signatureStyle(hero.id);
  if (!style) return null;
  const star = starOf(hero);
  const currentTier = signatureTier(star);
  const tiers = ([3, 5] as const).map((level, i) => ({
    star: level, unlocked: star >= level, text: descriptions[style][i],
  }));
  return { star, style, currentTier, tiers, next: tiers.find((tier) => !tier.unlocked) ?? null };
}
