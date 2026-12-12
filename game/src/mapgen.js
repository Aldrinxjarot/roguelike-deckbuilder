// The harbor steps: a branching map of rooms that ends at the boss.
// Rows climb from the pier (row 0) to the Drowned Lighthouse (last row).
export const NODE_META = {
  battle: { label: 'Battle', glyph: '✕', hue: 8 },
  elite: { label: 'Elite', glyph: '♛', hue: 350 },
  rest: { label: 'Rest Site', glyph: '☾', hue: 150 },
  shop: { label: 'Shop', glyph: '◉', hue: 46 },
  treasure: { label: 'Treasure', glyph: '◆', hue: 52 },
  event: { label: 'Strange Tide', glyph: '?', hue: 272 },
  boss: { label: 'BOSS', glyph: '☀', hue: 280 },
};

const ROWS = 9; // 8 climbable rows + boss

export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < ROWS - 1; r++) {
    const count = r === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let c = 0; c < count; c++) {
      row.push({ id: `${r}-${c}`, row: r, col: c, type: rollType(rng, r), next: [], done: false });
    }
    rows.push(row);
  }
  // Guarantees that make every run fair: a shop mid-climb, a rest before the boss,
  // a treasure somewhere, and elites only once the deck has grown.
  rows[3][rng.int(0, rows[3].length - 1)].type = 'shop';
  rows[ROWS - 2].forEach((n) => { n.type = 'rest'; });
  rows[5][rng.int(0, rows[5].length - 1)].type = 'treasure';
  rows[0].forEach((n) => { n.type = 'battle'; });

  // Wire each node to 1-2 nodes in the row above, then repair orphans so
  // every node is reachable and every path can reach the top.
  for (let r = 0; r < rows.length - 1; r++) {
    const here = rows[r];
    const above = rows[r + 1];
    here.forEach((node, i) => {
      const center = Math.round((i / Math.max(1, here.length - 1)) * (above.length - 1));
      const targets = new Set([clamp(center + rng.int(-1, 1), 0, above.length - 1)]);
      if (rng.chance(0.55)) targets.add(clamp(center + rng.pick([-1, 1]), 0, above.length - 1));
      node.next = [...targets].sort((a, b) => a - b).map((c) => above[c].id);
    });
    above.forEach((node, c) => {
      if (!here.some((n) => n.next.includes(node.id))) {
        const from = here[clamp(Math.round((c / Math.max(1, above.length - 1)) * (here.length - 1)), 0, here.length - 1)];
        from.next = [...new Set([...from.next, node.id])];
      }
    });
  }
  const boss = { id: 'boss', row: ROWS - 1, col: 0, type: 'boss', next: [], done: false };
  rows[rows.length - 1].forEach((n) => { n.next = ['boss']; });
  return { rows, boss, rowCount: ROWS };
}

function rollType(rng, row) {
  const table = [
    ['battle', 46], ['event', 16], ['rest', row >= 3 ? 12 : 4],
    ['shop', row >= 2 ? 9 : 0], ['elite', row >= 3 ? 13 : 0],
    ['treasure', row >= 4 ? 6 : 0],
  ];
  let total = table.reduce((s, [, w]) => s + w, 0);
  let roll = rng.next() * total;
  for (const [type, w] of table) { roll -= w; if (roll <= 0) return type; }
  return 'battle';
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function nodeById(map, id) {
  if (id === 'boss') return map.boss;
  for (const row of map.rows) for (const n of row) if (n.id === id) return n;
  return null;
}

export function reachableNodes(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  const cur = nodeById(map, currentId);
  return cur ? cur.next : [];
}
