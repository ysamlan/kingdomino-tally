const assert = require('node:assert/strict');
const score = require('./docs/score.js');
const v = require('./docs/vision.js');
const blank = (n) => Array.from({ length: n * n }, () => ({ type: 'empty', crowns: 0 }));
for (const n of [5, 7]) {
  const cells = blank(n),
    center = (n * n - 1) / 2;
  cells[center] = { type: 'castle', crowns: 0 };
  cells[n - 1] = { type: 'field', crowns: 1 };
  cells[n] = { type: 'field', crowns: 1 };
  cells[n + 2] = { type: 'forest', crowns: 3 };
  cells[1] = { type: 'forest', crowns: 0 };
  assert.equal(score(cells, n).total, 5);
  assert.equal(score(cells, n, { middle: true, full: true }).total, 15);
  cells[2] = { type: 'forest', crowns: 1 };
  assert.equal(score(cells, n).total, 14);
  for (const cell of cells) if (cell.type === 'empty') cell.type = 'water';
  assert.equal(score(cells, n, { middle: true, full: true }).total, 29);
  assert.equal(score(cells, n).crowns, 6);
}
const corners = [
  [40, 40],
  [580, 70],
  [640, 480],
  [25, 460],
];
const map = v.project(corners);
for (const [i, p] of [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
].entries())
  assert.ok(Math.hypot(...map(...p).map((x, j) => x - corners[i][j])) < 0.001);
for (const table of [234, 30]) {
  const image = { width: 900, height: 550, data: new Uint8ClampedArray(900 * 550 * 4).fill(table) };
  for (const x of [30, 480])
    for (let y = 75; y < 475; y++)
      for (let i = x; i < x + 390; i++) image.data.set([35, 100, 80, 255], 4 * (i + y * 900));
  assert.equal(v.locate(image).length, 2);
}
console.log('Grid, scoring, bonus and multi-board checks passed');
// A cropped 5x5 kingdom with a missing domino at the corner.
// Orthogonal gaps split otherwise identical terrain and the castle can move.
const irregular = blank(5);
for (let i = 0; i < 25; i++) irregular[i] = { type: 'water', crowns: 0 };
irregular[3] = { type: 'empty', crowns: 0 };
irregular[4] = { type: 'empty', crowns: 0 };
irregular[6] = { type: 'castle', crowns: 0 };
irregular[0].crowns = 2;
assert.equal(score(irregular, 5, { middle: true, full: true }).total, 44);
const gap = blank(7);
for (const i of [0, 1, 2, 4, 5, 6]) gap[i] = { type: 'forest', crowns: 0 };
gap[0].crowns = 2;
gap[4].crowns = 1;
gap[24] = { type: 'castle', crowns: 0 };
assert.equal(score(gap, 7, { full: true }).total, 9);
assert.equal(score(gap, 7, { middle: true, full: true }).total, 19);
// A real scanner pass over a synthetic 7x7 grid with two gaps.
const w = 700,
  data = new Uint8ClampedArray(w * w * 4);
for (let y = 0; y < w; y++)
  for (let x = 0; x < w; x++) {
    const i = 7 * Math.floor(y / 100) + Math.floor(x / 100);
    data.set(
      i < 2 ? [226, 205, 190, 255] : i === 24 ? [220, 63, 143, 255] : [35, 126, 95, 255],
      4 * (y * w + x),
    );
  }
const grid = v.scan(
  { data, width: w, height: w },
  [
    [0, 0],
    [w, 0],
    [w, w],
    [0, w],
  ],
  7,
);
assert.equal(grid.length, 49);
assert.equal(grid.filter((c) => c.type === 'empty').length, 2);
assert.equal(grid[24].type, 'castle');
assert.equal(score(grid, 7).largest, 46);
console.log('Irregular boards and 7x7 image scan passed');

// Test both the shape of the older crown bands and the base-game limits.
// Use synthetic color blocks so no photographs or printed artwork are needed.
{
  const side = 112,
    size = 7 * side;
  const img = { width: size, height: size, data: new Uint8ClampedArray(size * size * 4) };
  function paint(x, y, width, height, rgb) {
    for (let j = y; j < y + height; j++)
      for (let i = x; i < x + width; i++) img.data.set([...rgb, 255], 4 * (j * size + i));
  }
  const wood = [210, 168, 124];
  paint(0, 0, size, size, wood);
  paint(side, side, 5 * side, 5 * side, [35, 126, 95]);
  paint(3 * side, 4 * side, side, side, wood);
  paint(5 * side, 3 * side, side, side, wood);
  paint(2 * side, 2 * side, side, side, [166, 107, 35]);
  paint(2 * side + 39, 2 * side + 39, 34, 34, [240, 202, 142]);
  const bounds = [
    [1, 1],
    [6, 1],
    [6, 6],
    [1, 6],
  ].map((pair) => pair.map((x) => x * side));
  const result = v.scan(img, bounds);
  assert.equal(result[6].type, 'castle');
  assert.deepEqual(
    result.flatMap((cell, i) => (cell.type === 'empty' ? [i] : [])),
    [14, 17],
  );

  function band(x, y) {
    const white = [240, 240, 240];
    paint(x - 10, y - 9, 21, 8, [230, 189, 35]);
    paint(x - 10, y - 1, 21, 3, white);
    for (const dx of [-12, 10]) paint(x + dx, y - 12, 3, 12, white);
  }
  paint(2 * side, side, side, side, [50, 50, 65]);
  // The blue and dark patches also match the first pass's castle heuristic.
  paint(2 * side, side + 65, side, 40, [10, 90, 180]);
  for (const offset of [22, 52]) {
    band(side + offset, side + 23);
    band(2 * side + offset, side + 23);
  }
  band(2 * side + 82, side + 23);
  const classic = v.scan(img, bounds);
  assert.equal(classic[6].type, 'castle');
  assert.equal(classic[0].type, 'forest');
  assert.equal(classic[0].crowns, 1);
  assert.equal(classic[1].type, 'mine');
  assert.equal(classic[1].crowns, 3);
  assert.ok(classic[0].note);
  assert.equal(classic[2].crowns, 0);
  const rotated = v.scan(img, [...bounds.slice(1), bounds[0]]);
  assert.equal(rotated[16].type, 'castle');
  assert.equal(rotated[20].crowns, 1);
  assert.equal(rotated[15].crowns, 3);
  console.log('Off-center castle, tabletop gaps and classic crown checks passed');
}
