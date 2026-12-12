// Relics: permanent run-wide trinkets from elites, treasure rooms and shops.
export const RELICS = [
  { id: 'brass-compass', name: 'Brass Compass', glyph: '✜', hue: 42,
    text: 'Draw 1 extra card on the first turn of each fight.' },
  { id: 'salt-crust-boots', name: 'Salt-Crust Boots', glyph: '⚑', hue: 150,
    text: 'Gain 4 Block at the start of each fight.' },
  { id: 'ember-flask', name: 'Ember Flask', glyph: '♨', hue: 14,
    text: 'Your attacks apply 1 extra Burn.' },
  { id: 'tide-pearl', name: 'Tide Pearl', glyph: '◎', hue: 190,
    text: 'Gain 1 Energy on the first turn of each fight.' },
  { id: 'keepers-key', name: "Keeper's Key", glyph: '⚷', hue: 52,
    text: 'Shop prices are 25% lower.' },
  { id: 'drowned-coin', name: 'Drowned Coin', glyph: '◉', hue: 46,
    text: 'Gain 12 extra gold after every fight.' },
  { id: 'glass-lung', name: 'Glass Lung', glyph: '❧', hue: 168,
    text: 'Heal 3 HP after every fight.' },
  { id: 'storm-ribbon', name: 'Storm Ribbon', glyph: '≋', hue: 232,
    text: 'Start each fight with 1 Might.' },
  { id: 'anchor-charm', name: 'Anchor Charm', glyph: '⚓', hue: 214,
    text: 'Block no longer expires at the end of your turn. (It halves instead.)' },
  { id: 'widows-lamp', name: "Widow's Lamp", glyph: '☼', hue: 32,
    text: 'Enemies start each fight with 2 Soaked.' },
  { id: 'chart-of-teeth', name: 'Chart of Teeth', glyph: '✧', hue: 350,
    text: 'Card rewards are luckier: rare cards appear more often.' },
  { id: 'second-bell', name: 'Second Bell', glyph: '♪', hue: 58,
    text: 'The first card you play each fight costs 0.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function rollRelic(rng, owned) {
  const left = RELICS.filter((r) => !owned.includes(r.id));
  return left.length ? rng.pick(left) : null;
}
