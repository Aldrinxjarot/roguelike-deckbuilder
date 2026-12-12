// The drowned things that climb the harbor steps. Each has a readable move
// pattern; the intent shown above it is exactly what it will do next.
// Move kinds: attack (dmg x hits), defend (block), buff (might), hex (status
// on the keeper), drain (attack + heal), summon is handled by the boss only.
export const ENEMIES = {
  'kelp-hound': { name: 'Kelp Hound', hp: [24, 30], art: 'hound', hue: 140, scale: 1,
    moves: [
      { kind: 'attack', dmg: 6, label: 'Bite' },
      { kind: 'attack', dmg: 4, hits: 2, label: 'Snap-Snap' },
      { kind: 'defend', block: 7, label: 'Tangle' },
    ] },
  'barnacle-brute': { name: 'Barnacle Brute', hp: [38, 46], art: 'brute', hue: 24, scale: 1.12,
    moves: [
      { kind: 'attack', dmg: 10, label: 'Slam' },
      { kind: 'defend', block: 10, label: 'Shell Up' },
      { kind: 'attack', dmg: 13, label: 'Crush' },
    ] },
  'fog-wisp': { name: 'Fog Wisp', hp: [18, 24], art: 'wisp', hue: 262, scale: 0.92,
    moves: [
      { kind: 'hex', status: 'dimmed', amount: 2, label: 'Dim the Lamp' },
      { kind: 'attack', dmg: 7, label: 'Chill Touch' },
      { kind: 'attack', dmg: 5, label: 'Drift' },
    ] },
  'gull-revenant': { name: 'Gull Revenant', hp: [22, 28], art: 'gull', hue: 200, scale: 0.98,
    moves: [
      { kind: 'attack', dmg: 5, hits: 2, label: 'Peck-Peck' },
      { kind: 'buff', might: 2, label: 'Screech' },
      { kind: 'attack', dmg: 9, label: 'Dive' },
    ] },
  'tide-cultist': { name: 'Tide Cultist', hp: [30, 36], art: 'cultist', hue: 318, scale: 1.02,
    moves: [
      { kind: 'buff', might: 3, label: 'Chant' },
      { kind: 'attack', dmg: 8, label: 'Brine Bolt' },
      { kind: 'hex', status: 'soaked', amount: 2, label: 'Soak' },
      { kind: 'attack', dmg: 11, label: 'Wave Lash' },
    ] },
  'rust-eel': { name: 'Rust Eel', hp: [26, 33], art: 'eel', hue: 12, scale: 1,
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, label: 'Coil Strike' },
      { kind: 'hex', status: 'frail', amount: 2, label: 'Corrode' },
      { kind: 'attack', dmg: 9, label: 'Lunge' },
    ] },
  'bell-warden': { name: 'Bell Warden', hp: [44, 52], art: 'bell', hue: 44, scale: 1.1,
    moves: [
      { kind: 'defend', block: 12, label: 'Toll Guard' },
      { kind: 'attack', dmg: 12, label: 'Deep Toll' },
      { kind: 'hex', status: 'dimmed', amount: 1, label: 'Muffle' },
    ] },
  'mirror-sailor': { name: 'Mirror Sailor', hp: [34, 42], art: 'sailor', hue: 190, scale: 1.04,
    moves: [
      { kind: 'attack', dmg: 8, label: 'Glass Cut' },
      { kind: 'defend', block: 9, label: 'Reflect' },
      { kind: 'drain', dmg: 7, heal: 6, label: 'Drink Light' },
    ] },
  // ---- elites ----
  'harbormaster': { name: 'The Harbormaster', hp: [78, 86], art: 'master', hue: 36, scale: 1.22, elite: true,
    moves: [
      { kind: 'attack', dmg: 13, label: 'Ledger Slam' },
      { kind: 'hex', status: 'frail', amount: 2, label: 'Fine Print' },
      { kind: 'attack', dmg: 7, hits: 2, label: 'Double Toll' },
      { kind: 'buff', might: 3, label: 'Raise the Rates' },
    ] },
  'glass-leviathan': { name: 'Glass Leviathan', hp: [88, 98], art: 'leviathan', hue: 206, scale: 1.3, elite: true,
    moves: [
      { kind: 'attack', dmg: 15, label: 'Shardfall' },
      { kind: 'defend', block: 16, label: 'Crystal Hide' },
      { kind: 'attack', dmg: 6, hits: 3, label: 'Thousand Cuts' },
    ] },
  // ---- boss ----
  'drowned-lighthouse': { name: 'The Drowned Lighthouse', hp: [150, 150], art: 'lighthouse', hue: 280, scale: 1.45, boss: true,
    moves: [
      { kind: 'attack', dmg: 14, label: 'Dark Beam' },
      { kind: 'hex', status: 'soaked', amount: 2, label: 'Flood the Steps' },
      { kind: 'attack', dmg: 8, hits: 2, label: 'Twin Lamps' },
      { kind: 'buff', might: 3, label: 'The Light Turns' },
      { kind: 'attack', dmg: 20, label: 'Final Flash' },
      { kind: 'defend', block: 18, label: 'Stone and Salt' },
    ] },
};

const EARLY = [['kelp-hound'], ['kelp-hound', 'fog-wisp'], ['gull-revenant'], ['barnacle-brute'], ['fog-wisp', 'fog-wisp']];
const MID = [['tide-cultist'], ['rust-eel', 'kelp-hound'], ['bell-warden'], ['mirror-sailor', 'fog-wisp'], ['barnacle-brute', 'gull-revenant'], ['tide-cultist', 'rust-eel']];
const LATE = [['bell-warden', 'tide-cultist'], ['mirror-sailor', 'mirror-sailor'], ['rust-eel', 'bell-warden'], ['tide-cultist', 'gull-revenant', 'fog-wisp']];

export function encounterFor(rng, kind, depth) {
  if (kind === 'boss') return ['drowned-lighthouse'];
  if (kind === 'elite') return [rng.pick(['harbormaster', 'glass-leviathan'])];
  const table = depth <= 2 ? EARLY : depth <= 5 ? MID : LATE;
  return [...rng.pick(table)];
}

export function spawnEnemy(rng, id, depth) {
  const def = ENEMIES[id];
  const bonus = Math.floor(depth * 1.6);
  const hp = rng.int(def.hp[0], def.hp[1]) + (def.boss ? 0 : bonus);
  return {
    id, name: def.name, art: def.art, hue: def.hue, scale: def.scale,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0,
    soaked: 0, dimmed: 0, frail: 0, burn: 0, might: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null, flash: 0, dead: false,
  };
}

export function nextIntent(enemy) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex += 1;
  enemy.intent = { ...move };
  return enemy.intent;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  const dmg = (m.dmg || 0) + (m.kind === 'attack' || m.kind === 'drain' ? enemy.might : 0);
  const dimmed = enemy.dimmed > 0 ? Math.floor(dmg * 0.75) : dmg;
  switch (m.kind) {
    case 'attack': return `ATK ${dimmed}${m.hits > 1 ? ` ×${m.hits}` : ''}`;
    case 'drain': return `ATK ${dimmed} + heal`;
    case 'defend': return `BLOCK ${m.block}`;
    case 'buff': return `+${m.might} MIGHT`;
    case 'hex': return `${m.status.toUpperCase()} ${m.amount}`;
    default: return m.label;
  }
}
