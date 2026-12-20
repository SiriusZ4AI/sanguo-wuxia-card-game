/**
 * 货币/材料图标组件：统一国风 SVG（金属渐变 + 深描边 + 高光），
 * 替换旧版 emoji/几何符号占位。全游戏顶栏、商城、奖励、任务共用。
 * 规范见 docs/PLAN.md「货币体系 · 图标规范」：24 网格、2px 描边、安全边距 2。
 */
export type CurrencyKind =
  | 'ingot'          // 元宝
  | 'coin'           // 铜钱
  | 'silver'         // 银两（历练局内）
  | 'stamina'        // 体力
  | 'ticket'         // 招募券
  | 'shard'          // 武将碎片
  | 'shardChoice'    // 自选碎片
  | 'artifactShard'  // 神兵碎片
  | 'artifactMaterial' // 神兵材料（玄铁）
  | 'eventToken'     // 活动令（灯会令）
  | 'skillBook';     // 技能书

const DEFS: Record<CurrencyKind, { grad: [string, string, string]; body: string }> = {
  ingot: {
    grad: ['#fff3b0', '#f5c542', '#b97e10'],
    body: `<path d="M4 15c0-3.6 3.6-5.5 8-5.5S20 11.4 20 15c0 3.4-3.6 5-8 5S4 18.4 4 15Z" fill="url(#g-ingot)" stroke="#7a5205" stroke-width="1.4"/>
      <ellipse cx="12" cy="10.6" rx="4.6" ry="2.5" fill="url(#g-ingot)" stroke="#7a5205" stroke-width="1.4"/>
      <ellipse cx="10.4" cy="9.9" rx="1.7" ry=".8" fill="#fffbe8" opacity=".85"/>`,
  },
  coin: {
    grad: ['#ffd9a0', '#d98e3b', '#8f5514'],
    body: `<circle cx="12" cy="12" r="8.6" fill="url(#g-coin)" stroke="#6e3f0a" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="6.9" fill="none" stroke="#8f5514" stroke-width=".9" opacity=".7"/>
      <rect x="9.4" y="9.4" width="5.2" height="5.2" rx=".8" fill="#3a2a12" stroke="#6e3f0a" stroke-width="1.2"/>
      <path d="M6.2 7.4a7 7 0 0 1 3-2.2" stroke="#fff3d6" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`,
  },
  silver: {
    grad: ['#ffffff', '#cfd8e3', '#7d8aa0'],
    body: `<path d="M4 15c0-3.6 3.6-5.5 8-5.5S20 11.4 20 15c0 3.4-3.6 5-8 5S4 18.4 4 15Z" fill="url(#g-silver)" stroke="#54627a" stroke-width="1.4"/>
      <ellipse cx="12" cy="10.6" rx="4.6" ry="2.5" fill="url(#g-silver)" stroke="#54627a" stroke-width="1.4"/>
      <ellipse cx="10.4" cy="9.9" rx="1.7" ry=".8" fill="#ffffff" opacity=".9"/>`,
  },
  stamina: {
    grad: ['#d8ffd0', '#6fce62', '#2e7d32'],
    body: `<path d="M13.4 2.6 5.2 13.4h4.6L8.6 21.4l8.2-10.8h-4.6l1.2-8Z" fill="url(#g-stamina)" stroke="#1e5c26" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M12.2 5.4 8.6 11" stroke="#f2ffe9" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>`,
  },
  ticket: {
    grad: ['#ffe9c9', '#f0b26b', '#a96a24'],
    body: `<rect x="3" y="6.4" width="18" height="11.2" rx="2" fill="url(#g-ticket)" stroke="#7c4a12" stroke-width="1.4"/>
      <path d="M8 6.4v11.2" stroke="#7c4a12" stroke-width="1.1" stroke-dasharray="2 2"/>
      <path d="M15.4 8.8l.9 1.9 2.1.3-1.5 1.5.35 2.1-1.85-1-1.85 1 .35-2.1-1.5-1.5 2.1-.3Z" fill="#fff7e0" stroke="#a96a24" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M4.6 8.2h2" stroke="#fff7e0" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  shard: {
    grad: ['#c9f2e4', '#4fc3a1', '#1c7a5e'],
    body: `<path d="M12 2.8 19 8l-2.4 12.2L12 21.4l-4.6-1.2L5 8Z" fill="url(#g-shard)" stroke="#0f5c45" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M12 2.8v18.6M5 8h14M12 8l4.6 12.2M12 8 7.4 20.2" stroke="#eafff5" stroke-width=".9" opacity=".55" fill="none"/>
      <path d="M8.4 6.2 12 4.4" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>`,
  },
  shardChoice: {
    grad: ['#ffe3f4', '#e58ad0', '#8e3a9e'],
    body: `<path d="M12 2.8 19 8l-2.4 12.2L12 21.4l-4.6-1.2L5 8Z" fill="url(#g-shardChoice)" stroke="#6d2a7d" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M12 2.8v18.6M5 8h14" stroke="#fff0fb" stroke-width=".9" opacity=".6" fill="none"/>
      <path d="M12 9.2l.85 1.75 1.95.28-1.4 1.38.33 1.94L12 13.63l-1.73.92.33-1.94-1.4-1.38 1.95-.28Z" fill="#fff7ff" stroke="#8e3a9e" stroke-width=".7" stroke-linejoin="round"/>`,
  },
  artifactShard: {
    grad: ['#d6ecff', '#6aa8e8', '#2c5f9e'],
    body: `<path d="M17.8 3.2 8.6 12.4l-2.2 6 6-2.2 9.2-9.2-1.2-2.6-2.6-1.2Z" fill="url(#g-artifactShard)" stroke="#1d4470" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M8.6 12.4l3 3M6.4 18.4l-2.6 2.6" stroke="#1d4470" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M15.6 6.4 10 12" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>`,
  },
  artifactMaterial: {
    grad: ['#e8e2d4', '#9a8f7a', '#57503f'],
    body: `<path d="M5 19.4 7.4 9.8 12 4.6l5.4 3 1.6 8.6-4.4 3.2H8.4Z" fill="url(#g-artifactMaterial)" stroke="#3d382b" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M7.4 9.8 12 12.4l5.4-4.8M12 12.4v7" stroke="#f5efe0" stroke-width=".9" opacity=".55" fill="none"/>
      <circle cx="10" cy="9" r="1.15" fill="#ffd76a" stroke="#8a6414" stroke-width=".7"/>
      <circle cx="15" cy="14.6" r=".9" fill="#ffd76a" stroke="#8a6414" stroke-width=".7"/>`,
  },
  eventToken: {
    grad: ['#ffd9c2', '#f07f4a', '#a63d12'],
    body: `<path d="M12 2.6v2.2M8.6 4.8h6.8" stroke="#7c2d0c" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="12" cy="12.6" rx="6.8" ry="6" fill="url(#g-eventToken)" stroke="#7c2d0c" stroke-width="1.4"/>
      <path d="M12 6.6c-2.2 1.8-2.2 10.2 0 12M12 6.6c2.2 1.8 2.2 10.2 0 12M5.4 10.4h13.2M5.4 14.8h13.2" stroke="#ffe9d6" stroke-width=".9" opacity=".65" fill="none"/>
      <path d="M10.4 18.6h3.2M12 18.6v2.8" stroke="#7c2d0c" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="12" cy="12.6" r="1.7" fill="#fff3b0" opacity=".95"/>`,
  },
  skillBook: {
    grad: ['#c9f2e4', '#3fae8a', '#14532d'],
    body: `<path d="M6 3.4h11.4A2.6 2.6 0 0 1 20 6v14.6H8.6A2.6 2.6 0 0 1 6 18V3.4Z" fill="url(#g-skillBook)" stroke="#0f3d2e" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M6 18a2.6 2.6 0 0 1 2.6-2.6H20" fill="none" stroke="#0f3d2e" stroke-width="1.2"/>
      <path d="M9.4 7.2h7M9.4 10.4h7" stroke="#eafff5" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>
      <path d="M12.9 12.6l.62 1.28 1.4.2-1.02.99.24 1.4-1.24-.66-1.24.66.24-1.4-1.02-.99 1.4-.2Z" fill="#ffd76a" stroke="#8a6414" stroke-width=".6" stroke-linejoin="round"/>`,
  },
};

export const CURRENCY_LABEL: Record<CurrencyKind, string> = {
  ingot: '元宝', coin: '铜钱', silver: '银两', stamina: '体力', ticket: '招募券',
  shard: '武将碎片', shardChoice: '自选碎片', artifactShard: '神兵碎片',
  artifactMaterial: '神兵材料', eventToken: '活动令', skillBook: '技能书',
};

/** 货币图标（内联 SVG）。size 为 px，默认与文字同高。 */
export function curIcon(kind: CurrencyKind, size = 16): string {
  const d = DEFS[kind];
  const [a, b, c] = d.grad;
  return `<svg class="cur-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-label="${CURRENCY_LABEL[kind]}" role="img"><defs><linearGradient id="g-${kind}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>${d.body}</svg>`;
}

/** 图标 + 数量，如「[元宝图标] 1,234」。 */
export function curAmount(kind: CurrencyKind, amount: string, size = 16): string {
  return `<span class="cur-amount">${curIcon(kind, size)}<span>${amount}</span></span>`;
}

/** 神兵图标：剑形随品格变色发光（凡品灰褐/灵品青/仙品紫/神品金），未锻造灰显。 */
export function artifactIcon(grade: number, owned: boolean, size = 34): string {
  const colors = ['#b8a888', '#7fd4c1', '#c39bff', '#ffd76a'];
  const col = owned ? colors[Math.min(grade, 3)] : '#5a5348';
  const glow = owned && grade >= 2 ? `filter:drop-shadow(0 0 ${grade === 3 ? 7 : 4}px ${col})` : '';
  return `<svg class="artifact-icon" width="${size}" height="${size}" viewBox="0 0 24 24" style="${glow}" aria-hidden="true">
    <path d="M18.6 2.8 9.4 12l-2 5.4 5.4-2 9.2-9.2-1.4-2-2-1.4Z" fill="${col}" fill-opacity="${owned ? .92 : .4}" stroke="#2a2118" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M9.4 12l2.6 2.6M7.4 17.4l-3 3" stroke="${col}" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M16.2 6.2 11 11.4" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="${owned ? .85 : .3}"/>
    ${owned && grade >= 1 ? `<circle cx="19.4" cy="4.6" r="1.15" fill="${col}"/><circle cx="4.6" cy="19.4" r=".9" fill="${col}" opacity=".8"/>` : ''}
  </svg>`;
}
