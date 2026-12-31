// Pure JS. All coordinates are in the oriented, downsampled camera image.
const Vision = (() => {
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const mid = (a) => a.sort((a, b) => a - b)[a.length >> 1];
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function project([a, b, c, d]) {
    const dx = b[0] - c[0],
      dy = b[1] - c[1],
      ex = d[0] - c[0],
      ey = d[1] - c[1],
      x = a[0] - b[0] + c[0] - d[0],
      y = a[1] - b[1] + c[1] - d[1],
      det = dx * ey - ex * dy;
    const g = (x * ey - y * ex) / det,
      h = (y * dx - x * dy) / det;
    return (u, v) => [
      (a[0] * (1 - u - v) + b[0] * (1 + g) * u + d[0] * (1 + h) * v) / (1 + g * u + h * v),
      (a[1] * (1 - u - v) + b[1] * (1 + g) * u + d[1] * (1 + h) * v) / (1 + g * u + h * v),
    ];
  }
  // A robust envelope of colorful, textured patches rejects the surrounding
  // tabletop. Fit each edge separately so a missing corner needn't be filled.
  function locate({ data, width: w, height: h }, resolution = 240) {
    const z = Math.max(2, Math.round(Math.max(w, h) / resolution)),
      W = Math.floor(w / z),
      H = Math.floor(h / z),
      size = W * H;
    // A nearly black tabletop otherwise joins all the dark tiles in one blob.
    let darkBorder = 0;
    for (let i = 0; i < 20; i++) {
      const x = Math.floor(((i + 0.5) * w) / 20),
        y = Math.floor(((i + 0.5) * h) / 20);
      for (const pos of [x, (h - 1) * w + x, y * w, (y + 1) * w - 1])
        if (Math.max(data[4 * pos], data[4 * pos + 1], data[4 * pos + 2]) < 85) darkBorder++;
    }
    const raw = new Uint8Array(size),
      mask = raw.slice();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let sum = 0,
          sq = 0,
          color = 0;
        for (let j = 0; j < z; j++)
          for (let i = 0; i < z; i++) {
            const k = ((z * y + j) * w + z * x + i) * 4,
              r = data[k],
              g = data[k + 1],
              b = data[k + 2],
              v = (r + 2 * g + b) / 4;
            sum += v;
            sq += v * v;
            if (
              ((g > r + 6 || b > r + 10 || r - b > 0.49 * r || r > g * 1.6) &&
                Math.max(r, g, b) > 60) ||
              (v < 102 && (darkBorder < 60 || v > 65))
            )
              color++;
          }
        const m = sum / (z * z);
        raw[y * W + x] =
          color > z * z * 0.36 || (m < 150 && sq / (z * z) - m * m > 56) || sq / (z * z) - m * m > 480
            ? 1
            : 0;
      }
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        let s = 0;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) s += raw[(y + j) * W + x + i];
        if (s >= 5) mask[y * W + x] = 1;
      }
    const groups = [];
    // Remove thin bridges (pens, shadows) before finding connected boards.
    const core = new Uint8Array(size);
    for (let y = 3; y < H - 3; y++)
      for (let x = 3; x < W - 3; x++) {
        let sum = 0;
        for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) sum += mask[(y + j) * W + x + i];
        if (sum >= 43) core[y * W + x] = 1;
      }
    for (let y = 3; y < H - 3; y++)
      for (let x = 3; x < W - 3; x++) {
        if (!mask[y * W + x]) continue;
        let sum = 0;
        for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) sum += core[(y + j) * W + x + i];
        if (!sum) mask[y * W + x] = 0;
      }
    for (let k = 0; k < size; k++) {
      if (!mask[k]) continue;
      let q = [k],
        points = [];
      mask[k] = 0;
      for (let i = 0; i < q.length; i++) {
        let v = q[i];
        points.push([v % W, Math.floor(v / W)]);
        for (let a of [v - 1, v + 1, v - W, v + W])
          if (mask[a]) {
            mask[a] = 0;
            q.push(a);
          }
      }
      if (q.length > size * 0.018) groups.push(points);
    }
    const boards = [];
    for (const points of groups.sort((a, b) => b.length - a.length).slice(0, 12)) {
      let cx = 0,
        cy = 0;
      for (const [x, y] of points) {
        cx += x;
        cy += y;
      }
      cx /= points.length;
      cy /= points.length;
      const ext = (axis) => {
        let values = points.map((p) => p[axis]).sort((a, b) => a - b);
        return [values[Math.floor(values.length * 0.01)], values[Math.floor(values.length * 0.99)]];
      };
      const [l, r] = ext(0),
        [t, b] = ext(1),
        width = r - l,
        height = b - t;
      if (Math.min(width, height) < 18 || Math.max(width, height) > Math.min(width, height) * 1.85)
        continue;
      const outline = points.filter(
        ([x, y]) =>
          !raw[y * W + x - 1] || !raw[y * W + x + 1] || !raw[(y + 1) * W + x] || !raw[(y - 1) * W + x],
      );
      let best = Infinity,
        theta = 0;
      for (let i = -45; i < 45; i += 2) {
        const c = Math.cos((i * Math.PI) / 180),
          s = Math.sin((i * Math.PI) / 180);
        let a = Infinity,
          b = -Infinity,
          d = Infinity,
          e = -Infinity;
        for (const [x, y] of outline) {
          let u = c * x + s * y,
            v = c * y - s * x;
          a = Math.min(a, u);
          b = Math.max(b, u);
          d = Math.min(d, v);
          e = Math.max(e, v);
        }
        if ((b - a) * (e - d) < best) {
          best = (b - a) * (e - d);
          theta = (i * Math.PI) / 180;
        }
      }
      const co = Math.cos(theta),
        si = Math.sin(theta);
      let rotated = points.map(([x, y]) => [
        (x - cx) * co + (y - cy) * si,
        (y - cy) * co - (x - cx) * si,
      ]);
      function fit(axis, sign) {
        const edge = new Map();
        for (const p of rotated) {
          let u = Math.round(p[1 - axis]),
            v = p[axis] * sign;
          if (v > 0 && v > (edge.get(u) || 0)) edge.set(u, v);
        }
        const pairs = Array.from(edge);
        let max = -1,
          slope = 0,
          offset = 0;
        for (let i = -30; i <= 30; i++) {
          const a = i / 100;
          let bins = new Map();
          for (const [x, y] of pairs) {
            let m = Math.round(y - a * x);
            bins.set(m, (bins.get(m) || 0) + 1);
          }
          for (let [m, n] of bins) {
            let score = n + 0.65 * ((bins.get(m - 1) || 0) + (bins.get(m + 1) || 0));
            if (score > max) {
              max = score;
              slope = a;
              offset = m;
            }
          }
        }
        const good = pairs.filter(([x, y]) => Math.abs(y - slope * x - offset) < 2);
        if (!good.length) return [0, 0, 0];
        const mean = (i) => good.reduce((s, p) => s + p[i], 0) / good.length;
        const mx = mean(0),
          my = mean(1);
        let a =
          good.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) /
          Math.max(
            1,
            good.reduce((s, [x]) => s + (x - mx) ** 2, 0),
          );
        return [a * sign, (my - a * mx + 0.38) * sign, good.length / pairs.length];
      }
      const L = fit(0, -1),
        R = fit(0, 1),
        T = fit(1, -1),
        B = fit(1, 1);
      function intersect([m, x], [n, y]) {
        let u = (x + m * y) / (1 - m * n),
          v = y + n * u;
        return [
          clamp((cx + 0.5 + co * u - si * v) * z, 0, w - 1),
          clamp((cy + 0.5 + si * u + co * v) * z, 0, h - 1),
        ];
      }
      const corners = [intersect(L, T), intersect(R, T), intersect(R, B), intersect(L, B)];
      const lengths = corners.map((p, i) => distance(p, corners[(i + 1) % 4]));
      const fitQuality = (L[2] + R[2] + T[2] + B[2]) / 4;
      const fill = (points.length * z * z) / mid([...lengths]) ** 2;
      if (
        Math.min(...lengths) < Math.max(...lengths) * 0.52 ||
        fill < 0.45 ||
        fill > 1.6 ||
        fitQuality < 0.42
      )
        continue;
      boards.push({
        corners: refine(corners, { data, width: w, height: h }),
        quality: fitQuality,
        area: points.length,
      });
    }
    const out = boards.filter((a) => a.area >= boards[0].area * 0.22).slice(0, 4);
    // On a crowded table reuse a finer segmentation so neighboring objects
    // have less influence on short edges.
    if (resolution === 240 && out.length >= 3) {
      const fine = locate({ data, width: w, height: h }, 310);
      if (fine.length === out.length) return fine;
    }
    return out;
  }
  // Refine each line on the original raster. Favor long changes from
  // background to saturated terrain over shadows and small objects.
  function refine(corners, { data, width: w, height: h }) {
    const lines = corners.map(([x, y], i) => {
      let [endX, endY] = corners[(i + 1) % 4],
        dx = endX - x,
        dy = endY - y,
        D = Math.hypot(dx, dy),
        nx = -dy / D,
        ny = dx / D;
      let best = -Infinity,
        adj = [0, 0];
      let step = Math.max(1, D / 320),
        span = Math.ceil((D * 0.146) / step);
      const at = (x, y) => (clamp(Math.round(y), 0, h - 1) * w + clamp(Math.round(x), 0, w - 1)) * 4;
      const colored = (k) => {
        const r = data[k],
          g = data[k + 1],
          b = data[k + 2];
        return g > r + 6 || b > r + 12 || r - b > 0.5 * r || Math.max(r, g, b) < 120 ? 1 : 0;
      };
      for (let a = -span; a <= span; a++)
        for (let b = -span; b <= span; b++) {
          if (Math.abs(a - b) > span * 1.25) continue;
          let score = 0;
          for (let j = 1; j < 70; j++) {
            const t = j / 70,
              f = (a * (1 - t) + b * t) * step,
              X = x + dx * t + nx * f,
              Y = y + dy * t + ny * f;
            const k = at(X - 1.2 * step * nx, Y - 1.2 * step * ny),
              l = at(X + 1.2 * step * nx, Y + 1.2 * step * ny);
            const delta =
              Math.abs(data[k] - data[l]) +
              Math.abs(data[k + 1] - data[l + 1]) +
              Math.abs(data[k + 2] - data[l + 2]);
            score +=
              Math.min(1, delta / 188) +
              0.6 *
                (colored(at(X + nx * step * 6, Y + ny * step * 6)) -
                  colored(at(X - nx * step * 4, Y - ny * step * 4)));
          }
          score -= 0.08 * (Math.abs(a) + Math.abs(b));
          if (score > best) {
            best = score;
            adj = [a * step, b * step];
          }
        }
      return [
        x + nx * adj[0],
        y + ny * adj[0],
        dx + nx * (adj[1] - adj[0]),
        dy + ny * (adj[1] - adj[0]),
      ];
    });
    return lines.map(([x, y, u, v], i) => {
      const [a, b, c, d] = lines[(i + 3) % 4];
      const t = ((a - x) * d - (b - y) * c) / (u * d - v * c);
      return [clamp(x + u * t, 0, w - 1), clamp(y + v * t, 0, h - 1)];
    });
  }

  const S = 112;
  function tile(img, map, x, y, n) {
    const p = new Uint8ClampedArray(S * S * 3),
      { width: w, height: h, data } = img;
    for (let j = 0, k = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        let [a, b] = map((x + (i + 0.5) / S) / n, (y + (j + 0.5) / S) / n);
        let l = (clamp(Math.round(b), 0, h - 1) * w + clamp(Math.round(a), 0, w - 1)) * 4;
        p[k++] = data[l];
        p[k++] = data[l + 1];
        p[k++] = data[l + 2];
      }
    return p;
  }
  function terrain(p) {
    const votes = { water: 0, forest: 0, field: 0, grass: 0, mine: 0, swamp: 0, empty: 0 };
    let dark = 0,
      warm = 0,
      white = 0,
      pink = 0;
    for (let j = 10; j < S - 10; j += 2)
      for (let i = 10; i < S - 10; i += 2) {
        let k = (j * S + i) * 3,
          r = p[k],
          g = p[k + 1],
          b = p[k + 2],
          v = Math.max(r, g, b),
          lo = Math.min(r, g, b),
          ch = v - lo;
        let hue =
          ch < 1 ? 0 : (v === r ? (g - b) / ch : v === g ? 2 + (b - r) / ch : 4 + (r - g) / ch) * 60;
        if (hue < 0) hue += 360;
        if (v < 92) dark++;
        if (lo > 185) white++;
        if (hue > 300 && hue < 352 && ch > 55) pink++;
        if (v < 110 && b >= g - 4 && r < b + 20) votes.mine++;
        else if (ch / v > 0.48 && hue >= 190 && hue < 241 && b > 122) votes.water++;
        else if (hue >= 117 && hue < 192 && ch > 19) votes.forest++;
        else if (hue > 56 && hue < 117 && ch > 40 && v > 105) votes.grass++;
        else if (hue >= 27 && hue <= 56 && ch / v > (hue < 36 && r < 180 ? 0.52 : 0.455) && v > 128)
          votes.field++;
        else if (ch < 64 && r > 170 && g > 139 && b > 106) votes.empty++;
        else if (r > g && g > b && r < 196 && ch / v < 0.5) votes.swamp++;
        if (r > g * 1.38 && g > 50) warm++;
      }
    const area = ((S - 20) / 2) ** 2;
    if (votes.forest > 0.29 * area) votes.forest *= 1.35;
    if (white > 0.13 * area && votes.field > 0.14 * area && votes.grass < 0.12 * area)
      votes.field += white;
    let sorted = Object.entries(votes).sort((a, b) => b[1] - a[1]);
    return {
      type: sorted[0][0],
      conf: sorted[0][1] / area,
      stats: Object.fromEntries(
        Object.entries({ ...votes, dark, pink, warm, white }).map(([k, v]) => [
          k,
          Math.round((v * 100) / area),
        ]),
      ),
    };
  }
  // Normalized cross correlation in a small color feature space. The pattern
  // encodes contrast, not absolute color. Examine all four domino directions.
  const model = typeof module === 'undefined' ? pattern : require('./pattern.js');
  const norm = Math.sqrt(model.reduce((s, v) => s + v * v, 0));
  const filters = Array.from({ length: 4 }, (_, r) => {
    const w = [];
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 12; i++) {
        let u = i,
          v = j;
        for (let t = 0; t < r; t++) [u, v] = [v, 11 - u];
        const k = 3 * (v * 12 + u);
        w.push(model[k], model[k + 1], model[k + 2]);
      }
    return w;
  });
  function findCrowns(p) {
    const values = new Float32Array(p.length);
    for (let k = 0; k < p.length; k += 3) {
      let r = p[k],
        g = p[k + 1],
        b = p[k + 2];
      values[k] = (r + g * 2 + b) / 4;
      values[k + 1] = r - g;
      values[k + 2] = (r + g) / 2 - b;
    }
    const peaks = [];
    for (const size of [10.25, 12, 13.75]) {
      const offsets = [];
      for (let i = 0; i < 12; i++) offsets.push(Math.round(((i - 5.5) * size) / 6));
      for (let y = 10; y < S - 9; y += 2)
        for (let x = 10; x < S - 9; x += 2) {
          if (x > 35 && x < 77 && y > 35 && y < 77) continue;
          let l = 0,
            m = 0,
            n = 0,
            ss = 0,
            k = 0,
            a = 0,
            b = 0,
            c = 0,
            d = 0;
          for (let j = 0; j < 12; j++) {
            let base = clamp(y + offsets[j], 0, S - 1) * S;
            for (let i = 0; i < 12; i++) {
              let idx = 3 * (base + clamp(x + offsets[i], 0, S - 1));
              l += values[idx];
              m += values[idx + 1];
              n += values[idx + 2];
              for (let t = 0; t < 3; t++, k++) {
                const v = values[idx + t];
                ss += v * v;
                a += filters[0][k] * v;
                b += filters[1][k] * v;
                c += filters[2][k] * v;
                d += filters[3][k] * v;
              }
            }
          }
          const std = Math.sqrt(Math.max(0, ss - (l * l + m * m + n * n) / 144));
          if (std < 355 || m < 1350) continue;
          let score = Math.max(a, b, c, d) / (std * norm);
          if (score > 0.36) peaks.push({ score, x, y, r: [a, b, c, d].indexOf(Math.max(a, b, c, d)) });
        }
    }
    const found = [];
    for (const v of peaks.sort((a, b) => b.score - a.score)) {
      if (!found.some((o) => Math.hypot(v.x - o.x, v.y - o.y) < 19)) found.push(v);
    }
    return found.slice(0, 4);
  }

  // The original edition has a pale band below a gold crown. Look for
  // the band, yellow above it, and light trim on both sides in each rotation.
  function classicCrowns(p) {
    let best = 0;
    for (const [origin, across, down] of [
      [0, 1, S],
      [S - 1, S, -1],
      [S * S - 1, -1, -S],
      [S * (S - 1), -S, 1],
    ]) {
      const hits = [];
      const light = (i) => Math.min(p[i], p[i + 1], p[i + 2]) > 150 && p[i + 1] - p[i + 2] < 50;
      for (let y = 14; y <= 34; y++) {
        for (let x = 14; x < S - 14; x += 2) {
          const i = 3 * (origin + x * across + y * down);
          if (!light(i)) continue;
          let white = 0,
            gold = 0;
          for (let j = -8; j <= 8; j++) {
            const k = i + 3 * j * across;
            if (light(k) || light(k - 3 * down)) white++;
            for (const dy of [4, 6, 8]) {
              const a = k - 3 * dy * down;
              if (p[a] >= p[a + 1] && p[a] > 150 && p[a + 1] > 125 && p[a + 1] - p[a + 2] > 60)
                gold++;
            }
          }
          if (white < 11 || gold < 23) continue;
          const trim = (sign) => {
            let count = 0;
            for (let u = 8; u <= 14; u++)
              for (let v = 3; v <= 13; v++)
                if (light(i + 3 * (sign * u * across - v * down))) count++;
            return count;
          };
          if (trim(-1) >= 7 && trim(1) >= 7) hits.push([x, y]);
        }
      }
      for (const [x, y] of hits) {
        if (x > 38 && x < S - 38) continue;
        let count = 1;
        const step = x < S / 2 ? 30 : -30;
        while (
          count < 3 &&
          hits.some(([u, v]) => Math.abs(u - x - step * count) < 7 && Math.abs(v - y) < 6)
        )
          count++;
        best = Math.max(best, count);
      }
    }
    return best;
  }

  // Blue Orange tile charts (original p. 28, 2025 p. 4) agree on these limits. Only constrain guesses,
  // leaving the scorer and manual corrections independent of the inventory.
  const maxCrowns = { forest: 1, field: 1, water: 1, grass: 2, swamp: 2, mine: 3, empty: 0 };

  function readCell(p) {
    const { type, conf, stats } = terrain(p);
    const peaks = findCrowns(p);
    const found = [];
    for (const v of peaks) {
      // Clipped, weak matches can belong to the neighboring square.
      if (v.score < 0.54 && Math.min(v.x, v.y, S - v.x, S - v.y) < 12) continue;
      let red = 0,
        white = 0,
        gold = 0;
      for (let y = Math.max(0, v.y - 12); y < Math.min(v.y + 13, S); y++)
        for (let x = Math.max(0, v.x - 12); x < Math.min(v.x + 13, S); x++) {
          let k = 3 * (x + y * S),
            r = p[k],
            g = p[k + 1],
            b = p[k + 2];
          if (r > 140 && r > g * 1.05 && r > 1.45 * b && g > 95) gold++;
          if (r > 130 && r > g * 1.42 && r > b * 1.35) red++;
          if (Math.min(r, g, b) > 156 && Math.max(r, g, b) - Math.min(r, g, b) < 65) white++;
        }
      const beside = found.some(
        (o) =>
          o.r === v.r &&
          Math.abs(v.r % 2 ? o.x - v.x : o.y - v.y) < 6 &&
          Math.hypot(o.x - v.x, o.y - v.y) < 33,
      );
      if (
        (Math.min(v.x, S - v.x) > 37 && !beside && v.score < 0.62 && white < 15) ||
        (Math.min(v.y, S - v.y) > 37 && !beside && v.score < 0.62 && white < 15)
      )
        continue;
      if (
        (v.score > 0.565 && (gold > 8 || white >= 3)) ||
        (v.score > 0.46 &&
          (white > 22 ||
            (gold > 70 &&
              gold < 340 &&
              red > 100 &&
              Math.min(v.x, S - v.x) < 30 &&
              Math.min(v.y, S - v.y) < 32)) &&
          red >= 22) ||
        (beside && v.score > 0.37 && white > 75 && red >= 9)
      )
        found.push(v);
    }
    let crowns = Math.min(found.length, maxCrowns[type]);
    let note = conf < 0.29 ? 'Check terrain' : '';
    if (found.length > crowns || found.some((v) => v.score < 0.54)) note = 'Check crowns';
    if (stats.white >= 10) note = 'Glare';
    // A wheat mill has one crown. If the emblem is lost to a reflection,
    // estimate from the dark building on the yellow field and request review.
    if (type === 'field' && !crowns && stats.white > 10 && stats.dark >= 6 && stats.swamp > 14) {
      crowns = 1;
      note = 'Possible mill under glare';
    }
    const castle =
      (stats.field > 20 && stats.warm > 15 && brightEmblem(p)) ||
      stats.pink > 24 ||
      (stats.water > 20 && stats.empty > 20 && stats.white > 15) ||
      (stats.mine > 26 && (stats.water > 12 || (stats.forest > 9 && stats.dark > 65))) ||
      (stats.field > 17 &&
        stats.swamp > 20 &&
        stats.warm > 10 &&
        stats.dark < 4 &&
        stats.white < 10);
    return {
      type,
      crowns,
      note,
      castle: castle && !crowns,
      conf,
      stats,
      hasRedCrown: found.some((v) => v.score > 0.62),
    };
  }

  // Yellow starting squares have a bright central emblem on a dark inset.
  function brightEmblem(p) {
    function green(x, y) {
      let total = 0;
      for (let j = y - 5; j <= y + 5; j++)
        for (let i = x - 5; i <= x + 5; i++) total += p[(j * S + i) * 3 + 1];
      return total / 121;
    }
    return (
      green(56, 56) > 40 + Math.max(green(30, 30), green(82, 30), green(30, 82), green(82, 82))
    );
  }

  // Only reclassify uncertain squares when their colors match the surface
  // visible just outside the kingdom. Cropped photos may have no such margin.
  function tableColor({ data, width, height }, map, n) {
    const samples = [];
    const offset = 0.2 / n;
    for (let i = 0; i < 4 * n; i++) {
      const t = (i + 0.5) / (4 * n);
      for (const [u, v] of [
        [t, -offset],
        [t, 1 + offset],
        [-offset, t],
        [1 + offset, t],
      ]) {
        const [x, y] = map(u, v).map(Math.round);
        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        const k = (y * width + x) * 4;
        samples.push([data[k], data[k + 1], data[k + 2]]);
      }
    }
    if (samples.length < 4 * n) return null;
    const color = [0, 1, 2].map((c) => mid(samples.map((s) => s[c])));
    const similar = samples.filter((s) => s.every((v, i) => Math.abs(v - color[i]) < 30));
    return similar.length > samples.length / 2 ? color : null;
  }

  function matchesTable(p, color) {
    let matches = 0;
    for (let y = 16; y < S - 16; y += 4)
      for (let x = 16; x < S - 16; x += 4) {
        const k = 3 * (y * S + x);
        if (color.every((v, c) => Math.abs(v - p[k + c]) < 32)) matches++;
      }
    return matches > 0.7 * 400; // 20 × 20 interior samples
  }

  function readClassic(cell, crowns) {
    const { stats } = cell;
    // The original forest is olive and its mines are gray with yellow rock.
    if (crowns === 3 || (stats.dark > 35 && stats.mine > 10 && stats.grass < 10))
      cell.type = 'mine';
    else if (stats.grass > 15 && (stats.dark > 5 || stats.swamp > 15)) cell.type = 'forest';
    else if (cell.type === 'empty' && (stats.swamp > 15 || (stats.warm > 5 && stats.white > 5)))
      cell.type = 'swamp';
    cell.crowns = Math.min(crowns, maxCrowns[cell.type]);
    // A classic crown rules out the first pass's color-only castle guess.
    // The pale classic tower itself can look like gold bands on a field.
    cell.castle =
      (cell.castle && !cell.crowns) ||
      (cell.type === 'field' && stats.field < 50 && stats.swamp > 10 && stats.empty > 8);
    if (crowns) cell.note = 'Check crowns';
  }

  function scan(img, corners, n = 5) {
    const map = project(corners);
    const tiles = Array.from({ length: n * n }, (_, i) =>
      tile(img, map, i % n, Math.floor(i / n), n),
    );
    const cells = tiles.map(readCell);
    // Require evidence across squares so a reflection on one tile can't
    // switch the entire board to the older color palette.
    if (!cells.some((cell) => cell.hasRedCrown)) {
      const classic = tiles.map(classicCrowns);
      if (classic.filter(Boolean).length >= 2)
        cells.forEach((cell, i) => readClassic(cell, classic[i]));
    }
    const table = tableColor(img, map, n);
    if (table)
      cells.forEach((cell, i) => {
        if (!cell.castle && !cell.crowns && cell.conf < 0.35 && matchesTable(tiles[i], table))
          cells[i] = { type: 'empty', crowns: 0, note: 'Check gap' };
      });
    const center = (cells.length - 1) / 2;
    const anchors = cells.map((c, i) => (c.castle ? i : -1)).filter((i) => i >= 0);
    if (anchors.length === 1) cells[anchors[0]] = { type: 'castle', crowns: 0, note: '' };
    else cells[center].note = 'Set the castle location';
    return cells.map(({ type, crowns, note }) => ({ type, crowns, note }));
  }
  return { locate, scan, project, tile };
})();
if (typeof module !== 'undefined') module.exports = Vision;
