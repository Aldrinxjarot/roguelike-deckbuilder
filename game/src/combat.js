// Combat arithmetic: damage, block, statuses. Pure functions where possible
// so the numbers on screen are always the numbers that resolve.
export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.might || 0);
  if (attacker.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.soaked > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function blockGain(base, who) {
  if (who.frail > 0) return Math.floor(base * 0.75);
  return base;
}

// Applies damage through block. Returns { dealt, blocked, killed }.
export function dealDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const dealt = amount - blocked;
  target.hp = Math.max(0, target.hp - dealt);
  return { dealt, blocked, killed: target.hp <= 0 };
}

export function applyStatus(who, status, amount) {
  if (!amount) return;
  who[status] = (who[status] || 0) + amount;
}

// Burn ticks at the start of the owner's turn, ignores block, then fades by 1.
export function tickBurn(who) {
  if (!who.burn) return 0;
  const dmg = who.burn;
  who.hp = Math.max(0, who.hp - dmg);
  who.burn = Math.max(0, who.burn - 1);
  return dmg;
}

// Timed statuses fade at the end of the owner's turn.
export function fadeStatuses(who) {
  for (const key of ['soaked', 'dimmed', 'frail']) {
    if (who[key] > 0) who[key] -= 1;
  }
}

export function statusChips(who) {
  const chips = [];
  if (who.block > 0) chips.push({ label: `Block ${who.block}`, kind: 'block', title: 'Block absorbs damage. It expires at the start of the owner turn.' });
  if (who.might) chips.push({ label: `Might ${who.might}`, kind: 'buff', title: 'Attacks deal +1 damage per hit for each Might.' });
  if (who.soaked > 0) chips.push({ label: `Soaked ${who.soaked}`, kind: 'debuff', title: 'Takes 50% more attack damage.' });
  if (who.dimmed > 0) chips.push({ label: `Dimmed ${who.dimmed}`, kind: 'debuff', title: 'Deals 25% less attack damage.' });
  if (who.frail > 0) chips.push({ label: `Frail ${who.frail}`, kind: 'debuff', title: 'Gains 25% less Block.' });
  if (who.burn > 0) chips.push({ label: `Burn ${who.burn}`, kind: 'burn', title: 'Loses this much HP at the start of its turn, ignoring Block, then Burn fades by 1.' });
  return chips;
}
