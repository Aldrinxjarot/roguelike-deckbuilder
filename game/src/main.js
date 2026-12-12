// Glass Harbor — a roguelike deckbuilder. You are the Lantern Keeper climbing
// the harbor steps with a deck of tide-magic, one room at a time, to relight
// the Drowned Lighthouse or join it.
import { makeRng, randomSeedWord } from './rng.js';
import { CARD_BY_ID, starterDeck, cardFx, cardText, cardName, rollCardRewards, cardPrice } from './cards.js';
import { encounterFor, spawnEnemy, nextIntent, intentText } from './enemies.js';
import { RELIC_BY_ID, rollRelic } from './relics.js';
import { generateMap, NODE_META, nodeById, reachableNodes } from './mapgen.js';
import { attackDamage, blockGain, dealDamage, applyStatus, tickBurn, fadeStatuses, statusChips } from './combat.js';
import { enemyArt, heroArt, cardArtGlyph } from './art.js';
import { sfx, setMuted, isMuted, startAmbient } from './audio.js';

const app = document.getElementById('app');
const fxLayer = document.getElementById('fx');
const SAVE_KEY = 'glass-harbor-run-v1';

let run = null;        // persistent run state
let combat = null;     // active fight, if any
let screen = 'title';  // title | map | combat | reward | shop | rest | treasure | event | end
let overlay = null;    // help | deck | null
let shopStock = null;
let rewardState = null;
let eventState = null;
let endState = null;
let toastTimer = null;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hasRelic = (id) => run && run.relics.includes(id);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- run setup
function newRun(seed) {
  const rng = makeRng(seed);
  run = {
    seed, rng,
    hp: 72, maxHp: 72, gold: 60,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng),
    currentNode: null,
    floor: 0,
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
  };
  combat = null;
  saveRun();
}

function saveRun() {
  try {
    if (!run) { localStorage.removeItem(SAVE_KEY); return; }
    const { rng, ...rest } = run;
    localStorage.setItem(SAVE_KEY, JSON.stringify(rest));
  } catch { /* storage unavailable: the run still plays */ }
}

function loadRun() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    run = JSON.parse(raw);
    run.rng = makeRng(`${run.seed}:resume:${run.floor}:${run.gold}:${run.deck.length}`);
    combat = null;
    return true;
  } catch { return false; }
}

function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

// ---------------------------------------------------------------- map flow
function showMap() {
  screen = 'map';
  combat = null;
  saveRun();
  render();
}

function enterNode(id) {
  const node = nodeById(run.map, id);
  if (!node) return;
  run.currentNode = id;
  run.floor = node.row + 1;
  node.done = true;
  sfx.card();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node.type, node.row);
  } else if (node.type === 'shop') {
    openShop();
  } else if (node.type === 'rest') {
    screen = 'rest'; render();
  } else if (node.type === 'treasure') {
    const relic = rollRelic(run.rng, run.relics);
    rewardState = { kind: 'treasure', relic, gold: relic ? 0 : 90 };
    screen = 'treasure'; render();
  } else if (node.type === 'event') {
    openEvent();
  }
  saveRun();
}

// ---------------------------------------------------------------- combat
function startCombat(kind, depth) {
  const ids = encounterFor(run.rng, kind, depth);
  const enemies = ids.map((id) => spawnEnemy(run.rng, id, depth));
  enemies.forEach((e) => nextIntent(e));
  combat = {
    kind, depth, enemies,
    player: { hp: run.hp, maxHp: run.maxHp, block: 0, might: 0, soaked: 0, dimmed: 0, frail: 0, burn: 0 },
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 0,
    powers: { burnAura: 0, blockPerTurn: 0, drawPerTurn: 0 },
    selected: -1, targetCursor: 0, busy: false, over: false,
    firstCardFree: hasRelic('second-bell'),
    log: [],
    banner: kind === 'boss' ? 'THE DROWNED LIGHTHOUSE' : kind === 'elite' ? 'ELITE ENCOUNTER' : 'THE TIDE RISES',
  };
  if (hasRelic('salt-crust-boots')) combat.player.block += 4;
  if (hasRelic('storm-ribbon')) combat.player.might += 1;
  if (hasRelic('widows-lamp')) enemies.forEach((e) => { e.soaked += 2; });
  run.stats.fights += 1;
  if (kind === 'elite') run.stats.elites += 1;
  logLine(`<b>${enemies.map((e) => esc(e.name)).join(' & ')}</b> block${enemies.length > 1 ? '' : 's'} the steps.`);
  screen = 'combat';
  beginPlayerTurn(true);
}

function logLine(html) {
  combat.log.unshift(html);
  combat.log = combat.log.slice(0, 6);
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = run.rng.shuffle(combat.discard);
      combat.discard = [];
      logLine('The discard pile is shuffled back into the <b>deck</b>.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(first = false) {
  const c = combat;
  c.turn += 1;
  c.busy = false;
  c.selected = -1;
  // Block expires (Anchor Charm: it only halves).
  c.player.block = hasRelic('anchor-charm') ? Math.floor(c.player.block / 2) : 0;
  const burn = tickBurn(c.player);
  if (burn) { logLine(`Burn sears you for <b>${burn}</b>.`); queueFloat('hero', `-${burn}`, 'hurt'); }
  if (c.powers.blockPerTurn) c.player.block += blockGain(c.powers.blockPerTurn, c.player);
  c.energy = c.maxEnergy + (first && hasRelic('tide-pearl') ? 1 : 0);
  const draw = 5 + c.powers.drawPerTurn + (first && hasRelic('brass-compass') ? 1 : 0);
  drawCards(draw);
  c.banner = first ? c.banner : `TURN ${c.turn}`;
  sfx.turn();
  render();
  if (c.player.hp <= 0) loseRun();
}

const floatQueue = [];
function queueFloat(anchor, text, kind = '') { floatQueue.push({ anchor, text, kind }); }
function flushFloats() {
  while (floatQueue.length) {
    const f = floatQueue.shift();
    const el = document.querySelector(`[data-anchor="${f.anchor}"]`);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const node = document.createElement('div');
    node.className = `float-num ${f.kind}`;
    node.textContent = f.text;
    node.style.left = `${r.left + r.width / 2 + (Math.random() * 44 - 22)}px`;
    node.style.top = `${r.top + r.height * 0.32}px`;
    fxLayer.appendChild(node);
    setTimeout(() => node.remove(), 1100);
  }
}

function toast(text) {
  document.querySelector('.toast')?.remove();
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = text;
  document.body.appendChild(node);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.remove(), 2600);
}

function cardCost(card) {
  const def = CARD_BY_ID[card.id];
  if (combat && combat.firstCardFree) return 0;
  return def.cost;
}

function aliveEnemies() { return combat.enemies.filter((e) => e.hp > 0); }

async function playCard(handIndex, targetIndex) {
  const c = combat;
  if (!c || c.busy || c.over) return;
  const card = c.hand[handIndex];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const cost = cardCost(card);
  if (cost > c.energy) { toast('Not enough Energy.'); return; }
  c.energy -= cost;
  c.firstCardFree = false;
  c.hand.splice(handIndex, 1);
  c.selected = -1;
  run.stats.cardsPlayed += 1;
  sfx.card();

  const targets = def.target === 'all' ? aliveEnemies()
    : def.target === 'enemy' ? [c.enemies[targetIndex]].filter((e) => e && e.hp > 0)
    : [];
  if (def.type === 'attack') markFighter('hero', 'striking');

  for (const enemy of targets) {
    const hits = fx.hits || (fx.dmg ? 1 : 0);
    for (let h = 0; h < hits; h++) {
      if (enemy.hp <= 0) break;
      const dmg = attackDamage(fx.dmg, c.player, enemy);
      const res = dealDamage(enemy, dmg);
      run.stats.damageDealt += res.dealt;
      queueFloat(`enemy-${c.enemies.indexOf(enemy)}`, res.blocked && !res.dealt ? 'BLOCKED' : `-${res.dealt}`, res.blocked && !res.dealt ? 'blocked' : '');
      markFighter(`enemy-${c.enemies.indexOf(enemy)}`, 'hit');
      if (dmg >= 14) sfx.heavyHit(); else sfx.hit();
      if (res.killed) { logLine(`<b>${esc(enemy.name)}</b> dissolves into foam.`); sfx.death(); }
    }
    if (enemy.hp > 0) {
      if (fx.soak) applyStatus(enemy, 'soaked', fx.soak);
      if (fx.dim) applyStatus(enemy, 'dimmed', fx.dim);
      if (fx.frail) applyStatus(enemy, 'frail', fx.frail);
      const burn = (fx.burn || 0) + (fx.dmg && hasRelic('ember-flask') ? 1 : 0);
      if (burn) applyStatus(enemy, 'burn', burn);
    }
  }
  if (fx.block) { c.player.block += blockGain(fx.block, c.player); sfx.block(); queueFloat('hero', `+${blockGain(fx.block, c.player)} BLOCK`, 'blocked'); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) {
    const healed = Math.min(fx.heal, c.player.maxHp - c.player.hp);
    c.player.hp += healed;
    queueFloat('hero', `+${healed}`, 'heal');
    sfx.heal();
  }
  if (fx.might) { c.player.might += fx.might; sfx.power(); }
  if (fx.burnAura) { c.powers.burnAura += fx.burnAura; sfx.power(); }
  if (fx.blockPerTurn) { c.powers.blockPerTurn += fx.blockPerTurn; sfx.power(); }
  if (fx.drawPerTurn) { c.powers.drawPerTurn += fx.drawPerTurn; sfx.power(); }
  if (fx.gold) { gainGold(fx.gold); queueFloat('hero', `+${fx.gold} gold`, 'gold'); sfx.coin(); }
  if (fx.selfBurn) applyStatus(c.player, 'burn', fx.selfBurn);
  if (fx.draw) drawCards(fx.draw);
  logLine(`You play <b>${esc(cardName(card))}</b>.`);

  if (fx.exhaust || def.type === 'power') c.exhaust.push(card);
  else c.discard.push(card);

  render();
  if (!aliveEnemies().length) { await delay(650); winCombat(); }
}

function markFighter(anchor, cls) {
  requestAnimationFrame(() => {
    const el = document.querySelector(`[data-anchor="${anchor}"]`);
    if (el) { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 460); }
  });
}

async function endTurn() {
  const c = combat;
  if (!c || c.busy || c.over) return;
  c.busy = true;
  c.selected = -1;
  // Discard the hand (Retain cards stay), fade your timed statuses.
  const kept = [];
  for (const card of c.hand) {
    if (cardFx(card).retain) kept.push(card);
    else c.discard.push(card);
  }
  c.hand = kept;
  fadeStatuses(c.player);
  c.banner = 'ENEMY TURN';
  render();
  await delay(620);

  for (let i = 0; i < c.enemies.length; i++) {
    const enemy = c.enemies[i];
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    const burn = tickBurn(enemy);
    if (burn) {
      queueFloat(`enemy-${i}`, `-${burn} BURN`, 'hurt');
      logLine(`<b>${esc(enemy.name)}</b> burns for ${burn}.`);
      render();
      await delay(480);
      if (enemy.hp <= 0) { logLine(`<b>${esc(enemy.name)}</b> burns away.`); sfx.death(); continue; }
    }
    if (c.powers.burnAura) applyStatus(enemy, 'burn', c.powers.burnAura);
    const move = enemy.intent;
    if (move) {
      if (move.kind === 'attack' || move.kind === 'drain') {
        markFighter(`enemy-${i}`, 'lunging');
        const hits = move.hits || 1;
        for (let h = 0; h < hits; h++) {
          const dmg = attackDamage(move.dmg, enemy, c.player);
          const res = dealDamage(c.player, dmg);
          queueFloat('hero', res.blocked && !res.dealt ? 'BLOCKED' : `-${res.dealt}`, res.blocked && !res.dealt ? 'blocked' : 'hurt');
          if (res.dealt) sfx.hurt(); else sfx.block();
          render();
          await delay(360);
          if (c.player.hp <= 0) break;
        }
        logLine(`<b>${esc(enemy.name)}</b> uses ${esc(move.label)}.`);
        if (move.kind === 'drain' && move.heal) enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
      } else if (move.kind === 'defend') {
        enemy.block += blockGain(move.block, enemy);
        logLine(`<b>${esc(enemy.name)}</b> gains ${enemy.block} Block.`);
        sfx.block();
      } else if (move.kind === 'buff') {
        enemy.might += move.might;
        logLine(`<b>${esc(enemy.name)}</b> gains ${move.might} Might.`);
        sfx.power();
      } else if (move.kind === 'hex') {
        applyStatus(c.player, move.status, move.amount);
        logLine(`<b>${esc(enemy.name)}</b> applies ${move.amount} ${move.status} to you.`);
        queueFloat('hero', move.status.toUpperCase(), 'hurt');
      }
    }
    fadeStatuses(enemy);
    nextIntent(enemy);
    render();
    await delay(430);
    if (c.player.hp <= 0) { loseRun(); return; }
  }
  if (!aliveEnemies().length) { winCombat(); return; }
  beginPlayerTurn();
}

function gainGold(amount) {
  run.gold += amount;
  run.stats.goldEarned += amount;
}

function winCombat() {
  const c = combat;
  if (!c || c.over) return;
  c.over = true;
  run.hp = Math.max(1, c.player.hp);
  if (hasRelic('glass-lung')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (c.kind === 'boss') {
    endState = { victory: true };
    screen = 'end';
    sfx.victory();
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    render();
    return;
  }
  const base = c.kind === 'elite' ? run.rng.int(38, 52) : run.rng.int(16, 28);
  const gold = base + (hasRelic('drowned-coin') ? 12 : 0);
  gainGold(gold);
  const luck = hasRelic('chart-of-teeth') ? 10 : 0;
  rewardState = {
    kind: c.kind, gold,
    cards: rollCardRewards(run.rng, 3, luck),
    relic: c.kind === 'elite' ? rollRelic(run.rng, run.relics) : null,
  };
  screen = 'reward';
  sfx.reward();
  saveRun();
  render();
}

function loseRun() {
  if (combat) combat.over = true;
  run.hp = 0;
  endState = { victory: false };
  screen = 'end';
  sfx.defeat();
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  render();
}

// ---------------------------------------------------------------- rooms
function shopPrice(base) { return hasRelic('keepers-key') ? Math.round(base * 0.75) : base; }

function openShop() {
  const cards = rollCardRewards(run.rng, 5, hasRelic('chart-of-teeth') ? 10 : 0)
    .map((card) => ({ card, price: shopPrice(cardPrice(card) + run.rng.int(-6, 10)), sold: false }));
  const relic = rollRelic(run.rng, run.relics);
  shopStock = {
    cards,
    relic: relic ? { relic, price: shopPrice(150), sold: false } : null,
    removalPrice: shopPrice(75),
    removed: false,
    mode: 'buy',
  };
  screen = 'shop';
  render();
}

const EVENTS = [
  { id: 'wreck', title: 'The Wreck of the Polite Whale',
    text: 'A brass-bellied wreck leans against the steps, its hold still dry. Something glints between the ribs of the hull — and something else breathes in the dark below deck.',
    choices: [
      { label: 'Pry open the hold', detail: 'Gain 55 gold. Take 6 damage from the splinters.', apply: () => { gainGold(55); run.hp = Math.max(1, run.hp - 6); return 'Coins spill out with the splinters. Worth it. Probably.'; } },
      { label: 'Ring the ship bell', detail: 'Gain a random relic. The breathing stops — for now.', apply: () => { const r = rollRelic(run.rng, run.relics); if (r) { run.relics.push(r.id); return `The bell tolls once. On the deck sits the ${r.name}, still warm.`; } gainGold(40); return 'The bell tolls once. 40 gold washes up at your feet.'; } },
      { label: 'Walk on', detail: 'Heal 8 HP in the quiet.', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 8); return 'You rest where the wreck blocks the wind.'; } },
    ] },
  { id: 'shrine', title: 'Shrine of the Ninth Tide',
    text: 'Nine candles burn in a niche that the sea cannot reach. A plaque reads: THE TIDE GIVES BACK WHAT IT IS GIVEN, WITH INTEREST, EVENTUALLY.',
    choices: [
      { label: 'Offer 40 gold', detail: 'Upgrade a random card in your deck.', apply: () => { if (run.gold < 40) return 'Your pockets are too light. The candles gutter, unimpressed.'; run.gold -= 40; const plain = run.deck.filter((c) => !c.upgraded); if (plain.length) { const c = run.rng.pick(plain); c.upgraded = true; return `The flame leans toward your deck. ${cardName(c)} burns brighter now.`; } return 'Every card already shines. The shrine keeps the gold anyway.'; } },
      { label: 'Offer blood', detail: 'Lose 8 HP. Gain a random rare card.', apply: () => { run.hp = Math.max(1, run.hp - 8); const rares = rollCardRewards(run.rng, 8, 60).filter((c) => CARD_BY_ID[c.id].rarity === 'rare'); const card = rares[0] || rollCardRewards(run.rng, 1)[0]; run.deck.push(card); return `The ninth candle flares. ${cardName(card)} joins your deck.`; } },
      { label: 'Light a tenth candle', detail: 'Heal 12 HP.', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 12); return 'Ten flames, and for a moment the steps feel like home.'; } },
    ] },
  { id: 'gull-market', title: 'The Gull Market',
    text: 'A parliament of gulls guards a tarpaulin of salvage: bottled lightning, a map of somewhere, three left boots. Their prices are fair. Their eyes are not.',
    choices: [
      { label: 'Buy the bottled lightning', detail: 'Pay 35 gold. Add Storm Lantern to your deck.', apply: () => { if (run.gold < 35) return 'The gulls laugh in gull. You cannot afford it.'; run.gold -= 35; run.deck.push({ id: 'storm-lantern', upgraded: false }); return 'It crackles all the way into your deck.'; } },
      { label: 'Trade a card for the map', detail: 'Remove a random card. Gain 45 gold and heal 6 HP.', apply: () => { const i = run.rng.int(0, run.deck.length - 1); const [gone] = run.deck.splice(i, 1); gainGold(45); run.hp = Math.min(run.maxHp, run.hp + 6); return `The gulls fight over ${cardName(gone)}. You leave richer and lighter.`; } },
      { label: 'Bow and back away', detail: 'Nothing happens. The gulls approve of manners.', apply: () => 'You back away slowly. One gull salutes.' },
    ] },
  { id: 'mirror-pool', title: 'The Mirror Pool',
    text: 'A still pool in a hollow of the steps shows you older, crowned in glass, holding a lantern that burns blue. Your reflection mouths: TRADE?',
    choices: [
      { label: 'Trade', detail: 'Lose 6 max HP. Add Kindled Wick+ to your deck.', apply: () => { run.maxHp = Math.max(30, run.maxHp - 6); run.hp = Math.min(run.hp, run.maxHp); run.deck.push({ id: 'kindled-wick', upgraded: true }); return 'Your reflection smiles with your teeth. Kindled Wick+ joins your deck.'; } },
      { label: 'Drink', detail: 'Heal 16 HP.', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 16); return 'It tastes of rain on hot stone. You feel mended.'; } },
      { label: 'Break the surface', detail: 'Gain 30 gold from the coins at the bottom.', apply: () => { gainGold(30); return 'Coins, a key, and a button. The key opens nothing. Yet.'; } },
    ] },
];

function openEvent() {
  eventState = { event: run.rng.pick(EVENTS), result: null };
  screen = 'event';
  render();
}

// ---------------------------------------------------------------- rendering
function topBar() {
  const hp = combat && screen === 'combat' ? combat.player.hp : run.hp;
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" style="--hue:${r.hue}" title="${esc(r.name)} — ${esc(r.text)}">${r.glyph}</span>`;
  }).join('');
  return `<header class="topbar">
    <div class="brand">GLASS HARBOR<small>A ROGUELIKE DECKBUILDER</small></div>
    <span class="stat-pill hp"><span class="lbl">HP</span> ♥ ${hp}/${run.maxHp}</span>
    <span class="stat-pill gold"><span class="lbl">GOLD</span> ◉ ${run.gold}</span>
    <span class="stat-pill deck"><span class="lbl">DECK</span> ▤ ${run.deck.length} cards</span>
    <span class="stat-pill"><span class="lbl">STEP</span> ${Math.min(run.floor, 9)}/9</span>
    <span class="stat-pill"><span class="lbl">SEED</span> ${esc(run.seed)}</span>
    <div class="spacer"></div>
    <div class="relic-row" title="Relics">${relics}</div>
    <button class="icon-btn" data-action="deck">Deck (D)</button>
    <button class="icon-btn" data-action="help">Help (H)</button>
    <button class="icon-btn" data-action="mute" title="Toggle sound">${isMuted() ? '♪ Off' : '♪ On'}</button>
  </header>`;
}

function cardHtml(card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const cost = opts.cost ?? def.cost;
  const classes = ['card', `rarity-${def.rarity}`, opts.static ? 'static' : '',
    opts.selected ? 'selected' : '', opts.unplayable ? 'unplayable' : ''].join(' ');
  const style = `--hue:${def.hue};${opts.rot !== undefined ? `--rot:${opts.rot}deg;--lift:${opts.lift || 0}px;z-index:${opts.z || 1};` : ''}`;
  const inner = `
    <span class="cost" title="Energy cost">${cost}</span>
    <div class="cname">${esc(cardName(card))}</div>
    <div class="cart">${cardArtGlyph(def)}</div>
    <div class="ctype">${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}</div>
    <div class="ctext">${esc(cardText(card))}</div>
    ${opts.key ? `<span class="ckey">${opts.key}</span>` : ''}`;
  if (opts.action) {
    return `<button class="${classes}" style="${style}" data-action="${opts.action}" data-index="${opts.index ?? ''}" aria-label="${esc(cardName(card))}, cost ${cost}. ${esc(cardText(card))}">${inner}</button>`;
  }
  return `<div class="${classes}" style="${style}">${inner}</div>`;
}

function chipsHtml(who) {
  const chips = statusChips(who);
  return `<div class="chips">${chips.map((c) => `<span class="chip ${c.kind}" title="${esc(c.title)}">${esc(c.label)}</span>`).join('')}</div>`;
}

function renderCombat() {
  const c = combat;
  const selectedCard = c.selected >= 0 ? c.hand[c.selected] : null;
  const targeting = selectedCard && CARD_BY_ID[selectedCard.id].target === 'enemy';
  const enemies = c.enemies.map((e, i) => {
    const intent = e.intent;
    const calm = intent && intent.kind !== 'attack' && intent.kind !== 'drain';
    return `<div class="fighter enemy ${e.boss ? 'boss' : ''} ${e.hp <= 0 ? 'dead' : ''} ${targeting && e.hp > 0 ? 'targetable' : ''}"
        data-anchor="enemy-${i}" data-enemy="${i}" style="--scale:${e.scale}" role="${targeting ? 'button' : 'img'}"
        aria-label="${esc(e.name)}, ${e.hp} of ${e.maxHp} HP, intends ${esc(intent ? intent.label : '')}">
      ${e.hp > 0 && intent ? `<div class="intent ${calm ? 'calm' : ''}" title="Next turn: ${esc(intent.label)}">${esc(intentText(e))}<span class="intent-name">${esc(intent.label)}</span></div>` : ''}
      <div class="portrait">${enemyArt(e.art, e.hue)}</div>
      <div class="shadow-ellipse"></div>
      <div class="nameplate">
        ${e.boss ? '<div class="ftag">★ BOSS ★</div>' : e.elite ? '<div class="ftag">★ ELITE ★</div>' : ''}
        <div class="fname">${esc(e.name)}</div>
        <div class="hpbar">${e.block > 0 ? `<span class="block-badge" title="Block">▣ ${e.block}</span>` : ''}
          <div class="fill" style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div>
          <div class="hptext">♥ ${e.hp} / ${e.maxHp}</div></div>
        ${chipsHtml(e)}
      </div>
    </div>`;
  }).join('');
  const n = c.hand.length;
  const hand = c.hand.map((card, i) => {
    const mid = (n - 1) / 2;
    return cardHtml(card, {
      action: 'card', index: i, key: (i + 1) % 10,
      rot: (i - mid) * 3.4, lift: Math.abs(i - mid) * 5, z: i + 1,
      cost: cardCost(card), selected: i === c.selected,
      unplayable: cardCost(card) > c.energy || c.busy,
    });
  }).join('');
  const hint = c.busy ? 'The tide moves…'
    : targeting ? `Choose a target for ${esc(cardName(selectedCard))} — click an enemy, or ← → + Enter. Esc cancels.`
    : 'Click a card (or press 1–0). Attacks ask for a target.';
  return `${topBar()}
  <main class="screen">
    <div class="turn-banner">${esc(c.banner)}</div>
    <aside class="combat-log panel"><div class="log-title">HARBOR LOG · TURN ${c.turn}</div>
      ${c.log.map((l) => `<div>${l}</div>`).join('')}</aside>
    <section class="arena">
      <div class="fighter hero-side" data-anchor="hero">
        <div class="portrait">${heroArt()}</div>
        <div class="shadow-ellipse"></div>
        <div class="nameplate">
          <div class="ftag">THE LANTERN KEEPER</div>
          <div class="fname">You</div>
          <div class="hpbar hero">${c.player.block > 0 ? `<span class="block-badge" title="Block">▣ ${c.player.block}</span>` : ''}
            <div class="fill" style="width:${Math.max(0, (c.player.hp / c.player.maxHp) * 100)}%"></div>
            <div class="hptext">♥ ${c.player.hp} / ${c.player.maxHp}</div></div>
          ${chipsHtml(c.player)}
        </div>
      </div>
      <div class="enemy-side">${enemies}</div>
    </section>
    <section class="hand-zone">
      <div class="hand-hint">${hint}</div>
      <div class="energy-orb" title="Energy: spend it to play cards. It refills each turn.">
        <div class="enum">${c.energy}/${c.maxEnergy}</div><div class="elbl">ENERGY</div></div>
      <button class="pile draw" data-action="deck" title="Draw pile — click to view your deck">
        <span class="pnum">${c.drawPile.length}</span><span class="plbl">DRAW PILE</span></button>
      <div class="hand" aria-label="Your hand of ${n} cards">${hand}</div>
      <div class="pile discard" title="Discard pile"><span class="pnum">${c.discard.length}</span><span class="plbl">DISCARD</span></div>
      <div class="pile exhaust" title="Exhausted cards leave the fight"><span class="pnum">${c.exhaust.length}</span><span class="plbl">EXHAUST</span></div>
      <button class="end-turn" data-action="end-turn" ${c.busy ? 'disabled' : ''}>END TURN<small>SPACE / E</small></button>
    </section>
  </main>`;
}

function renderMap() {
  const available = new Set(reachableNodes(run.map, run.currentNode));
  const W = 100; const H = 100;
  const pos = (node) => {
    const rowNodes = node.id === 'boss' ? [node] : run.map.rows[node.row];
    const x = node.id === 'boss' ? 50 : ((node.col + 1) / (rowNodes.length + 1)) * W;
    const y = H - 9 - (node.row / (run.map.rowCount - 1)) * (H - 24);
    return { x, y };
  };
  let edges = '';
  const all = [...run.map.rows.flat(), run.map.boss];
  for (const node of all) {
    for (const nextId of node.next) {
      const a = pos(node); const b = pos(nodeById(run.map, nextId));
      const lit = node.id === run.currentNode && available.has(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${lit ? '#ffb340' : 'rgba(148,197,220,0.4)'}" stroke-width="${lit ? 0.55 : 0.32}" stroke-dasharray="${lit ? 'none' : '1.1 0.9'}"/>`;
    }
  }
  const nodes = all.map((node) => {
    const meta = NODE_META[node.type];
    const p = pos(node);
    const cls = ['map-node', node.type === 'boss' ? 'boss-node' : '',
      available.has(node.id) ? 'available' : '', node.done ? 'done' : '',
      node.id === run.currentNode ? 'current' : '', !available.has(node.id) && !node.done ? 'locked' : ''].join(' ');
    return `<button class="${cls}" style="--hue:${meta.hue};left:${p.x}%;top:${p.y}%"
      ${available.has(node.id) ? `data-action="node" data-index="${node.id}"` : 'disabled'}
      aria-label="${meta.label}${available.has(node.id) ? ' — click to enter' : ''}" title="${meta.label}">
      ${meta.glyph}<span class="node-label">${meta.label}</span></button>`;
  }).join('');
  const legend = Object.entries(NODE_META).map(([, m]) =>
    `<div class="legend-row"><span class="legend-dot" style="--hue:${m.hue}">${m.glyph}</span>${m.label}</div>`).join('');
  const deckMini = run.deck.map((card) => {
    const def = CARD_BY_ID[card.id];
    return `<span class="mini-card" style="--hue:${def.hue}" title="${esc(cardText(card))}">${esc(cardName(card))}</span>`;
  }).join('');
  return `${topBar()}
  <main class="screen map-screen">
    <section class="map-board panel">
      <div class="map-title"><h2>THE HARBOR STEPS</h2>
        <p>${run.currentNode ? 'Choose your next room — the lit paths are open.' : 'Pick a starting room on the pier. Every road ends at the Lighthouse.'}</p></div>
      <svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </section>
    <aside class="map-side panel">
      <h3>Rooms</h3>${legend}
      <h3>Your Deck (${run.deck.length})</h3>
      <div class="mini-deck">${deckMini}</div>
      <h3>Relics (${run.relics.length})</h3>
      ${run.relics.length ? run.relics.map((id) => { const r = RELIC_BY_ID[id]; return `<div class="legend-row"><span class="legend-dot" style="--hue:${r.hue}">${r.glyph}</span><span><b>${esc(r.name)}</b><br><small>${esc(r.text)}</small></span></div>`; }).join('') : '<p style="color:var(--muted)">None yet. Elites and treasure rooms hold them.</p>'}
    </aside>
  </main>`;
}

function relicBanner(relic) {
  if (!relic) return '';
  return `<div class="relic-banner panel">
    <span class="relic-chip" style="--hue:${relic.hue}">${relic.glyph}</span>
    <div><h3>Relic: ${esc(relic.name)}</h3><p>${esc(relic.text)}</p></div></div>`;
}

function renderReward() {
  const r = rewardState;
  return `${topBar()}
  <main class="screen choice-screen">
    <h2>${r.kind === 'elite' ? 'ELITE FELLED!' : 'VICTORY'}</h2>
    <p class="lede">The foam settles. You claim <b style="color:#ffd97a">◉ ${r.gold} gold</b>${r.relic ? ' and a relic' : ''}.
      Choose <b>one card</b> to add to your deck — or skip and keep the deck lean.</p>
    ${relicBanner(r.relic)}
    <div class="choice-row">
      ${r.cards.map((card, i) => `<div class="choice-card">${cardHtml(card, { static: true, action: 'reward-card', index: i })}</div>`).join('')}
    </div>
    <button class="ghost-btn" data-action="reward-skip">Skip — take no card</button>
  </main>`;
}

function renderTreasure() {
  const r = rewardState;
  return `${topBar()}
  <main class="screen choice-screen">
    <h2>TREASURE</h2>
    <p class="lede">A chest of black glass, unlocked by the tide itself.</p>
    ${r.relic ? relicBanner(r.relic) : `<div class="relic-banner panel"><div><h3>◉ ${r.gold} gold</h3><p>Every relic is already yours. The chest holds coin instead.</p></div></div>`}
    <button class="big-btn" data-action="treasure-claim">Claim and climb</button>
  </main>`;
}

function renderShop() {
  const s = shopStock;
  if (s.mode === 'remove') {
    return `${topBar()}
    <main class="screen choice-screen">
      <h2>REMOVE A CARD</h2>
      <p class="lede">The shopkeep feeds one card to the stove for <b>◉ ${s.removalPrice}</b>. A lean deck draws its best cards more often.</p>
      <div class="deck-grid">${run.deck.map((card, i) => cardHtml(card, { static: true, action: 'shop-remove-card', index: i })).join('')}</div>
      <button class="ghost-btn" data-action="shop-back">Back to the shop</button>
    </main>`;
  }
  const cardOffers = s.cards.map((offer, i) => `
    <div class="choice-card">
      ${offer.sold ? '<div class="panel" style="width:152px;height:210px;display:grid;place-items:center;color:var(--muted);font-weight:800">SOLD</div>'
        : cardHtml(offer.card, { static: true, action: 'shop-card', index: i })}
      <span class="price-tag ${run.gold < offer.price || offer.sold ? 'cant' : ''}">◉ ${offer.price}</span>
    </div>`).join('');
  const relicOffer = s.relic ? `
    <div class="choice-card">
      <button class="option-panel panel" data-action="shop-relic" ${s.relic.sold ? 'disabled' : ''} style="width:230px">
        <div class="opt-glyph" style="color:hsl(${s.relic.relic.hue} 85% 70%)">${s.relic.relic.glyph}</div>
        <h3>${esc(s.relic.relic.name)}</h3><p>${esc(s.relic.relic.text)}</p>
      </button>
      <span class="price-tag ${run.gold < s.relic.price || s.relic.sold ? 'cant' : ''}">${s.relic.sold ? 'SOLD' : `◉ ${s.relic.price}`}</span>
    </div>` : '';
  return `${topBar()}
  <main class="screen choice-screen">
    <h2>THE SALVAGE SHOP</h2>
    <p class="lede">“Everything washed up, everything priced fair,” says the shopkeep, who is definitely not three gulls in a coat.
      You carry <b style="color:#ffd97a">◉ ${run.gold} gold</b>.</p>
    <div class="choice-row">${cardOffers}${relicOffer}</div>
    <div style="display:flex;gap:14px">
      <button class="ghost-btn" data-action="shop-remove" ${s.removed || run.gold < s.removalPrice ? 'disabled' : ''}>
        Remove a card — ◉ ${s.removalPrice}${s.removed ? ' (done)' : ''}</button>
      <button class="big-btn" data-action="shop-leave">Leave the shop</button>
    </div>
  </main>`;
}

function renderRest() {
  const heal = Math.floor(run.maxHp * 0.3);
  return `${topBar()}
  <main class="screen choice-screen">
    <h2>REST SITE</h2>
    <p class="lede">A dry alcove, a kettle, and a whetstone for cards. The Lighthouse waits above; the tide waits below.</p>
    <div class="choice-row">
      <button class="option-panel panel" data-action="rest-heal">
        <div class="opt-glyph">☾</div><h3>Rest</h3>
        <p>Heal <b>${heal} HP</b> (30% of max). You are at ${run.hp}/${run.maxHp}.</p></button>
      <button class="option-panel panel" data-action="rest-upgrade">
        <div class="opt-glyph">✦</div><h3>Sharpen</h3>
        <p>Upgrade one card in your deck. Upgraded cards hit harder and shine brighter.</p></button>
    </div>
  </main>`;
}

function renderRestUpgrade() {
  const plain = run.deck.map((card, i) => ({ card, i })).filter(({ card }) => !card.upgraded);
  return `${topBar()}
  <main class="screen choice-screen">
    <h2>SHARPEN A CARD</h2>
    <p class="lede">Choose a card to upgrade for the rest of the run.</p>
    <div class="deck-grid">${plain.map(({ card, i }) => cardHtml(card, { static: true, action: 'rest-upgrade-card', index: i })).join('') || '<p>Every card is already upgraded.</p>'}</div>
    <button class="ghost-btn" data-action="rest-back">Back</button>
  </main>`;
}

function renderEvent() {
  const { event, result } = eventState;
  return `${topBar()}
  <main class="screen choice-screen">
    <h2 style="font-size:36px">${esc(event.title).toUpperCase()}</h2>
    <p class="lede">${esc(event.text)}</p>
    ${result ? `<div class="panel" style="padding:20px 30px;max-width:640px"><p style="font-size:17px;line-height:1.55">${esc(result)}</p></div>
      <button class="big-btn" data-action="event-continue">Climb on</button>`
    : `<div class="choice-row">${event.choices.map((choice, i) => `
      <button class="option-panel panel" data-action="event-choice" data-index="${i}">
        <h3 style="font-size:20px">${esc(choice.label)}</h3><p>${esc(choice.detail)}</p></button>`).join('')}</div>`}
  </main>`;
}

function renderTitle() {
  const seed = randomSeedWord();
  return `<main class="screen title-screen">
    <div class="title-hero">${heroArt()}</div>
    <h1 class="title">GLASS HARBOR</h1>
    <p class="subtitle">A roguelike deckbuilder. Climb nine harbor steps with a deck of tide-magic:
      read enemy <b>intents</b>, spend <b>Energy</b>, draft cards and relics, and relight the Drowned Lighthouse — or join it.</p>
    <div class="seed-row">
      <input id="seed-input" value="${esc(seed)}" aria-label="Run seed" maxlength="32">
      <button class="big-btn" data-action="start">Begin the climb</button>
      ${hasSave() ? '<button class="ghost-btn" data-action="continue">Continue run</button>' : ''}
    </div>
    <div class="howto">
      <span><span class="kbd">1</span>–<span class="kbd">0</span> play cards</span>
      <span><span class="kbd">Space</span> end turn</span>
      <span><span class="kbd">D</span> view deck</span>
      <span><span class="kbd">H</span> help</span>
      <span>Same seed = same harbor</span>
    </div>
  </main>`;
}

function renderEnd() {
  const victory = endState.victory;
  const s = run.stats;
  return `<main class="screen choice-screen">
    <div class="title-hero" style="width:150px">${heroArt()}</div>
    <h2 style="font-size:52px">${victory ? 'THE LIGHT BURNS AGAIN' : 'THE TIDE TAKES YOU'}</h2>
    <p class="lede">${victory
      ? 'The Drowned Lighthouse shudders, sighs, and lights. Ships you will never see turn safely home. The harbor is glass no longer — it is a window, and the dawn is coming through.'
      : `On step ${Math.min(run.floor, 9)} of 9, the lantern gutters out. The harbor keeps your deck, your relics, and your name — for the next keeper to find.`}</p>
    <div class="end-stats">
      <div class="end-stat panel"><div class="v">${Math.min(run.floor, 9)}/9</div><div class="k">STEPS CLIMBED</div></div>
      <div class="end-stat panel"><div class="v">${s.fights}</div><div class="k">FIGHTS</div></div>
      <div class="end-stat panel"><div class="v">${s.cardsPlayed}</div><div class="k">CARDS PLAYED</div></div>
      <div class="end-stat panel"><div class="v">${s.damageDealt}</div><div class="k">DAMAGE DEALT</div></div>
      <div class="end-stat panel"><div class="v">${run.deck.length}</div><div class="k">FINAL DECK</div></div>
      <div class="end-stat panel"><div class="v">${run.relics.length}</div><div class="k">RELICS</div></div>
    </div>
    <p style="color:var(--muted)">Seed: ${esc(run.seed)}</p>
    <div style="display:flex;gap:14px">
      <button class="big-btn" data-action="start">New run</button>
      <button class="ghost-btn" data-action="title">Title screen</button>
    </div>
  </main>`;
}

function overlayHtml() {
  if (!overlay) return '';
  if (overlay === 'help') {
    return `<div class="overlay"><div class="sheet panel">
      <h2>HOW TO PLAY</h2>
      <p>You are the <b>Lantern Keeper</b>. Climb the branching map of harbor steps, fight the drowned things,
      draft a stronger <b>deck</b>, and defeat <b>The Drowned Lighthouse</b> at the top. If your HP reaches 0, the run ends.</p>
      <ul>
        <li><b>Energy</b> (the amber orb) refills each turn. Cards cost Energy; unspent Energy is lost.</li>
        <li>Each turn you draw 5 cards. Your <b>hand</b> is discarded at end of turn; the <b>draw pile</b> reshuffles from the discard.</li>
        <li>The badge above each enemy is its <b>intent</b> — exactly what it will do next. Plan around it.</li>
        <li><b>Block</b> absorbs damage and expires at the start of the owner's turn.</li>
        <li><b>Soaked</b>: takes 50% more attack damage. <b>Dimmed</b>: deals 25% less. <b>Frail</b>: gains 25% less Block.
            <b>Burn</b>: loses HP at turn start, ignoring Block. <b>Might</b>: +1 damage per hit.</li>
        <li>After each fight, draft <b>1 of 3 cards</b> (or skip). Elites and treasure give <b>relics</b>.
            Shops sell cards, relics and card removal. Rest sites heal or upgrade a card.</li>
      </ul>
      <p><span class="kbd">1</span>–<span class="kbd">0</span> play/select a card · <span class="kbd">←</span><span class="kbd">→</span> choose target ·
      <span class="kbd">Enter</span> confirm · <span class="kbd">Space</span>/<span class="kbd">E</span> end turn ·
      <span class="kbd">Esc</span> cancel · <span class="kbd">D</span> deck · <span class="kbd">H</span> help</p>
      <div class="close-row"><button class="big-btn" data-action="close-overlay">Back to the climb</button></div>
    </div></div>`;
  }
  if (overlay === 'deck') {
    const inCombat = screen === 'combat' && combat;
    const cards = inCombat
      ? [...combat.drawPile, ...combat.hand, ...combat.discard, ...combat.exhaust]
      : run.deck;
    return `<div class="overlay"><div class="sheet panel">
      <h2>YOUR DECK (${cards.length} CARDS)</h2>
      <p>${inCombat ? 'Every card in this fight: draw pile, hand, discard and exhaust.' : 'Every card you carry up the steps.'}</p>
      <div class="deck-grid" style="max-height:56vh">${cards.map((card) => cardHtml(card, { static: true })).join('')}</div>
      <div class="close-row"><button class="big-btn" data-action="close-overlay">Close (D)</button></div>
    </div></div>`;
  }
  return '';
}

function render() {
  let html = '';
  if (screen === 'title') html = renderTitle();
  else if (screen === 'map') html = renderMap();
  else if (screen === 'combat') html = renderCombat();
  else if (screen === 'reward') html = renderReward();
  else if (screen === 'treasure') html = renderTreasure();
  else if (screen === 'shop') html = renderShop();
  else if (screen === 'rest') html = renderRest();
  else if (screen === 'rest-upgrade') html = renderRestUpgrade();
  else if (screen === 'event') html = renderEvent();
  else if (screen === 'end') html = renderEnd();
  app.innerHTML = html + overlayHtml();
  flushFloats();
}

// ---------------------------------------------------------------- actions
function selectOrPlayCard(index) {
  const c = combat;
  if (!c || c.busy || c.over) return;
  const card = c.hand[index];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  if (cardCost(card) > c.energy) { toast(`Need ${cardCost(card)} Energy — you have ${c.energy}.`); return; }
  if (def.target === 'enemy') {
    c.selected = c.selected === index ? -1 : index;
    const first = c.enemies.findIndex((e) => e.hp > 0);
    c.targetCursor = first;
    sfx.card();
    render();
  } else {
    playCard(index, -1);
  }
}

const actions = {
  start() {
    const input = document.getElementById('seed-input');
    const seed = (input && input.value.trim()) || randomSeedWord();
    newRun(seed);
    startAmbient();
    showMap();
  },
  continue() { if (loadRun()) { startAmbient(); showMap(); } },
  title() { screen = 'title'; render(); },
  node(el) { enterNode(el.dataset.index); },
  card(el) { selectOrPlayCard(Number(el.dataset.index)); },
  'end-turn'() { endTurn(); },
  help() { overlay = 'help'; render(); },
  deck() { if (run) { overlay = overlay === 'deck' ? null : 'deck'; render(); } },
  'close-overlay'() { overlay = null; render(); },
  mute() { setMuted(!isMuted()); if (!isMuted()) startAmbient(); render(); },
  'reward-card'(el) {
    const card = rewardState.cards[Number(el.dataset.index)];
    run.deck.push({ ...card });
    if (rewardState.relic) run.relics.push(rewardState.relic.id);
    toast(`${cardName(card)} added to your deck.`);
    sfx.coin();
    showMap();
  },
  'reward-skip'() {
    if (rewardState.relic) run.relics.push(rewardState.relic.id);
    showMap();
  },
  'treasure-claim'() {
    if (rewardState.relic) run.relics.push(rewardState.relic.id);
    else gainGold(rewardState.gold);
    sfx.coin();
    showMap();
  },
  'shop-card'(el) {
    const offer = shopStock.cards[Number(el.dataset.index)];
    if (offer.sold) return;
    if (run.gold < offer.price) { toast('Not enough gold.'); return; }
    run.gold -= offer.price;
    offer.sold = true;
    run.deck.push({ ...offer.card });
    sfx.coin();
    saveRun();
    render();
  },
  'shop-relic'() {
    const offer = shopStock.relic;
    if (!offer || offer.sold) return;
    if (run.gold < offer.price) { toast('Not enough gold.'); return; }
    run.gold -= offer.price;
    offer.sold = true;
    run.relics.push(offer.relic.id);
    sfx.power();
    saveRun();
    render();
  },
  'shop-remove'() { shopStock.mode = 'remove'; render(); },
  'shop-back'() { shopStock.mode = 'buy'; render(); },
  'shop-remove-card'(el) {
    if (run.gold < shopStock.removalPrice) { toast('Not enough gold.'); return; }
    run.gold -= shopStock.removalPrice;
    const [gone] = run.deck.splice(Number(el.dataset.index), 1);
    shopStock.removed = true;
    shopStock.mode = 'buy';
    toast(`${cardName(gone)} fed to the stove.`);
    saveRun();
    render();
  },
  'shop-leave'() { showMap(); },
  'rest-heal'() {
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    sfx.heal();
    showMap();
  },
  'rest-upgrade'() { screen = 'rest-upgrade'; render(); },
  'rest-back'() { screen = 'rest'; render(); },
  'rest-upgrade-card'(el) {
    const card = run.deck[Number(el.dataset.index)];
    card.upgraded = true;
    toast(`${cardName(card)} sharpened.`);
    sfx.power();
    showMap();
  },
  'event-choice'(el) {
    const choice = eventState.event.choices[Number(el.dataset.index)];
    eventState.result = choice.apply();
    if (run.hp <= 0) { loseRun(); return; }
    sfx.reward();
    saveRun();
    render();
  },
  'event-continue'() { showMap(); },
};

document.addEventListener('click', (event) => {
  const enemyEl = event.target.closest('[data-enemy]');
  if (enemyEl && screen === 'combat' && combat && combat.selected >= 0) {
    const target = Number(enemyEl.dataset.enemy);
    if (combat.enemies[target].hp > 0) playCard(combat.selected, target);
    return;
  }
  const el = event.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el);
});

document.addEventListener('keydown', (event) => {
  if (event.target && event.target.tagName === 'INPUT') {
    if (event.key === 'Enter') actions.start();
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'h') { overlay = overlay === 'help' ? null : 'help'; render(); return; }
  if (key === 'd' && run) { overlay = overlay === 'deck' ? null : 'deck'; render(); return; }
  if (key === 'escape') {
    if (overlay) { overlay = null; render(); }
    else if (combat && combat.selected >= 0) { combat.selected = -1; render(); }
    return;
  }
  if (screen !== 'combat' || !combat || overlay) return;
  if (/^[0-9]$/.test(key)) {
    const index = key === '0' ? 9 : Number(key) - 1;
    selectOrPlayCard(index);
  } else if (key === ' ' || key === 'e') {
    event.preventDefault();
    endTurn();
  } else if ((key === 'arrowleft' || key === 'arrowright') && combat.selected >= 0) {
    const alive = combat.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
    const at = alive.indexOf(combat.targetCursor);
    const next = alive[(at + (key === 'arrowright' ? 1 : -1) + alive.length) % alive.length];
    combat.targetCursor = next;
    toast(`Target: ${combat.enemies[next].name}`);
  } else if (key === 'enter' && combat.selected >= 0) {
    playCard(combat.selected, combat.targetCursor);
  }
});

// ---------------------------------------------------------------- screenshots
// ?shot=combat|map|reward|boss stages a real mid-run state with the game's own
// code, so the maker can photograph the game as it actually renders.
function stageShot(kind) {
  newRun('lantern-reef-7');
  run.hp = 54; run.gold = 137; run.floor = 4;
  run.relics = ['brass-compass', 'ember-flask', 'widows-lamp'];
  run.deck.push(
    { id: 'harpoon-throw', upgraded: true }, { id: 'breaker-wave', upgraded: false },
    { id: 'kindled-wick', upgraded: false }, { id: 'glass-shard', upgraded: true },
    { id: 'undertow', upgraded: false }, { id: 'storm-lantern', upgraded: false },
  );
  if (kind === 'map') {
    run.currentNode = run.map.rows[2][1].id;
    run.map.rows[0].forEach((n) => { n.done = n.id === run.map.rows[0][1].id; });
    run.map.rows[1].forEach((n) => { n.done = n.id === run.map.rows[1][0].id; });
    run.map.rows[2][1].done = true;
    // Guarantee a lit path upward from the staged node.
    const here = run.map.rows[2][1];
    if (!here.next.length) here.next = [run.map.rows[3][0].id];
    screen = 'map';
    render();
    return;
  }
  if (kind === 'reward') {
    rewardState = {
      kind: 'elite', gold: 47,
      cards: [{ id: 'lighthouse-beam', upgraded: false }, { id: 'glass-maelstrom', upgraded: false }, { id: 'chart-the-deep', upgraded: false }],
      relic: RELIC_BY_ID['anchor-charm'],
    };
    screen = 'reward';
    render();
    return;
  }
  const boss = kind === 'boss';
  if (boss) {
    run.hp = 61; run.gold = 203; run.floor = 9;
    run.relics = ['brass-compass', 'ember-flask', 'widows-lamp', 'anchor-charm', 'storm-ribbon'];
    run.deck.push({ id: 'final-bell', upgraded: false }, { id: 'drowned-crown', upgraded: true });
  }
  startCombat(boss ? 'boss' : 'battle', boss ? 8 : 4);
  // Stage a readable mid-fight: a full hand, statuses up, intents showing.
  const c = combat;
  c.turn = boss ? 5 : 3;
  c.banner = boss ? 'THE DROWNED LIGHTHOUSE' : 'TURN 3';
  c.hand = boss
    ? [{ id: 'final-bell', upgraded: false }, { id: 'salt-ward', upgraded: true }, { id: 'glass-shard', upgraded: true },
       { id: 'undertow', upgraded: false }, { id: 'watch-bell', upgraded: false }, { id: 'breaker-wave', upgraded: false }]
    : [{ id: 'harpoon-throw', upgraded: true }, { id: 'salt-ward', upgraded: false }, { id: 'glass-shard', upgraded: true },
       { id: 'undertow', upgraded: false }, { id: 'storm-lantern', upgraded: false }, { id: 'tidecall', upgraded: false }];
  c.drawPile = run.deck.slice(0, 8).map((x) => ({ ...x }));
  c.discard = run.deck.slice(8, 12).map((x) => ({ ...x }));
  c.energy = 3;
  c.player.block = 9;
  c.player.might = 2;
  c.log = [
    'You play <b>Kindled Wick</b>.',
    '<b>Tide Cultist</b> applies 2 soaked to you.',
    'You play <b>Breaker Wave</b>.',
  ];
  if (!boss) {
    c.enemies = [spawnEnemy(run.rng, 'tide-cultist', 4), spawnEnemy(run.rng, 'rust-eel', 4)];
    c.enemies[0].hp = 24; c.enemies[0].soaked = 2; c.enemies[0].burn = 3; c.enemies[0].might = 3;
    c.enemies[0].intent = { kind: 'attack', dmg: 11, label: 'Wave Lash' };
    c.enemies[1].hp = 19; c.enemies[1].block = 6; c.enemies[1].dimmed = 1;
    c.enemies[1].intent = { kind: 'attack', dmg: 4, hits: 3, label: 'Coil Strike' };
  } else {
    c.enemies[0].hp = 96;
    c.enemies[0].soaked = 2; c.enemies[0].burn = 4; c.enemies[0].might = 3;
    c.enemies[0].intent = { kind: 'attack', dmg: 20, label: 'Final Flash' };
    c.log = ['You play <b>Drowned Crown+</b>.', '<b>The Drowned Lighthouse</b> gains 3 Might.', 'You play <b>Glass Shard+</b>.'];
  }
  render();
}

// ---------------------------------------------------------------- boot
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else if (params.get('seed')) {
  newRun(params.get('seed'));
  showMap();
} else {
  screen = 'title';
  render();
}
