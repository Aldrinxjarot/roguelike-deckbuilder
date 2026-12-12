// Seeded randomness: every run is reproducible from its seed word.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || 'glass-harbor');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let state = hashSeed(seedText) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    shuffle(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    sample(list, n) { return this.shuffle(list).slice(0, n); },
  };
}

export function randomSeedWord(rng) {
  const a = ['amber', 'brine', 'cobalt', 'dusk', 'ember', 'frost', 'gale', 'harbor', 'iron', 'kelp', 'lantern', 'mist', 'onyx', 'pearl', 'quartz', 'reef', 'salt', 'tide', 'velvet', 'willow'];
  const b = ['anchor', 'bell', 'compass', 'drift', 'flare', 'gull', 'haven', 'isle', 'keel', 'light', 'moor', 'net', 'oar', 'pier', 'quay', 'rope', 'sail', 'shoal', 'vault', 'wave'];
  const r = rng || makeRng(String(Date.now()));
  return `${r.pick(a)}-${r.pick(b)}-${r.int(10, 99)}`;
}
