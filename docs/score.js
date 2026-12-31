function score(cells, n, options = {}) {
  const seen = new Set(),
    areas = [];
  let crowns = 0;
  cells.forEach(({ type }, i) => {
    if (seen.has(i) || type === 'empty' || type === 'castle') return;
    const list = [i];
    seen.add(i);
    let count = 0;
    for (const k of list) {
      count += cells[k].crowns;
      for (const v of [k - n, k + n, k - 1, k + 1]) {
        if (!seen.has(v) && cells[v]?.type === type && Math.abs((k % n) - (v % n)) <= 1) {
          list.push(v);
          seen.add(v);
        }
      }
    }
    crowns += count;
    areas.push({ type, crowns: count, list, points: list.length * count });
  });
  areas.sort((a, b) => b.points - a.points || b.list.length - a.list.length);
  const middle = cells[(n * n - 1) / 2]?.type === 'castle',
    full = seen.size === n * n - 1 && cells.some((c) => c.type === 'castle');
  const base = areas.reduce((a, b) => a + b.points, 0);
  return {
    areas,
    base,
    total: base + (middle && options.middle ? 10 : 0) + (full && options.full ? 5 : 0),
    middle,
    full,
    crowns,
    largest: Math.max(0, ...areas.map((a) => a.list.length)),
  };
}
if (typeof module !== 'undefined') module.exports = score;
