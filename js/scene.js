// The 3D house. parts() lists every piece; the page decides which ones to show.
// Started from old-version: same materials, camera and "drop into place" idea.
const TH = THREE, SL = .5; // SL is the slab thickness
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new TH.BoxGeometry(w, h, d); const u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; g.translate(x, y, z); for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); u.setXY(i, ax > .5 ? p.getZ(i) : p.getX(i), ay > .5 ? p.getZ(i) : p.getY(i)); } return g; };
const cyl = (r, h, x, y, z, r2 = r, n = 24) => { const g = new TH.CylinderGeometry(r2, r, h, n); const u = g.attributes.uv, m = g.attributes.normal, p = g.attributes.position, up = Math.hypot(h, r - r2); for (let i = 0; i < u.count; i++) { if (Math.abs(m.getY(i)) > .999) u.setXY(i, p.getX(i), p.getZ(i)); else u.setXY(i, u.getX(i) * 2 * Math.PI * Math.max(r, r2), u.getY(i) * up); } g.translate(x, y + h / 2, z); return g; }; // texture sizes in feet
const M4 = (x, y, z, ry = 0, rx = 0) => new TH.Matrix4().makeTranslation(x, y, z).multiply(new TH.Matrix4().makeRotationY(ry)).multiply(new TH.Matrix4().makeRotationX(rx));

// A clump of leaves: a bumpy ball, lighter on top and darker below.
const clump = (r, x, y, z, n = 1) => { const g = new TH.IcosahedronGeometry(r, n), p = g.attributes.position, q = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r, b = p.getY(i) / r, c = p.getZ(i) / r, k = .9 + .1 * Math.sin(a * 5.1 + x * 3) * Math.sin(b * 4.3 + y) * Math.sin(c * 4.7 + z * 2) - .06 * (n > 1 ? Math.abs(Math.sin(a * 11 + b * 7 + c * 9 + x)) : 0); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); q[i] = .84 + .24 * b + (k - .9) * 1.4; } g.setAttribute('shade', new TH.BufferAttribute(q, 1)); g.translate(x, y, z); return g; };

// tag: groups pieces that move together. st: the stage that adds the piece.
// The middle of the house sits at 0,0. +z is the street.
function parts(s) {
  const P = [], [X, Z] = extent(s), H = WALL_H, sty = styleOf(s), E = edges(s), op = openings(s);
  const add = (st, tag, mat, col, geo, m) => { if (m) geo.applyMatrix4(m); const p = { st, tag, mat, col, geo }; P.push(p); return p; };
  const wood = '#dcb77f', wood2 = '#c99d5f', ox = -X / 2, oz = -Z / 2;
  const flat = (h, y, pts = corners(s)) => { const sh = new TH.Shape(pts.map(([x, z]) => new TH.Vector2(x + ox, -(z + oz)))); const g = new TH.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  // 0: stakes and string mark the plan
  add(0, 'chalk', 'ghost', '#2f86e0', flat(.1, .08));
  E.forEach(e => {
    add(0, 'stake', 'plain', '#e8661b', box(.4, 3, .4, e.a[0] + ox, 1.5, e.a[1] + oz));
    add(0, 'string', 'plain', '#ffffff', box(e.len, .16, .16, e.len / 2, 2.2, 0), M4(e.a[0] + ox, 0, e.a[1] + oz, Math.atan2(-e.dz, e.dx)));
  });
  // 1: slab, floor boards and wall frames
  add(1, 'slab', 'plain', '#bdbcb6', flat(SL - .06, 0));
  add(1, 'floor', 'boards', '#d9a866', flat(.08, SL - .06));
  const wallAt = E.map(e => M4(e.a[0] + ox, SL, e.a[1] + oz, Math.atan2(-e.dz, e.dx)));
  E.forEach((e, k) => {
    const len = e.len, m = wallAt[k], o = op[k]; add(1, 'slab', 'stone', '#a9a59b', box(len + .3, .36, .28, len / 2, .18 - SL, .02), m);
    let a = 0; for (const q of o.filter(q => q.k === 'door')) { add(1, 'plate', 'plain', wood2, box(q.x - q.w / 2 - a, .16, .4, (a + q.x - q.w / 2) / 2, .12, -.25), m); a = q.x + q.w / 2; }
    add(1, 'plate', 'plain', wood2, box(len - a, .16, .4, (a + len) / 2, .12, -.25), m);
    add(1, 'topplate', 'plain', wood2, box(len, .32, .4, len / 2, H - .16, -.25), m);
    const n = Math.round(len / 1.3333), stud = (x, w) => add(1, 'stud', 'plain', wood, box(w, H - .5, .4, x, .18 + (H - .5) / 2, -.25), m);
    for (let i = 0; i <= n; i++) { const x = Math.min(len - .1, Math.max(.1, len * i / n)); if (!o.some(q => Math.abs(q.x - x) < q.w / 2 + .3)) stud(x, .17); if (i && o.every(q => Math.abs(q.x - len * (i - .5) / n) > q.w / 2 + len / n)) add(1, 'stud', 'plain', wood2, box(len / n - .17, .17, .36, len * (i - .5) / n, 5 + (i % 2 ? .16 : -.16), -.25), m); } // short blocks between the studs
    for (const q of o) {
      for (const d of [-1, 1]) stud(q.x + d * (q.w / 2 + .1), .2);
      add(1, 'stud', 'plain', wood2, box(q.w + .4, .5, .4, q.x, q.y + q.h + .25, -.25), m);
      if (q.y) add(1, 'stud', 'plain', wood2, box(q.w, .17, .4, q.x, q.y - .08, -.25), m);
      for (const x of [-.75, .75]) { const y0 = q.y + q.h + .5, h = H - .32 - y0; add(1, 'stud', 'plain', wood, box(.17, h, .4, q.x + x, y0 + h / 2, -.25), m); if (q.y) add(1, 'stud', 'plain', wood, box(.17, q.y - .34, .4, q.x + x, .18 + (q.y - .34) / 2, -.25), m); }
    }
  });
  // 2: deck behind the house. "deckplan" is the see-through one that follows the corners while students drag.
  const dk = deckPts(s.deck).map(([x, y]) => [x, -y]).reverse(), df = deckFacts(s.deck);
  if (df.real) {
    add(2, 'deckplan', 'ghost', '#e8661b', flat(.2, .3, dk));
    add(2, 'deckbase', 'plain', '#8f6238', flat(.36, .06, dk)); add(2, 'deckboards', 'boards', '#c98d52', flat(.14, .42, dk));
    dk.forEach((p, i) => { // railing on the three open sides, with a gap for steps on the far side
      const q = dk[(i + 1) % 4]; if (p[1] === 0 && q[1] === 0) return;
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]), m = M4(p[0] + ox, .56, p[1] + oz, Math.atan2(-(q[1] - p[1]), q[0] - p[0])), gap = i === 0 && len >= 8 ? 4 : 0; add(2, 'deckbase', 'plain', '#a8743f', box(len, .34, .12, len / 2, -.24, 0), m);
      if (gap) { add(2, 'rail', 'boards', '#c98d52', box(3.8, .12, 1.2, len / 2, -.24, -.66), m); add(2, 'rail', 'plain', '#8f6238', box(3.8, .26, 1.1, len / 2, -.43, -.66), m); } // a step down to the yard
      for (const [a, b] of gap ? [[0, (len - gap) / 2], [(len + gap) / 2, len]] : [[0, len]]) {
        add(2, 'rail', 'plain', sty.trim, box(b - a, .22, .4, (a + b) / 2, 3, 0), m); add(2, 'rail', 'plain', sty.trim, box(b - a, .16, .2, (a + b) / 2, .5, 0), m);
        const n = Math.max(1, Math.round((b - a) / .9)); for (let j = 0; j <= n; j++) { const post = j === 0 || j === n; if (post) add(2, 'rail', 'plain', sty.trim, box(.58, .14, .58, a + (b - a) * j / n, 3.37, 0), m); add(2, 'rail', 'plain', sty.trim, box(post ? .4 : .13, post ? 3.3 : 2.5, post ? .4 : .13, a + (b - a) * j / n, post ? 1.65 : 1.75, 0), m); }
      }
    });
  }
  addition(s, add, ox, oz + E[0].len / 2);
  roof(s, add, ox, oz, wallAt, flat);
  circle(s, add, X, wallAt[E.length - 1], E[E.length - 1].len);
  siding(s, add, wallAt, op);
  if (styleOf(s).x) details(s, add, wallAt, op, ox, oz);
  return P;
}

// The extra pieces that make each design different. Only for looks: no extra doors or windows, so the siding questions stay true.
// Roof pieces go up with the roof. Wall pieces go up with the siding. Everything adapts to the floor plan and roof the pair picks.
function details(s, add, wallAt, op, ox, oz) {
  const sty = styleOf(s), E = edges(s), C = corners(s), de = doorEdge(s), H = WALL_H, Y = SL + H, W = roofWidth(s), L = E[de].len, faces = roofFaces(s), low = s.roof === 'flat' || s.roof === 'shed', big = boardFacts(s.boards).big, mat = sideMat(s), col = sideColor(s), rc = roofColor(s), V2 = (a, b) => new TH.Vector2(a, b);
  const top = (m, c, g) => add(4, 'cover', m, c, g), wall = (i, m, c, g) => add(6, 'sidetrim', m, c, g, wallAt[i]), yard = (m, c, g) => add(6, 'sidetrim', m, c, g), ball = (r, x, y, z, n = 1) => { const g = new TH.IcosahedronGeometry(r, n); g.translate(x, y, z); return g; };
  // How high the roof is over one spot, in feet above the walls
  const up = (x, z) => { let y = s.roof === 'flat' ? .6 : 0; for (const f of faces) { let c = false; f.forEach((a, i) => { const b = f[(i + 1) % f.length]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); if (!c) continue;
    for (let k = 2; k < f.length; k++) { const [a, b, d] = [f[0], f[1], f[k]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = u[0] * v[1] - u[1] * v[0]; if (Math.abs(n) < .01) continue; y = Math.max(y, a[2] + ((x - a[0]) * (u[2] * v[1] - u[1] * v[2]) + (z - a[1]) * (u[0] * v[2] - u[2] * v[0])) / n); break; } } return y; };
  const long = s.shape === 'trap' ? TRAPS[s.tz][1] : s.shape === 'rect' ? s.rL : s.mL, ridges = low ? [] : faces.flatMap(f => f.map((a, i) => [a, f[(i + 1) % f.length]])).filter(([a, b]) => a[2] > .5 && Math.abs(a[2] - b[2]) < .01).sort((p, q) => q[0][2] - p[0][2] || Math.abs(q[1][0] - q[0][0]) - Math.abs(p[1][0] - p[0][0])), [r0, r1] = (ridges[0] || [[0, 0, 0], [0, 0, 0]]).slice().sort((a, b) => a[0] - b[0]);
  const spot = t => low ? [long * (t < .5 ? .12 : .87), W * .74] : [r0[0] + (r1[0] - r0[0]) * t, r0[1]]; // a place along the ridge, clear of the solar panels
  const tops = low ? [spot(0), spot(1)] : [spot(.03), spot(.97)], ends = s.shape === 'tee' ? z => (z > 3 ? [[-5, -1.6], [L + 5, -1.6]] : [[-2.6, -1.6], [L + 2.6, -1.6]]) : z => [[1.3, z], s.shape === 'ell' && z > 3 ? [L + s.wW - 1.3, s.wD + z] : [L - 1.3, z]]; // the two ends of the front wall
  const rim = []; { const seen = {}; faces.forEach(f => f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = [a, b].map(q => q.map(v => v.toFixed(2)).join()).sort().join(); (seen[k] ??= []).push([a, b]); })); for (const l of Object.values(seen)) if (l.length === 1) rim.push(l[0]); }
  const nearDoor = (x, z) => z > E[de].a[1] - .5 && Math.abs(x - (E[de].a[0] + E[de].b[0]) / 2) < big / 2 + .9;
  const stack = (t, w = 2.6) => { const [x, z0] = spot(t), z = z0 + (low ? 0 : 1.1), a = Math.max(.15, Math.min(...[-1, 1].flatMap(i => [-1, 1].map(j => up(x + i * w / 2, z + j * w / 2)))) - .6), b = up(...spot(t)) + 3.6, m = sty.mat === 'stone' ? 'stone' : 'brick', c = sty.mat === 'stone' ? col : '#9a5240'; top(m, c, box(w, b - a, w, x + ox, Y + (a + b) / 2, z + oz)); top('plain', '#cfc8bb', box(w + .6, .4, w + .6, x + ox, Y + b + .1, z + oz)); for (const d of [-.6, .6]) top('plain', '#b5603c', cyl(.42, 1, x + ox + d, Y + b + .3, z + oz, .36, 10)); };
  const mast = ([x, z], c, h = 5.5) => { const y = Y + up(x, z); top('plain', '#d9d4c8', cyl(.11, h, x + ox, y - .2, z + oz, .08, 8)); top('plain', '#d8b04a', ball(.22, x + ox, y + h - .1, z + oz)); top('plain', c, sheet([[x + ox, y + h - .5, z + oz], [x + ox + 3, y + h - 1.3, z + oz], [x + ox, y + h - 2.1, z + oz]], .08)); };
  const clear = i => { const L = E[i].len, l = op[i].map(q => { const h = q.k === 'door' ? Math.max(2, big / 2 + .4) : q.w / 2 + (q.k === 'round' ? 1.1 : sty.shutter ? 1.6 : .6); return [q.x - h, q.x + h]; }).sort((a, b) => a[0] - b[0]), out = []; let a = .3; for (const [p, q] of [...l, [L - .3, L]]) { if (p - a > 1.2) out.push([a, p]); a = Math.max(a, q); } return out; }; // the parts of a wall with nothing on them
  const foot = (x, z, r) => Y + Math.max(.15, Math.min(...[...Array(8)].map((_, i) => up(x + r * Math.cos(i * Math.PI / 4), z + r * Math.sin(i * Math.PI / 4)))) - .3); // how low a roof piece must start, so no gap shows on a steep roof
  const free = clear(de), left = free.length && free[0][0] < .4 ? free[0][1] : .3, right = free.length && free[free.length - 1][1] > L - .4 ? free[free.length - 1][0] : L - .3; // room beside the first and last window on the front wall
  const plank = (i, x0, y0, x1, y1, c, w = .36) => { const g = box(Math.hypot(x1 - x0, y1 - y0), w, .12); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, .17); wall(i, 'plain', c, g); };
  const around = (y, h, m, c, d = .22) => E.forEach((e, i) => { if (!i) return; let a = 0; for (const q of [...op[i].filter(q => y < q.y + q.h + .6 && y + h > q.y - .6 && q.k !== 'win').sort((p, q) => p.x - q.x), { x: e.len + 1.8, w: 0 }]) { const m = q.k === 'round' ? .9 : .35, b = Math.min(e.len, q.x - q.w / 2 - (q.w ? m : 1.8)); if (b > a) wall(i, m, c, box(b - a + (b === e.len ? .16 : 0), h, d, (a + b) / 2, y + h / 2, d / 2 + .1)); a = q.x + q.w / 2 + m; } });
  const DRAW = {
    chimney: () => stack(.9), chimneys: () => { stack(.05, 2.4); stack(.95, 2.4); },
    pipe: () => { const [x, z] = spot(.9), y = up(x, z); top('plain', '#aeb6bc', cyl(.7, 6, x + ox, Y + y - .6, z + oz, .7, 16)); for (const h of [1, 3]) top('plain', '#7f888f', cyl(.8, .22, x + ox, Y + y + h, z + oz, .8, 16)); top('plain', '#7f888f', cyl(1.2, .7, x + ox, Y + y + 5.5, z + oz, .1, 16)); },
    cupola: () => { const [x, z] = spot(low ? 1 : .5), y = Y + up(x, z), X = x + ox, Z = z + oz; { const b = foot(x, z, 2.5); top(mat, col, box(3.6, y + 2.6 - b, 3.6, X, (y + 2.6 + b) / 2, Z)); } top('plain', sty.trim, box(4.1, .3, 4.1, X, y + 2.6, Z)); for (const a of [0, 1, 2, 3]) for (let k = 0; k < 4; k++) top('plain', k % 2 ? sty.trim : '#3b3f45', box(2.2, .36, .16, 0, 0, 0).applyMatrix4(M4(X + 1.8 * Math.sin(a * Math.PI / 2), y + .9 + k * .4, Z + 1.8 * Math.cos(a * Math.PI / 2), a * Math.PI / 2))); const g = cyl(3.1, 2.3, 0, 0, 0, .05, 4); g.rotateY(Math.PI / 4); g.translate(X, y + 2.7, Z); top('plain', rc, g); top('plain', '#2b2f36', cyl(.08, 2.6, X, y + 4.8, Z, .08, 6)); top('plain', '#2b2f36', box(2.4, .16, .12, X, y + 6.6, Z)); top('plain', '#d8b04a', ball(.26, X, y + 7.4, Z)); top('plain', '#2b2f36', sheet([[X + 1.2, y + 7.1, Z], [X + 2.1, y + 6.6, Z], [X + 1.2, y + 6.1, Z]], .1)); },
    lantern: () => { const [x, z1] = spot(low ? 1 : .5), y = Y + up(x, z1), z = z1 + (low ? 0 : .7), X = x + ox, Z = z + oz; { const b = foot(x, z, 2.4); top('plain', sty.trim, cyl(2.5, y + 1.6 - b, X, b, Z, 2.2, 20)); } top('plain', rc, cyl(2.42, .8, X, y + .1, Z, 2.36, 20)); top('plain', '#2b2f36', cyl(3, .25, X, y + 1.6, Z, 3, 20)); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; top('plain', '#2b2f36', cyl(.07, 1, X + 2.8 * Math.sin(a), y + 1.8, Z + 2.8 * Math.cos(a), .07, 6)); } const g = new TH.TorusGeometry(2.8, .08, 6, 24); g.rotateX(Math.PI / 2); g.translate(X, y + 2.8, Z); top('plain', '#2b2f36', g); top('glass', '#ffe9b0', cyl(1.5, 2.3, X, y + 1.8, Z, 1.5, 12)); top('plain', rc, cyl(2.1, 1.7, X, y + 4.1, Z, .1, 20)); top('plain', '#d8b04a', ball(.3, X, y + 5.9, Z)); },
    finials: () => { for (const [x, z] of low ? tops : [r0, r1]) { const y = Y + (low ? up(x, z) : r0[2]); top('plain', '#d8b04a', cyl(.22, 1.5, x + ox, y + .3, z + oz, .06, 8)); top('plain', '#d8b04a', ball(.34, x + ox, y + .8, z + oz)); } },
    flag: () => mast(tops[1], sty.door, 7), flags: () => tops.forEach(p => mast(p, sty.door)),
    battlement: () => { const block = (x, z, y, ry) => top(mat, col, box(1.3, 1.5, .8, 0, 0, 0).applyMatrix4(M4(x + ox, Y + y, z + oz, ry))); if (s.roof === 'flat') { E.forEach((e, i) => { const n = Math.round(e.len / 2.5); for (let k = 0; k < n; k++) add(4, 'cover', mat, col, box(1.35, 1.4, .72, (k + .5) * e.len / n, H + 2.25, 0), wallAt[i]); }); return; }
      for (const [a, b] of rim) { if (Math.abs(a[2] - b[2]) > .01 || a[2] > s.rise * .5 || (a[0] < 0 && b[0] < 0)) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.5)), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (nearDoor(x, z)) continue; top(mat, col, box(l / n + .05, 1.2, .7, 0, 0, 0).applyMatrix4(M4(x + ox, Y + a[2] + .1, z + oz, ry))); block(x, z, a[2] + 1.3, ry); } } },
    turrets: () => { const pick = s.shape === 'tee' ? [6, 7] : s.shape === 'ell' ? [3, 4, 5] : [2, 3]; for (const i of pick) { const p = E[(i + E.length - 1) % E.length], q = E[i], nx = -p.dz - q.dz, nz = p.dx + q.dx, l = Math.hypot(nx, nz), far = (l > 1.5 ? 3.9 / l : 1.7) / l, x = C[i][0] + ox + far * nx, z = C[i][1] + oz + far * nz, y = SL + 5; yard(mat, col, cyl(.4, 2.2, x, y - 2.2, z, 2, 20)); yard(mat, col, cyl(2, 8.4, x, y, z, 2, 20)); yard('plain', sty.trim, cyl(2.15, .35, x, y, z, 2.15, 20)); yard('plain', sty.trim, cyl(2.4, .5, x, y + 8, z, 2.4, 20)); for (const a of [.785, -.785, 2.356, -2.356]) yard('plain', '#2b2f36', box(.35, 1.7, .1, 0, 0, 0).applyMatrix4(M4(x + 2 * Math.sin(a), y + 5.6, z + 2 * Math.cos(a), a))); yard('shingle', rc, cyl(2.5, 5, x, y + 8.5, z, .02, 20)); yard('plain', '#d8b04a', ball(.26, x, y + 13.6, z)); } },
    loft: () => { const i = E.length - 2; if (s.roof !== 'gable') return; const x = s.shape === 'ell' ? s.wD + W / 2 : E[i].len / 2, h = Math.min(3.6, s.rise - 2.2), y = H + .5; wall(i, 'batten', sty.trim, box(3.4, h, .2, x, y + h / 2, .18)); wall(i, 'plain', col, box(2.8, h - .6, .1, x, y + h / 2, .28)); for (const d of [-1, 1]) { const g = box(Math.hypot(2.8, h - .6), .26, .1); g.rotateZ(d * Math.atan2(h - .6, 2.8)); g.translate(x, y + h / 2, .36); wall(i, 'plain', sty.trim, g); } wall(i, 'plain', '#6b4a2e', box(.3, .3, 2.6, x, y + h + .6, 1.2)); },
    xbrace: () => { for (const [a, b] of [[.6, Math.min(3, left)], [Math.max(L - 3, right), L - .6]]) { if (b - a < 1.2) continue; plank(de, a, 1, b, 8.8, sty.trim, .3); plank(de, a, 8.8, b, 1, sty.trim, .3); for (const y of [1, 8.8]) plank(de, a, y, b, y, sty.trim, .3); } },
    timber: () => { E.forEach((e, i) => { if (!i) return; plank(i, .2, 8.7, e.len - .2, 8.7, sty.trim); for (const [a, b] of clear(i)) { const n = Math.max(1, Math.round((b - a) / 4.5)); for (let k = 0; k < n; k++) { const p = a + (b - a) * k / n, q = a + (b - a) * (k + 1) / n; for (const x of [p, q]) plank(i, x, .6, x, 8.7, sty.trim); if (q - p > 2) k % 2 ? plank(i, p, 8.5, q, .8, sty.trim) : plank(i, p, .8, q, 8.5, sty.trim); } } });
      if (s.roof === 'gable') for (const [i, c, half, R] of [[E.length - 2, s.shape === 'ell' ? s.wD + W / 2 : E[E.length - 2].len / 2, s.shape === 'trap' ? E[2].len / 2 : W / 2, s.rise], ...(s.shape === 'tee' || s.shape === 'ell' ? [[3, E[3].len / 2, E[3].len / 2, s.rise * E[3].len / W]] : [])]) for (let x = -Math.floor(half / 2.6) * 2.6; x < half; x += 2.6) { const h = R * (1 - Math.abs(x) / half) - .7; if (h > .5) plank(i, c + x, H, c + x, H + h, sty.trim); } },
    skirt: () => around(0, 1.6, 'stone', '#a99c8c', .3), bands: () => { around(8.1, 1.1, 'plain', rc, .1); around(.5, .75, 'plain', rc, .1); if (isTower(s)) { const r = s.cD / 2, x = ox - r + .3, z = oz + E[0].len / 2; for (const y of [1.2, s.cH - 1.6]) yard('plain', rc, cyl(r + .05, .75, x, .3 + y, z, r + .05, 40)); } },
    slats: () => { for (const d of [0, 1]) for (let k = 0; k < 6; k++) { const x = .7 + k * .5; if (x + .2 < (d ? L - right : left)) wall(de, 'plain', k % 2 ? '#b98046' : '#a8703a', box(.3, H - 1.3, .3, d ? L - x : x, H / 2, .3)); } },
    beams: () => E.forEach((e, i) => { if (!i || i === E.length - 1) return; for (let x = 1.6; x < e.len - 1; x += 3) if (i !== de || Math.abs(x - L / 2) > big / 2 + .4) wall(i, 'plain', '#7a5236', cyl(.3, 1.3, 0, 0, 0, .3, 10).rotateX(Math.PI / 2).translate(x, 9, .1)); }),
    planters: () => { for (const [x, z] of ends(1.5)) { wall(de, 'plain', '#3a3f45', box(1.7, 2, 1.7, x, .5, z)); wall(de, 'plain', '#5b9150', clump(1.15, x, 2.2, z, 2)); wall(de, 'plain', '#78a85c', clump(.7, x + .2, 3.1, z, 1)); } },
    cactus: () => ends(2.2).forEach(([x, z], k) => { const h = k ? 5 : 6.4, c = '#5f8f56'; wall(de, 'plain', c, cyl(.6, h, x, -SL, z, .5, 10)); wall(de, 'plain', c, ball(.5, x, h - SL, z)); for (const [d, a, b] of [[-1, .38, 1.7], [1, .55, 1.3]]) { wall(de, 'plain', c, box(1, .55, .55, x + d * .8, h * a, z)); wall(de, 'plain', c, cyl(.32, b, x + d * 1.15, h * a - .2, z, .3, 8)); wall(de, 'plain', c, ball(.3, x + d * 1.15, h * a - .2 + b, z)); } wall(de, 'plain', '#e8708a', ball(.24, x, h - SL + .45, z)); }),
    palms: () => ends(4.2).forEach(([x, z], k) => { const h = k ? 10 : 11.5, lean = k ? .9 : -.9; for (let j = 0; j < 7; j++) { const t = j / 7; wall(de, 'plain', j % 2 ? '#a08058' : '#8d6f4b', cyl(.46 - .16 * t, h / 7 + .05, x + lean * t * t, -SL + h * t, z + .5 * t, .4 - .16 * t, 9)); } const X = x + lean, Z = z + .5, y = h - SL; for (let j = 0; j < 9; j++) { const a = j * 2 * Math.PI / 9 + k, c = Math.cos(a), q = Math.sin(a), p = (r, d, o) => [X + r * c - o * q, y + d, Z + r * q + o * c], g = j % 2 ? '#5f9a4c' : '#76ad57'; for (const o of [-1, 1]) { wall(de, 'plain', g, sheet([p(0, .1, 0), p(2, .75, o * .7), p(2.2, .9, 0)], .05)); wall(de, 'plain', g, sheet([p(2, .75, o * .7), p(4, -1, o * .3), p(4.2, -1, 0), p(2.2, .9, 0)], .05)); } } for (const d of [-.35, .35]) wall(de, 'plain', '#7a5334', ball(.32, X + d, y - .25, Z + .2)); }),
    surf: () => ends(1).forEach(([x, z], k) => [[0, k ? '#ee7f62' : '#2f9a94'], [1.5, k ? '#57b7d8' : '#ffffff']].forEach(([d, c], j) => { const at = x + (k ? -d : d); if (s.shape !== 'tee' && (k ? at - .8 < right : at + .8 > left)) return; const g = ball(1, 0, 0, 0, 3); g.scale(.75, 3.5, .13); const h = box(.16, 5.8, .3); for (const q of [g, h]) { q.rotateX(-.12); q.translate(at, 3, z + (s.shape === 'tee' ? 0 : -.15)); } wall(de, 'plain', c, g); wall(de, 'plain', j ? '#e8661b' : '#fff4d8', h); })),
    ivy: () => { for (const [a, d] of [[.2, 1], [L - .2, -1]]) for (let k = 0; k < 20; k++) { const t = k / 20, y = t * 8.6, w = Math.min(2, (d > 0 ? left : L - right) - .6) * (1 - t * .7); wall(de, 'plain', ['#4f8445', '#659a50', '#7dae5e'][k % 3], clump(.42 + .2 * (k % 3) / 2, a + d * w * (k * .618 % 1), y, .28, 1)); if (k % 4 === 1) wall(de, 'plain', '#f3a9bd', ball(.17, a + d * w * (k * .618 % 1), y + .1, .75, 0)); } },
    lace: () => { const put = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / .9)), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let k = 0; k < n; k++) { const t = (k + .5) / n; top('plain', sty.trim, cyl(.42, .16, 0, 0, 0, .42, 9).rotateX(Math.PI / 2).applyMatrix4(M4(a[0] + (b[0] - a[0]) * t + ox, Y + a[2] + (b[2] - a[2]) * t - .42, a[1] + (b[1] - a[1]) * t + oz, ry))); } }; if (s.roof === 'flat') E.forEach(e => put([e.a[0] - .35 * e.dz, e.a[1] + .35 * e.dx, 1.4], [e.b[0] - .35 * e.dz, e.b[1] + .35 * e.dx, 1.4])); else for (const [a, b] of rim) if (!(a[0] < 0 && b[0] < 0)) put(a, b); },
    candy: () => { const c = ['#d9402f', '#f3c33c', '#5faf62', '#57b7d8', '#a06bd0'], [p, q] = low ? [[long * .1, W * .9], [long * .9, W * .9]] : [r0, r1], n = Math.max(1, Math.round(Math.abs(q[0] - p[0]) / 1.9)); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1]; top('plain', c[k % 5], ball(.55, x + ox, Y + (low ? up(x, z) : r0[2]) + .75, z + oz, 1)); } ends(2).forEach(([x, z], k) => { wall(de, 'plain', '#ffffff', cyl(.13, 4.4, x, -SL, z, .13, 8)); [1.2, .8, .4].forEach((r, j) => wall(de, 'plain', [c[k * 3], '#ffffff', c[k * 3]][j], cyl(r, .3 + j * .06, 0, 0, 0, r, 20).rotateX(Math.PI / 2).translate(x, 4.7, z - .15 - j * .03))); }); },
    torches: () => { for (const d of [-1, 1]) { const x = L / 2 + d * 2.4; wall(de, 'plain', '#2b2f36', box(.24, 1.3, .24, x, 5.3, .55)); wall(de, 'plain', '#2b2f36', box(.2, .2, .5, x, 5.1, .3)); wall(de, 'glass', '#ffb04a', cyl(.3, .95, x, 5.95, .55, .02, 8)); } },
  };
  for (const k of sty.x) DRAW[k]();
}

// 3: the addition. It touches the middle of the left wall at (x, z) and grows to the left.
function addition(s, add, x, z) {
  const sty = styleOf(s), y = .3, W = '#ffffff';
  const skin = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; }; // keeps boards and shingles life size
  const sharp = g => { g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
  const plan = g => add(3, 'addplan', 'ghost', '#e8661b', g), base = (...a) => add(3, 'addbase', ...a), wall = (...a) => add(3, 'addwall', ...a), top = (...a) => add(3, 'addtop', ...a);
  if (s.add === 'garage') {
    const { gW: w, gL: l, gH: h } = s, cx = x - w / 2, front = z + l / 2, road = LOT[1] / 2 - front;
    plan(box(w, h, l, cx, y + h / 2, z)); base('plain', '#bdbcb6', box(w + 1, .3, l + 1, cx, .15, z)); base('plain', '#cdc8bd', box(w - 2, .12, road, cx, .07, front + road / 2));
    wall(sideMat(s), sideColor(s), box(w, h, l, cx, y + h / 2, z));
    for (const a of [-1, 1]) for (const b of [-1, 1]) wall('plain', sty.trim, box(.5, h, .5, cx + a * w / 2, y + h / 2, z + b * l / 2));
    wall('plain', sty.trim, box(w - 2.4, 7.4, .2, cx, y + 3.7, front + .08)); for (let i = 0; i < 4; i++) wall('plain', i === 3 ? '#cfe0e8' : doorColor(s), box(w - 3, 1.6, .2, cx, y + .95 + i * 1.72, front + .18));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const pw = (w - 3) / 4, px = cx + (j - 1.5) * pw, py = y + .95 + i * 1.72; if (i < 3) wall('plain', doorColor(s), box(pw - .5, 1, .08, px, py, front + .31)); else if (j) wall('plain', doorColor(s), box(.16, 1.6, .1, px - pw / 2, py, front + .3)); } // raised door panels
    wall('plain', '#d8dde0', box(1, .16, .14, cx, y + 1.9, front + .36)); for (const d of [-1, 1]) { const lx = cx + d * (w / 2 - .62); wall('plain', '#2b2f36', box(.42, .16, .5, lx, y + 6.75, front + .3)); wall('glass', '#ffe2a8', box(.3, .6, .34, lx, y + 6.35, front + .3)); }
    wall('plain', sty.trim, box(.3, .25, 4.5, x - w - .16, y + 3, z)); wall('plain', sty.trim, box(.24, .12, 3.4, x - w - .14, y + 5, z)); for (let q = front + 4; q < LOT[1] / 2 - 1; q += 4) base('plain', '#a19c91', box(w - 2, .02, .12, cx, .135, q));
    top('plain', sty.trim, box(w + 1.36, .2, l + 1.76, cx, y + h + .1, z));
    wall('plain', sty.trim, box(.2, 3.6, 4, x - w - .05, y + 5, z)); wall('glass', '#9cc3da', box(.2, 3, 3.4, x - w - .12, y + 5, z));
    top('plain', roofColor(s), box(w + 1.2, .5, l + 1.6, cx, y + h + .25, z));
  } else if (s.add === 'green') {
    const { tB: b, tH: h, tL: l } = s, slope = Math.hypot(b / 2, h), th = Math.atan2(h, b / 2), sh = new TH.Shape([new TH.Vector2(-b / 2, 0), new TH.Vector2(b / 2, 0), new TH.Vector2(0, h)]);
    const solid = () => { const g = new TH.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - l, y, z); return g; };
    plan(solid()); base('plain', '#bdbcb6', box(l + 1, .3, b + 1, x - l / 2, .15, z));
    for (const d of [-1, 1]) { base('plain', '#7b5a3c', box(l - 3, 1, 2, x - l / 2, y + .5, z + d * (b / 2 - 2.6))); for (let i = 0; i < l / 2 - 2; i++) { const g = new TH.IcosahedronGeometry(.8, 1); g.translate(x - l + 2.6 + i * 2, y + 1.4, z + d * (b / 2 - 2.7)); base('plain', i % 3 ? '#4f9a4c' : '#d9574a', g); } }
    const n = Math.round(l / 2); for (let i = 0; i <= n; i++) for (const d of [-1, 1]) wall('plain', W, box(.24, .24, slope, 0, 0, 0), M4(x - l + l * i / n, y + h / 2, z + d * b / 4, 0, d * th));
    for (const d of [-1, 0, 1]) wall('plain', W, box(l, .3, .3, x - l / 2, d ? y + .1 : y + h, z + d * b / 2)); for (const d of [-1, 1]) wall('plain', W, box(.24, h * .62, .24, x - l, y + h * .31, z + d * b * .19)); wall('plain', W, box(.24, .24, b * .38, x - l, y + h * .62, z));
    for (const d of [-1, 1]) wall('plain', W, box(l, .16, .16, x - l / 2, y + h / 2, z + d * b / 4)); wall('plain', '#8a9299', box(.12, .5, .12, x - l - .16, y + h * .3, z + b * .12)); // side bars and a door handle
    top('pane', '#bfe6ee', solid());
  } else if (s.add === 'hex') {
    const h = s.hH, r = HEX.side, cx = x - r * Math.cos(Math.PI / 6), six = (R, H, Y) => sharp(cyl(R, H, cx, Y, z, R, 6));
    plan(six(r, h, y)); base('plain', '#bdbcb6', six(r + .6, .3, 0)); base('boards', '#d9a866', six(r - .3, .1, y));
    wall(sideMat(s), sideColor(s), six(r - .05, 2.4, y));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, px = cx + r * Math.sin(a), pz = z + r * Math.cos(a); wall('plain', sty.trim, box(.55, h, .55, px, y + h / 2, pz));
      const b = a + Math.PI / 6, ap = r * Math.cos(Math.PI / 6); for (const Y of [2.4, h - .3]) wall('plain', sty.trim, box(r, .3, .35, 0, 0, 0), M4(cx + ap * Math.sin(b), y + Y, z + ap * Math.cos(b), b)); wall('plain', sty.trim, box(.2, h - 2.4, .2, cx + ap * Math.sin(b), y + 2.4 + (h - 2.4) / 2, z + ap * Math.cos(b))); }
    for (let i = 0; i < 6; i++) { const b = i * Math.PI / 3 + Math.PI / 6, ap = r * Math.cos(Math.PI / 6); wall('plain', sty.trim, box(r, .16, .2, 0, 0, 0), M4(cx + ap * Math.sin(b), y + 2.4 + (h - 2.4) * .68, z + ap * Math.cos(b), b)); wall('plain', sty.trim, box(r - .2, .2, .6, 0, 0, 0), M4(cx + ap * Math.sin(b), y + 2.45, z + ap * Math.cos(b), b)); }
    wall('stone', '#aaa498', six(r + .06, .7, y)); top('plain', sty.trim, six(r + .96, .18, y + h)); top('plain', '#d8b04a', cyl(.16, .9, cx, y + h + .4, z, .05, 8)); wall('pane', '#bfe6ee', six(r - .1, h - 2.4, y + 2.4)); top('plain', roofColor(s), six(r + .9, .5, y + h));
  } else {
    const r = s.cD / 2, h = s.cH, cx = x - r + .3, round = Math.PI * s.cD;
    const cap = R => { if (s.add === 'cone') return cyl(R, s.cT, cx, y + h, z, .001, 40); const g = new TH.SphereGeometry(R, 40, 14, 0, 2 * Math.PI, 0, Math.PI / 2); g.translate(cx, y + h, z); return skin(g, round, round / 4); };
    plan(cyl(r, h, cx, y, z, r, 40)); plan(cap(r)); base('plain', '#bdbcb6', cyl(r + .6, .3, cx, 0, z, r + .6, 40));
    wall(sideMat(s), sideColor(s), cyl(r, h, cx, y, z, r, 40)); wall('plain', sty.trim, cyl(r + .2, .5, cx, y + h - .5, z, r + .2, 40));
    for (const a of [0, -Math.PI / 2, Math.PI]) for (const Y of [4.2, h - 3.4]) { const m = () => M4(cx + r * Math.sin(a), y + Y, z + r * Math.cos(a), a); wall('plain', sty.trim, box(2.4, 3.4, .3, 0, 0, 0), m()); wall('glass', '#9cc3da', box(1.8, 2.8, .4, 0, 0, 0), m()); wall('plain', sty.trim, box(2.8, .28, .7, 0, -1.8, .1), m()); wall('plain', sty.trim, box(1.8, .13, .46, 0, 0, 0), m()); wall('plain', sty.trim, box(.13, 2.8, .46, 0, 0, 0), m()); }
    wall('stone', '#a9a59b', cyl(r + .14, 1, cx, y, z, r + .14, 40)); wall('plain', sty.trim, cyl(r + .1, .3, cx, y + h / 2 + .3, z, r + .1, 40)); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; wall('plain', sty.trim, box(.42, .4, .42, 0, 0, 0), M4(cx + r * Math.sin(a), y + h - .72, z + r * Math.cos(a), a)); } // stone base, a band, and small blocks under the roof
    top('shingle', roofColor(s), cap(r)); top('plain', '#d8b04a', cyl(.18, 1.6, cx, y + h + (s.add === 'cone' ? s.cT : r) - .2, z, .1, 8));
  }
}

// A flat piece through corners in 3D, about 4 inches thick, with shingles running up the slope.
function sheet(pts, depth = .35) {
  const v = pts.map(p => new TH.Vector3(...p)), n = new TH.Vector3(); // the direction the piece faces
  v.forEach((a, i) => { const b = v[(i + 1) % v.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }); n.normalize(); if (n.y < 0) n.negate();
  const a = new TH.Vector3(0, 1, 0).cross(n).normalize(), b = n.clone().cross(a), at = q => new TH.Vector2(q.clone().sub(v[0]).dot(a), q.clone().sub(v[0]).dot(b));
  const g = new TH.ExtrudeGeometry(new TH.Shape(v.map(at)), { depth, bevelEnabled: false }); g.applyMatrix4(new TH.Matrix4().makeBasis(a, b, n).setPosition(v[0])); return g;
}
// A straight board from one point to another.
function beam(a, b, w = .2, h = .45) { const p = new TH.Vector3(...a), q = new TH.Vector3(...b), g = new TH.BoxGeometry(w, h, p.distanceTo(q)), o = new TH.Object3D(); o.position.copy(p).add(q).multiplyScalar(.5); o.lookAt(q); o.updateMatrix(); g.applyMatrix4(o.matrix); return g; }

// 4: the porch roof, then the roof frame with crossing braces, then the finished roof.
function roof(s, add, ox, oz, wallAt, flat) {
  const Y = SL + WALL_H, W = roofWidth(s), hw = W / 2, R = s.rise, m = R / hw, sty = styleOf(s), col = roofColor(s), wood = '#dcb77f', wood2 = '#c99d5f', E = edges(s), de = doorEdge(s), L = E[E.length - 1].len;
  const at = ([x, z, y]) => [x + ox, Y + y, z + oz], bar = (tag, c, a, b, w, h) => add(4, tag, 'plain', c, beam(at(a), at(b), w, h));
  // the see-through roof that shows while they choose
  const faces = roofFaces(s); if (s.roof === 'flat') add(4, 'roofplan', 'ghost', '#e8661b', flat(1.2, Y)); else for (const f of faces) add(4, 'roofplan', 'ghost', '#e8661b', sheet(f.map(at), .1));
  // finished roof
  if (s.roof === 'flat') { add(4, 'cover', 'plain', col, flat(.6, Y)); E.forEach((e, i) => add(4, 'cover', 'plain', sty.trim, box(e.len + .3, 1.5, .4, e.len / 2, WALL_H + .75, 0), wallAt[i])); E.forEach((e, i) => add(4, 'cover', 'plain', '#8f959a', box(e.len + .6, .16, .72, e.len / 2, WALL_H + 1.56, 0), wallAt[i])); }
  else {
    faces.forEach(f => add(4, 'cover', 'shingle', col, sheet(f.map(at))));
    const rim = {}; faces.forEach(f => f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = [a, b].map(q => q.map(v => v.toFixed(2)).join()).sort().join(); (rim[k] ??= []).push([a, b]); })); // trim boards and gutters along the outside edges
    for (const [[a, b], twice] of Object.values(rim)) { if (twice) continue; const level = Math.abs(a[2] - b[2]) < .01, straight = Math.abs(a[0] - b[0]) < .01 || Math.abs(a[1] - b[1]) < .01; if (level ? a[2] < R * .5 : straight) bar('cover', sty.trim, [a[0], a[1], a[2] - .06], [b[0], b[1], b[2] - .06], .24, .5); }
    const seen = new Set(); faces.forEach(f => f.forEach((a, i) => { // caps along every level ridge
      const b = f[(i + 1) % f.length], k = [a, b].map(q => q.map(v => v.toFixed(2)).join()).sort().join(); if (a[2] <= 0 || Math.abs(a[2] - b[2]) > .01 || seen.has(k)) return; seen.add(k); bar('cover', col, [a[0], a[1], a[2] + .4], [b[0], b[1], b[2] + .4], .8, .3);
    }));
  }
  // frame: one truss every 4 ft, each with two crossing braces
  const [a, b] = s.shape === 'trap' ? TRAPS[s.tz] : [L, L], hip = s.roof === 'hip', x0 = hip ? hw : .3, x1 = hip ? faces[1][2][0] : b - .3, n = Math.max(1, Math.round((x1 - x0) / 4)), X = '#e8661b';
  if (s.roof === 'flat') {
    for (let i = 0; i < n; i++) { const u = x0 + (x1 - x0) * i / n, v = x0 + (x1 - x0) * (i + 1) / n; bar('frame', wood, [u, .2, .2], [u, W - .2, .2]); if (i === n - 1) bar('frame', wood, [v, .2, .2], [v, W - .2, .2]); for (const [z, y] of [[.3, hw], [hw, W - .3]]) { bar('brace', X, [u, z, .3], [v, y, .3], .22, .22); bar('brace', X, [v, z, .3], [u, y, .3], .22, .22); } }
  } else for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n; bar('frame', wood2, [x, 0, .1], [x, W, .1], .2, .4);
    if (s.roof === 'shed') { const y = z => R * z / W; bar('frame', wood, [x, 0, 0], [x, W, R - .25]); bar('frame', wood, [x, W - .2, 0], [x, W - .2, R - .3]); bar('brace', X, [x + .15, W * .3, .2], [x + .15, W * .93, y(W * .93) - .4], .22, .3); bar('brace', X, [x + .15, W * .93, .2], [x + .15, W * .45, y(W * .45) - .3], .22, .3); }
    else { bar('frame', wood, [x, 0, -.25], [x, hw, R - .25]); bar('frame', wood, [x, W, -.25], [x, hw, R - .25]); for (const d of [-1, 1]) bar('brace', X, [x + .15 * d, hw + d * W * .22, .2], [x + .15 * d, hw - d * W * .2, R * .6 - .35], .22, .3); }
  }
  if (s.roof === 'gable') { bar('frame', wood2, [.1, hw, R - .15], [(a + b) / 2, hw, R - .15], .25, .6); for (let x = b + 2; x < a - 1; x += 4) { const z = W * (x - b) / (a - b), c = Math.max(hw, z); bar('frame', wood, [x, W, -.25], [x, c, m * (W - c) - .25]); } }
  if (hip) { for (const [x, z] of [[0, 0], [0, W]]) bar('frame', wood2, [x, z, -.2], [hw, hw, R - .2]); bar('frame', wood2, [x0, hw, R - .15], [x1, hw, R - .15], .25, .6); bar('frame', wood2, [b, 0, -.2], [x1, hw, R - .2]); if (s.shape !== 'ell') bar('frame', wood2, [a, W, -.2], [x1, hw, R - .2]); }
  if (two(s) && s.roof !== 'flat') { // the wing
    const g = s.wW / 2, c = s.shape === 'ell' ? s.mL - g : s.mL / 2, r = m * g, D = W + s.wD, z1 = hip ? D - g : D - .3; bar('frame', wood2, [c, W - g, r - .15], [c, z1, r - .15], .25, .6);
    const k = Math.max(1, Math.round((z1 - W) / 4)); for (let i = 0; i <= k; i++) { const z = W + (z1 - W) * i / k; for (const d of [-1, 1]) bar('frame', wood, [c + d * g, z, -.25], [c, z, r - .25]); }
    if (hip) for (const d of [-1, 1]) bar('frame', wood2, [c + d * g, D, -.2], [c, D - g, r - .2]); else ends(3, x => r * (1 - Math.abs(x - g) / g));
  }
  // short studs that fill the wall under a gable or shed roof
  function ends(i, up) { const e = E[i], n = Math.round(e.len / 1.3333); for (let j = 0; j <= n; j++) { const x = Math.min(e.len - .1, Math.max(.1, e.len * j / n)), h = up(x) - .2; if (h > .4) add(4, 'frame', 'plain', wood, box(.17, h, .4, x, WALL_H + h / 2, -.25), wallAt[i]); } }
  const last = s.shape === 'trap' || s.shape === 'rect' ? 2 : E.length - 2, peak = len => x => R * (1 - Math.abs(x - len / 2) / (len / 2));
  if (s.roof === 'gable') { ends(0, peak(W)); if (s.shape === 'ell') { for (let z = 1.33; z < W - .5; z += 1.3333) { const h = R * (1 - Math.abs(z - hw) / hw) - .2; if (h > .4) add(4, 'frame', 'plain', wood, box(.4, h, .17, L + ox - .25, Y + h / 2, z + oz)); } } else ends(last, peak(E[last].len)); }
  if (s.roof === 'shed') { ends(0, x => R * x / W); ends(1, () => R); ends(2, x => R * (1 - x / E[2].len)); }
  porch(s, add, wallAt[de], E[de].len, de, col, sty, m);
}

// The porch roof over the front door. Its front is the triangle made by the three boards, longest one flat.
function porch(s, add, M, len, de, col, sty, m) {
  const f = boardFacts(s.boards), big = f.big, y = 7.75, out = 5, X = len / 2 - big / 2, put = (c, g, mat = 'plain') => add(4, 'porch', mat, c, g, M);
  // Under a sloped roof edge, the porch roof runs back until the two roofs meet.
  const sloped = s.roof === 'hip' || (s.roof === 'gable' && s.shape !== 'tee'), slope = m, back = h => sloped ? Math.max(0, y + h - WALL_H) / slope : 0, top = [X + f.x, y + f.h];
  for (const x0 of [X, X + big]) {
    const z0 = WALL_H - y, pts = [[x0, y, out + .3], [top[0], top[1], out + .3], [top[0], top[1], -back(f.h)]];
    if (sloped && f.h > z0) pts.push([x0 + (top[0] - x0) * z0 / f.h, WALL_H, 0]); pts.push([x0, y, 0]); put(col, sheet(pts, .22), 'shingle');
  }
  const tri = new TH.Shape([new TH.Vector2(X, y), new TH.Vector2(X + big, y), new TH.Vector2(...top)]), g = new TH.ExtrudeGeometry(tri, { depth: .15, bevelEnabled: false }); g.translate(0, 0, out - .3); put(sideColor(s), g);
  const edge = '#a8743f', B = (p, q) => put(edge, beam([p[0], p[1], out], [q[0], q[1], out], .3, .42)); B([X, y], [X + big, y]); B([X, y], top); B([X + big, y], top); // the three boards
  for (const x of [X + .3, X + big - .3]) { put(sty.trim, box(.45, y, .45, x, y / 2 - .1, out - .1)); put(sty.trim, box(.25, .4, out, x, y - .1, out / 2)); }
  for (const x of [X + .3, X + big - .3]) { put(sty.trim, box(.78, .55, .78, x, .2, out - .1)); put(sty.trim, box(.7, .2, .7, x, y - .45, out - .1)); }
  put('#7a5a3e', box(2.6, .07, 1.5, len / 2, -.02, 1.3)); put('#b98b5c', box(2.2, .08, 1.1, len / 2, -.02, 1.3)); // door mat
  if (big > 8) for (const d of [-1, 1]) { const x = len / 2 + d * (big / 2 - 1.1); put('#b5603c', cyl(.42, .8, x, -.05, 1, .56, 12)); put('#4f8f4c', clump(.75, x, 1.25, 1)); put(d < 0 ? '#e8556d' : '#f3c33c', clump(.3, x + .3, 1.75, 1.3)); }
  put('#c9c7c0', box(big + .6, .4, out + .5, len / 2, -.25, out / 2 + .2));
}

// 5: the round window on the back wall, or a pool, patio or fire pit in the side yard. The edge goes in first, then the inside.
function circle(s, add, X, back, len) {
  const d = across(s), r = d / 2, sty = styleOf(s), edge = (mat, c, g, m) => add(5, 'circedge', mat, c, g, m), fill = (mat, c, g, m) => add(5, 'circfill', mat, c, g, m);
  const round = (R, h, inner) => { const q = new TH.Shape(); q.absarc(0, 0, R, 0, 2 * Math.PI); if (inner) { const o = new TH.Path(); o.absarc(0, 0, inner, 0, 2 * Math.PI, true); q.holes.push(o); } return new TH.ExtrudeGeometry(q, { depth: h, bevelEnabled: false, curveSegments: 40 }); };
  if (s.circ === 'win') {
    const at = g => { g.translate(len / 2, 5, 0); return g; }; add(5, 'circplan', 'ghost', '#e8661b', at(round(r, .5)), back);
    edge('plain', sty.trim, at(round(r + .3, .55, r)), back); const pane = round(r, .1); pane.translate(0, 0, .1); fill('glass', '#9cc3da', at(pane), back);
    for (const [w, h] of [[d, .16], [.16, d]]) { const g = box(w, h, .2, 0, 0, .22); fill('plain', sty.trim, at(g), back); } for (let k = 0; k < 8; k++) { const g = box(.42, .56, .66, 0, r + .16, .3); g.rotateZ(k * Math.PI / 4); edge('plain', sty.trim, at(g), back); } return;
  }
  const cx = X / 2 + 7 + r, lay = (g, y) => { g.rotateX(-Math.PI / 2); g.translate(cx, y, 0); return g; }; add(5, 'circplan', 'ghost', '#e8661b', lay(round(r, .3), .1));
  if (s.circ === 'pool') {
    edge('stone', '#d8cfbd', lay(round(r + 1, .5, r), 0)); fill('water', '#39add6', lay(round(r, .22), .06));
    for (const z of [-.8, .8]) { edge('plain', '#e9eef2', cyl(.1, 2.6, cx - r - .4, 0, z, .1, 8)); edge('plain', '#e9eef2', box(1.4, .2, .2, cx - r + .2, 2.6, z)); edge('plain', '#e9eef2', cyl(.1, 2.4, cx - r + .85, .25, z, .1, 8)); } for (const y of [.8, 1.45]) edge('plain', '#cfd8dd', box(.26, .1, 1.6, cx - r + .85, y, 0));
    for (let k = 0; k < 6; k++) { const b = new TH.SphereGeometry(.62, 4, 10, k * Math.PI / 3, Math.PI / 3); b.rotateZ(.5); b.translate(cx - r * .3, .72, -r * .35); fill('plain', ['#ffffff', '#d9402f', '#ffffff', '#f3c33c', '#ffffff', '#2f86c8'][k], b); } // beach ball
    const g = new TH.TorusGeometry(1.3, .42, 10, 28); g.rotateX(Math.PI / 2); g.translate(cx + r * .3, .5, r * .3); fill('plain', '#ee7f62', g);
  } else if (s.circ === 'patio') {
    edge('stone', '#a9705a', lay(round(r + .6, .4, r), 0)); fill('stone', '#d9cdb6', lay(round(r, .3), 0));
    if (hasModel('patio')) { for (const q of modelParts('patio', cx, 0, .3, sty.door)) fill(q.mat, q.col, q.geo); return; }
    fill('plain', '#7b5a3c', cyl(1.7, .2, cx, 2.6, 0)); fill('plain', '#e9eef2', cyl(.12, 7.4, cx, .3, 0, .12, 8)); fill('plain', sty.door, cyl(3.4, 1.5, cx, 6.6, 0, .05, 8)); fill('plain', '#ffffff', cyl(3.42, .16, cx, 6.5, 0, 3.42, 8)); fill('plain', '#e9eef2', cyl(.2, .4, cx, 8.05, 0, .04, 8)); fill('plain', '#8a9299', cyl(.8, .25, cx, .3, 0, .7, 12));
    for (const a of [-1, 1]) { fill('plain', '#ffffff', cyl(.42, .05, cx + a * .95, 2.8, 0, .46, 14)); fill('glass', '#bfe0ea', cyl(.13, .42, cx + a * .8, 2.8, .7, .16, 8)); fill('plain', sty.door, box(1.4, .16, 1.4, cx + a * 3.1, 1.88, 0)); }
    for (const a of [-1, 1]) { fill('plain', '#7b5a3c', box(1.5, .2, 1.5, cx + a * 3.1, 1.7, 0)); fill('plain', '#7b5a3c', box(.2, 1.9, 1.5, cx + a * 3.8, 2.6, 0)); for (const x of [-.6, .6]) for (const z of [-.6, .6]) fill('plain', '#7b5a3c', box(.15, 1.4, .15, cx + a * 3.1 + x, 1, z)); }
  } else {
    edge('stone', '#a8a49b', lay(round(r + .8, 1.4, r), 0)); fill('ground', '#6f6a64', lay(round(r, .3), 0));
    { const n = Math.max(10, Math.round(r * 5)); for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; edge('stone', ['#b8b2a6', '#9d978c', '#a9a297'][k % 3], box(2 * Math.PI * (r + .4) / n - .14, .36, .92, 0, 0, 0), M4(cx + (r + .4) * Math.sin(a), 1.5, (r + .4) * Math.cos(a), a)); } } // cap stones
    for (let k = 0; k < 7; k++) { const g = new TH.IcosahedronGeometry(.2, 0); g.translate(cx + Math.cos(k * 2.4) * r * .4, .42, Math.sin(k * 2.4) * r * .4); fill('glass', k % 2 ? '#ff7a2c' : '#ffb04a', g); }
    for (const a of [0, 1, 2]) fill('plain', '#6b4a2e', box(2.6, .4, .4, 0, 0, 0), M4(cx, .6 + a * .22, 0, a * Math.PI / 3));
    for (const [x, z, h] of [[0, 0, 2.2], [.5, .3, 1.5], [-.45, .25, 1.6], [.05, -.5, 1.4]]) fill('glass', '#ff9a3c', cyl(.45, h, cx + x, .9, z, .02, 8));
  }
}

// 6: finished walls. "sample" is the front door wall, shown while they choose. "sidewall" and "sidetrim" are the whole house.
function siding(s, add, wallAt, op) {
  const E = edges(s), H = WALL_H, R = s.rise, W = roofWidth(s), sty = styleOf(s), de = doorEdge(s), gable = s.roof === 'gable', shed = s.roof === 'shed', mat = sideMat(s), col = sideColor(s);
  // The top edge of each wall, right to left, where it goes higher than 10 ft
  const top = (i, L) => {
    if (gable) { if (i === 0) return [[W / 2, R]]; if (two(s) && i === 3) return [[L / 2, R * L / W]]; if (s.shape === 'ell' && i === 4) return [[s.wD + W / 2, R], [s.wD, 0]]; if (i === E.length - 2) return [[L / 2, R]]; }
    if (shed) { if (i === 0) return [[L, R]]; if (i === 1) return [[L, R], [0, R]]; if (i === 2) return [[0, R]]; } return [];
  };
  E.forEach((e, i) => {
    const L = e.len, both = (tag, ...a) => { const [m, c, g] = a; if (i === de) add(6, 'sample', m, c, g.clone(), wallAt[i]); return add(6, tag, m, c, g, wallAt[i]); };
    const sh = new TH.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, H); for (const [x, y] of top(i, L)) sh.lineTo(x, H + y); sh.lineTo(0, H); sh.closePath();
    sh.holes = op[i].map(q => { const p = new TH.Path(); if (q.k === 'round') { p.absarc(q.x, 5, q.w / 2, 0, 2 * Math.PI, true); return p; } const x = q.x - q.w / 2, y = Math.max(q.y, .01); p.moveTo(x, y); p.lineTo(x, q.y + q.h); p.lineTo(x + q.w, q.y + q.h); p.lineTo(x + q.w, y); p.closePath(); return p; });
    const g = new TH.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false, curveSegments: 32 }); g.translate(0, 0, -.2); both('sidewall', mat, col, g);
    const f = (w, h, x, y, c = sty.trim, z = .15, d = .2, m = 'plain') => both('sidetrim', m, c, box(w, h, d, x, y, z)), round = op[i].some(q => q.k === 'round'), doors = op[i].filter(q => q.k === 'door');
    f(L, .5, L / 2, H - .28, sty.trim, .14, .1); { let a = 0; for (const q of [...doors, { x: L + .2, w: .4 }]) { const b = q.x - q.w / 2 - (q.k ? .3 : 0); if (b > a) f(b - a, .55, (a + b) / 2, .28, sty.trim, .14, .1); a = q.x + q.w / 2 + .3; } } // boards along the top and bottom of the wall
    for (const q of op[i]) {
      if (q.k === 'round') continue; // built in the circles stage
      for (const d of [-1, 1]) f(.35, q.h + .3, q.x + d * (q.w / 2 + .12), q.y + q.h / 2 + .1); f(q.w + .6, .35, q.x, q.y + q.h + .15);
      if (q.k === 'win') {
        f(q.w + .8, .3, q.x, q.y - .12, sty.trim, .25, .4); f(q.w, q.h, q.x, q.y + q.h / 2, '#9cc3da', -.05, .08, 'glass'); f(.13, q.h, q.x, q.y + q.h / 2, sty.trim, 0, .1); if (s.style !== 1) f(q.w, .13, q.x, q.y + q.h / 2, sty.trim, 0, .1);
        f(q.w + 1, .16, q.x, q.y + q.h + .4, sty.trim, .24, .38); for (const d of [-1, 1]) f(.2, .36, q.x + d * (q.w / 2 - .1), q.y - .42, sty.trim, .2, .24);
        if (sty.shutter && !round) for (const d of [-1, 1]) { const x = q.x + d * (q.w / 2 + .85); f(1, q.h, x, q.y + q.h / 2, sty.shutter, .2, .15); for (const y of [.06, .5, .94]) f(1, .3, x, q.y + .1 + (q.h - .2) * y, sty.shutter, .3, .07); for (const e of [-1, 1]) f(.16, q.h, x + e * .42, q.y + q.h / 2, sty.shutter, .3, .07); }
        if (i === de) { f(q.w + .2, .6, q.x, q.y - .62, '#8a5a35', .5, .7); f(q.w + .3, .12, q.x, q.y - .36, sty.trim, .5, .8); for (let k = 0; k < 5; k++) { const x = q.x + (k - 2) * q.w / 5; both('sidetrim', 'plain', '#4f8f4c', clump(.36, x, q.y - .18, .5)); both('sidetrim', 'plain', ['#e8556d', '#f3c33c', '#f7f3ff'][k % 3], clump(.19, x + .1, q.y + .1, .66)); } } // flower box
      } else for (const p of [f(q.w, q.h, q.x, q.h / 2, doorColor(s), -.02, .16), f(q.w - 1, 1.2, q.x, 5.6, '#cfe0e8', .08, .06, 'glass'), f(.2, .2, q.x + 1.1, 3.2, '#d8b04a', .16, .2), f(.24, .7, q.x + 1.1, 3.2, '#d8b04a', .08, .06), f(q.w - .4, .5, q.x, .5, '#d8b04a', .08, .05), ...[-1, 1].flatMap(d => [f(1, 1.7, q.x + d * .62, 1.85, doorColor(s), .08, .08), f(1, 1.3, q.x + d * .62, 4.05, doorColor(s), .08, .08)])]) p.door = true;
    }
    const tall = shed && i === 1 ? H + R - .4 : H; f(.5, tall, .1, tall / 2, sty.trim, 0, .5); if (shed && i === 1) f(.5, tall, L - .1, tall / 2, sty.trim, 0, .5); // corner boards
  });
}

// 7: where the cut goes. "plane" faces the part that stays. "cap" is the flat shape inside. "sheet" shows the cut before it happens.
function cutPlan(s) {
  const [X, Z] = extent(s), ox = -X / 2, oz = -Z / 2, z = oz + edges(s)[0].len / 2, y = .3, V2 = (a, b) => new TH.Vector2(a, b), T = .06, big = 2.5;
  const rect = (a, b, c, d) => [V2(a, b), V2(c, b), V2(c, d), V2(a, d)], solid = (pts, h) => new TH.ExtrudeGeometry(new TH.Shape(pts), { depth: h, bevelEnabled: false });
  // Each draws a shape on a level, facing the street, or facing left
  const level = (pts, Y, h) => { const g = solid(pts.map(p => V2(p.x, -p.y)), h); g.rotateX(-Math.PI / 2); g.translate(0, Y, 0); return g; }, front = (pts, at, h) => { const g = solid(pts, h); g.translate(0, 0, at); return g; }, left = (pts, at, h) => { const g = solid(pts, h); g.rotateY(-Math.PI / 2); g.translate(at, 0, 0); return g; };
  if (s.cut === 'house') {
    const W = roofWidth(s), c = s.shape === 'tee' ? 4 : s.shape === 'ell' ? 6 : 7, at = c + ox, a = SL, b = SL + WALL_H, e = doorEdge(s), porch = s.shape !== 'tee' && edges(s)[e].len / 2 - boardFacts(s.boards).big / 2 < c + .5;
    return { c, porch, x: at, plane: new TH.Plane(new TH.Vector3(1, 0, 0), -at), cap: left([V2(oz, a), V2(oz + W, a), V2(oz + W, s.roof === 'shed' ? b + s.rise : b), ...(s.roof === 'gable' ? [V2(oz + W / 2, b + s.rise)] : []), V2(oz, b)], at, T), sheet: left(rect(oz - big, .2, oz + W + big, b + (s.roof === 'flat' ? 0 : s.rise) + big), at, .1), cam: [-1.12, 1.2, 82, 7, at] };
  }
  if (s.cut === 'roof') { // a hip roof, along its ridge
    const c = cutOf(s), b = SL + WALL_H, zc = oz + roofWidth(s) / 2, r = ox + c.from;
    return { plane: new TH.Plane(new TH.Vector3(0, 0, -1), zc), cap: front([V2(ox, b), V2(ox + c.w, b), ...(c.top ? [V2(r + c.top, b + c.h)] : []), V2(r, b + c.h)], zc, T), sheet: front(rect(ox - big, b - .5, ox + c.w + big, b + c.h + big), zc, .1), cam: [-.3, 1.08, 84, 10, ox + c.w / 2] };
  }
  let w, l, h, pts; // size left to right, size front to back, height
  if (s.add === 'garage') [w, l, h] = [s.gW, s.gL, s.gH]; else if (s.add === 'green') [w, l, h] = [s.tL, s.tB, s.tH]; else if (s.add === 'hex') [w, l, h] = [2 * HEX.side * Math.cos(Math.PI / 6), 2 * HEX.side, s.hH]; else [w, l, h] = [s.cD, s.cD, s.cH];
  const x1 = ox + (isTower(s) ? .3 : 0), x = x1 - w / 2;
  if (s.cut === 'flat') {
    const Y = y + h / 2, ring = (R, n) => [...Array(n)].map((_, i) => V2(x + R * Math.sin(i * 2 * Math.PI / n), z + R * Math.cos(i * 2 * Math.PI / n)));
    pts = s.add === 'garage' ? rect(x - w / 2, z - l / 2, x1, z + l / 2) : s.add === 'green' ? rect(x - w / 2, z - l / 4, x1, z + l / 4) : s.add === 'hex' ? ring(HEX.side, 6) : ring(s.cD / 2, 40);
    return { x, plane: new TH.Plane(new TH.Vector3(0, -1, 0), Y), cap: level(pts, Y, T), sheet: level(rect(x - w / 2 - big, z - l / 2 - big, x1, z + l / 2 + big), Y, .1), cam: [-.62, .82, 68, 5, x] };
  }
  if (s.add === 'green') return { x, plane: new TH.Plane(new TH.Vector3(1, 0, 0), -x), cap: left([V2(z - l / 2, y), V2(z + l / 2, y), V2(z, y + h)], x, T), sheet: left(rect(z - l / 2 - big, .2, z + l / 2 + big, y + h + big), x, .1), cam: [-1.05, 1.2, 62, 5, x] };
  return { x, plane: new TH.Plane(new TH.Vector3(0, 0, -1), z), cap: front(rect(x - w / 2, y, x1, y + h), z, T), sheet: front(rect(x - w / 2 - big, .2, x1, y + h + big), z, .1), cam: [-.45, 1.15, 68, 6, x] };
}

// 8: yard items, placed clear of every house, addition, deck and circle. i picks one item from YARD.
// Models made in Blender (models.js). Each piece keeps its own soft light and dark.
// accent: the color for the parts that match the front door.
const hasModel = name => typeof MODELS !== 'undefined' && !!MODELS[name];
// turn and size: for trees, so no two look the same. leaf: their green.
const READY = {}; // each model is unpacked once
function modelParts(name, x, z, y = 0, accent = '#2f7f86', { turn = 0, size = 1, leaf } = {}) {
  const raw = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), part = (s, T, by, size) => new TH.BufferAttribute(Float32Array.from(raw(s, T), v => v / by), size);
  READY[name] ??= MODELS[name].map(m => {
    const g = new TH.BufferGeometry(); g.setAttribute('position', part(m.p, Int16Array, 500, 3)); g.setAttribute('normal', part(m.n, Int8Array, 127, 3)); g.setAttribute('shade', part(m.s, Uint8Array, 200, 1));
    g.setAttribute('uv', m.u ? part(m.u, Int16Array, 500, 2) : new TH.BufferAttribute(new Float32Array(g.attributes.shade.count * 2), 2)); g.setIndex(new TH.BufferAttribute(raw(m.i, Uint16Array), 1)); return { mat: m.mat, col: m.col, geo: g };
  });
  return READY[name].map(({ mat, col, geo }) => { const g = geo.clone(); if (turn || size !== 1) g.applyMatrix4(new TH.Matrix4().makeRotationY(turn).scale(new TH.Vector3(size, size, size))); g.translate(x, y, z); return { mat, col: col === 'accent' ? accent : mat === 'leaf' && leaf ? leaf : col, geo: g }; });
}
function yardParts(s, i) {
  const P = [], [X, Z] = extent(s), ox = -X / 2, oz = -Z / 2, E = edges(s), id = YARD[i].id, W = '#ffffff', wood = '#a8743f', dark = '#7b5a3c';
  const add = (mat, col, geo, m) => { if (m) geo.applyMatrix4(m); P.push({ mat, col, geo }); }, ball = (r, x, y, z, c, mat = 'plain', n = 1) => { const g = new TH.IcosahedronGeometry(r, n); g.translate(x, y, z); add(mat, c, g); }, bar = (a, b, c, w = .3) => add('plain', c, beam(a, b, w, w));
  if (id === 'trees') for (const [x, z, f, turn, size] of [[28, -16, '#d9402f', 0, 1], [26, -28, '#f0a030', 2.1, 1.06], [45, -15, '#d9402f', 4.2, .95]]) {
    if (hasModel('fruit')) { P.push(...modelParts('fruit', x, z, 0, f, { turn, size })); continue; }
    add('plain', dark, cyl(.4, 3.4, x, 0, z, .3, 8)); add('plain', '#5c9a4c', clump(2.5, x, 5.2, z, 2)); for (let k = 0; k < 9; k++) ball(.32, x + 2.4 * Math.sin(k * 2.4) * Math.cos(k * .5 - 1), 5.2 + 2.2 * Math.sin(k * .5 - 1), z + 2.4 * Math.cos(k * 2.4) * Math.cos(k * .5 - 1), f, 'plain', 0);
  }
  if (id === 'flowers') { add('plain', dark, box(11, .5, 4.4, 23, .25, 31)); for (let k = 0; k < 24; k++) { const x = 18.2 + (k % 8) * 1.38, z = 29.6 + Math.floor(k / 8) * 1.4, h = 1.3 + (k * 7 % 5) * .15; add('plain', '#4f8f4c', box(.14, h, .14, x, .4 + h / 2, z)); ball(.44, x, .5 + h, z, ['#e8556d', '#f3c33c', '#f7f3ff', '#a06bd0'][(k * 3 + Math.floor(k / 8)) % 4], 'plain', 0); } }
  if (id === 'fence') for (const [x0, z0, x1, z1] of [[-53.5, 38.6, -53.5, -38.8], [-53.5, -38.8, 53.5, -38.8], [53.5, -38.8, 53.5, 38.6], [16, 38.6, 53.5, 38.6], [-53.5, 38.6, -39.5, 38.6]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.9), M = () => M4(x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0)); for (const y of [1, 2.4]) add('plain', W, box(len, .3, .16, len / 2, y, 0), M()); for (let k = 0; k <= n; k++) add('plain', W, box(.7, 3.2, .14, len * k / n, 1.65, .12), M());
  }
  if (id === 'dog') {
    const x = 28, z = 21, c = '#c98d52'; add('plain', c, box(2.7, 1.2, 1.1, x, 1.8, z)); add('plain', c, box(1.1, 1.1, 1, x - 1.6, 2.9, z)); add('plain', '#f3e3cc', box(.7, .5, .6, x - 2.3, 2.7, z)); add('plain', '#2b2320', box(.2, .2, .25, x - 2.7, 2.9, z)); add('plain', '#b5382c', box(.25, .9, 1.15, x - 1.1, 2.35, z));
    for (const d of [-1, 1]) { add('plain', dark, box(.4, .8, .2, x - 1.4, 3, z + d * .55)); add('plain', '#2b2320', box(.1, .18, .18, x - 2.17, 3.12, z + d * .28)); for (const e of [-1, 1]) add('plain', c, box(.4, 1.3, .4, x + e * 1.05, .65, z + d * .35)); } bar([x + 1.3, 2.2, z], [x + 2.2, 3.2, z], c, .28);
    const hx = 34, w = 4; add('plain', '#b5382c', box(w, 3, w, hx, 1.5, z)); add('plain', '#2b2320', box(1.8, 2.1, .1, hx, 1.05, z + w / 2 + .02)); for (const d of [-1, 1]) add('plain', '#3d4147', sheet([[hx, 4.8, z - 2.4], [hx, 4.8, z + 2.4], [hx + d * 2.6, 2.7, z + 2.4], [hx + d * 2.6, 2.7, z - 2.4]], .2)); add('plain', '#b5382c', beam([hx, 3.6, z - 2], [hx, 3.6, z + 2], 1.6, 1.4));
  }
  if (id === 'swing' && hasModel('swing')) P.push(...modelParts('swing', -37, -28));
  else if (id === 'swing') { const x = -37, z = -28; for (const d of [-1, 1]) for (const e of [-1, 1]) bar([x + d * 6, 9, z], [x + d * 6.4, 0, z + e * 3.2], '#2f86c8', .4); bar([x - 6.2, 9, z], [x + 6.2, 9, z], '#2f86c8', .45); for (const [d, k] of [[-3, .9], [0, -.6], [3, .3]]) { for (const e of [-.7, .7]) bar([x + d + e, 9, z], [x + d + e, 2, z + k], '#444b52', .1); add('plain', '#e8661b', box(1.7, .2, .9, x + d, 1.95, z + k)); } }
  if (id === 'tree' && hasModel('tree')) P.push(...modelParts('tree', 38, -26));
  else if (id === 'tree') { // the older tree house, if models.js is missing
    const x = 38, z = -26; add('plain', dark, cyl(1.2, 14, x, 0, z, .9, 10)); add('boards', wood, box(9, .4, 8, x, 7.6, z)); add('boards', '#c98d52', box(6, 4.6, 5, x, 10.1, z)); add('plain', '#2b2320', box(1.6, 3.2, .1, x - 1, 9.4, z + 2.53)); add('glass', '#9cc3da', box(1.5, 1.5, .1, x + 1.6, 10.4, z + 2.54)); add('plain', '#9c4030', cyl(5, 3, 0, 0, 0, .05, 4), M4(x, 12.4, z, Math.PI / 4));
    for (const [a, b, c, r] of [[-3, 17, -1.5, 3], [2.6, 17.8, 0, 3.2], [0, 19.6, -1, 2.8]]) ball(r, x + a, b, z + c, '#4f8f4c'); for (const d of [-1, 1]) { bar([x - 3.3 + d * .7, 7.6, z + 4], [x - 3.3 + d * .7, 0, z + 5.4], dark, .22); bar([x + d * 4.3, 7.8, z + 3.9], [x + d * 4.3, 10.2, z + 3.9], wood); bar([x + d * 4.3, 7.8, z - 3.9], [x + d * 4.3, 10.2, z - 3.9], wood); bar([x + d * 4.3, 10.1, z - 3.9], [x + d * 4.3, 10.1, z + 3.9], wood, .22); } for (let k = 1; k < 6; k++) bar([x - 4, k * 1.25, z + 5.4 - k * .23], [x - 2.6, k * 1.25, z + 5.4 - k * .23], dark, .2);
  }
  if (id === 'mural') {
    const x = -45, z = 19, on = (g, a, b, c, lift) => { g.translate(x + a, b, z + .3 + lift); add('plain', c, g); }, disc = (r, n = 28, from = 0, turn = 2 * Math.PI) => new TH.CircleGeometry(r, n, from, turn), sq = w => new TH.PlaneGeometry(w, w); add('plain', '#d9d4c8', box(12, 7.4, .5, x, 3.7, z)); on(new TH.PlaneGeometry(11.2, 6.6), 0, 3.8, '#8fd0ee', .02);
    on(disc(1.2), 3.4, 5.6, '#ffd24a', .06); on(disc(3, 28, 0, Math.PI), -2.4, .52, '#5faf62', .06); on(disc(2.4, 28, 0, Math.PI), 2.4, .52, '#3f8f57', .08); on(sq(1.9), -2.6, 3.4, '#f3f0e6', .1); on(disc(1.5, 3, Math.PI / 2), -2.6, 5.05, '#d9402f', .12); on(disc(.8, 6), 2.6, 2.8, '#a06bd0', .12); on(disc(.8, 5, Math.PI / 2), .4, 5.4, '#ee7f62', .1);
  }
  if (id === 'solar') { // on the back slope, which is plain on every roof
    const W0 = roofWidth(s), hw = W0 / 2, L = E[E.length - 1].len, Y = SL + WALL_H, flat = s.roof === 'flat', hip = s.roof === 'hip', m = flat ? .35 : s.roof === 'shed' ? s.rise / W0 : s.rise / hw, zc = s.roof === 'gable' ? hw * .5 : hip ? hw * .38 : hw, len = hip ? 3.8 : 5, n = hip ? 3 : 4, th = Math.atan(m), y = flat ? 1.7 : m * zc + .7;
    for (let k = 0; k < n; k++) { const M = () => M4(ox + L / 2 + (k - (n - 1) / 2) * 3.4, Y + y, oz + zc, 0, -th); add('plain', '#dfe5ea', box(3.2, .14, len, 0, 0, 0), M()); for (const a of [-1, 1]) for (const b of [-1, 1]) add('panel', '#1c3f6e', box(1.42, .14, len / 2 - .2, a * .77, .06, b * len / 4), M()); }
  }
  if (id === 'string') {
    const L = E[E.length - 1].len, x0 = ox + 1, x1 = ox + L - (styleOf(s).x?.includes('turrets') ? 4 : 1), z0 = oz - 1.3, z1 = Math.max(-37.5, oz - DECK_OUT - 2), y = 9.6; for (const x of [x0, x1]) add('plain', dark, cyl(.22, 10, x, 0, z1, .18, 8));
    for (const [a, b] of [[[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]], [[x0, z1], [x1, z1]], [[x0, z0], [x1, z1]], [[x1, z0], [x0, z1]]]) { const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.6)), at = t => [a[0] + (b[0] - a[0]) * t, y - 5 * t * (1 - t), a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) { bar(at(k / n), at((k + 1) / n), '#2b2f36', .07); const q = at((k + .5) / n); ball(.3, q[0], q[1] - .3, q[2], '#ffd98a', 'glass', 0); } }
  }
  if (id === 'path') {
    const e = E[doorEdge(s)], x = ox + (e.a[0] + e.b[0]) / 2, z0 = oz + e.a[1] + 5.6, z1 = LOT[1] / 2, n = Math.max(2, Math.floor((z1 - z0) / 5)); add('stone', '#d8cfbd', box(4, .14, z1 - z0, x, .09, (z0 + z1) / 2));
    for (let k = 0; k < n; k++) for (const d of [-1, 1]) { const z = z0 + 1.5 + (z1 - z0 - 3) * k / (n - 1); add('plain', '#2b2f36', cyl(.13, 2.2, x + d * 2.8, 0, z, .13, 6)); ball(.42, x + d * 2.8, 2.5, z, '#ffd98a', 'glass'); add('plain', '#2b2f36', cyl(.6, .35, x + d * 2.8, 2.8, z, .1, 8)); }
  }
  return P;
}
const allYard = s => YARD.flatMap((_, i) => inYard(s, i) ? yardParts(s, i) : []);

// One house for the neighborhood, with only the pieces that are really built.
function builtParts(s) {
  const up = new Set(), on = (...t) => t.forEach(x => up.add(x)), done = n => s.stage >= n && stageDone(s, n);
  if (!done(1)) on('chalk', 'stake', 'string'); else if (done(6)) on('slab', 'sidewall', 'sidetrim'); else on('slab', 'floor', 'plate', 'stud', 'topplate');
  if (done(1)) { if (done(2)) on('deckbase', 'deckboards', 'rail'); if (done(3)) on('addbase', 'addwall', 'addtop'); if (done(4)) on('porch', 'cover'); if (done(5)) on('circedge', 'circfill'); }
  const list = parts(s).filter(p => up.has(p.tag) || p.geo.dispose()); return s.stage > 7 ? [...list, ...allYard(s)] : list;
}

// The inside of the finished house, for the walk. Everything is in feet from the back left corner of the floor plan.
// Two rooms: a bedroom, and one big room with a kitchen, a table and a sofa. "solid" lists what you cannot walk through.
function inside(s) {
  const E = edges(s), op = openings(s), C = corners(s), [X, Z] = extent(s), W = roofWidth(s), ell = s.shape === 'ell', tee = s.shape === 'tee', L = s.shape === 'rect' ? s.rL : s.shape === 'trap' ? TRAPS[s.tz][1] : s.mL, H = WALL_H;
  const d = E[doorEdge(s)], dx = d.a[0] + d.len / 2, dz = d.a[1], P = [], solid = [], wing = tee ? (L - s.wW) / 2 : 0;
  // Windows along the back wall and the front wall of the main part, so the inside wall never runs into one
  const back = op[E.length - 1].map(o => [L - o.x, o.w / 2]), front = E.flatMap((e, i) => e.dx > .9 && e.a[1] === W ? op[i].map(o => [e.a[0] + o.x, o.w / 2]) : []), clear = (x, l, gap = .35) => l.every(([c, h]) => Math.abs(c - x) > h + gap);
  const tries = ell ? [...Array(53)].map((_, i) => L - s.wW - i * .125) : [...Array(97)].map((_, i) => 10 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .125).filter(x => x >= 8.75), both = tries.find(x => clear(x, back) && clear(x, front)), px = both ?? tries.find(x => clear(x, back)), pf = both ?? tries.filter(x => clear(x, front)).sort((a, b) => Math.abs(a - px) - Math.abs(b - px))[0]; // px: the back part of that wall. pf: the front part, which steps over if it must
  const add = (mat, col, geo) => { geo.translate(-X / 2, SL, -Z / 2); P.push({ mat, col, geo }); }, bx = (x0, x1, z0, z1, y0, y1, col, mat = 'plain') => add(mat, col, box(Math.abs(x1 - x0), y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  const block = (x0, x1, z0, z1, n) => solid.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0, z1, n }), paint = '#f4efe6', wood = '#a8743f', dark = '#5b4330', white = '#ffffff', accent = doorColor(s);
  // Painted walls and a ceiling
  E.forEach((e, i) => { const sh = new TH.Shape([new TH.Vector2(0, 0), new TH.Vector2(e.len, 0), new TH.Vector2(e.len, H), new TH.Vector2(0, H)]); sh.holes = op[i].map(q => { const p = new TH.Path(); if (q.k === 'round') { p.absarc(q.x, 5, q.w / 2, 0, 2 * Math.PI, true); return p; } const x = q.x - q.w / 2, y = Math.max(q.y, .01); p.moveTo(x, y); p.lineTo(x, q.y + q.h); p.lineTo(x + q.w, q.y + q.h); p.lineTo(x + q.w, y); p.closePath(); return p; });
    const g = new TH.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -.32); g.applyMatrix4(M4(e.a[0], 0, e.a[1], Math.atan2(-e.dz, e.dx))); add('plain', paint, g); });
  const top = new TH.ExtrudeGeometry(new TH.Shape(C.map(([x, z]) => new TH.Vector2(x, -z))), { depth: .06, bevelEnabled: false }); top.rotateX(-Math.PI / 2); top.translate(0, H - .1, 0); add('plain', white, top);
  // Wood floor
  { const g = new TH.ExtrudeGeometry(new TH.Shape(C.map(([x, z]) => new TH.Vector2(x, -z))), { depth: .02, bevelEnabled: false }); g.rotateX(-Math.PI / 2); add('plain', '#c79a68', g); for (let z = .77; z < Z - .3; z += .8) { const xs = C.flatMap((a, i) => { const b = C[(i + 1) % C.length]; return (a[1] > z) !== (b[1] > z) ? [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])] : []; }).sort((a, b) => a - b); bx(xs[0] + .35, xs[1] - .35, z, z + .05, .02, .03, '#a67a4c'); } }
  // The wall between the two rooms, with a doorway
  const t = .2, z1 = W * .62 - 1.7, z2 = W * .62 + 1.7, tint = '#dfe8ea'; bx(px - t, px + t, .3, z1, 0, H - .1, tint); bx(pf - t, pf + t, z2, W - (tee && px > wing ? 0 : .3), 0, H - .1, tint); bx(px - t, px + t, z1, z2, 7.4, H - .1, tint); block(px - t, px + t, 0, z1, 'wall'); block(pf - t, pf + t, z2, W, 'wall'); if (pf !== px) { bx(Math.min(px, pf) - t, Math.max(px, pf) + t, z2, z2 + .4, 0, H - .1, tint); block(Math.min(px, pf) - t, Math.max(px, pf) + t, z2, z2 + .4, 'wall'); }
  for (const z of [z1, z2]) bx(px - .3, px + .3, z - .15, z + .15, 0, 7.5, white); bx(px - .3, px + .3, z1 - .15, z2 + .15, 7.4, 7.7, white);
  if (tee && px > wing) { bx(wing, px + t, W - t, W + t, 0, H - .1, tint); block(wing, px + t, W - t, W + t, 'wall'); }
  // Front door, standing open
  bx(dx - 1.68, dx - 1.52, dz - 3.2, dz - .3, .05, 6.95, accent); bx(dx - 1.5, dx - 1.42, dz - 3, dz - 2.8, 3.1, 3.4, '#d8b04a'); block(dx - 1.7, dx - 1.5, dz - 3.2, dz, 'door');
  // Kitchen along the back wall, starting at the inside wall
  const K = x => ell ? px - x : px + x, room = ell ? px : L - px, end = Math.min(11, room - .4), spanClear = (a, b) => back.every(([c, h]) => c + h < Math.min(a, b) || c - h > Math.max(a, b)), fridge = spanClear(K(.3), K(3)), k0 = fridge ? 3.1 : .3;
  if (fridge) { bx(K(.3), K(3), .4, 2.9, 0, 6.2, '#dfe3e6'); bx(K(.3), K(3), 2.88, 2.94, 4, 4.08, '#8a9299'); bx(K(2.6), K(2.7), 2.9, 3.05, 1.6, 3.4, '#8a9299'); block(K(.3), K(3), 0, 2.9, 'fridge'); }
  bx(K(k0), K(end), .4, 2.4, 0, 2.7, '#7fa0a8'); bx(K(k0 - .05), K(end + .05), .35, 2.55, 2.7, 2.9, '#e9e4da'); block(K(k0), K(end), 0, 2.55, 'counter'); for (let x = k0 + 1.6; x < end - .4; x += 1.6) bx(K(x), K(x + .06), 2.38, 2.44, .2, 2.6, '#5d7c84');
  bx(K(end - 2.6), K(end - .4), .7, 2.3, 2.9, 2.95, '#2b2f36'); for (const a of [.6, 1.7]) for (const z of [1.1, 1.9]) add('plain', '#8a9299', cyl(.28, .04, K(end - 2.6 + a), 2.95, z, .28, 14)); bx(K(k0 + 1), K(k0 + 2.7), .9, 2, 2.88, 2.94, '#9aa4ab'); bx(K(k0 + 1.8), K(k0 + 1.95), .6, .75, 2.9, 3.7, '#9aa4ab');
  // Table and chairs
  const tx = K(Math.min(7, room / 2 + .5)), tz = 6.5; bx(tx - 2, tx + 2, tz - 1.2, tz + 1.2, 2.3, 2.5, wood); for (const a of [-1.7, 1.7]) for (const b of [-.9, .9]) bx(tx + a - .12, tx + a + .12, tz + b - .12, tz + b + .12, 0, 2.3, wood); block(tx - 2, tx + 2, tz - 2.2, tz + 2.2, 'table');
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = tx + a, z = tz + b * 1.5; bx(x - .6, x + .6, z - .55, z + .55, 1.35, 1.5, accent); bx(x - .6, x + .6, z + b * .5 - .07, z + b * .5 + .07, 1.5, 3, accent); for (const p of [-.5, .5]) for (const q of [-.45, .45]) bx(x + p - .06, x + p + .06, z + q - .06, z + q + .06, 0, 1.35, dark); }
  add('plain', '#d9402f', cyl(.5, .3, tx, 2.5, tz, .35, 16)); for (const [a, b, c] of [[-.15, 0, '#e8a23c'], [.18, .1, '#7fb24d'], [0, -.2, '#d9402f']]) { const g = new TH.IcosahedronGeometry(.2, 1); g.translate(tx + a, 2.9, tz + b); add('plain', c, g); }
  // Sofa, rug and low table: against the side wall in an L shape, by the front windows in the others
  const sofa = '#4b6a8f', soft = '#6d8bb0';
  if (ell) { const z = 11; bx(.4, 3.1, z, z + 5.4, .3, 1.5, sofa); bx(.4, 1.2, z, z + 5.4, 1.5, 3, sofa); for (const q of [z, z + 4.9]) bx(.4, 3.1, q, q + .5, 1.5, 2.2, sofa); for (const q of [z + .6, z + 2.8]) bx(1.2, 3.05, q, q + 2, 1.5, 1.8, soft); block(0, 3.1, z, z + 5.4, 'sofa'); bx(1.6, 7, z - .3, z + 5.7, .03, .07, '#e2b98c'); bx(4.8, 6, z + 1.5, z + 3.9, 1.1, 1.3, wood); bx(5, 5.8, z + 1.8, z + 3.6, .05, 1.1, dark); block(4.8, 6, z + 1.5, z + 3.9, 'low table'); }
  else { const x = tee ? (L + s.wW) / 2 + wing / 2 : dx + 6, z = W - .4; bx(x - 2.6, x + 2.6, z - 2.7, z, .3, 1.5, sofa); bx(x - 2.6, x + 2.6, z - .8, z, 1.5, 2.9, sofa); for (const q of [x - 2.6, x + 2.1]) bx(q, q + .5, z - 2.7, z, 1.5, 2.2, sofa); for (const q of [x - 2.05, x + .05]) bx(q, q + 2, z - 2.65, z - .8, 1.5, 1.8, soft); block(x - 2.6, x + 2.6, z - 2.7, W, 'sofa'); bx(x - 3, x + 3, z - 6, z - 1.4, .03, .07, '#e2b98c'); bx(x - 1.2, x + 1.2, z - 5.6, z - 4.4, 1.1, 1.3, wood); bx(x - .9, x + .9, z - 5.4, z - 4.6, .05, 1.1, dark); block(x - 1.2, x + 1.2, z - 5.6, z - 4.4, 'low table');
    if (room - end > 2.7) { const q = L - 1.7; add('plain', '#c96f4a', cyl(.7, 1.3, q, 0, 1.7, .85, 14)); for (const [a, y, b] of [[0, 3.4, 0], [.5, 2.6, .3], [-.5, 2.7, -.2]]) { const g = new TH.IcosahedronGeometry(.85, 1); g.translate(q + a, y, 1.7 + b); add('plain', '#4f8f4c', g); } block(q - .9, q + .9, .8, 2.6, 'plant'); } }
  // Bedroom: bed, side table with a lamp, dresser
  const B = x => ell ? L - x : x; bx(B(.4), B(.7), 2.3, 7.7, 0, 3.6, wood); bx(B(.7), B(6.9), 2.5, 7.5, .5, 1.3, dark); bx(B(.7), B(6.8), 2.6, 7.4, 1.3, 2.1, white); bx(B(2.7), B(6.9), 2.45, 7.55, 1.4, 2.25, accent); for (const z of [2.9, 5.2]) bx(B(.8), B(2.2), z, z + 1.9, 2.1, 2.5, '#eef2f6'); block(B(0), B(6.9), 2.3, 7.7, 'bed');
  bx(B(.4), B(1.8), .5, 1.9, 0, 1.9, wood); add('plain', '#8a9299', cyl(.1, .8, B(1.1), 1.9, 1.2, .1, 8)); add('glass', '#ffe2a8', cyl(.55, .7, B(1.1), 2.6, 1.2, .35, 14)); block(B(0), B(1.8), 0, 1.9, 'side table');
  bx(B(.4), B(2), W - 5, W - 1.6, 0, 2.9, '#c98d52'); for (const y of [.5, 1.3, 2.1]) bx(B(2), B(2.05), W - 4.8, W - 1.8, y, y + .65, wood); block(B(0), B(2), W - 5, W - 1.6, 'dresser');
  // A picture made of shapes, on the bedroom side of the inside wall
  { const a = ell ? 1 : -1, x = px + a * (t + .05), f = (g, y, z, c, o) => { g.rotateY(a * Math.PI / 2); g.translate(x + a * o, y, z); add('plain', c, g); }; bx(x - .05, x + .05, 3, 6, 4.4, 6.8, dark); f(new TH.PlaneGeometry(2.7, 2.1), 5.6, 4.5, '#fffaf0', .06); f(new TH.CircleGeometry(.5, 24), 5.9, 4, '#e8661b', .08); f(new TH.CircleGeometry(.6, 3, Math.PI / 2), 5.2, 5.1, '#163f6b', .08); }
  if (tee) { const x = wing + .4, z = W + 2; bx(x, x + 1.5, z, z + 4, 1.3, 1.5, wood); for (const q of [z + .2, z + 3.6]) bx(x + .2, x + 1.3, q, q + .2, 0, 1.3, dark); block(wing, x + 1.5, z, z + 4, 'bench'); }
  for (const [x, z] of [[K(room / 2), W * .5], [ell ? (px + L) / 2 : px / 2, W * .45]]) add('glass', '#fff1cf', cyl(.9, .3, x, H - .4, z, .9, 20)); // ceiling lights
  // You may stand anywhere inside, in the doorway or on the front walk, but not in a wall or the furniture.
  const r = .8, within = (x, z) => { let c = false; C.forEach((a, i) => { const b = C[(i + 1) % C.length]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
  const away = (x, z) => E.every(e => { const q = Math.max(0, Math.min(e.len, (x - e.a[0]) * e.dx + (z - e.a[1]) * e.dz)); return Math.hypot(x - e.a[0] - q * e.dx, z - e.a[1] - q * e.dz) >= r + .3; });
  const ok = (x, z) => ((within(x, z) && away(x, z)) || (Math.abs(x - dx) <= .65 && z >= dz - 1.6 && z <= dz + 9) || (Math.abs(x - dx) <= 2 && z >= dz + 1.2 && z <= dz + 9)) && !solid.some(b => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)) < r - .001);
  return { P, solid, ok, within, px, pf, dx, dz, back, front, start: [dx, dz + 8.5], X, Z, L, W, ell };
}
// The whole house for the walk: open door, clear windows, furniture inside.
function walkParts(s, home) {
  // The addition's roof tucks under the house wall outside. Here it stops at the wall, so it does not show in the bedroom.
  const stop = p => { if (/^add/.test(p.tag)) { const q = p.geo.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, Math.min(q.getX(i), .1 - home.X / 2)); } return p; };
  return [...builtParts(s).filter(p => !p.door || p.geo.dispose()).map(p => p.mat === 'glass' && (p.tag === 'sidetrim' || p.tag === 'circfill') ? { ...p, mat: 'pane', col: '#d3ecf5' } : stop(p)), ...home.P];
}

// The finished house on the start screen, so students can see each style. Rectangle with a gable roof.
function sampleParts(style) {
  const s = Object.assign(newHouse('R', 1, style), { rL: 36, rW: 24 }), P = [], sty = STYLES[style], H = WALL_H, R = 8, L = s.rL, W = s.rW, op = openings(s), castle = style === 4;
  const add = (mat, col, geo, m) => { if (m) geo.applyMatrix4(m); P.push({ mat, col, geo }); };
  add('stone', '#b9b8b2', box(L + .3, SL, W + .3, 0, SL / 2, 0));
  edges(s).forEach((e, k) => {
    const len = e.len, m = M4(e.a[0] - L / 2, SL, e.a[1] - W / 2, Math.atan2(-e.dz, e.dx)), end = k % 2 === 0, sh = new TH.Shape();
    sh.moveTo(0, 0); sh.lineTo(len, 0); sh.lineTo(len, H); if (end) sh.lineTo(len / 2, H + R); sh.lineTo(0, H); sh.closePath();
    sh.holes = op[k].map(q => { const p = new TH.Path(), x = q.x - q.w / 2, y = Math.max(q.y, .01); p.moveTo(x, y); p.lineTo(x, q.y + q.h); p.lineTo(x + q.w, q.y + q.h); p.lineTo(x + q.w, y); p.closePath(); return p; });
    const g = new TH.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }); g.translate(0, 0, -.2); add(sty.mat, sty.side, g, m);
    if (style === 2) for (const [a, b] of k === 1 ? [[0, len / 2 - 1.8], [len / 2 + 1.8, len]] : [[0, len]]) add('stone', '#a99c8c', box(b - a, 2, .3, (a + b) / 2, 1, .15), m);
    for (const q of op[k]) {
      const f = (w, h, x, y, c = sty.trim, z = .15, d = .2) => add('plain', c, box(w, h, d, x, y, z), m), top = q.y + q.h;
      for (const d of [-1, 1]) f(.35, q.h + .3, q.x + d * (q.w / 2 + .12), q.y + q.h / 2 + .1);
      f(q.w + .6, .35, q.x, top + .15);
      if (q.y) {
        f(q.w + .8, .3, q.x, q.y - .12, sty.trim, .25, .4); add('glass', '#9cc3da', box(q.w, q.h, .08, q.x, q.y + q.h / 2, -.05), m); f(.13, q.h, q.x, q.y + q.h / 2, sty.trim, 0, .1); if (style !== 1) f(q.w, .13, q.x, q.y + q.h / 2, sty.trim, 0, .1);
        if (sty.shutter) for (const d of [-1, 1]) f(1, q.h, q.x + d * (q.w / 2 + .85), q.y + q.h / 2, sty.shutter, .2, .15);
      } else {
        f(q.w, q.h, q.x, q.h / 2, sty.door, -.02, .16); add('glass', '#cfe0e8', box(q.w - 1, 1.2, .06, q.x, 5.6, .08), m); f(.2, .2, q.x + 1.1, 3.2, '#d8b04a', .16, .2);
        f(q.w + 3, .4, q.x, -.25, '#c9c7c0', 1.8, 3.6); // step and porch cover
        for (const d of [-1, 1]) add(castle ? 'stone' : 'plain', castle ? '#b3b2ad' : sty.trim, box(castle ? .9 : .35, 8, castle ? .9 : .35, q.x + d * 2.7, 4, 3.2), m);
        f(q.w + 3.6, .35, q.x, 8.15, sty.roof, 1.9, 4);
      }
    }
  });
  const raft = Math.hypot(R, W / 2), th = Math.atan2(R, W / 2), over = castle ? 0 : 1.2;
  for (const d of [-1, 1]) add('shingle', sty.roof, box(L + 2 * over, .35, raft + over, 0, .18, d * over / 2), M4(0, SL + H + R / 2, d * W / 4, 0, d * th));
  add('plain', sty.roof, box(L + 2 * over, .3, .7, 0, SL + H + R + .3, 0));
  if (castle) for (const x of [-1, 1]) { // corner towers
    const tx = x * (L / 2), tz = W / 2; add('stone', sty.side, cyl(3.4, 15, tx, 0, tz)); add('stone', sty.side, cyl(3.9, 1, tx, 14.6, tz));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add('stone', sty.side, box(1.1, 1.4, 1.1, 0, 0, 0), M4(tx + Math.cos(a) * 3.3, 16.2, tz + Math.sin(a) * 3.3, -a)); }
    add('shingle', sty.roof, cyl(3, 6, tx, 15.5, tz, .01));
  } else for (const x of [-1, 1]) for (const z of [-1, 1]) add('plain', sty.trim, box(.6, H, .6, x * L / 2, SL + H / 2, z * W / 2));
  if (!castle) add('stone', style === 1 ? '#6a6f75' : '#a9705a', box(3, 9, 3, -9, SL + H + 4.5, -4));
  add('plain', '#cdc8bd', box(4, .14, 26, 0, .07, W / 2 + 13));
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) { const g = new TH.SphereGeometry(1.2, 10, 8); g.scale(1, .85, .9); g.translate(x * (6 + i * 3.6), .8, W / 2 + 1.8); if (!castle || i < 2) add('plain', i % 2 ? '#4d8a4a' : '#5f9d50', g); }
  return P;
}

// Trees at the edges of the lot, street, lot sign and mailbox. The yard stays clear for later stages.
const LOT = [110, 80];
function siteParts(s, dirt) {
  const P = [], [w, d] = LOT, add = (mat, col, geo) => P.push({ mat, col, geo }), slab = (x, y, z, a, b, c, mat = 'plain') => add(mat, c, box(a, 1, b, x, y - .5, z));
  slab(0, -.05, 0, 900, 900, '#9fc582', 'ground'); slab(0, 0, 0, w, d, '#86bf6b', 'ground');
  if (dirt) { const [X, Z] = extent(s); slab(0, .04, 0, X + 12, Z + 12, '#cdb086', 'ground'); }
  slab(0, .02, d / 2 + 3, 900, 5, '#d5d2ca'); slab(0, .03, d / 2 + 18, 900, 25, '#5f666c'); for (let i = -9; i < 10; i++) slab(i * 16, .08, d / 2 + 18, 7, .6, '#f3d36b');
  for (let i = -30; i <= 30; i++) slab(i * 5, .035, d / 2 + 3, .12, 5, '#aaa69c'); slab(0, .1, d / 2 + 5.4, 900, .5, '#c4c1b8'); for (const z of [7, 29]) slab(0, .045, d / 2 + z, 900, .22, '#e8e6de'); // sidewalk joints, curb and road lines
  return [...P, ...lotParts(s, 2)];
}
const hashLot = n => Math.abs(Math.sin(n * 91.7) * 1000) % 1;
function lotParts(s, fine = 1) {
  const P = [], d = LOT[1], lot = s.lot || 1, add = (mat, col, geo) => P.push({ mat, col, geo });
  const far = fine < 2 ? 'far' : ''; // the neighborhood has many trees, so those have fewer pieces
  [[-49.5, -34.5], [48, -35], [50, 30], [-50, 31], [-22.5, -36], [19, -36.5]].forEach(([x, z], i) => {
    if (hasModel('oak')) { P.push(...modelParts(['oak', 'ash', 'oak', 'ash', 'ash', 'oak'][i] + far, x, z, 0, undefined, { turn: i * 1.7 + lot, size: [1, .95, .74, .7, 1.02, .84][i] * (.95 + .1 * hashLot(lot + i)), leaf: ['#78a04e', '#86ab55', '#7ea552', '#90b05a', '#719a4c', '#80a350'][i] })); return; }
    add('plain', '#7b5a3c', cyl(.5, 5, x, 0, z, .38, 8));
    for (const [y, r, dx] of [[6.6, 3.2, 0], [9, 2.4, .5], [6.2, 2.3, i % 2 ? 1.7 : -1.7]]) { const g = clump(r, x + dx, y, z, fine); add('plain', ['#4f8f4c', '#64a053', '#3f7f48', '#73aa55', '#558f4a', '#4a8a50'][i], g); }
  });
  const c = styleOf(s).door; add('plain', '#8a6b4a', box(.4, 3.4, .4, 12, 1.7, d / 2 - 2)); add('plain', c, box(1.2, 1.2, 2, 12, 3.8, d / 2 - 2)); add('plain', '#d9402f', box(.1, .7, .3, 12.66, 4.3, d / 2 - 2.5)); add('plain', '#f3f0e6', box(.9, .8, .06, 12, 3.8, d / 2 - .98)); add('plain', '#4f8f4c', clump(.8, 11.1, .35, d / 2 - 2)); add('plain', '#5f9d50', clump(.65, 12.9, .3, d / 2 - 2.3));
  return P;
}

// Join pieces that share a material into one mesh, so a Chromebook only draws a few things.
function merge(list, mats) {
  const by = {}; for (const p of list) (by[p.mat] ??= []).push(p);
  return Object.entries(by).map(([k, ps]) => {
    const gs = ps.map(p => p.geo.index ? p.geo.toNonIndexed() : p.geo), n = gs.reduce((t, g) => t + g.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), c = new TH.Color(); let o = 0;
    gs.forEach((g, i) => { const q = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); c.set(ps[i].col); const sh = g.attributes.shade; for (let j = 0; j < q; j++) { const k = sh ? sh.getX(j) : 1; col.set([c.r * k, c.g * k, c.b * k], (o + j) * 3); } o += q; g.dispose(); ps[i].geo.dispose(); });
    const G = new TH.BufferGeometry(); for (const [a, b, z] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) G.setAttribute(a, new TH.BufferAttribute(b, z));
    const m = new TH.Mesh(G, mats[k]); m.castShadow = k !== 'ground' && k !== 'ghost' && k !== 'pane'; m.receiveShadow = true; return m;
  });
}

function makeView(el) {
  const R3 = new TH.WebGLRenderer({ antialias: true, alpha: true }); R3.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R3.shadowMap.enabled = true; R3.shadowMap.type = TH.PCFSoftShadowMap; R3.shadowMap.autoUpdate = false; R3.toneMapping = TH.ACESFilmicToneMapping; R3.toneMappingExposure = 1.16; const start = startLevel(R3); let level = start.level, slow = 0, mow = 0, pools = []; if (level < 2) R3.setPixelRatio(Math.min(devicePixelRatio, level ? 1.25 : 1));
  el.prepend(R3.domElement); const cv = R3.domElement; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Your house in 3D. Drag to turn it.');
  const scene = new TH.Scene(), cam = new TH.PerspectiveCamera(38, 1, 1, 1500), mats = makeMats(), sun = makeSuns(scene, [1024, 1024, 2048][level]), sky = new TH.HemisphereLight('#dcefff', '#8d8a6a', 1.5);
  const env = skyMap(R3), turf = makeTurf(scene, level), mirror = makeMirror(R3, level > 1 ? 1024 : 512), ao = level > 1 ? makeAO(R3) : null; for (const k of ['glass', 'water', 'panel', 'pane']) { mats[k].envMap = env; mats[k].envMapIntensity = k === 'pane' ? .5 : .9; } const lamp = new TH.DirectionalLight('#fff1dc', 1); lamp.position.set(-30, 45, 80); lamp.visible = false; scene.add(sky, lamp);
  const world = new TH.Group(), lit = [], cutMats = {}; scene.add(world);
  const v = { world, mats, az: .5, pol: 1.17, dist: 98, to: new TH.Vector3(0, 5, 0), dirty: 1, fresh: 1, spin: 0, anims: [], onframe: null, tw: null };
  const around = typeof makeWorld === 'function' ? makeWorld(scene, mats, () => { v.dirty = 1; }) : null; // the mini world
  v.night = on => { sun.set(on ? .35 : 2.6, on ? '#9db6ff' : '#ffefd2'); LOOK.rim.value.set(on ? '#8fa8ff' : '#fff0d6'); LOOK.rimK.value = v.walk ? 0 : on ? .1 : .22; LOOK.sky.value.set(on ? '#2c3d61' : '#cfe6f2'); for (const m of [mats, ...Object.values(cutMats).map(c => c.mats)]) for (const k of ['glass', 'water', 'panel', 'pane']) m[k].envMapIntensity = (k === 'pane' ? .5 : .9) * (on ? .12 : 1); v.dark = on; lamp.visible = !!v.walk; lamp.intensity = on ? .7 : .9; sky.groundColor.set(v.walk ? '#d9cbb4' : '#8d8a6a'); sky.intensity = v.walk ? (on ? 1.1 : 1.9) : on ? .45 : 1.5; for (const m of [mats.glass, ...lit]) m.emissiveIntensity = on ? 1.5 : 0; el.classList.toggle('night', !!on); v.dirty = 1; };
  v.festive = () => { sun.set(1.5, '#c9d4ff'); sky.intensity = 1.05; v.dirty = 1; }; // a brighter evening, for the celebration
  v.fly = (az, pol, dist, y = 5, x = 0, z = 0) => { const near = az + Math.atan2(Math.sin(v.az - az), Math.cos(v.az - az)); v.tw = { t: STILL ? 1 : 0, a: [near, v.pol, v.dist, v.to.y, v.to.x, v.to.z], b: [az, pol, dist, y, x, z] }; v.dirty = 1; };
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; R3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); v.dirty = 1; }; new ResizeObserver(size).observe(el); size();
  const pts = new Map(); let pinch = 0, from = [0, 0]; cv.style.touchAction = 'none';
  v.zoom = k => { v.dist = Math.max(30, Math.min(v.max, v.dist * k)); v.dirty = 1; };
  // How far you can zoom out, and how much ground gets shadows: one lot, or the whole street
  v.reach = (r = 62, z = 0) => { v.far = [r, z]; v.max = Math.min(900, 260 * r / 62); v.dirty = v.fresh = 1; }; v.max = 260; v.far = [62, 0];
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; v.spin = 0; v.tw = null; v.onspin?.(); from = [e.clientX, e.clientY]; });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (v.walk) { v.walk.yaw += dx * .005; v.walk.tilt = Math.max(-1, Math.min(1, v.walk.tilt + dy * .004)); v.dirty = 1; return; }
    if (pts.size === 1) { v.az -= dx * .007; v.pol = Math.max(.02, Math.min(1.5, v.pol - dy * .006)); } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) v.zoom(pinch / d); pinch = d; } v.dirty = 1; });
  const up = e => { pts.delete(e.pointerId); pinch = 0; }; cv.addEventListener('pointerup', e => { up(e); if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6) v.onpick?.(e); }); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (v.walk) return; v.tw = null; v.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  // Walking: "go" holds the keys or buttons that are down. If something is in the way, slide along it.
  v.walk = null; v.go = new Set();
  const stroll = (w, dt) => {
    const turn = v.go.has('left') - v.go.has('right'), step = v.go.has('forward') - v.go.has('back'); if (!turn && !step) return; v.dirty = 1; w.yaw += turn * 1.7 * dt;
    const n = Math.max(1, Math.ceil(dt * 7 / .2)); for (let i = 0; i < n; i++) { const x = w.x - Math.sin(w.yaw) * step * 7 * dt / n, z = w.z - Math.cos(w.yaw) * step * 7 * dt / n; if (w.home.ok(x, z)) { w.x = x; w.z = z; } else if (w.home.ok(x, w.z)) w.x = x; else if (w.home.ok(w.x, z)) w.z = z; }
  };
  v.enter = home => { v.go.clear(); v.spin = 0; v.tw = null; v.walk = home && { home, x: home.start[0], z: home.start[1], yaw: 0, tilt: 0 }; cam.fov = home ? 66 : 38; cam.near = home ? .2 : 1; cam.far = home ? 700 : 1500; cam.updateProjectionMatrix(); v.night(v.dark); };
  const draw = () => { if (pools.length && level) mirror(scene, cam, [...pools, ...turf.meshes]); if (level > 1) ao(scene, cam); else R3.render(scene, cam); };
  v.easier = () => { slow = 0; level--; R3.setPixelRatio(Math.min(devicePixelRatio, level ? 1.25 : 1)); mow = 1; size(); };
  v.look = () => ({ level, triangles: R3.info.render.triangles, calls: R3.info.render.calls, grass: turf.meshes[0].count, pools: pools.length }); v.drawNow = () => { v.dirty = 1; draw(); R3.getContext().finish(); };
  let last = 0;
  const frame = now => { requestAnimationFrame(frame); const gap = Math.min(.4, (now - last) / 1000), dt = Math.min(.05, gap); last = now;
    if (v.walk) stroll(v.walk, gap); /* same walking speed on a slow computer */ else if (v.spin) { v.az += dt * .2 * v.spin; v.dirty = 1; }
    if (v.tw) { const w = v.tw; w.t = Math.min(1, w.t + gap * 1.4); const k = 1 - (1 - w.t) ** 3; [v.az, v.pol, v.dist, v.to.y, v.to.x, v.to.z] = w.a.map((a, i) => a + (w.b[i] - a) * k); if (w.t >= 1) v.tw = null; v.dirty = 1; }
    if (v.anims.length) { v.anims = v.anims.filter(a => { a.t += gap; const k = Math.max(0, Math.min(1, (a.t - a.wait) / a.dur)); a.f(1 - (1 - k) ** 3); return k < 1; }); v.dirty = v.fresh = 1; }
    if (!v.dirty) { slow = 0; return; } v.dirty = 0; const lot = v.far[0] <= 62; if (mow) { mow = 0; pools = []; world.traverse(o => { if (o.isMesh && o.material.defines?.LOOK_WATER === '') pools.push(o); }); if (lot) { turf.grow(world); if (level < start.level) turf.thin(level ? .55 : .25); } } turf.show(lot && v.dist < 190);
    if (sun.fit(...(v.walk ? [v.walk.x - v.walk.home.X / 2, v.walk.z - v.walk.home.Z / 2, 55] : [v.to.x, v.to.z, v.dist]), ...v.far)) v.fresh = 1;
    if (!start.fixed && document.visibilityState === 'visible' && gap < .4 && level) { slow = gap > .05 ? slow + 1 : Math.max(0, slow - 2); if (slow > 24) v.easier(); } // too slow for this computer: drop one level
    if (v.fresh) { R3.shadowMap.needsUpdate = true; v.fresh = 0; } // shadows are redrawn only when the house changes
    if (v.walk) { const w = v.walk, y = SL + 5.4; cam.position.set(w.x - w.home.X / 2, y, w.z - w.home.Z / 2); cam.lookAt(cam.position.x - Math.sin(w.yaw) * Math.cos(w.tilt), y + Math.sin(w.tilt), cam.position.z - Math.cos(w.yaw) * Math.cos(w.tilt)); cam.updateMatrixWorld(); around?.show(lot, level, cam.position, cam.position); draw(); v.onframe?.(); return; }
    const d = v.dist * Math.max(1, 1.25 / cam.aspect); cam.position.set(v.to.x + d * Math.sin(v.pol) * Math.sin(v.az), v.to.y + d * Math.cos(v.pol), v.to.z + d * Math.sin(v.pol) * Math.cos(v.az)); cam.lookAt(v.to); cam.updateMatrixWorld(); around?.show(lot, level, cam.position, v.to);
    draw(); v.onframe?.();
  }; requestAnimationFrame(frame);
  // The houses beside this lot. Without them, the made-up neighbors show.
  v.near = (left, right) => around?.mine(left, right);
  // A painted sign, for the community's name
  const signs = {}; v.sign = (text, x, z, w = 34, h = 8.5) => {
    signs[text] ??= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#2f6b46'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#ffe9b8'; g.lineWidth = 12; g.strokeRect(16, 16, 992, 224); g.fillStyle = '#fff6dd'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 150; do g.font = `800 ${f -= 6}px Roboto, "Segoe UI", Arial, sans-serif`; while (g.measureText(text).width > 920); g.fillText(text, 512, 136); const t = new TH.CanvasTexture(c); t.colorSpace = TH.SRGBColorSpace; t.anisotropy = 4; return new TH.MeshLambertMaterial({ map: t }); })();
    v.put([...[-1, 1].map(d => ({ mat: 'plain', col: '#7b5a3c', geo: box(1, h + 5, 1, x + d * (w / 2 - 1.5), (h + 5) / 2, z - .7) })), { mat: 'plain', col: '#7b5a3c', geo: box(w + 1, h + 1, .8, x, 4.4 + h / 2, z - .5) }, ...[-1, 0, 1].map(d => ({ mat: 'plain', col: d ? '#4f8f4c' : '#e8556d', geo: clump(1.6, x + d * w * .32, .8, z + .6, 1) }))]);
    const m = new TH.Mesh(new TH.PlaneGeometry(w, h), signs[text]); m.position.set(x, 4.4 + h / 2, z); m.receiveShadow = true; world.add(m); v.dirty = 1;
  };
  // The spot on a flat level (y feet up) under the mouse
  v.ground = (e, y) => { const b = cv.getBoundingClientRect(), r = new TH.Raycaster(); r.setFromCamera(new TH.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return r.ray.intersectPlane(new TH.Plane(new TH.Vector3(0, 1, 0), -y), new TH.Vector3()); };
  v.screen = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * el.clientWidth, (1 - q.y) / 2 * el.clientHeight, q.z < 1]; };
  // One see-through shape that can change while a student drags, without redrawing the house.
  let ghost = null; v.ghost = list => { if (ghost) { ghost.traverse(o => o.geometry?.dispose()); world.remove(ghost); } ghost = new TH.Group(); if (list.length) ghost.add(...merge(list, mats)); world.add(ghost); v.dirty = mow = 1; };
  v.clear = () => { ghost = null; world.traverse(o => o.geometry?.dispose()); world.clear(); v.anims = []; v.dirty = v.fresh = mow = 1; };
  // Put pieces in the scene. With "how", they rise or drop into place after a short wait.
  v.put = (list, how, wait = 0) => { if (!list.length) return; const g = new TH.Group(); g.add(...merge(list, mats)); world.add(g); v.dirty = v.fresh = mow = 1; if (!how || STILL) return; const f = k => { if (how === 'rise') g.scale.y = Math.max(.001, k); else g.position.y = (1 - k) * 16; g.visible = k > 0; }; f(0); v.anims.push({ t: 0, wait, dur: .8, f }); };
  // Cut pieces along a plane. One side stays. With "play", the other side and the "whole" pieces lift away.
  const cutSet = name => cutMats[name] ??= (() => { const plane = new TH.Plane(), o = {}; for (const k in mats) { o[k] = dress(mats[k].clone(), Object.keys(mats[k].defines)[1].slice(5)); o[k].clippingPlanes = [plane]; o[k].clipShadows = true; } o.glass.emissiveIntensity = mats.glass.emissiveIntensity; lit.push(o.glass); return { plane, mats: o }; })();
  v.cut = (list, whole, plane, play) => {
    R3.localClippingEnabled = true; const keep = cutSet('keep'), off = cutSet('off'), up = new TH.Group();
    if (play && !STILL) up.add(...merge(list.map(p => ({ ...p, geo: p.geo.clone() })), off.mats), ...merge(whole, mats));
    const stay = new TH.Group(); stay.add(...merge(list, keep.mats)); keep.plane.copy(plane); world.add(stay); v.dirty = v.fresh = mow = 1; if (!play || STILL) return;
    const base = plane.clone().negate(), f = k => { up.position.y = 42 * k; off.plane.copy(base); off.plane.constant -= base.normal.y * 42 * k; up.visible = k < 1; }; f(0); world.add(up); v.anims.push({ t: 0, wait: 1, dur: 3.6, f });
  };
  return v;
}
