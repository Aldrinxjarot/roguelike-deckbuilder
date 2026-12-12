// The card pool of Glass Harbor. Effects are plain data; combat.js interprets them.
// fx keys: dmg, hits, block, draw, energy, heal, might, soak, dim, burn, frail,
// selfBurn, gold, exhaust (card leaves the fight), retain (kept at end of turn).
export const CARD_POOL = [
  // ---- starter deck ----
  { id: 'lantern-jab', name: 'Lantern Jab', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', hue: 38, glyph: '✦',
    fx: { dmg: 6 }, up: { dmg: 9 }, text: 'Deal {dmg} damage.' },
  { id: 'salt-ward', name: 'Salt Ward', cost: 1, type: 'skill', rarity: 'starter', target: 'self', hue: 199, glyph: '◇',
    fx: { block: 5 }, up: { block: 8 }, text: 'Gain {block} Block.' },
  { id: 'tidecall', name: 'Tidecall', cost: 1, type: 'skill', rarity: 'starter', target: 'self', hue: 174, glyph: '≈',
    fx: { draw: 2 }, up: { draw: 3 }, text: 'Draw {draw} cards.' },

  // ---- common attacks ----
  { id: 'harpoon-throw', name: 'Harpoon Throw', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', hue: 16, glyph: '➶',
    fx: { dmg: 8, soak: 1 }, up: { dmg: 11, soak: 2 }, text: 'Deal {dmg} damage. Apply {soak} Soaked.' },
  { id: 'double-knot', name: 'Double Knot', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', hue: 24, glyph: '✕',
    fx: { dmg: 4, hits: 2 }, up: { dmg: 5, hits: 2 }, text: 'Deal {dmg} damage twice.' },
  { id: 'breaker-wave', name: 'Breaker Wave', cost: 2, type: 'attack', rarity: 'common', target: 'all', hue: 205, glyph: '≋',
    fx: { dmg: 7 }, up: { dmg: 10 }, text: 'Deal {dmg} damage to ALL enemies.' },
  { id: 'gull-dive', name: 'Gull Dive', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', hue: 48, glyph: '⌒',
    fx: { dmg: 4 }, up: { dmg: 6 }, text: 'Deal {dmg} damage.' },
  { id: 'ember-toss', name: 'Ember Toss', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', hue: 8, glyph: '♨',
    fx: { dmg: 5, burn: 3 }, up: { dmg: 7, burn: 4 }, text: 'Deal {dmg} damage. Apply {burn} Burn.' },
  { id: 'anchor-drop', name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', hue: 222, glyph: '⚓',
    fx: { dmg: 13 }, up: { dmg: 17 }, text: 'Deal {dmg} damage.' },
  { id: 'riptide', name: 'Riptide', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', hue: 186, glyph: '↯',
    fx: { dmg: 6, draw: 1 }, up: { dmg: 8, draw: 1 }, text: 'Deal {dmg} damage. Draw {draw} card.' },

  // ---- common skills ----
  { id: 'oilskin-coat', name: 'Oilskin Coat', cost: 1, type: 'skill', rarity: 'common', target: 'self', hue: 150, glyph: '▣',
    fx: { block: 7 }, up: { block: 10 }, text: 'Gain {block} Block.' },
  { id: 'lamp-trim', name: 'Lamp Trim', cost: 0, type: 'skill', rarity: 'common', target: 'self', hue: 44, glyph: '☼',
    fx: { energy: 1, exhaust: 1 }, up: { energy: 1, draw: 1, exhaust: 1 }, text: 'Gain {energy} Energy. Exhaust.' },
  { id: 'fog-veil', name: 'Fog Veil', cost: 1, type: 'skill', rarity: 'common', target: 'all', hue: 260, glyph: '☁',
    fx: { dim: 2 }, up: { dim: 3 }, text: 'Apply {dim} Dimmed to ALL enemies.' },
  { id: 'ballast', name: 'Ballast', cost: 1, type: 'skill', rarity: 'common', target: 'self', hue: 210, glyph: '⬢',
    fx: { block: 4, draw: 1 }, up: { block: 6, draw: 1 }, text: 'Gain {block} Block. Draw {draw} card.' },
  { id: 'brine-splash', name: 'Brine Splash', cost: 0, type: 'skill', rarity: 'common', target: 'enemy', hue: 168, glyph: '∴',
    fx: { soak: 2, exhaust: 1 }, up: { soak: 3 }, text: 'Apply {soak} Soaked. Exhaust.' },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', hue: 130, glyph: '✿',
    fx: { heal: 4, exhaust: 1 }, up: { heal: 7, exhaust: 1 }, text: 'Heal {heal} HP. Exhaust.' },

  // ---- uncommon ----
  { id: 'glass-shard', name: 'Glass Shard', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', hue: 190, glyph: '◆',
    fx: { dmg: 5, hits: 2, soak: 1 }, up: { dmg: 6, hits: 2, soak: 2 }, text: 'Deal {dmg} damage twice. Apply {soak} Soaked.' },
  { id: 'storm-lantern', name: 'Storm Lantern', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', hue: 52, glyph: '✺',
    fx: { dmg: 6, burn: 2 }, up: { dmg: 8, burn: 3 }, text: 'Deal {dmg} damage and apply {burn} Burn to ALL enemies.' },
  { id: 'keel-haul', name: 'Keelhaul', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', hue: 350, glyph: '†',
    fx: { dmg: 10, dim: 2 }, up: { dmg: 13, dim: 3 }, text: 'Deal {dmg} damage. Apply {dim} Dimmed.' },
  { id: 'tide-ledger', name: 'Tide Ledger', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', hue: 96, glyph: '☰',
    fx: { draw: 3, exhaust: 1 }, up: { draw: 3 }, text: 'Draw {draw} cards. Exhaust.' },
  { id: 'iron-bulkhead', name: 'Iron Bulkhead', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', hue: 228, glyph: '▦',
    fx: { block: 14 }, up: { block: 18 }, text: 'Gain {block} Block.' },
  { id: 'kindled-wick', name: 'Kindled Wick', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', hue: 28, glyph: '♜',
    fx: { might: 2 }, up: { might: 3 }, text: 'Gain {might} Might. (Attacks deal +{might} per hit.)' },
  { id: 'undertow', name: 'Undertow', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', hue: 196, glyph: '↺',
    fx: { soak: 2, block: 4 }, up: { soak: 3, block: 6 }, text: 'Apply {soak} Soaked to ALL enemies. Gain {block} Block.' },
  { id: 'salvage', name: 'Salvage Rights', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', hue: 42, glyph: '◎',
    fx: { gold: 18, exhaust: 1 }, up: { gold: 30, exhaust: 1 }, text: 'Gain {gold} gold. Exhaust.' },
  { id: 'net-and-hook', name: 'Net and Hook', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', hue: 160, glyph: '⌘',
    fx: { dmg: 7, frail: 2 }, up: { dmg: 9, frail: 3 }, text: 'Deal {dmg} damage. Apply {frail} Frail.' },
  { id: 'watch-bell', name: 'Watch Bell', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', hue: 58, glyph: '♪',
    fx: { energy: 1, draw: 1 }, up: { energy: 1, draw: 2 }, text: 'Gain {energy} Energy. Draw {draw} card.' },
  { id: 'ember-heart', name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', hue: 4, glyph: '♥',
    fx: { burnAura: 2 }, up: { burnAura: 3 }, text: 'At the start of each enemy turn, apply {burnAura} Burn to ALL enemies.' },
  { id: 'patient-reef', name: 'Patient Reef', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', hue: 176, glyph: '⬣',
    fx: { block: 9, retain: 1 }, up: { block: 12, retain: 1 }, text: 'Gain {block} Block. Retain.' },

  // ---- rare ----
  { id: 'lighthouse-beam', name: 'Lighthouse Beam', cost: 3, type: 'attack', rarity: 'rare', target: 'all', hue: 54, glyph: '☀',
    fx: { dmg: 16, dim: 1 }, up: { dmg: 21, dim: 2 }, text: 'Deal {dmg} damage and apply {dim} Dimmed to ALL enemies.' },
  { id: 'drowned-crown', name: 'Drowned Crown', cost: 2, type: 'power', rarity: 'rare', target: 'self', hue: 272, glyph: '♛',
    fx: { might: 3, drawPerTurn: 1 }, up: { might: 4, drawPerTurn: 1 }, text: 'Gain {might} Might. Draw 1 extra card each turn.' },
  { id: 'glass-maelstrom', name: 'Glass Maelstrom', cost: 2, type: 'attack', rarity: 'rare', target: 'all', hue: 284, glyph: '✜',
    fx: { dmg: 5, hits: 3 }, up: { dmg: 6, hits: 3 }, text: 'Deal {dmg} damage 3 times to ALL enemies.' },
  { id: 'harbor-pact', name: 'Harbor Pact', cost: 0, type: 'skill', rarity: 'rare', target: 'self', hue: 318, glyph: '☽',
    fx: { energy: 2, selfBurn: 2, exhaust: 1 }, up: { energy: 2, draw: 1, selfBurn: 2, exhaust: 1 }, text: 'Gain {energy} Energy. Take {selfBurn} Burn. Exhaust.' },
  { id: 'unsinkable', name: 'Unsinkable', cost: 2, type: 'power', rarity: 'rare', target: 'self', hue: 214, glyph: '⚑',
    fx: { blockPerTurn: 6 }, up: { blockPerTurn: 9 }, text: 'Gain {blockPerTurn} Block at the start of each turn.' },
  { id: 'final-bell', name: 'The Final Bell', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', hue: 36, glyph: '♞',
    fx: { dmg: 28, exhaust: 1 }, up: { dmg: 36, exhaust: 1 }, text: 'Deal {dmg} damage. Exhaust.' },
  { id: 'chart-the-deep', name: 'Chart the Deep', cost: 1, type: 'skill', rarity: 'rare', target: 'self', hue: 240, glyph: '✧',
    fx: { draw: 4, energy: 1, exhaust: 1 }, up: { draw: 4, energy: 1 }, text: 'Draw {draw} cards. Gain {energy} Energy. Exhaust.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

export function starterDeck() {
  return [
    ...Array(5).fill('lantern-jab'),
    ...Array(4).fill('salt-ward'),
    'tidecall',
  ].map((id) => ({ id, upgraded: false }));
}

export function cardFx(card) {
  const def = CARD_BY_ID[card.id];
  return card.upgraded && def.up ? { ...def.fx, ...def.up } : { ...def.fx };
}

export function cardText(card) {
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  let text = def.text.replace(/\{(\w+)\}/g, (_, k) => String(fx[k] ?? ''));
  if (card.upgraded && def.fx.exhaust && !fx.exhaust) text = text.replace(/\.? Exhaust\./, '.');
  return text;
}

export function cardName(card) {
  const def = CARD_BY_ID[card.id];
  return def.name + (card.upgraded ? '+' : '');
}

export function rollCardRewards(rng, count, luck = 0) {
  const pool = CARD_POOL.filter((c) => c.rarity !== 'starter');
  const weights = { common: 62, uncommon: 30, rare: 8 + luck };
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const total = pool.reduce((s, c) => s + weights[c.rarity], 0);
    let roll = rng.next() * total;
    let pick = pool[0];
    for (const c of pool) { roll -= weights[c.rarity]; if (roll <= 0) { pick = c; break; } }
    if (!chosen.some((c) => c.id === pick.id)) chosen.push(pick);
  }
  return chosen.map((c) => ({ id: c.id, upgraded: false }));
}

export function cardPrice(card) {
  const def = CARD_BY_ID[card.id];
  return { common: 46, uncommon: 72, rare: 128, starter: 30 }[def.rarity];
}
