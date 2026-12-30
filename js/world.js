// The mini world around the lot: a few country neighbors, woods, ponds, a meadow and hills. It is only for looks.
// It is the same for everyone and is built once. It never shows on the neighborhood street, where finished houses go.
"use strict";
// Neighbors: x, z, which way they face, then track, lot and style of a ready-made house.
const NEIGHBORS = [[-142, -4, 0, 'R', 9, 2], [146, -10, 0, 'A', 14, 1], [-92, 128, Math.PI, 'A', 22, 3], [104, 132, Math.PI, 'R', 31, 0], [-268, -14, 0, 'R', 17, 1], [270, 0, 0, 'A', 40, 4]];
const PONDS = [[6, 118, 30, 17], [-72, -104, 25, 14]]; // x, z, half the width, half the depth

// Each chunk is one thing to draw. min: the lowest picture level that shows it. r and h: how wide and tall it is, for getting out of the way.
function worldChunks() {
  let q = 4242; const R = (a = 0, b = 1) => a + (b - a) * ((q = q * 16807 % 2147483647) / 2147483647), pick = l => l[Math.floor(R(0, l.length))];
  const chunks = [], floor = [], flat = (pts, y, col, mat = 'ground') => { const g = new TH.ShapeGeometry(new TH.Shape(pts.map(([x, z]) => new TH.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return { mat, col, geo: g }; };
  const blob = (x, z, a, b, wob = .12, n = 26) => { const p = R(0, 6), w = R(0, 6); return [...Array(n)].map((_, i) => { const t = -i * 2 * Math.PI / n, k = 1 + wob * Math.sin(2 * t + p) + wob * .7 * Math.sin(3 * t + w); return [x + a * k * Math.cos(t), z + b * k * Math.sin(t)]; }); };
  const SHADE = '#6c8f50', inPond = (x, z, m) => PONDS.some(([a, b, c, d]) => ((x - a) / (c + m)) ** 2 + ((z - b) / (d + m)) ** 2 < 1), byHouse = (x, z, m) => NEIGHBORS.some(([a, b]) => Math.hypot(x - a, (z - b) * 1.15) < m);
  const open = (x, z, m = 0) => !(Math.abs(x) < 58 + m && Math.abs(z) < 43 + m) && !(z > 38 - m && z < 74 + m) && !inPond(x, z, 3 + m) && !byHouse(x, z, 38 + m);

  // Wild patches of darker and lighter grass
  for (let i = 0; i < 44; i++) { const x = R(-330, 330), z = R(-250, 270); if (open(x, z, 14)) floor.push(flat(blob(x, z, R(14, 34), R(9, 20), .2), -.04 + i * .0003, pick(['#9cbf78', '#8fb56c', '#b3c07c', '#a4c284']))); }
  { // a dirt trail from the neighbor on the left, past the pond and into the woods
    const at = [[-132, -40], [-116, -58], [-104, -78], [-106, -100], [-96, -124], [-66, -130], [-30, -118], [4, -100], [44, -96], [92, -112], [136, -100]].map(p => new TH.Vector3(p[0], 0, p[1])), c = new TH.CatmullRomCurve3(at).getPoints(60), L = [], M = [];
    c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(60, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z), w = 1.7 + .5 * Math.sin(i * .9), nx = -(b.z - a.z) / d * w, nz = (b.x - a.x) / d * w; L.push([p.x + nx, p.z + nz]); M.unshift([p.x - nx, p.z - nz]); }); floor.push(flat([...L, ...M], -.012, '#c4ab80'));
  }

  // Trees. Each one gets a soft patch of shade on the ground.
  const GREENS = ['#78a04e', '#86ab55', '#6f9649', '#93b25c', '#7ba256', '#a3b35a'], shade = (x, z, k) => floor.push(flat(blob(x - 4.5 * k, z - 5.8 * k, 5.6 * k, 4.8 * k, .1, 12), .004 + R(0, .01), SHADE));
  const tree = (x, z, k, y = 0) => { if (!hasModel('oakfar')) return []; if (!y) shade(x, z, k); return modelParts(pick(['oakfar', 'ashfar']), x, z, y, undefined, { turn: R(0, 6.28), size: k, leaf: pick(GREENS) }); };
  const bush = (x, z, k) => hasModel('oakfar') ? modelParts('oakfar', x, z, -6.3 * k, undefined, { turn: R(0, 6.28), size: k, leaf: pick(GREENS) }).filter(p => p.mat === 'leaf') : [];
  const grove = (x, z, n, r, min = 0) => { const P = [], put = []; for (let t = 0; t < n * 12 && put.length < n; t++) { const a = R(0, 6.28), d = r * Math.sqrt(R()), X = x + d * Math.cos(a), Z = z + d * Math.sin(a); if (!open(X, Z, 5) || put.some(p => Math.hypot(p[0] - X, p[1] - Z) < 7.5)) continue; put.push([X, Z]); P.push(...tree(X, Z, R(.85, 1.3))); } for (let i = 0; i < 2; i++) { const X = x + R(-r, r), Z = z + R(-r, r); if (open(X, Z, 3)) P.push(...bush(X, Z, R(.34, .5))); } if (P.length) chunks.push({ min, x, z, r, h: 24, list: P }); };
  for (const g of [[-30, -78, 6, 20], [22, -84, 6, 20], [70, -72, 6, 18], [104, -84, 6, 20], [-118, -112, 7, 22], [-78, -36, 4, 12], [80, 8, 4, 12], [-82, 22, 3, 10], [58, 96, 3, 12], [-40, 104, 3, 11]]) grove(...g);
  for (const g of [[-20, -150, 8, 26], [48, -146, 8, 26], [206, -30, 6, 22], [-204, -34, 6, 22], [110, -150, 8, 28], [-90, -170, 8, 28], [-190, -110, 7, 28], [190, -110, 7, 28], [10, 172, 7, 26], [-180, 130, 6, 24], [190, 130, 6, 24]]) grove(...g, 1);
  { const P = []; for (let i = 0; i < 34; i++) { const a = R(0, 6.28), d = R(290, 345), x = d * Math.cos(a), z = d * Math.sin(a); if (Math.abs(z - 58) > 40) P.push(...tree(x, z, R(1.3, 2), hill(x, z) - 1)); } chunks.push({ min: 2, x: 0, z: 0, r: -1, h: 0, list: P }); }

  // Neighbors: a finished house, a lawn with a soft edge, a path to the road and a few trees of their own
  // The first two stand right beside the lot (who: 0 left, 1 right). When the pair has houses of their own there, those show instead.
  NEIGHBORS.forEach(([x, z, turn, t, lot, style], i) => {
    const who = i < 2 ? i : -1, ground = who < 0 ? floor : [];
    const h = blueprintHouse(t, lot, style); h.yard = [1 + 2 + 512, 16 + 2, 1 + 256, 32 + 2, 1 + 16, 2 + 512][i]; const [X, Z] = extent(h), M = new TH.Matrix4().makeRotationY(turn).setPosition(x, 0, z), P = builtParts(h), e = edges(h)[doorEdge(h)], dx = (e.a[0] + e.b[0]) / 2 - X / 2, z0 = e.a[1] - Z / 2 + 5, z1 = turn ? z - 71 : 40.4 - z, c = turn ? -1 : 1;
    for (const p of P) p.geo.applyMatrix4(M); chunks.push({ min: i < 4 ? 0 : 1, x, z, r: 26, h: 24, list: P, who });
    ground.push(flat(blob(x, z + c * 4, 37, 33, .05), -.022, '#90c072'), flat([[x + c * dx - 2, z + c * z0], [x + c * dx + 2, z + c * z0], [x + c * dx + 2.6, z + c * z1], [x + c * dx - 2.6, z + c * z1]].map(p => p)[turn ? 'reverse' : 'slice'](), .002, '#cdbb98'));
    const [x0, x1, y0, y1, a, b] = [x - X / 2, x + X / 2, z - Z / 2, z + Z / 2, 10, 13]; ground.push(flat([[x0, y1], [x1, y1], [x1, y0], [x1 - a, y0 - b], [x0 - a, y0 - b], [x0 - a, y1 - b]], .006, SHADE));
    const own = []; for (const [a, b, k] of [[-31, -20, 1.1], [30, -16, .95], [24, 24, .8]]) own.push(...tree(x + a, z + c * b, k)); chunks.push({ min: 0, x, z, r: 34, h: 0, list: own, who }); if (who >= 0) chunks.push({ min: 0, x, z, r: -1, h: 0, list: ground, who });
  });

  // Ponds with a sandy edge, rocks and reeds
  PONDS.forEach(([x, z, a, b]) => {
    const edge = blob(x, z, a, b, .09, 40), P = [flat(edge.map(([u, v]) => [x + (u - x) * 1.1, z + (v - z) * 1.14]), -.008, '#b9a77f'), flat(edge, .05, '#4f8fa8', 'water')];
    for (let i = 0; i < 17; i++) { const [u, v] = edge[Math.floor(R(0, 40))], r = R(.7, 2), g = clump(r, 0, 0, 0, 1); g.scale(1.25, .62, 1); g.translate(x + (u - x) * 1.06, r * .2, z + (v - z) * 1.08); P.push({ mat: 'plain', col: pick(['#a7a294', '#94908a', '#b5ad9c']), geo: g }); }
    for (let i = 0; i < 46; i++) { const k = Math.floor(R(0, 9)) + pick([0, 21]), [u, v] = edge[k % 40], h = R(2.2, 4), X = x + (u - x) * R(.94, 1.05), Z = z + (v - z) * R(.94, 1.05), Y = X + R(-.5, .5); P.push({ mat: 'plain', col: pick(['#6f9148', '#86a356']), geo: beam([X, 0, Z], [Y, h, Z], .16, .1) }); if (i % 3 === 0) P.push({ mat: 'plain', col: '#7a5334', geo: beam([Y, h - .1, Z], [Y, h + .8, Z], .32, .32) }); }
    chunks.push({ min: 0, x, z, r: -1, h: 0, list: P });
  });
  { // boulders and fallen logs
    const P = []; for (const [x, z] of [[-66, -58], [64, -56], [-70, 6], [72, -30], [88, 84], [-20, 84], [130, -62]]) for (let i = 0; i < 4; i++) { const r = R(.6, 2), g = clump(r, 0, 0, 0, 1); g.scale(1.2, .7, 1); g.translate(x + R(-4, 4), r * .3, z + R(-3, 3)); P.push({ mat: 'plain', col: pick(['#a7a294', '#94908a', '#b5ad9c']), geo: g }); }
    for (const [x, z, t] of [[-50, -62, .5], [40, -64, -.4], [-6, 88, .2]]) { const g = cyl(.8, 10, 0, 0, 0, .6, 10); g.rotateZ(Math.PI / 2); g.rotateY(t); g.translate(x, .7, z); P.push({ mat: 'bark', col: '#a08b72', geo: g }); } chunks.push({ min: 0, x: 0, z: 0, r: -1, h: 0, list: P });
  }

  // Tall grass and wildflowers, thickest in the meadow across the street
  { const by = {}, blade = (col, ...v) => (by[col] ??= []).push(...v);
    for (let i = 0, n = 0; i < 9000 && n < 2600; i++) {
      const far = i % 5 < 3, x = far ? R(-70, 80) : R(-200, 200), z = far ? R(75, 165) : R(-170, 170); if (!open(x, z, 1) || NOISE(Math.floor(x * 2 + 600), Math.floor(z * 2 + 600)) < .46) continue; n++;
      const g = pick(['#86a653', '#9cb164', '#b7b873', '#789c4c']), k = R(.8, 1.5); for (let j = 0; j < 3; j++) { const a = R(0, 6.28), c = Math.cos(a), s = Math.sin(a), l = R(.3, .8); blade(g, x - s * .13, 0, z + c * .13, x + s * .13, 0, z - c * .13, x + c * l, 1.5 * k, z + s * l); }
      if (n % 2) { const y = 1.35 * k, r = .3, f = pick(['#f4f1ff', '#f2c94c', '#e2709a', '#8f7ad6', '#ee8a4a']); blade(f, x - r, y, z - r, x + r, y, z - r, x + r, y + .1, z + r, x - r, y, z - r, x + r, y + .1, z + r, x - r, y, z + r); }
    }
    chunks.push({ min: 0, x: 0, z: 0, r: -1, h: 0, list: Object.entries(by).map(([col, v]) => { const g = new TH.BufferGeometry(), n = v.length / 3; g.setAttribute('position', new TH.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new TH.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new TH.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('shade', new TH.Float32BufferAttribute(Float32Array.from({ length: n }, (_, i) => i % 3 === 2 || col[1] > 'c' ? 1.1 : .72), 1)); return { mat: 'plain', col, geo: g }; }) });
  }
  { // rolling hills, so the land does not just stop. The road runs out between them.
    const p = [], n = 84, rings = [232, 262, 292, 325, 362, 405, 455, 520], at = (i, j) => { const a = i * 2 * Math.PI / n, r = rings[j], x = r * Math.cos(a), z = r * Math.sin(a); return [x, j ? hill(x, z) : -.5, z]; };
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); p.push(...a, ...b, ...c, ...a, ...c, ...d); }
    let g = new TH.BufferGeometry(); g.setAttribute('position', new TH.Float32BufferAttribute(p, 3)); const N = [], v = (x, z) => { const e = 6, a = hill(x + e, z) - hill(x - e, z), b = hill(x, z + e) - hill(x, z - e), l = Math.hypot(a, 2 * e, b); N.push(-a / l, 2 * e / l, -b / l); }, uv = []; for (let i = 0; i < p.length; i += 3) { v(p[i], p[i + 2]); uv.push(p[i], p[i + 2]); }
    g.setAttribute('normal', new TH.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2)); floor.push({ mat: 'ground', col: '#98bb7c', geo: g });
  }
  chunks.push({ min: 0, x: 0, z: 0, r: -1, h: 0, list: floor }); return chunks;
}
// How high the hills are at one spot
function hill(x, z) { const r = Math.hypot(x, z), up = Math.max(0, Math.min(1, (r - 240) / 190)), gap = Math.max(0, Math.min(1, (Math.abs(z - 58) - 18) / 60)), a = Math.atan2(z, x); return -.1 + up * up * (3 - 2 * up) * gap * (24 + 11 * Math.sin(a * 5 + 1) + 7 * Math.sin(a * 9 + r * .02) + 5 * Math.sin(a * 14 + 2)); }

// Adds the world a little at a time, so the game never freezes while it loads.
function makeWorld(scene, mats, done) {
  const all = new TH.Group(), chunks = []; scene.add(all); all.visible = false; let list = null;
  const step = () => { list ??= worldChunks(); const c = list.pop(); if (!c) return; if (c.list.length) { const g = new TH.Group(); g.add(...merge(c.list, mats)); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false; } }); all.add(g); chunks.push({ ...c, list: null, g }); } done(); setTimeout(step, 15); };
  setTimeout(step, 350);
  const own = [{}, {}]; // the pair's houses on the left and right
  return {
    all, chunks,
    mine(...houses) { [0, 1].forEach(i => { const h = houses[i], o = own[i], key = h ? encode(h) : ''; if ((o.key || '') === key) return; if (o.g) { o.g.traverse(q => q.geometry?.dispose()); all.remove(o.g); } o.key = key; o.g = null;
      if (h) { const x = i ? STREET.w : -STREET.w, list = [...builtParts(h), ...lotParts(h)]; list.push({ mat: 'ground', col: '#86bf6b', geo: box(LOT[0], 1, LOT[1], 0, -.5, 0) }); for (const p of list) p.geo.translate(x, 0, 0); o.x = x; o.g = new TH.Group(); o.g.add(...merge(list, mats)); o.g.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = false; }); all.add(o.g); } done(); }); },
    // Hide anything that stands between you and the house
    show(on, level, cam, to) {
      all.visible = on; if (!on) return; const dx = to.x - cam.x, dy = to.y - cam.y, dz = to.z - cam.z, L = dx * dx + dz * dz || 1;
      for (const c of chunks) { let see = level >= c.min && !(own[c.who]?.g) && !own.some(o => o.g && Math.abs(c.x - o.x) < 57 && Math.abs(c.z) < 46 && c.r > 0); if (see && c.r > 0 && c.h) { const t = Math.max(0, Math.min(1, ((c.x - cam.x) * dx + (c.z - cam.z) * dz) / L)), d = Math.hypot(cam.x + dx * t - c.x, cam.z + dz * t - c.z); see = !(t < .9 && d < c.r + 8 && cam.y + dy * t < c.h + 5); } c.g.visible = see; }
      for (const o of own) if (o.g) { const t = Math.max(0, Math.min(1, ((o.x - cam.x) * dx - cam.z * dz) / L)), d = Math.hypot(cam.x + dx * t - o.x, cam.z + dz * t); o.g.visible = !(t < .9 && d < 40 && cam.y + dy * t < 26); }
    }
  };
}
