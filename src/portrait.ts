import type { HeroDef } from './core/types';

/**
 * 代码生成的 SVG 立绘：阵营底色与纹样 + 按职业/人物特征区分的头饰、须发、武器。
 * 不用外部图片；public/assets/portraits/<id>.png 存在时 UI 仍优先显示真图。
 */

const FACTION: Record<string, { bg1: string; bg2: string; accent: string; armor: string }> = {
  '魏': { bg1: '#2a4a73', bg2: '#101f33', accent: '#7fb2e5', armor: '#33506e' },
  '蜀': { bg1: '#2e6b4a', bg2: '#10241a', accent: '#8fd6a8', armor: '#2c5a40' },
  '吴': { bg1: '#8a3226', bg2: '#33100c', accent: '#f0a08a', armor: '#6e2b20' },
  '群': { bg1: '#5b4380', bg2: '#211631', accent: '#c4a6e8', armor: '#4a3566' },
};

const FEMALE = new Set(['diaochan', 'xiaoqiao', 'sunshangxiang', 'suwanzhao', 'tangxiaoman', 'shentinglan']);
const BEARD = new Set(['guanyu', 'zhangfei', 'huangzhong', 'caocao', 'yuanshao', 'huatuo', 'xiahoudun']);
const LONG_BEARD = new Set(['guanyu', 'huangzhong', 'huatuo']);
const HAT = new Set(['zhugeliang', 'simayi', 'luxun', 'zhouyu', 'huatuo']); // 谋士巾/纶巾
const HELMET = new Set(['zhaoyun', 'zhangliao', 'sunce', 'lvbu', 'ganning', 'taishici', 'caoren', 'xuchu', 'weiyan']);

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function weapon(def: HeroDef, accent: string): string {
  const steel = '#cfd6dd';
  switch (def.role) {
    case '射手':
      return `<path d="M158 40 Q196 120 158 200" fill="none" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>
        <line x1="158" y1="40" x2="158" y2="200" stroke="#e8dcc0" stroke-width="2"/>
        <line x1="118" y1="120" x2="168" y2="120" stroke="${steel}" stroke-width="4"/><path d="M168 112 L184 120 L168 128 Z" fill="${steel}"/>`;
    case '谋士':
      return `<g transform="rotate(18 160 150)"><path d="M160 150 L126 84 A44 44 0 0 1 194 84 Z" fill="#e8dcc0" opacity="0.92"/>
        <path d="M160 150 L140 88 M160 150 L160 82 M160 150 L180 88" stroke="${accent}" stroke-width="2.5"/></g>`;
    case '医师':
      return `<rect x="166" y="52" width="7" height="150" rx="3" fill="#7a4a21"/>
        <circle cx="169" cy="44" r="13" fill="none" stroke="${accent}" stroke-width="5"/>
        <circle cx="169" cy="44" r="4" fill="${accent}"/>`;
    case '剑客':
      return `<g transform="rotate(24 165 130)"><rect x="161" y="30" width="8" height="118" rx="4" fill="${steel}"/>
        <path d="M161 30 L165 14 L169 30 Z" fill="${steel}"/><rect x="148" y="148" width="34" height="8" rx="4" fill="#8a5a2b"/>
        <rect x="161" y="156" width="8" height="30" rx="4" fill="#3a2a1a"/></g>`;
    default: // 猛将/坦克：长枪
      return `<rect x="168" y="34" width="7" height="176" rx="3" fill="#7a4a21"/>
        <path d="M171 6 L182 40 L171 34 L160 40 Z" fill="${steel}"/>
        <path d="M171 40 q16 10 6 26 q-4-14-6-26" fill="#b03a2e"/>`;
  }
}

function headgear(def: HeroDef, accent: string, hair: string): string {
  if (FEMALE.has(def.id)) {
    return `<circle cx="100" cy="34" r="15" fill="${hair}"/>
      <line x1="82" y1="26" x2="122" y2="40" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="124" cy="41" r="5" fill="${accent}"/>
      <path d="M60 150 Q54 44 100 40 Q146 44 140 150 L126 150 Q132 58 100 54 Q68 58 74 150 Z" fill="${hair}"/>`;
  }
  if (HELMET.has(def.id)) {
    const plume = def.id === 'lvbu'
      ? `<path d="M84 44 Q60 6 34 16 Q62 30 76 52 Z M116 44 Q140 6 166 16 Q138 30 124 52 Z" fill="#b03a2e"/>`
      : `<path d="M100 40 Q96 12 118 4 Q112 26 108 42 Z" fill="#b03a2e"/>`;
    return `${plume}<path d="M61 78 A40 40 0 0 1 139 78 L139 82 L61 82 Z" fill="#9aa7b4"/>
      <rect x="59" y="78" width="82" height="8" rx="4" fill="${accent}"/>
      <circle cx="100" cy="60" r="7" fill="${accent}"/>`;
  }
  if (HAT.has(def.id)) {
    return `<path d="M60 80 Q64 36 100 34 Q136 36 140 80 L124 80 Q122 52 100 50 Q78 52 76 80 Z" fill="#2e2a26"/>
      <path d="M76 58 Q100 46 124 58" fill="none" stroke="${accent}" stroke-width="4"/>
      <rect x="90" y="26" width="20" height="15" rx="4" fill="${accent}"/>`;
  }
  // 束发
  return `<circle cx="100" cy="40" r="11" fill="${hair}"/>
    <path d="M62 90 Q60 42 100 40 Q140 42 138 90 L128 90 Q128 56 100 54 Q72 56 72 90 Z" fill="${hair}"/>
    <rect x="88" y="34" width="24" height="8" rx="4" fill="${accent}"/>`;
}

export function portraitSVG(def: HeroDef): string {
  const f = FACTION[def.faction];
  const h = hash(def.id);
  const skin = ['#f0c8a0', '#e8b88a', '#d9a06b', '#f4d2ae'][h % 4];
  const hair = ['#1c1410', '#2a1c12', '#3a3a3a', '#14100c'][h % 4];
  const trim = def.rarity === 'SSR' ? '#c9a227' : def.rarity === 'SR' ? '#9b59d0' : '#8d99ae';
  const beard = BEARD.has(def.id)
    ? `<path d="M68 100 Q70 ${LONG_BEARD.has(def.id) ? 208 : 168} 100 ${LONG_BEARD.has(def.id) ? 214 : 172} Q130 ${LONG_BEARD.has(def.id) ? 208 : 168} 132 100 Q124 128 100 130 Q76 128 68 100 Z" fill="${def.id === 'huangzhong' || def.id === 'huatuo' ? '#cfcfcf' : hair}"/>`
    : '';
  const uid = def.id;
  return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${def.name}">
  <defs>
    <linearGradient id="bg-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${f.bg1}"/><stop offset="1" stop-color="${f.bg2}"/>
    </linearGradient>
    <radialGradient id="glow-${uid}" cx="0.5" cy="0.34" r="0.55">
      <stop offset="0" stop-color="${f.accent}" stop-opacity="0.5"/><stop offset="1" stop-color="${f.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="200" height="240" fill="url(#bg-${uid})"/>
  <rect width="200" height="240" fill="url(#glow-${uid})"/>
  <circle cx="${34 + (h % 5) * 8}" cy="42" r="17" fill="#f4ead2" opacity="0.85"/>
  <path d="M0 196 L48 140 L86 182 L124 132 L164 178 L200 146 L200 240 L0 240 Z" fill="#000" opacity="0.28"/>
  <path d="M0 216 L60 168 L112 208 L156 172 L200 204 L200 240 L0 240 Z" fill="#000" opacity="0.35"/>
  ${weapon(def, f.accent)}
  <path d="M28 240 Q34 178 72 162 L128 162 Q166 178 172 240 Z" fill="${f.armor}"/>
  <path d="M72 162 L100 196 L128 162 L116 156 L100 178 L84 156 Z" fill="${trim}"/>
  <path d="M40 240 Q52 196 78 182 M160 240 Q148 196 122 182" fill="none" stroke="${trim}" stroke-width="4" opacity="0.8"/>
  <rect x="88" y="128" width="24" height="34" rx="9" fill="${skin}"/>
  <ellipse cx="100" cy="94" rx="35" ry="42" fill="${skin}"/>
  ${beard}
  <ellipse cx="86" cy="92" rx="4.5" ry="6" fill="#241a12"/>
  <ellipse cx="114" cy="92" rx="4.5" ry="6" fill="#241a12"/>
  <path d="M78 80 Q86 76 94 80 M106 80 Q114 76 122 80" fill="none" stroke="${hair}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M100 96 L97 108 Q100 111 104 108" fill="none" stroke="#c08a5a" stroke-width="2.5" stroke-linecap="round"/>
  ${BEARD.has(def.id) ? '' : `<path d="M90 120 Q100 126 110 120" fill="none" stroke="#a85a4a" stroke-width="3.5" stroke-linecap="round"/>`}
  ${FEMALE.has(def.id) ? '<circle cx="76" cy="108" r="6" fill="#e88a7a" opacity="0.55"/><circle cx="124" cy="108" r="6" fill="#e88a7a" opacity="0.55"/>' : ''}
  ${headgear(def, f.accent, hair)}
  <circle cx="172" cy="214" r="19" fill="#171310" opacity="0.82"/>
  <circle cx="172" cy="214" r="19" fill="none" stroke="${trim}" stroke-width="2.5"/>
  <text x="172" y="223" font-size="21" text-anchor="middle" fill="#e8dcc0" font-family="serif" font-weight="bold">${def.name[0]}</text>
</svg>`;
}
