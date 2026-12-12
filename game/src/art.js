// Original SVG portraits, drawn in code: the keeper and the drowned things.
function grad(id, hue, light = 62, dark = 18) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="hsl(${hue} 70% ${light}%)"/>
    <stop offset="1" stop-color="hsl(${hue} 65% ${dark}%)"/></linearGradient>
    <radialGradient id="${id}-glow" cx="0.5" cy="0.42" r="0.55">
    <stop offset="0" stop-color="hsl(${hue} 90% 72% / 0.55)"/>
    <stop offset="1" stop-color="hsl(${hue} 90% 72% / 0)"/></radialGradient></defs>`;
}

function eyes(x1, x2, y, hue, r = 4.2) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="hsl(${hue} 100% 82%)"/>
          <circle cx="${x2}" cy="${y}" r="${r}" fill="hsl(${hue} 100% 82%)"/>`;
}

const SHAPES = {
  hound: (g, h) => `
    <ellipse cx="100" cy="150" rx="58" ry="34" fill="url(#${g})"/>
    <path d="M140 128 L186 104 L196 126 L158 150 Z" fill="url(#${g})"/>
    <path d="M52 138 Q18 120 26 84 Q44 116 66 124 Z" fill="hsl(${h} 60% 30%)"/>
    <path d="M70 176 L62 204 M96 182 L94 206 M128 180 L136 204" stroke="hsl(${h} 55% 24%)" stroke-width="11" stroke-linecap="round"/>
    ${[70, 92, 114, 134].map((x) => `<path d="M${x} 122 Q${x - 8} 88 ${x + 4} 66 Q${x + 12} 96 ${x + 10} 124 Z" fill="hsl(${h} 72% 38%)"/>`).join('')}
    ${eyes(172, 186, 118, 48, 3.6)}
    <path d="M184 134 l5 10 l6 -9" stroke="#e8f6ff" stroke-width="3" fill="none"/>`,
  brute: (g, h) => `
    <path d="M44 206 Q34 96 100 62 Q166 96 156 206 Z" fill="url(#${g})"/>
    ${[[66, 108, 15], [100, 84, 19], [134, 108, 15], [82, 140, 12], [120, 142, 12], [100, 168, 14]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="hsl(${h} 45% 74%)" stroke="hsl(${h} 50% 34%)" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="hsl(${h} 55% 30%)"/>`).join('')}
    <path d="M36 150 Q8 168 20 202 M164 150 Q192 168 180 202" stroke="hsl(${h} 55% 28%)" stroke-width="17" fill="none" stroke-linecap="round"/>
    ${eyes(86, 114, 122, 44, 5)}`,
  wisp: (g, h) => `
    <path d="M100 30 Q150 76 142 130 Q136 168 116 150 Q108 186 94 156 Q78 188 68 148 Q52 164 58 124 Q50 72 100 30 Z" fill="url(#${g})" opacity="0.92"/>
    <path d="M100 58 Q128 92 120 128 Q100 112 80 128 Q72 92 100 58Z" fill="hsl(${h} 85% 80% / 0.65)"/>
    ${eyes(84, 116, 104, h, 6)}
    <ellipse cx="100" cy="132" rx="9" ry="13" fill="hsl(${h} 70% 22%)"/>`,
  gull: (g, h) => `
    <path d="M100 96 Q30 40 12 92 Q58 104 84 128 Z" fill="hsl(${h} 40% 66%)"/>
    <path d="M104 96 Q172 34 190 88 Q146 102 118 128 Z" fill="hsl(${h} 40% 74%)"/>
    <ellipse cx="101" cy="138" rx="34" ry="46" fill="url(#${g})"/>
    <circle cx="101" cy="84" r="25" fill="hsl(${h} 35% 86%)"/>
    <path d="M101 92 L132 104 L100 112 Z" fill="hsl(38 92% 52%)"/>
    ${eyes(92, 112, 80, 0, 4)}
    <path d="M88 184 l-6 22 M114 184 l6 22" stroke="hsl(38 80% 44%)" stroke-width="5" stroke-linecap="round"/>`,
  cultist: (g, h) => `
    <path d="M100 34 Q146 62 142 118 L156 208 L44 208 L58 118 Q54 62 100 34Z" fill="url(#${g})"/>
    <path d="M100 52 Q128 74 122 112 Q100 128 78 112 Q72 74 100 52Z" fill="hsl(${h} 60% 14%)"/>
    ${eyes(88, 112, 92, 190, 4.6)}
    <path d="M58 150 Q24 138 20 104 M142 150 Q176 138 180 104" stroke="hsl(${h} 55% 30%)" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="20" cy="98" r="11" fill="hsl(190 95% 70%)"/><circle cx="180" cy="98" r="11" fill="hsl(190 95% 70%)"/>
    <path d="M84 208 Q100 150 116 208" stroke="hsl(190 80% 62%)" stroke-width="4" fill="none"/>`,
  eel: (g, h) => `
    <path d="M30 196 Q70 120 44 96 Q96 128 128 84 Q150 52 178 62 Q196 70 186 92 Q150 96 138 128 Q120 178 168 196 Q100 220 30 196Z" fill="url(#${g})"/>
    <path d="M52 176 Q92 132 76 108 M96 196 Q128 150 112 122" stroke="hsl(${h} 80% 66%)" stroke-width="5" fill="none" opacity="0.8"/>
    ${eyes(168, 182, 74, 52, 3.8)}
    <path d="M172 90 l4 9 l5 -8 l5 8" stroke="#fff" stroke-width="3" fill="none"/>`,
  bell: (g, h) => `
    <path d="M100 26 L100 52" stroke="hsl(${h} 60% 34%)" stroke-width="10"/>
    <path d="M62 58 Q100 34 138 58 L152 158 Q100 176 48 158 Z" fill="url(#${g})"/>
    <rect x="40" y="154" width="120" height="16" rx="8" fill="hsl(${h} 65% 40%)"/>
    <circle cx="100" cy="192" r="15" fill="hsl(${h} 70% 30%)"/>
    <path d="M62 104 Q100 88 138 104" stroke="hsl(${h} 85% 76%)" stroke-width="5" fill="none"/>
    ${eyes(84, 116, 122, 200, 5)}
    <path d="M48 130 Q20 150 28 186 M152 130 Q180 150 172 186" stroke="hsl(${h} 50% 30%)" stroke-width="12" fill="none" stroke-linecap="round"/>`,
  sailor: (g, h) => `
    <path d="M64 208 L74 118 L126 118 L136 208 Z" fill="url(#${g})"/>
    <path d="M74 118 L100 148 L126 118 L118 208 L82 208Z" fill="hsl(${h} 45% 82%)"/>
    <circle cx="100" cy="82" r="34" fill="hsl(${h} 55% 78%)"/>
    <path d="M60 66 Q100 34 140 66 L146 52 Q100 20 54 52Z" fill="hsl(${h} 60% 30%)"/>
    <path d="M100 48 L100 116 M72 70 L128 104" stroke="hsl(${h} 90% 92%)" stroke-width="3" opacity="0.85"/>
    ${eyes(86, 114, 84, 190, 4.4)}
    <path d="M64 132 Q30 156 38 196 M136 132 Q170 156 162 196" stroke="hsl(${h} 55% 34%)" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  master: (g, h) => `
    <path d="M58 208 L68 116 L132 116 L142 208Z" fill="url(#${g})"/>
    <rect x="82" y="132" width="36" height="48" rx="4" fill="hsl(44 70% 82%)"/>
    <path d="M88 146 h24 M88 158 h24 M88 170 h16" stroke="hsl(${h} 60% 30%)" stroke-width="4"/>
    <circle cx="100" cy="80" r="36" fill="hsl(32 55% 72%)"/>
    <path d="M58 62 Q100 26 142 62 L148 44 Q100 10 52 44Z" fill="hsl(${h} 65% 26%)"/>
    <path d="M70 104 Q100 132 130 104 L124 138 Q100 152 76 138Z" fill="hsl(210 25% 88%)"/>
    ${eyes(86, 114, 78, 8, 4.6)}
    <path d="M62 130 Q24 118 18 78 M138 130 Q176 118 182 78" stroke="hsl(${h} 55% 30%)" stroke-width="14" fill="none" stroke-linecap="round"/>
    <circle cx="18" cy="70" r="12" fill="hsl(46 95% 62%)"/><circle cx="182" cy="70" r="12" fill="hsl(46 95% 62%)"/>`,
  leviathan: (g, h) => `
    <path d="M14 168 Q60 74 128 62 Q188 56 192 108 Q150 118 138 150 Q170 146 186 178 Q110 214 14 168Z" fill="url(#${g})"/>
    ${[[58, 118], [92, 96], [126, 84], [156, 92]].map(([x, y]) => `<path d="M${x} ${y} L${x + 12} ${y - 44} L${x + 26} ${y + 2}Z" fill="hsl(${h} 85% 78% / 0.9)"/>`).join('')}
    <path d="M30 168 Q92 196 172 168" stroke="hsl(${h} 90% 84%)" stroke-width="5" fill="none"/>
    ${eyes(158, 176, 104, 320, 5)}
    <path d="M150 132 l6 14 l7 -12 l7 12 l6 -14" stroke="#eaf7ff" stroke-width="4" fill="none"/>`,
  lighthouse: (g, h) => `
    <path d="M70 208 L84 66 L116 66 L130 208Z" fill="url(#${g})"/>
    <path d="M78 128 L122 118 L126 152 L74 160Z" fill="hsl(${h} 70% 30%)"/>
    <path d="M82 84 L118 78 L120 104 L80 108Z" fill="hsl(${h} 70% 30%)"/>
    <rect x="76" y="38" width="48" height="34" rx="6" fill="hsl(48 100% 72%)"/>
    <path d="M70 38 L100 12 L130 38Z" fill="hsl(${h} 60% 22%)"/>
    <path d="M76 52 L6 24 L14 66 L76 64Z" fill="hsl(48 100% 76% / 0.35)"/>
    <path d="M124 52 L194 24 L186 66 L124 64Z" fill="hsl(48 100% 76% / 0.35)"/>
    ${eyes(91, 109, 55, 350, 4.6)}
    <path d="M72 168 Q34 178 26 208 M128 168 Q166 178 174 208" stroke="hsl(${h} 55% 26%)" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M92 208 L94 176 Q100 168 106 176 L108 208Z" fill="hsl(${h} 65% 16%)"/>`,
};

export function enemyArt(art, hue) {
  const id = `eg-${art}-${hue}`;
  const shape = SHAPES[art] || SHAPES.wisp;
  return `<svg viewBox="0 0 200 220" role="img" aria-label="${art}">
    ${grad(id, hue)}
    <circle cx="100" cy="112" r="92" fill="url(#${id}-glow)"/>
    ${shape(id, hue)}
  </svg>`;
}

export function heroArt() {
  return `<svg viewBox="0 0 200 220" role="img" aria-label="The Lantern Keeper">
    ${grad('hero', 210, 58, 20)}
    <circle cx="100" cy="112" r="92" fill="url(#hero-glow)"/>
    <path d="M62 208 L72 118 L128 118 L138 208Z" fill="url(#hero)"/>
    <path d="M72 118 L100 150 L128 118 L122 208 L78 208Z" fill="hsl(38 72% 46%)"/>
    <circle cx="100" cy="82" r="33" fill="hsl(30 58% 74%)"/>
    <path d="M58 68 Q100 30 142 68 L150 50 Q100 12 50 50Z" fill="hsl(38 78% 42%)"/>
    <path d="M76 104 Q100 126 124 104 L118 134 Q100 146 82 134Z" fill="hsl(24 42% 30%)"/>
    ${eyes(88, 112, 80, 200, 4)}
    <path d="M64 132 Q34 150 40 188" stroke="hsl(210 55% 30%)" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M136 132 Q168 122 172 96" stroke="hsl(210 55% 30%)" stroke-width="13" fill="none" stroke-linecap="round"/>
    <rect x="156" y="62" width="32" height="40" rx="6" fill="hsl(40 70% 30%)"/>
    <rect x="162" y="70" width="20" height="24" rx="4" fill="hsl(48 100% 74%)"/>
    <circle cx="172" cy="82" r="26" fill="hsl(48 100% 72% / 0.35)"/>
  </svg>`;
}

export function cardArtGlyph(def) {
  return `<span class="card-glyph" style="--hue:${def.hue}">${def.glyph}</span>`;
}
