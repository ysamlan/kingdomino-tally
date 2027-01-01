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
  // Warm wood can be as saturated as a field. Estimate its brightness and
  // channel differences only when it dominates the outer 6% of the photo.
  function woodCast({ data, width: w, height: h }) {
    const samples = [];
    const step = Math.max(1, Math.floor(Math.min(w, h) / 80));
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) {
        if (Math.min(x / w, y / h, 1 - x / w, 1 - y / h) > 0.06) continue;
        const k = 4 * (y * w + x),
          r = data[k],
          g = data[k + 1],
          b = data[k + 2];
        if (r > 130 && r > g && g > b) samples.push([r, r - g, r - b]);
      }
    if (samples.length < (0.1 * w * h) / (step * step)) return null;
    const [r, rg, rb] = [0, 1, 2].map((i) => mid(samples.map((p) => p[i])));
    if (rb < 70 || rb > 165 || rg < 25 || rg > 85 || rb - rg < 25) return null;
    // Reject busy borders and boards that fill the photograph.
    const consistent = samples.filter(
      ([v, g, b]) => Math.abs(v - r) < 45 && Math.abs(g - rg) < 23 && Math.abs(b - rb) < 36,
    );
    if (consistent.length < samples.length * 0.6) return null;
    return { r, rg, rb };
  }
  // A shadow can darken the wood. A darker patch with more blue
  // than the table is more likely to be a brown tile. Conversely, wheat
  // can match both channel differences but retain almost no blue.
  function woodPixel(r, g, b, cast) {
    return (
      cast &&
      b >= (cast.r - cast.rb) * 0.4 &&
      r > cast.r - 42 &&
      Math.abs(r - g - cast.rg) < 23 &&
      Math.abs(r - b - cast.rb) < 36 &&
      !(r < cast.r - 25 && b > cast.r - cast.rb)
    );
  }
  // A robust envelope of colorful, textured patches rejects the surrounding
  // tabletop. Fit each edge separately so a missing corner needn't be filled.
  function locate({ data, width: w, height: h }, n = 5, resolution = 240) {
    const z = Math.max(2, Math.round(Math.max(w, h) / resolution)),
      W = Math.floor(w / z),
      H = Math.floor(h / z),
      size = W * H;
    const cast = woodCast({ data, width: w, height: h });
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
            if (woodPixel(r, g, b, cast)) continue;
            if (
              (cast && r < cast.r - 25 && r > g && g > b) ||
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
        corners,
        quality: fitQuality,
        area: points.length,
      });
    }
    const out = boards.filter((a) => a.area >= boards[0].area * 0.22).slice(0, 4);
    // On a crowded table reuse a finer segmentation so neighboring objects
    // have less influence on short edges.
    if (resolution === 240 && out.length >= 3) {
      const fine = locate({ data, width: w, height: h }, n, 310);
      if (fine.length === out.length) return fine;
    }
    const img = { data, width: w, height: h };
    for (const board of out) {
      const outline = board.corners;
      board.corners = refine(outline, img, cast);
      recoverEdge(board.corners, outline, img, n);
    }
    return out;
  }
  function nearFrame(a, b, width, height, margin) {
    return [0, 1].some(
      (axis) =>
        Math.max(a[axis], b[axis]) < margin ||
        Math.min(a[axis], b[axis]) > (axis ? height : width) - margin,
    );
  }
  // Refine each line on the original raster. Favor long changes from
  // background to saturated terrain over shadows and small objects.
  function refine(corners, { data, width: w, height: h }, cast) {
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
        if (woodPixel(r, g, b, cast)) return 0;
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

  // If a board runs off the image, its apparent edge may be the frame.
  // Search for the missing edge using the visible interior tile seams.
  function recoverEdge(corners, outline, { data, width, height }, n) {
    const at = (x, y) => {
      x = Math.round(x);
      y = Math.round(y);
      return x < 0 || x >= width || y < 0 || y >= height ? -1 : (y * width + x) * 4;
    };
    const samples = 79;
    function contrast(points) {
      const map = project(points);
      let score = 0;
      for (let i = 1; i < n; i++) {
        const [x, y] = map(i / n, 0),
          [a, b] = map(i / n, 1);
        const dx = a - x,
          dy = b - y,
          step = 0.03 / n;
        for (let j = 1; j <= samples; j++) {
          const u = x + (dx * j) / (samples + 1),
            v = y + (dy * j) / (samples + 1);
          const k = at(u - dy * step, v + dx * step),
            l = at(u + dy * step, v - dx * step);
          if (k < 0 || l < 0) continue;
          score += Math.min(
            180,
            Math.abs(data[k] - data[l]) +
              Math.abs(data[k + 1] - data[l + 1]) +
              Math.abs(data[k + 2] - data[l + 2]),
          );
        }
      }
      return score;
    }
    for (let i = 0; i < 4; i++) {
      const [a, b, c, d] = corners.map((_, j) => corners[(i + j) % 4]);
      // Rotate the corner order so the suspect edge is always on the right.
      const margin = 0.075 * Math.min(width, height);
      // Always compare against the inward fit. A textured tabletop can
      // reach the frame even though the board lies entirely inside it.
      const start = outline[(i + 1) % 4],
        end = outline[(i + 2) % 4];
      if (!nearFrame(start, end, width, height, margin)) continue;
      const move = ([x, y], [u, v], amount) => [x + (x - u) * amount, y + (y - v) * amount];
      // Only replace the measured edge for a substantial gain across seams.
      let best = Math.max(contrast([a, b, c, d]) * 1.25, 35 * samples * (n - 1));
      for (let j = -16; j <= 18; j++)
        for (let k = -16; k <= 18; k++) {
          const p = move(start, a, j / 100),
            q = move(end, d, k / 100);
          const value = contrast([a, p, q, d]);
          if (value > best) {
            best = value;
            corners[(i + 1) % 4] = p;
            corners[(i + 2) % 4] = q;
          }
        }
    }
  }

  const S = 112;
  function tile(img, map, x, y, n) {
    const p = new Uint8ClampedArray(S * S * 3),
      { width: w, height: h, data } = img;
    for (let j = 0, k = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        let [a, b] = map((x + (i + 0.5) / S) / n, (y + (j + 0.5) / S) / n);
        // Don't stretch the last visible pixel into the missing area.
        if (a < 0 || b < 0 || a >= w || b >= h) {
          p.fill(128, k, k + 3);
          p.missing ??= new Uint8Array(S * S);
          p.missing[k / 3] = 1;
          k += 3;
          continue;
        }
        let l = (clamp(Math.round(b), 0, h - 1) * w + clamp(Math.round(a), 0, w - 1)) * 4;
        p[k++] = data[l];
        p[k++] = data[l + 1];
        p[k++] = data[l + 2];
      }
    return p;
  }
  function terrain(p, cast) {
    // Restore the usual light wood balance for terrain votes only. Keep
    // the original pixels for template matching, castle colors and glare.
    const green = cast ? cast.rg - 25 : 0,
      blue = cast ? 0.78 * (cast.rb - 50) : 0;
    const votes = { water: 0, forest: 0, field: 0, grass: 0, mine: 0, swamp: 0, empty: 0 };
    let area = 0,
      dark = 0,
      warm = 0,
      white = 0,
      pink = 0;
    for (let j = 10; j < S - 10; j += 2)
      for (let i = 10; i < S - 10; i += 2) {
        if (p.missing?.[j * S + i]) continue;
        area++;
        let k = (j * S + i) * 3,
          r = p[k],
          g = Math.min(255, p[k + 1] + green),
          b = Math.min(255, p[k + 2] + blue),
          v = Math.max(r, g, b),
          lo = Math.min(r, g, b),
          ch = v - lo;
        let hue =
          ch < 1 ? 0 : (v === r ? (g - b) / ch : v === g ? 2 + (b - r) / ch : 4 + (r - g) / ch) * 60;
        if (hue < 0) hue += 360;
        if (v < 92) dark++;
        if (lo > 185) white++;
        if (hue > 300 && hue < 352 && ch > 55) pink++;
        // Very little blue survives in shadowed wheat. Adding the full
        // correction can otherwise turn these pixels into brown swamp.
        // Below the usual field brightness threshold, require stronger
        // blue suppression to distinguish wheat from dark swamp.
        const wheatBlue = r > 128 ? 0.12 : 0.08;
        if (cast && r > 75 && p[k + 1] > 0.45 * r && p[k + 2] < wheatBlue * r && r - p[k + 1] > r * 0.21)
          votes.field++;
        else if (v < 110 && b >= g - 4 && r < b + 20 && (!cast || p[k + 1] < r + 5)) votes.mine++;
        else if (ch / v > 0.48 && hue >= 190 && hue < 241 && b > 122) votes.water++;
        else if (hue >= 117 && hue < 192 && ch > 19) votes.forest++;
        else if (hue > 56 && hue < 117 && ch > 40 && v > 105) votes.grass++;
        else if (hue >= 27 && hue <= 56 && ch / v > (hue < 36 && r < 180 ? 0.52 : 0.455) && v > 128)
          votes.field++;
        else if (ch < 64 && r > 170 && g > 139 && b > 106) votes.empty++;
        else if (r > g && g > b && r < 196 && ch / v < 0.5) votes.swamp++;
        if (r > g * 1.38 && g > 50) warm++;
      }
    if (!area) return { type: 'empty', conf: 0, stats: votes };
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

  function readCell(p, original, corrected) {
    const raw = original.stats;
    const { type, conf, stats } = corrected || original;
    const peaks = findCrowns(p);
    const found = [];
    for (const v of peaks) {
      // Clipped, weak matches can belong to the neighboring square.
      if (v.score < 0.54 && Math.min(v.x, v.y, S - v.x, S - v.y) < 12) continue;
      let red = 0,
        deepRed = 0,
        cream = 0,
        white = 0,
        gold = 0;
      for (let y = Math.max(0, v.y - 12); y < Math.min(v.y + 13, S); y++)
        for (let x = Math.max(0, v.x - 12); x < Math.min(v.x + 13, S); x++) {
          let k = 3 * (x + y * S),
            r = p[k],
            g = p[k + 1],
            b = p[k + 2];
          if (r > 140 && r > g * 1.05 && r > 1.45 * b && g > 95) gold++;
          if (r > 145 && r > g * 2.5 && r > b * 2) deepRed++;
          if (r > 175 && g > 125 && b > 70) cream++;
          if (r > 130 && r > g * 1.42 && r > b * 1.35) red++;
          if (Math.min(r, g, b) > 156 && Math.max(r, g, b) - Math.min(r, g, b) < 65) white++;
        }
      const beside = found.some(
        (o) =>
          o.r === v.r &&
          Math.abs(v.r % 2 ? o.x - v.x : o.y - v.y) < 6 &&
          Math.hypot(o.x - v.x, o.y - v.y) < 33,
      );
      // A single crown is printed at a corner. A second or third may
      // reach mid-edge, but the row still runs along the border.
      const dx = Math.min(v.x, S - v.x),
        dy = Math.min(v.y, S - v.y);
      if (Math.min(dx, dy) > 34) continue;
      if (maxCrowns[type] === 1 && (Math.max(dx, dy) > 36 || (dx + dy > 60 && v.score < 0.65)))
        continue;
      if (Math.max(dx, dy) > 37 && !beside && v.score < 0.62 && white < 15) continue;
      if (
        // Warm light tints the white outline and makes wheat itself read
        // red. Require the deeper red band and a light rim for weak matches.
        (corrected &&
          type === 'field' &&
          v.score > 0.41 &&
          deepRed > 45 &&
          cream > 30 &&
          dx < 30 &&
          dy < 30) ||
        (corrected && v.score > 0.51 && gold > 180 && red > 180 && dx < 30 && dy < 30) ||
        (v.score > 0.565 && (gold > 8 || white >= 3)) ||
        (v.score > 0.46 &&
          (white > 22 || (gold > 70 && gold < 340 && red > 100 && dx < 30 && dy < 32)) &&
          red >= 22) ||
        (beside && v.score > 0.37 && white > 75 && red >= 9)
      )
        found.push(v);
    }
    let crowns = Math.min(found.length, maxCrowns[type]);
    let note = conf < (corrected ? 0.36 : 0.29) ? 'Check terrain' : '';
    if (type !== original.type && original.conf >= 0.5 && conf < original.conf) note = 'Check terrain';
    if (found.length > crowns || found.some((v) => v.score < 0.54)) note = 'Check crowns';
    if (raw.white >= 10) note = 'Glare';
    // A wheat mill has one crown. If the emblem is lost to a reflection,
    // estimate from the dark building on the yellow field and request review.
    if (type === 'field' && !crowns && raw.white > 10 && stats.dark >= 6 && stats.swamp > 14) {
      crowns = 1;
      note = 'Possible mill under glare';
    }
    const yellow = raw.field > 20 && raw.warm > 15;
    const castle =
      (yellow && brightEmblem(p, 'yellow')) ||
      (raw.forest + raw.grass > 30 && raw.white < 8 && brightEmblem(p, 'green')) ||
      raw.pink > 24 ||
      (raw.pink > 14 && raw.mine > 18) ||
      (raw.water > 20 &&
        Math.max(raw.water, stats.water) < 55 &&
        raw.empty > 20 &&
        raw.white > 15) ||
      (raw.mine > 26 && (raw.water > 12 || (raw.forest > 9 && raw.dark > 65))) ||
      (raw.field > 17 &&
        raw.swamp > 20 &&
        raw.warm > 10 &&
        raw.dark < 4 &&
        raw.white < 10 &&
        !corrected);
    return {
      type,
      crowns,
      note,
      castle: castle && !crowns,
      offsetEmblem: yellow && !castle && !crowns && brightEmblem(p, 'yellow', true),
      conf,
      stats,
      hasRedCrown: found.some((v) => v.score > 0.62),
    };
  }

  // Yellow and green starting squares have a bright central emblem on a dark inset.
  function brightEmblem(p, color, offset = false) {
    function green(x, y, yellowOnly = false) {
      let total = 0, count = 0;
      for (let j = y - 5; j <= y + 5; j++)
        for (let i = x - 5; i <= x + 5; i++) {
          const k = (j * S + i) * 3;
          // A reflection can be very bright, but lacks the yellow pigment.
          if (yellowOnly && p[k] - p[k + 2] < 40) continue;
          total += p[k + 1];
          count++;
        }
      return count >= 61 ? total / count : 0;
    }
    // The emblem's prongs leave dark notches near the middle. Allow a
    // small grid offset in any orientation, keeping the inset test fixed.
    const center =
      offset
        ? Math.max(
            green(48, 56, true),
            green(64, 56, true),
            green(56, 48, true),
            green(56, 64, true),
          )
        : green(56, 56, color === 'yellow');
    const inset = Math.max(green(30, 30), green(82, 30), green(30, 82), green(82, 82));
    // A lit yellow castle can have a relatively bright inset. A green
    // castle needs a dark surround to distinguish it from a meadow.
    return center > inset + 40 && (color === 'yellow' ? inset < 0.7 * center : inset < 100);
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

  // A cropped mill can lose its entire crown. Require a patch of dark
  // burgundy roof on wheat and ask the player to confirm the estimate.
  function checkCrop(cell, pixels) {
    cell.note = 'Partly outside photo';
    if (cell.type !== 'field' || cell.crowns || cell.stats.dark <= 7) return;
    let roof = 0;
    for (let k = 0; k < pixels.length; k += 3) {
      const r = pixels[k],
        g = pixels[k + 1],
        b = pixels[k + 2];
      if (g < 55 && b > g && r > 40 && r > 1.4 * g) roof++;
    }
    if (roof > S * S * 0.025) {
      cell.crowns = 1;
      cell.note = 'Cropped mill · confirm estimated crown';
    }
  }

  // Require suppressed blue across multiple tiles. One bright wheat
  // square on a reddish table also occurs under neutral lighting.
  function hasWarmCast(pixels) {
    let warm = 0;
    for (let k = 0; k < pixels.length; k += 12)
      if (pixels[k] > 110 && pixels[k + 1] > 65 && pixels[k + 2] < 12) warm++;
    return warm > pixels.length / 12 / 4;
  }

  // Saturated wheat can occur in any lighting. Only use the wood-based
  // correction if it increases mean terrain support by six percentage
  // points across the board. Cap the forest bonus at one vote per pixel.
  function correctedTerrain(tiles, original, wood) {
    if (!wood || tiles.filter(hasWarmCast).length < 2) return null;
    const corrected = tiles.map((p) => terrain(p, wood));
    let gain = 0;
    for (let i = 0; i < tiles.length; i++)
      gain += Math.min(1, corrected[i].conf) - Math.min(1, original[i].conf);
    if (gain < tiles.length * 0.06) return null;

    return corrected.map((reading, i) => {
      // Do not turn dark blue-gray rock into water or replace a reading
      // when none of the corrected pixels voted for a terrain.
      if (!reading.conf || (original[i].type === 'mine' && reading.type === 'water')) return null;
      return reading;
    });
  }

  function scan(img, corners, n = 5) {
    const map = project(corners);
    const tiles = Array.from({ length: n * n }, (_, i) =>
      tile(img, map, i % n, Math.floor(i / n), n),
    );
    const original = tiles.map((p) => terrain(p));
    const corrected = correctedTerrain(tiles, original, woodCast(img));
    const cells = tiles.map((p, i) => readCell(p, original[i], corrected?.[i]));
    // Require evidence across squares so a reflection on one tile can't
    // switch the entire board to the older color palette.
    if (!cells.some((cell) => cell.hasRedCrown)) {
      const classic = tiles.map(classicCrowns);
      if (classic.filter(Boolean).length >= 2)
        cells.forEach((cell, i) => readClassic(cell, classic[i]));
    }
    // A bright spot on wheat should never displace a stronger castle match.
    if (!cells.some((cell) => cell.castle))
      for (const cell of cells) if (cell.offsetEmblem && !cell.crowns) cell.castle = true;
    const table = tableColor(img, map, n);
    if (table)
      cells.forEach((cell, i) => {
        // Warm wood can vote strongly for wheat in the raw image and
        // give no terrain votes at all after color correction.
        const uncertain = cell.conf < 0.35 || (cell.type === 'field' && corrected?.[i] === null);
        if (!cell.castle && !cell.crowns && uncertain && matchesTable(tiles[i], table))
          cells[i] = { type: 'empty', crowns: 0, note: 'Check gap' };
      });
    const center = (cells.length - 1) / 2;
    const anchors = cells.map((c, i) => (c.castle ? i : -1)).filter((i) => i >= 0);
    if (anchors.length === 1) cells[anchors[0]] = { type: 'castle', crowns: 0, note: '' };
    else cells[center].note = 'Set the castle location';
    const outside = ([u, v]) => u < -1 || v < -1 || u > img.width || v > img.height;
    if (corners.some(outside)) {
      cells.forEach((cell, i) => {
        const x = i % n,
          y = Math.floor(i / n);
        const clipped = [
          [x, y],
          [x + 1, y],
          [x, y + 1],
          [x + 1, y + 1],
        ].some(([a, b]) => outside(map(a / n, b / n)));
        if (clipped) checkCrop(cell, tiles[i]);
      });
    }
    return cells.map(({ type, crowns, note }) => ({ type, crowns, note }));
  }
  return { locate, scan, project, tile };
})();
if (typeof module !== 'undefined') module.exports = Vision;
