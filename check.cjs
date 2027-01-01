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

  const original = img.data.slice();
  // A pale meadow center lacks the castle's dark inset. A narrow strip
  // of glare on the yellow castle should not eliminate the real candidate.
  paint(4 * side, side, side, side, [140, 170, 43]);
  paint(4 * side + 39, side + 39, 34, 34, [225, 235, 170]);
  assert.equal(v.scan(img, bounds)[6].type, 'castle');
  paint(2 * side + 12, 2 * side, 12, side, [245, 245, 245]);
  const glare = v.scan(img, bounds);
  assert.equal(glare[6].type, 'castle');
  assert.equal(glare[3].type, 'grass');
  img.data.set(original);

  // Glare on wheat can be brighter than the castle emblem. Vary overall
  // exposure too, so a well-lit inset doesn't disqualify the real castle.
  paint(4 * side, side, side, side, [184, 119, 20]);
  paint(4 * side + 38, side + 38, 36, 36, [240, 240, 230]);
  assert.equal(v.scan(img, bounds)[6].type, 'castle');
  // A bright patch away from the middle of a field must not compete
  // with the centered emblem on the real starting square at B2.
  paint(4 * side, side, side, side, [184, 119, 20]);
  paint(4 * side + 60, side + 48, 16, 16, [245, 218, 79]);
  const patch = v.scan(img, bounds);
  assert.equal(patch[6].type, 'castle');
  assert.equal(patch[3].type, 'field');
  img.data.set(original);
  for (const exposure of [1.27, 1.35]) {
    img.data.set(original.map((value) => value * exposure));
    assert.equal(v.scan(img, bounds)[6].type, 'castle');
  }
  img.data.set(original);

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

  // In very warm light, three fields can look like the table beside
  // them. Dropping that partial row shifts the entire grid by a tile.
  paint(0, 0, size, size, [203, 138, 57]);
  paint(side, side, 3 * side, side, [178, 102, 0]);
  paint(side, side, side, side, [178, 102, 18]);
  paint(side, 2 * side, 5 * side, 4 * side, [71, 84, 38]);
  paint(5 * side, 5 * side, side, side, [125, 77, 14]);
  // The bright part of the emblem sits slightly above the tile center.
  paint(3 * side, 3 * side, side, side, [149, 85, 5]);
  paint(3 * side + 38, 3 * side + 32, 36, 19, [227, 165, 18]);
  // Only A1 has both the light outline and the deep red band.
  for (const x of [side, 2 * side, 3 * side]) {
    paint(x + 14, side + 12, 16, 21, [235, 175, x === 2 * side ? 64 : 115]);
    paint(x + 16, side + 14, 12, 8, [238, 155, 3]);
    paint(x + 16, side + 22, 12, 9, [185, x === 3 * side ? 78 : 39, 7]);
  }
  const [board] = v.locate(img);
  for (const i of [0, 1]) assert.ok(Math.abs(board.corners[i][1] - side) < 6);
  const warm = v.scan(img, board.corners);
  assert.deepEqual(warm.slice(0, 5).map((c) => c.type), ['field', 'field', 'field', 'empty', 'empty']);
  assert.equal(warm[12].type, 'castle');
  assert.equal(warm[24].type, 'swamp');
  assert.deepEqual(warm.slice(0, 3).map((c) => c.crowns), [1, 0, 0]);
  assert.equal(score(warm, 5, { middle: true, full: true }).total, 13);
  for (let turn = 1; turn < 4; turn++) {
    const corners = board.corners.slice(turn).concat(board.corners.slice(0, turn));
    assert.equal(v.scan(img, corners)[12].type, 'castle');
  }
  console.log('Partial wheat row, yellow castle and warm crown checks passed');
}

// Warm light makes a wooden table as saturated as wheat. The right edge
// is cut off partway through a column, leaving only internal seams to fit.
for (const n of [5, 7]) {
  const side = 100,
    left = 100,
    top = 140;
  const width = left + n * side - 44,
    height = 2 * top + n * side;
  const image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  const terrain = [
    ['field', [220, 139, 3]],
    ['mine', [60, 35, 19]],
    ['grass', [178, 160, 4]],
    ['forest', [94, 104, 51]],
    ['water', [65, 114, 172]],
    ['swamp', [156, 105, 42]],
  ];
  const expected = (i, j) =>
    i === 1 && j === 1 ? ['castle', [216, 56, 132]] : terrain[(i + j) % terrain.length];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = Math.floor((x - left) / side),
        j = Math.floor((y - top) / side);
      const rgb = i < 0 || j < 0 || j >= n ? [216, 152, 81] : expected(i, j)[1];
      image.data.set(rgb, 4 * (y * width + x));
    }
  const boards = v.locate(image, n);
  assert.equal(boards.length, 1);
  const { corners } = boards[0];
  for (const i of [1, 2]) assert.ok(Math.abs(corners[i][0] - (left + side * n)) < 8);
  const cells = v.scan(image, corners, n);
  cells.forEach((cell, index) => {
    const x = index % n,
      y = Math.floor(index / n);
    assert.equal(cell.type, expected(x, y)[0]);
    assert.equal(cell.crowns, 0);
    if (x === n - 1) assert.match(cell.note, /outside photo/);
  });
}
console.log('Warm tabletop, shadowed terrain and clipped grid checks passed');

// Glare on a lake must not compete with a green castle. In the cropped
// column only a field with evidence of a mill merits an estimated crown.
{
  const width = 450,
    height = 500;
  const image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  function block(x, y, w, h, rgb) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) image.data.set(rgb, 4 * (j * width + i));
  }
  block(0, 0, width, height, [24, 103, 190]);
  block(22, 22, 43, 43, [240, 240, 240]);
  block(200, 200, 100, 100, [40, 79, 43]);
  block(237, 237, 26, 26, [155, 189, 100]);
  block(400, 0, 50, 200, [209, 154, 15]);
  block(410, 130, 35, 40, [70, 25, 40]);
  const cells = v.scan(image, [
    [0, 0],
    [500, 0],
    [500, 500],
    [0, 500],
  ]);
  assert.equal(cells[0].type, 'water');
  assert.equal(cells[12].type, 'castle');
  assert.equal(cells[4].crowns, 0);
  assert.equal(cells[9].crowns, 1);
  assert.match(cells[9].note, /estimated crown/);
}
console.log('Lake glare, green castle and cropped mill checks passed');

// A textured table can reach the frame on all sides. Fit the interior
// before attempting to extend any edge. Only the table changes here.
for (const n of [5, 7]) {
  const width = n * 100 + 140;
  const image = { width, height: width, data: new Uint8ClampedArray(width * width * 4) };
  const colors = [
    [209, 155, 12],
    [50, 50, 65],
    [160, 180, 35],
    [35, 126, 95],
    [24, 103, 190],
    [153, 115, 96],
  ];
  const types = ['field', 'mine', 'grass', 'forest', 'water', 'swamp'];
  for (const [table, noise] of [
    [[120, 120, 125], 20],
    [[190, 140, 100], 20],
    [[216, 152, 81], 10],
    [[190, 120, 85], 0],
  ]) {
    let seed = 13;
    for (let y = 0; y < width; y++)
      for (let x = 0; x < width; x++) {
        const i = Math.floor((x - 70) / 100),
          j = Math.floor((y - 70) / 100);
        seed = (1664525 * seed + 1013904223) >>> 0;
        const offset = noise * ((2 * seed) / 2 ** 32 - 1);
        const rgb =
          i < 0 || j < 0 || i >= n || j >= n
            ? table.map((c) => c + offset)
            : colors[(i + j) % colors.length];
        image.data.set(rgb, 4 * (y * width + x));
      }
    // One saturated wheat square alone must not trigger a correction.
    for (let y = 70; y < 170; y++)
      for (let x = 70; x < 170; x++) image.data.set([220, 139, 3], 4 * (y * width + x));
    const boards = v.locate(image, n);
    assert.equal(boards.length, 1);
    const { corners } = boards[0];
    for (const [i, [x, y]] of corners.entries()) {
      assert.ok(Math.abs(x - (i === 1 || i === 2 ? width - 70 : 70)) < 6);
      assert.ok(Math.abs(y - (i >= 2 ? width - 70 : 70)) < 6);
    }
    function verifyTerrain() {
      const grid = v.scan(image, corners, n);
      grid.forEach((cell, i) => {
        const expected = types[((i % n) + Math.floor(i / n)) % types.length];
        assert.equal(
          cell.type,
          expected,
          `${n}×${n} on ${table}, square ${i} expected ${expected} got ${cell.type}`,
        );
      });
    }
    verifyTerrain();
    if (n !== 5 || table[0] !== 216) continue;
    // Even a board with several saturated fields does not necessarily
    // need correction. Mix gray rock into mines to test split votes.
    for (const blue of [11, 8, 3]) {
      for (let y = 0; y < 500; y++)
        for (let x = 0; x < 500; x++) {
          const type = types[(Math.floor(x / 100) + Math.floor(y / 100)) % types.length];
          const k = 4 * ((y + 70) * width + x + 70);
          if (type === 'field') image.data[k + 2] = blue;
          if (type === 'mine' && (Math.floor(x / 4) + Math.floor(y / 4)) % 2)
            image.data.set([120, 118, 120], k);
        }
      verifyTerrain();
    }
  }
}
console.log('Textured table boundaries and neutral terrain checks passed');

// Neutral padding must never cast terrain votes. Use warm wheat and
// shadowed forest so the scanner applies the color correction.
for (const width of [550, 540]) {
  const image = { width, height: 700, data: new Uint8ClampedArray(width * 700 * 4) };
  const colors = [
    [220, 139, 3],
    [50, 50, 65],
    [74, 88, 52],
    [24, 103, 190],
    [150, 175, 32],
  ];
  for (let y = 0; y < 700; y++)
    for (let x = 0; x < width; x++) {
      const tile = Math.floor((x - 100) / 100);
      const rgb = tile < 0 || y < 100 || y >= 600 ? [190, 140, 100] : colors[tile];
      image.data.set(rgb, 4 * (y * width + x));
    }
  const [board] = v.locate(image, 5);
  const cells = v.scan(image, board.corners, 5);
  for (let i = 0; i < 25; i += 5) {
    assert.equal(cells[i + 1].type, 'mine');
    assert.equal(cells[i + 2].type, 'forest');
    assert.equal(cells[i + 4].type, 'grass');
    assert.match(cells[i + 4].note, /outside photo/);
  }
}
console.log('Partially visible terrain checks passed');
