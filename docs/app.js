const $ = (q) => document.querySelector(q),
  main = $('main'),
  modal = $('dialog');
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const paths = {
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  history: 'M3 4v5h5M3 9a9 9 0 1 1 1 8M12 7v5l4 2',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3l-1 1v1m0 3v.15',
  edit: 'M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
  close: 'M5 5l14 14M5 19 19 5',
  board: 'M3 3h18v18H3zM3 12h18M12 3v18',
  plus: 'M12 4v16M4 12h16',
  undo: 'M9 5 3 11l6 6M3 11h12a6 6 0 0 1 6 6v2',
  photo: 'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h1',
  crop: 'M6 3v15h15M3 6h15v15',
  back: 'M20 12H4m7-7-7 7 7 7',
  check: 'M4 12l5 5L20 6',
};
const icon = (id, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
const crown = `<svg width="19" height="19" viewBox="0 0 32 28" aria-hidden="true"><path d="M5 22 2 6l8 6L16 2l6 10 8-6-3 16Z" fill="#ffcd51" stroke="#784715" stroke-width="2" stroke-linejoin="round"/><path d="M6 25h20" stroke="#784715" stroke-width="3" stroke-linecap="round"/><path d="M8 18h16" stroke="#fff4ad" stroke-width="2"/></svg>`;
const tree = (x, y, s, fill) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#68472b" stroke-width="4" d="M0 0v-16"/><path fill="${fill}" d="M0-49 15-21h-5l9 14h-38l9-14h-5Z"/><path fill="#102d3440" d="M0-49 15-21h-5l9 14H0Z"/></g>`;
const types = {
  field: [
    'Wheat',
    '#eec365',
    '<path fill="#d7a142" d="M0 70Q50 39 100 55V100H0Z"/><path fill="#ffdc83" d="M0 50Q40 52 100 86V100H0Z"/>' +
      [29, 49, 69]
        .map(
          (x, i) =>
            `<g transform="translate(${x},${i == 1 ? 11 : 19})"><path stroke="#935717" stroke-width="3" d="M0 12v39"/><path fill="#ae681d" d="M0 0Q-9 10 0 16Q9 10 0 0M-11 12Q-10 25-1 26L-1 19ZM11 12Q10 25 1 26L1 19ZM-11 24Q-10 37-1 38L-1 31ZM11 24Q10 37 1 38L1 31Z"/></g>`,
        )
        .join(''),
  ],
  forest: [
    'Forest',
    '#609c75',
    '<path fill="#447f5b" d="M0 63Q40 36 100 58V100H0Z"/>' +
      tree(28, 65, 0.93, '#235849') +
      tree(71, 64, 1, '#2a6653') +
      tree(49, 73, 1.25, '#a3c45e'),
  ],
  water: [
    'Lake',
    '#62b5c7',
    '<path fill="#4399b5" d="M0 49Q20 36 44 48T100 42V100H0Z"/><g stroke="#def3dc" stroke-width="4" fill="none" stroke-linecap="round"><path d="M18 32q8 7 16 0t16 0 16 0M36 49q8 7 16 0t16 0 16 0M16 66q8 7 16 0t16 0 16 0"/></g>',
  ],
  grass: [
    'Grassland',
    '#b5cd6f',
    '<path fill="#8eb753" d="M0 73Q45 40 100 46V100H0Z"/><g stroke="#557d39" stroke-width="3"><path d="M28 61V40M54 56V23M73 68V47"/></g>' +
      [
        [28, 40],
        [54, 23],
        [73, 47],
      ]
        .map(
          ([x, y]) =>
            `<g transform="translate(${x} ${y})"><path stroke="#fffbe5" stroke-linecap="round" stroke-width="9" d="M0-7V7M-7 0H7"/><circle r="5" fill="#f2ae2e"/></g>`,
        )
        .join(''),
  ],
  swamp: [
    'Swamp',
    '#b89975',
    '<path fill="#947354" d="M0 67q50-24 100 0v33H0Z"/><ellipse fill="#708676" cx="47" cy="60" rx="38" ry="12"/><path stroke="#ead7a6" stroke-width="2" d="M18 61h18m5 5h28"/><path stroke="#5d632e" stroke-width="4" d="M40 61 29 30M52 59V22M60 57l11-19"/><path stroke="#614031" stroke-width="8" stroke-linecap="round" d="M30 31 27 22M52 26V14M70 41l4-10"/>',
  ],
  mine: [
    'Mine',
    '#77768a',
    '<path fill="#494a60" d="M0 72 33 24l13 14 17-25 37 60v27H0Z"/><path fill="#c5c1c5" d="m18 46 15-22 13 14-12-3-5 9-4-4zm29-10 16-23 17 28-15-11-3 6-8-5Z"/><path fill="#303247" stroke="#cc9866" stroke-width="5" d="M35 70V46h32v24M28 45h45"/>',
  ],
  castle: [
    'Castle',
    '#eaa38a',
    '<path fill="#95412d" d="M52 25V5l22 6-19 7v7Z"/><path fill="#fff1c9" d="M18 76V29h8v6h7v-6h8v15h18V29h8v6h7v-6h8v47Z"/><path fill="#76443a" d="M41 76V61a9 9 0 1 1 18 0v15M26 44h6v11h-6zm41 0h6v11h-6Z"/>',
  ],
  empty: [
    'Empty',
    '#ebeade',
    '<path d="M38 50h24M50 38v24" stroke="#a2a78f" stroke-width="4" stroke-linecap="round"/>',
  ],
};
const art = (t) => `<svg viewBox="0 0 100 100" aria-hidden="true">${types[t][2]}</svg>`;
const button = (action, title, symbol = '', cls = '') =>
  `<button class="${cls}" data-act="${action}">${symbol ? icon(symbol) : ''}${title}</button>`;
document.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
let manualGrid = false;
let game = null,
  seat = 0,
  size = 5,
  photoList = [],
  undo = [],
  focusArea = -1,
  cellIndex,
  worker,
  busy = false,
  task = 0,
  failed = false,
  queue = [];
const historyKey = 'kingdomino-tally-1';
const historyList = () => {
  try {
    return JSON.parse(localStorage.getItem(historyKey)) || [];
  } catch {
    return [];
  }
};
function save() {
  try {
    localStorage.setItem(
      historyKey,
      JSON.stringify([game, ...historyList().filter((g) => g.id !== game.id)].slice(0, 50)),
    );
    failed = false;
  } catch {
    failed = true;
  }
}
function popup(title, content, cls = '') {
  modal.className = cls;
  modal.innerHTML = `<div class="panelTitle"><h2 id="dlgTitle">${title}</h2><button aria-label="Close" data-act="close" class="close">${icon('close')}</button></div>${content}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function cancel() {
  worker?.terminate();
  task++;
  busy = false;
  queue = [];
}
function home() {
  cancel();
  game = null;
  photoList = [];
  undo = [];
  seat = 0;
  focusArea = -1;
  modal.close();
  main.innerHTML = `<section class="paper hero"><img src="valley.webp" alt=""><div class="start"><h1>Score your kingdom</h1><p>Photograph your board to count crowns and score each territory. Fit all four corners in the frame.</p>
 <div class="actions">${button('camera', 'Take photo', 'camera', 'btn primary')}${button('photos', 'Upload photos', 'upload', 'btn')}</div>
 <div class="options">${button('manual', 'Enter manually', 'edit')}${button('sample', 'Try a sample', 'board')}</div></div></section>
 <div class="row homeBelow"><span class="hint">Board size</span><div class="seg">${[5, 7].map((n) => button('size/' + n, n + ' × ' + n, '', n == size ? 'active' : '')).join('')}</div></div>
 <label class="manual-grid"><input type="checkbox" id="irregular" ${manualGrid ? 'checked' : ''}> Set corners by hand for irregular boards</label>
 <footer class="row foot">
   <p class="row">${icon('lock', 15)} Photos stay on this device</p>
   <a href="https://github.com/ysamlan/kingdomino-tally" target="_blank" rel="noopener noreferrer">View on GitHub</a>
 </footer>`;
  window.scrollTo(0, 0);
}
function help() {
  popup(
    'How to use',
    `<h3>Take a photo</h3><p>Use a plain, contrasting table and soft light. Remove the castle tower if you can. Keep all four corners in view and leave space between kingdoms. A separate photo per player is most reliable. Choose 7 × 7 before scanning a Mighty Duel board.</p>
 <h3>Irregular shapes</h3><p>Choose Set corners by hand, then photograph one kingdom. Place the grid over the full 5 × 5 or 7 × 7 footprint, even where a corner is missing. Check the castle and tap any unfilled square to mark it Empty. If the kingdom could fit more than one way, confirm its placement before applying the center bonus.</p><h3>Check the scan</h3><p>Tap any square to compare it with the photo. A ? marks a reading to review. Use Adjust grid to line up the four corners with the entire square, including empty spaces. For missed players, add the same image again and adjust the grid.</p>
 <h3>Count points</h3><p>Each connected territory scores its area times its crowns. Only sides connect. The castle and gaps score zero. Switch to Photo to see points on your board. Tap a score to highlight its territory. Switch back to Grid to edit squares. Optional bonuses apply to every player. Ties go to the largest territory, then the most crowns.</p>
 <h3>Save and edit</h3><p>Changes save immediately on this device. History keeps up to 50 rounds, without photos. Opening a round lets you keep editing. Use Undo to step back during a session.</p>
 <details><summary>Credits and licenses</summary><p>Unofficial companion for Kingdomino by Bruno Cathala, published by Blue Orange. <a href="https://blueorangegames.eu/wp-content/uploads/2025/01/Kingdomino-V2-rules-UK.pdf">Game rules</a>. Original code under <a href="LICENSE.txt">Apache 2.0</a>. <a href="NOTICE.txt">Notices</a>. <a href="dm-sans-license.txt">DM Sans</a> and <a href="crimson-pro-license.txt">Crimson Pro</a> under SIL OFL.</p></details>`,
  );
}
function blank(n) {
  return Array.from({ length: n * n }, (_, i) => ({
    type: i === (n * n - 1) / 2 ? 'castle' : 'empty',
    crowns: 0,
  }));
}
function begin() {
  if (!game)
    game = {
      id: Date.now(),
      date: new Date().toISOString(),
      options: { middle: false, full: false },
      players: [],
    };
}
const current = () => game.players[seat];
const nameOf = (p, i) => p.name || 'Player ' + (i + 1);
const tally = (p) => score(p.cells, p.n, game.options);
const coords = (i, n) => String.fromCharCode(65 + (i % n)) + (Math.floor(i / n) + 1);
function add(cells, pic = null, n = size) {
  begin();
  seat = game.players.length;
  game.players.push({ name: '', n, cells });
  photoList[seat] = pic;
  focusArea = -1;
  undo = [];
  save();
}
function sample() {
  const codes =
    size === 7
      ? 'f0 f1 f0 w0 w1 w0 y0 f0 f0 f1 g0 w0 w0 y0 s1 s0 f0 g2 w1 y1 y0 s0 m2 m0 c0 g0 y0 y0 s1 y0 y0 y1 g0 g0 g1 s0 s0 y0 f1 g0 m1 m0 w1 w0 w0 f0 f0 m0 m1'.split(
          ' ',
        )
      : 'f0 f1 f0 w0 w1 f0 f0 f1 g0 w0 s1 s0 c0 g2 w1 s0 m2 m0 g0 g0 s1 y0 y0 y1 y0'.split(' ');
  const key = { f: 'forest', w: 'water', s: 'swamp', m: 'mine', g: 'grass', y: 'field', c: 'castle' };
  add(
    codes.map((v) => ({ type: key[v[0]], crowns: +v[1] })),
    null,
    size,
  );
  render();
}
function historyView() {
  const list = historyList();
  popup(
    'History',
    list.length
      ? list
          .map(
            (g) =>
              `<div class="log between"><button data-act="open/${g.id}"><small>${new Date(g.date).toLocaleString()}</small><br>${g.players.map((p, i) => esc(nameOf(p, i)) + ' · ' + score(p.cells, p.n, g.options).total).join('<br>')}</button><button aria-label="Remove round" data-act="delete/${g.id}">${icon('close')}</button></div>`,
          )
          .join('')
      : '<p>Your rounds will appear here. Each edit saves automatically.</p>',
  );
}
function snapshot() {
  undo.push({ seat, player: structuredClone(current()), photo: photoList[seat] });
  if (undo.length > 25) undo.shift();
}
function winners() {
  const list = game.players
    .map((p, i) => ({ i, ...tally(p) }))
    .sort((a, b) => b.total - a.total || b.largest - a.largest || b.crowns - a.crowns);
  const top = list[0];
  return list
    .filter((s) => s.total === top.total && s.largest === top.largest && s.crowns === top.crowns)
    .map((s) => s.i);
}
// Keep the photograph in camera coordinates. Project the score labels and
// territory highlight with the same mapping used by the scanner and grid editor.
function photoBoard(pic, n, areas, chosen) {
  const { width, height } = pic.img;
  const map = Vision.project(pic.corners);
  const xs = pic.corners.map(([x]) => x),
    ys = pic.corners.map(([, y]) => y);
  const span = (values) => Math.max(...values) - Math.min(...values);
  const size = 1.12 * Math.max(span(xs), span(ys));
  // Leave room for estimated corners when a board runs off the photo.
  const w = Math.max(span(xs), Math.min(width, size)),
    h = Math.max(span(ys), Math.min(height, size));
  const start = (values, limit, length) =>
    Math.max(
      Math.min(0, ...values),
      Math.min(
        Math.max(limit, ...values) - length,
        (Math.min(...values) + Math.max(...values) - length) / 2,
      ),
    );
  const x = start(xs, width, w),
    y = start(ys, height, h);
  const point = (i, dx, dy) => map(((i % n) + dx) / n, (Math.floor(i / n) + dy) / n);
  let shade = '';
  if (chosen) {
    const cutouts = chosen.list.map((i) =>
      `M${point(i, 0, 0)}L${point(i, 1, 0)}L${point(i, 1, 1)}L${point(i, 0, 1)}Z`,
    );
    shade = `<path fill="#102d34" opacity=".62" fill-rule="evenodd" d="M${x} ${y}h${w}v${h}h${-w}Z${cutouts.join('')}"/>`;
  }

  const markers = areas.map((a, i) => {
    if (!a.points) return '';
    // A territory's centroid can fall in a different territory. Use the nearest
    // member square so even an L-shaped region has its label on the right tile.
    const centers = a.list.map((k) => point(k, 0.5, 0.5));
    const mean = (axis) => centers.reduce((sum, p) => sum + p[axis], 0) / centers.length;
    const cx = mean(0),
      cy = mean(1);
    const distance = ([u, v]) => Math.hypot(u - cx, v - cy);
    const [u, v] = centers.reduce((best, p) => (distance(p) < distance(best) ? p : best));
    return `<button data-act="area/${i}" class="mapScore" aria-pressed="${a === chosen}"
      aria-label="${types[a.type][0]}, ${a.points} points"
      style="left:${(100 * (u - x)) / w}%;top:${(100 * (v - y)) / h}%;--color:${types[a.type][1]}">${a.points}</button>`;
  });
  return `<div class="photoBoard${chosen ? ' highlight' : ''}">
    <svg viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="Board photo with territory scores">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#555"/><image width="${width}" height="${height}" href="${pic.url}"/>${shade}
    </svg>${markers.join('')}
  </div>`;
}

function editableGrid(p, chosen) {
  return `<div class="grid ${chosen ? 'highlight' : ''}" style="--n:${p.n}">${p.cells.map(({ type, crowns, note }, i) => `<button data-act="cell/${i}" class="cell ${note ? 'flag' : ''} ${chosen?.list.includes(i) ? 'lit' : ''}" style="--color:${types[type][1]}" aria-label="${coords(i, p.n)} ${types[type][0]}, ${crowns} ${crowns === 1 ? 'crown' : 'crowns'}${note ? ', ' + note : ''}">${art(type)}<span class="tokens">${crown.repeat(crowns)}</span></button>`).join('')}</div>`;
}

function render() {
  if (!game?.players.length) {
    home();
    return;
  }
  const p = current(),
    result = tally(p),
    pic = photoList[seat],
    multi = game.players.length > 1,
    leaders = winners(),
    flagged = p.cells.filter((t) => t.note);
  // Surface uncertain crowns even when glare was detected on an earlier tile.
  const review = flagged.find((t) => t.crowns) || flagged[0];
  const title = esc(nameOf(p, seat));
  const chosen = result.areas[focusArea];
  const showPhoto = !!pic?.showPhoto;
  const undoButton = `<button data-act="undo" ${undo.length ? '' : 'disabled'}>${icon('undo', 17)}Undo</button>`;
  const viewSwitch = `<div class="seg boardView" role="group" aria-label="Board view">
    <button data-act="view/grid" aria-pressed="${!showPhoto}" class="${showPhoto ? '' : 'active'}">${icon('board', 16)}Grid</button>
    <button data-act="view/photo" aria-pressed="${showPhoto}" class="${showPhoto ? 'active' : ''}">${icon('photo', 16)}Photo</button>
  </div>`;
  const area = (a, i) =>
    `<button data-act="area/${i}" class="area ${focusArea === i ? 'selected' : ''}"><i class="dot" style="--color:${types[a.type][1]}"></i><span>${types[a.type][0]}</span><small>${a.list.length} × ${a.crowns} ${crown}</small><b>${a.points}</b></button>`;
  const active = result.areas.filter((a) => a.points).length;
  let hint = 'Tap a square to edit';
  if (showPhoto) {
    hint = active ? 'Tap a score to highlight its territory' : 'Switch to Grid to edit squares';
    if (chosen) hint = `${types[chosen.type][0]} · ${chosen.list.length} × ${chosen.crowns} = ${chosen.points} pts`;
  }
  main.innerHTML = `<div class="between top"><h2>${multi ? 'Table scores' : 'Your kingdom'}</h2>${button('home', 'New round', 'plus')}</div>
 ${multi ? `<div class="tabs">${game.players.map((q, i) => button('seat/' + i, `${leaders.includes(i) ? crown : ''}<span>${esc(nameOf(q, i))}</span> ${tally(q).total}`, '', seat === i ? 'active' : '')).join('')}</div>` : ''}
 <div class="work"><section class="paper card">
 <div class="panelTitle"><button style="max-width:68%;padding:4px 0;overflow-wrap:anywhere" data-act="name"><h3>${title}</h3>${icon('edit', 17)}</button>${pic ? viewSwitch : undoButton}</div>
 ${showPhoto ? photoBoard(pic, p.n, result.areas, chosen) : editableGrid(p, chosen)}
 ${!p.cells.some((c) => c.type === 'castle') ? `<div class="warn">${showPhoto ? 'Switch to Grid, then tap' : 'Tap'} the starting square and choose Castle.</div>` : ''}
 ${review ? button('cell/' + p.cells.indexOf(review), 'Check ' + flagged.length + ' marked square' + (flagged.length > 1 ? 's' : '') + ' · ' + review.note, '', 'warn') : ''}
 <small class="boardHint">${hint}</small>
 ${pic ? `<div class="strip">${undoButton}${button('image', 'Full photo', 'photo')}${button('align', 'Adjust grid', 'crop')}</div>` : ''}
 <div class="between" style="margin-top:12px">${button('add', 'Add player', 'plus', 'btn')}<small>${failed ? 'Session only' : 'Autosaved'}</small></div>
 </section>
 <div><div class="heroScore between"><div><div class="eyebrow">${multi && leaders.includes(seat) ? (leaders.length > 1 ? 'Tied lead' : 'Leading score') : 'Total score'}</div><div class="stat">${result.crowns} crowns · ${result.areas.length} territories</div></div><div><b>${result.total}</b> pts</div></div>
 <section class="paper card"><div class="between"><h3>Territories</h3><small>Squares × crowns</small></div>
 <div class="areas">${result.areas.slice(0, active).map(area).join('') || '<p>Territories with crowns will score here.</p>'}</div>
 ${
   result.areas.length > active
     ? `<details ${focusArea >= active ? 'open' : ''}><summary>${result.areas.length - active} without crowns</summary>${result.areas
         .slice(active)
         .map((a, i) => area(a, i + active))
         .join('')}</details>`
     : ''
 }
 <div class="bonuses"><h3>Optional bonuses</h3>${[
   ['middle', 'Middle Kingdom', 10],
   ['full', 'Harmony', 5],
 ]
   .map(
     ([k, t, n]) =>
       `<label><input type="checkbox" data-option="${k}" ${game.options[k] ? 'checked' : ''}>${t}<b>${result[k] ? '+' + n : '—'}</b></label>`,
   )
   .join('')}</div>
 <small>${!result.middle ? 'Castle off center. ' : ''}${!result.full ? 'Incomplete board. ' : ''}${multi ? 'Bonuses apply to all players.' : ''}</small>
 </section>${multi ? button('remove', 'Remove player', '', 'full') : ''}</div></div>`;
  $('.tabs .active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function edit(i) {
  cellIndex = i;
  const p = current(),
    t = p.cells[i],
    pic = photoList[seat],
    non = ['castle', 'empty'].includes(t.type);
  popup(
    'Square ' + coords(i, p.n),
    `${pic ? '<canvas id="sampleTile" width="112" height="112"></canvas>' : ''}<p>${t.note || 'Choose terrain and crowns.'}<br><b>${tally(p).total} pts</b> · ${failed ? 'Session only' : 'Autosaved'}</p>
 <div class="palette" style="clear:both">${Object.entries(types)
   .map(
     ([k, [label, color]]) =>
       `<button data-act="type/${k}" style="--color:${color}" class="terrain ${t.type === k ? 'selected' : ''}">${art(k)}${label}</button>`,
   )
   .join('')}</div>
 <div class="row">${[0, 1, 2, 3].map((n) => `<button ${non ? 'disabled' : ''} data-act="num/${n}" class="number ${t.crowns === n ? 'selected' : ''}">${n} ${crown}</button>`).join('')}</div>
 ${button('done', t.note ? 'Confirm square' : 'Done', 'check', 'primary btn full')}`,
  );
  if (pic) {
    const c = $('#sampleTile').getContext('2d'),
      img = c.createImageData(112, 112);
    const rgb = Vision.tile(pic.img, Vision.project(pic.corners), i % p.n, Math.floor(i / p.n), p.n);
    for (let j = 0; j < 112 * 112; j++) {
      img.data.set(rgb.subarray(j * 3, 3 * j + 3), 4 * j);
      img.data[4 * j + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
}
function change(type, count) {
  const p = current(),
    old = p.cells[cellIndex];
  snapshot();
  if (type === 'castle')
    for (let i = 0; i < p.cells.length; i++) {
      if (p.cells[i].type === 'castle') p.cells[i] = { type: 'empty', crowns: 0 };
      if (p.cells[i].note === 'Set the castle location') p.cells[i].note = '';
    }
  p.cells[cellIndex] = {
    type: type || old.type,
    crowns: ['castle', 'empty'].includes(type) ? 0 : (count ?? old.crowns),
  };
  focusArea = -1;
  save();
  render();
  edit(cellIndex);
}
function loading() {
  busy = true;
  main.innerHTML = `<section class="paper loading"><div class="spin"></div><h2>Reading your kingdom</h2><p>Finding the grid, terrain and crowns…</p>${button('cancel', 'Cancel')}</section>`;
}
function stopScan() {
  cancel();
  modal.close();
  render();
}
function fail(reason) {
  stopScan();
  popup(
    'Scan interrupted',
    `<p>${reason}</p>${button('photos', 'Choose a photo', 'photo', 'btn full')}${button('manual', 'Enter manually', 'edit', 'full')}`,
  );
}
async function upload(files) {
  if (!files.length || busy) return;
  modal.close();
  queue = Array.from(files);
  await next();
}
async function next() {
  const id = ++task;
  if (!queue.length) {
    busy = false;
    render();
    window.scrollTo(0, 0);
    return;
  }
  loading();
  let file = queue.shift(),
    url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    if (task !== id) return;
    const c = document.createElement('canvas'),
      ratio = Math.min(1, 1536 / Math.max(im.naturalWidth, im.naturalHeight));
    c.width = Math.round(im.naturalWidth * ratio);
    c.height = Math.round(im.naturalHeight * ratio);
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const pic = { img, url: c.toDataURL('image/jpeg', 0.86) };
    if (manualGrid) pickCorners(pic);
    else analyze(pic, null, false);
  } catch {
    if (task === id) fail('Try a JPEG or PNG with the whole board visible.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
function analyze(pic, corners, replace) {
  loading();
  const id = ++task,
    n = replace ? current().n : size;
  worker = new Worker('worker.js');
  worker.onerror = () => {
    if (task === id) fail('The image reader could not start. Reload or enter a board by hand.');
  };
  worker.onmessage = ({ data }) => {
    if (task !== id) return;
    worker.terminate();
    worker = null;
    if (data.error) {
      fail('Try a smaller image or enter the board manually.');
      return;
    }
    if (!data.boards.length) {
      pickCorners(pic);
      return;
    }
    for (const board of data.boards) {
      const frame = { ...pic, corners: board.corners };
      if (replace) {
        snapshot();
        current().cells = board.cells;
        photoList[seat] = frame;
        focusArea = -1;
        save();
      } else add(board.cells, frame, n);
    }
    next();
  };
  worker.postMessage({ img: pic.img, corners, n });
}
function pickCorners(pic) {
  const { width: w, height: h } = pic.img,
    half = 0.4 * Math.min(w, h);
  pic.corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => [w / 2 + a * half, h / 2 + b * half]);
  adjust(pic, false);
}
function adjust(pic, replace) {
  const points = pic.corners.map((p) => p.slice()),
    n = replace ? current().n : size;
  popup(
    'Adjust grid',
    `<p>Drag the handles to the corners of the full ${n} × ${n} square. Include gaps.${replace ? ' Rescanning replaces this board’s edits.' : ''}</p><canvas id="alignCanvas"></canvas>${button('rescan', 'Scan this grid', 'crop', 'btn primary full')}`,
    'adjust',
  );
  const c = $('#alignCanvas'),
    ctx = c.getContext('2d'),
    { width: w, height: h } = pic.img;
  const bg = document.createElement('canvas');
  bg.width = w;
  bg.height = h;
  bg.getContext('2d').putImageData(pic.img, 0, 0);
  // Keep extrapolated handles reachable without changing image coordinates.
  const padding = (axis, limit) => {
    const extra = Math.max(...points.map((p) => Math.max(-p[axis], p[axis] - limit)));
    return extra > 0 ? Math.ceil(extra + limit * 0.05) : 0;
  };
  const px = padding(0, w),
    py = padding(1, h);
  c.width = w + 2 * px;
  c.height = h + 2 * py;
  const scale = Math.min((modal.clientWidth - 46) / c.width, (innerHeight * 0.56) / c.height);
  c.style.width = c.width * scale + 'px';
  ctx.translate(px, py);
  function draw() {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#555';
    ctx.fillRect(-px, -py, c.width, c.height);
    ctx.drawImage(bg, 0, 0);
    const map = Vision.project(points);
    ctx.lineWidth = 1.7 / scale;
    ctx.strokeStyle = '#fff6b8';
    ctx.shadowBlur = 3 / scale;
    ctx.shadowColor = '#172b19';
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(...map(i / n, 0));
      ctx.lineTo(...map(i / n, 1));
      ctx.moveTo(...map(0, i / n));
      ctx.lineTo(...map(1, i / n));
      ctx.stroke();
    }
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(...p, 10 / scale, 0, 2 * Math.PI);
      ctx.fillStyle = '#16624f';
      ctx.fill();
      ctx.stroke();
    }
  }
  const pos = (e) => {
    const b = c.getBoundingClientRect();
    return [
      Math.max(0, Math.min(c.width, ((e.clientX - b.left) * c.width) / b.width)) - px,
      Math.max(0, Math.min(c.height, ((e.clientY - b.top) * c.height) / b.height)) - py,
    ];
  };
  let drag = -1;
  c.onpointerdown = (e) => {
    let [x, y] = pos(e),
      d = points.map(([a, b]) => Math.hypot(a - x, b - y));
    drag = d.indexOf(Math.min(...d));
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (drag < 0) return;
    points[drag] = pos(e);
    draw();
  };
  c.onpointerup = c.onpointercancel = () => (drag = -1);
  draw();
  const go = $('[data-act="rescan"]');
  go.onclick = (e) => {
    e.stopPropagation();
    if (
      points.some(([x, y], i) => {
        const [a, b] = points[(i + 1) % 4],
          [u, v] = points[(i + 2) % 4];
        return (a - x) * (v - y) - (b - y) * (u - x) < 0.006 * w * h;
      })
    ) {
      modal.querySelector('p').textContent =
        'Keep the corners in order and the grid large enough to read.';
      return;
    }
    modal.dataset.confirmed = '1';
    modal.close();
    analyze(pic, points, replace);
  };
}
modal.addEventListener('close', () => {
  if (busy && modal.className === 'adjust' && !worker && !modal.open && !modal.dataset.confirmed)
    stopScan();
  delete modal.dataset.confirmed;
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'irregular') manualGrid = t.checked;
  if (t.dataset.option) {
    game.options[t.dataset.option] = t.checked;
    save();
    render();
  }
  if (t.files) {
    const files = Array.from(t.files);
    t.value = '';
    upload(files);
  }
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const [key, v] = a.dataset.act.split('/'),
    i = Number(v);
  if (busy && !['cancel', 'close', 'home'].includes(key)) return;
  switch (key) {
    case 'home':
      home();
      break;
    case 'help':
      help();
      break;
    case 'close':
      modal.close();
      break;
    case 'size':
      size = i;
      home();
      break;
    case 'sample':
      sample();
      break;
    case 'camera':
    case 'photos':
      $('#' + key).click();
      break;
    case 'manual':
      modal.close();
      add(blank(size));
      render();
      break;
    case 'cancel':
      stopScan();
      break;
    case 'name':
      popup(
        'Player name',
        `<form><input type="text" aria-label="Name" maxlength="24" value="${esc(current().name)}" placeholder="Player ${seat + 1}"><button class="btn primary full">Save name</button></form>`,
      );
      modal.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        current().name = modal.querySelector('input').value.trim();
        save();
        modal.close();
        render();
      };
      break;
    case 'view':
      photoList[seat].showPhoto = v === 'photo';
      render();
      $('.boardView .active').focus({ preventScroll: true });
      break;
    case 'image':
      popup(
        'Board photo',
        `<img class="picture" alt="Original board" src="${photoList[seat].url}">${button('align', 'Adjust grid', 'crop', 'btn full')}`,
      );
      break;
    case 'align':
      adjust(photoList[seat], true);
      break;
    case 'add':
      popup(
        'Add a player',
        button('camera', 'Take photo', 'camera', 'btn primary full') +
          button('photos', 'Upload photos', 'upload', 'btn full') +
          button('manual', 'Enter manually', 'edit', 'full'),
      );
      break;
    case 'remove':
      popup(
        'Remove player?',
        `<p>Remove ${esc(nameOf(current(), seat))} from this round?</p>${button('discard', 'Remove player', '', 'btn full')}`,
      );
      break;
    case 'discard':
      modal.close();
      game.players.splice(seat, 1);
      photoList.splice(seat, 1);
      seat = 0;
      undo = [];
      focusArea = -1;
      save();
      render();
      break;
    case 'seat':
      seat = i;
      focusArea = -1;
      render();
      break;
    case 'history':
      historyView();
      break;
    case 'delete':
      popup(
        'Delete this round?',
        button('erase/' + v, 'Delete from history', '', 'btn full') +
          button('history', 'Cancel', '', 'full'),
      );
      break;
    case 'erase':
      try {
        localStorage.setItem(historyKey, JSON.stringify(historyList().filter((g) => g.id !== i)));
      } catch {}
      if (game?.id === i) home();
      historyView();
      break;
    case 'open': {
      const g = historyList().find((g) => g.id === i);
      if (!g) break;
      home();
      game = g;
      size = g.players[0].n;
      render();
      break;
    }
    case 'area':
      focusArea = focusArea === i ? -1 : i;
      render();
      if (a.classList.contains('mapScore')) {
        $(`.mapScore[data-act="area/${i}"]`).focus({ preventScroll: true });
      }
      break;
    case 'cell':
      edit(i);
      break;
    case 'type':
      change(v);
      break;
    case 'num':
      change(null, i);
      break;
    case 'done':
      current().cells[cellIndex].note = '';
      save();
      modal.close();
      render();
      break;
    case 'undo': {
      const b = undo.pop();
      if (!b) break;
      seat = b.seat;
      game.players[seat] = b.player;
      photoList[seat] = b.photo;
      focusArea = -1;
      save();
      render();
      break;
    }
  }
});
document.ondragover = (e) => e.preventDefault();
document.ondrop = (e) => {
  e.preventDefault();
  if (!modal.open) upload(e.dataTransfer.files);
};
document.onpaste = (e) => {
  if (!modal.open) upload(e.clipboardData.files);
};
home();
