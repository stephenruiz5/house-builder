// House Builder core: the house, the math, the answer checks and the save codes.
// Nothing in this file touches the page, so tests can run it alone.
const WALL_H = 10; // every house has 10 ft walls

const STYLES = [
  { n: 'Farmhouse', side: '#f6f3ec', mat: 'batten', trim: '#ffffff', roof: '#3d4147', door: '#b5382c', shutter: '' },
  { n: 'Modern', side: '#4a525b', mat: 'lap', trim: '#24282d', roof: '#2b2e33', door: '#e0a526', shutter: '' },
  { n: 'Cottage', side: '#f1dfb4', mat: 'lap', trim: '#fffaf0', roof: '#8d4c38', door: '#3f6b4c', shutter: '#3f6b4c' },
  { n: 'Beach house', side: '#8ec5d8', mat: 'lap', trim: '#ffffff', roof: '#b7a488', door: '#ee7f62', shutter: '#ffffff' },
  { n: 'Castle', side: '#b3b2ad', mat: 'stone', trim: '#8b8a86', roof: '#4b5f82', door: '#7a4e2b', shutter: '' },
];

// Three more designs for each style, in the same order. Pairs can build them after their first house.
// x: extra details, drawn in scene.js. They are only for looks and never change the math. bp: what the design builds, like a blueprint.
const DESIGNS = [
  [{ n: 'Red Barn', side: '#a33a2c', mat: 'batten', trim: '#fbf7ee', roof: '#565b61', door: '#f3ead8', shutter: '', x: ['cupola', 'loft', 'xbrace'], bp: { shape: 'rect', add: { R: 'garage', A: 'dome' }, roof: { R: 'gable', A: 'gable' }, rise: 9, circ: 'pit', cut: 'house' } },
    { n: 'Prairie Home', side: '#cdd9b8', mat: 'lap', trim: '#fffdf6', roof: '#6b4f3a', door: '#2b4a78', shutter: '#5f7d56', x: ['chimney', 'skirt'], bp: { shape: 'tee', add: { R: 'green', A: 'cone' }, roof: { R: 'gable', A: 'gable' }, rise: 6, circ: 'patio', cut: 'down' } },
    { n: 'White Manor', side: '#fbfaf6', mat: 'batten', trim: '#ffffff', roof: '#2f3338', door: '#23262b', shutter: '#23262b', x: ['chimneys', 'finials'], bp: { shape: 'trap', add: { R: 'hex', A: 'dome' }, roof: { R: 'hip', A: 'hip' }, rise: 6, circ: 'pool', cut: 'flat' } }],
  [{ n: 'White Cube', side: '#f2f2ef', mat: 'lap', trim: '#2a2d31', roof: '#4a4f56', door: '#2f86c8', shutter: '', x: ['slats', 'planters'], bp: { shape: 'tee', add: { R: 'garage', A: 'cone' }, roof: { R: 'flat', A: 'hip' }, rise: 5, circ: 'pool', cut: 'flat' } },
    { n: 'Brick Loft', side: '#a5523f', mat: 'brick', trim: '#23262b', roof: '#33373c', door: '#e0a526', shutter: '', x: ['pipe', 'planters'], bp: { shape: 'ell', add: { R: 'hex', A: 'dome' }, roof: { R: 'flat', A: 'gable' }, rise: 5, circ: 'patio', cut: 'flat' } },
    { n: 'Desert Modern', side: '#d9b48a', mat: 'lap', trim: '#6b4a33', roof: '#8a5a40', door: '#2f9a94', shutter: '', x: ['beams', 'cactus'], bp: { shape: 'trap', add: { R: 'garage', A: 'dome' }, roof: { R: 'shed', A: 'hip' }, rise: 5, circ: 'pit', cut: 'flat' } }],
  [{ n: 'Storybook Cottage', side: '#f4ead2', mat: 'lap', trim: '#5a3d28', roof: '#6f4632', door: '#8c3b2e', shutter: '', x: ['timber', 'chimney'], bp: { shape: 'ell', add: { R: 'green', A: 'cone' }, roof: { R: 'gable', A: 'gable' }, rise: 9, circ: 'pit', cut: 'house' } },
    { n: 'Garden Cottage', side: '#c9dcc0', mat: 'lap', trim: '#fffdf6', roof: '#7d6a55', door: '#d9728a', shutter: '#d9728a', x: ['ivy', 'finials'], bp: { shape: 'rect', add: { R: 'green', A: 'dome' }, roof: { R: 'hip', A: 'hip' }, rise: 6, circ: 'win', cut: 'down' } },
    { n: 'Gingerbread House', side: '#b9793f', mat: 'lap', trim: '#fffaf0', roof: '#e3a3b4', door: '#c8434f', shutter: '#7fb38a', x: ['lace', 'candy'], bp: { shape: 'trap', add: { R: 'hex', A: 'cone' }, roof: { R: 'gable', A: 'gable' }, rise: 9, circ: 'patio', cut: 'house' } }],
  [{ n: 'Surf Shack', side: '#f6cf6a', mat: 'batten', trim: '#ffffff', roof: '#4f8fa8', door: '#2f7f86', shutter: '', x: ['surf', 'flag'], bp: { shape: 'rect', add: { R: 'garage', A: 'cone' }, roof: { R: 'shed', A: 'gable' }, rise: 5, circ: 'pool', cut: 'house' } },
    { n: 'Lighthouse Point', side: '#fbfbf8', mat: 'lap', trim: '#ffffff', roof: '#b5382c', door: '#2b4a78', shutter: '#2b4a78', x: ['bands', 'lantern'], bp: { shape: 'ell', add: { R: 'hex', A: 'dome' }, roof: { R: 'hip', A: 'hip' }, rise: 6, circ: 'pit', cut: 'flat' } },
    { n: 'Coral Villa', side: '#f3a98f', mat: 'lap', trim: '#fff7ea', roof: '#c46a45', door: '#2f9a94', shutter: '#fff7ea', x: ['palms', 'finials'], bp: { shape: 'tee', add: { R: 'garage', A: 'cone' }, roof: { R: 'hip', A: 'hip' }, rise: 5, circ: 'patio', cut: 'down' } }],
  [{ n: 'Knight’s Keep', side: '#8f928f', mat: 'stone', trim: '#6d706e', roof: '#3e4a5c', door: '#5e3d25', shutter: '', x: ['battlement', 'flags'], bp: { shape: 'tee', add: { R: 'garage', A: 'dome' }, roof: { R: 'flat', A: 'hip' }, rise: 5, circ: 'pit', cut: 'flat' } },
    { n: 'Royal Palace', side: '#efe4c8', mat: 'stone', trim: '#d8b04a', roof: '#3f5fa8', door: '#7a2f52', shutter: '', x: ['turrets', 'flags'], bp: { shape: 'ell', add: { R: 'hex', A: 'cone' }, roof: { R: 'hip', A: 'hip' }, rise: 9, circ: 'pool', cut: 'flat' } },
    { n: 'Dragon Fort', side: '#7d4038', mat: 'brick', trim: '#3a3436', roof: '#2f4a3f', door: '#3a3436', shutter: '', x: ['turrets', 'torches'], bp: { shape: 'trap', add: { R: 'garage', A: 'cone' }, roof: { R: 'gable', A: 'gable' }, rise: 6, circ: 'pit', cut: 'house' } }],
];
// The look of a house: its style, or one of the three designs (des 1, 2 or 3).
const styleOf = s => s.des ? DESIGNS[s.style][s.des - 1] : STYLES[s.style], planOf = s => s.des ? DESIGNS[s.style][s.des - 1].bp : BLUEPRINTS[s.style];

/* ---------- a pair's own community: their first house, then more houses beside it ---------- */
const TOWN_NAMES = ['Maple Grove', 'Oak Hollow', 'Willow Creek', 'Pine Ridge', 'Cedar Springs', 'River Bend', 'Lakeside', 'Green Valley', 'Sunny Meadows', 'Blue Sky', 'Stone Bridge', 'Harbor View', 'Golden Fields', 'Birchwood', 'Clearwater', 'Rolling Hills', 'Spring Garden', 'Orchard Park', 'Silver Lake', 'Meadowbrook'];
const TOWN_SIZE = 10; // two streets of five
// Block and lot number belong to the pair. House 2 and up get their own numbers, so every house has new questions.
const mathLot = (lot, nth) => (lot - 1 + 41 * (nth - 1)) % 127 + 1, houseKey = (block, lot, nth = 1) => `${block}-${lot}${nth > 1 ? '-' + nth : ''}`;
const houseAt = key => { const m = /^(\d)-(\d{1,3})(?:-(\d{1,2}))?$/.exec(key) || 0, nth = +m[3] || 1; return m && +m[2] > 0 && +m[2] < 128 && nth <= TOWN_SIZE && houseKey(+m[1], +m[2], nth) === key ? { block: +m[1], lot: +m[2], nth, math: mathLot(+m[2], nth) } : null; };

const finished = h => h.stage > 7 && [1, 2, 3, 4, 5, 6, 7].every(n => stageDone(h, n)) && !flagged(h).length; // built, and every answer is right

/* ---------- floor shapes ---------- */
const SHAPES = [
  { id: 'rect', n: 'Rectangle' },
  { id: 'ell', n: 'L shape' },
  { id: 'tee', n: 'T shape' },
  { id: 'trap', n: 'Trapezoid' },
];
// Trapezoids: long side, short side, distance apart, slanted side. The slanted side is always a whole number.
const TRAPS = [[40, 28, 16, 20], [36, 26, 24, 26], [40, 25, 20, 25], [42, 24, 24, 30], [35, 28, 24, 25]];
const OPT = { rL: [28, 32, 36, 40], rW: [20, 24, 28], mL: [28, 32, 36, 40], mW: [20, 24], wW: [12, 16], wD: [8, 12], tz: [0, 1, 2, 3, 4] };
const USES = { rect: ['rL', 'rW'], ell: ['mL', 'mW', 'wW', 'wD'], tee: ['mL', 'mW', 'wW', 'wD'], trap: ['tz'] };

const STAGES = ['Floor plan', 'Deck', 'Addition', 'Roof', 'Circles', 'Siding', 'Slice it', 'Tour'];
const BUILT_SO_FAR = 8; // how many stages can be played today

/* ---------- siding choices ---------- */
const SIDINGS = [{ id: 'lap', n: 'Lap boards' }, { id: 'batten', n: 'Board and batten' }, { id: 'stone', n: 'Stone' }, { id: 'brick', n: 'Brick' }];
const SIDE_COLORS = [['Same as house style', ''], ['White', '#f6f3ec'], ['Cream', '#f1dfb4'], ['Sage green', '#9db59a'], ['Sky blue', '#8ec5d8'], ['Brick red', '#a5523f']];
const DOOR_COLORS = [['Same as house style', ''], ['Red', '#b5382c'], ['Yellow', '#e0a526'], ['Green', '#3f6b4c'], ['Navy', '#2b4a78']];
const WINDOWS = [{ n: 'Standard', w: 3, h: 4, y: 3 }, { n: 'Tall', w: 3, h: 5, y: 2 }, { n: 'Wide', w: 4, h: 4, y: 3 }];
const sideMat = s => SIDINGS[s.sid].id, sideColor = s => SIDE_COLORS[s.sc][1] || styleOf(s).side, doorColor = s => DOOR_COLORS[s.dc][1] || styleOf(s).door;

// Stages 2 to 6: '', 'ok' or 'later' for each question. s.drawn keeps the deck drawn for each rule card.
const PORCH = 7; // stage 4: 4 braces, 3 triangle checks, the porch, then 4 rafters for Advanced. This is the place of the porch question.
const blankWork = track => { const b = n => Array(n).fill(''); return { 2: b(4), 3: b(track === 'A' ? 4 : 5), 4: b(track === 'A' ? 12 : 8), 5: b(8), 6: b(5), 7: b(9) }; };
function newHouse(track, lot, style, bp = 0, des = 0) { // bp: 1 when the pair follows a blueprint, so the game makes every design choice. des: one of the three designs for the style, or 0
  return { track, lot, style, bp, des, stage: 1, shape: 'rect', rL: 32, rW: 24, mL: 32, mW: 20, wW: 12, wD: 12, tz: 0, card: lot % 3, deck: [...DECK0],
    add: track === 'A' ? 'cone' : 'garage', gW: 14, gL: 20, gH: 9, tB: 12, tH: 8, tL: 14, hH: 10, cD: 10, cH: 14, cT: 6, roof: 'gable', rise: 6, rc: 0, boards: [5, 8, 12], circ: 'pool', dWin: 5, dPool: 16, dPatio: 14, dPit: 6, sid: SIDINGS.findIndex(x => x.id === styleOf({ style, des }).mat), sc: 0, dc: 0, wz: 0, cut: 'house', won: 0, yard: 0, v: CODE_V, solved: Array(PLANS).fill(''), work: blankWork(track), drawn: [null, null, null, null], pass: {}, tries: {}, typed: {}, msg: {} };
}

/* ---------- stage 1: five floor plans to solve, then one to build ---------- */
const PLANS = 5, planArea = p => p.shape === 'rect' ? p.rL * p.rW : p.shape === 'trap' ? (([a, b, h]) => (a + b) * h / 2)(TRAPS[p.tz]) : p.mL * p.mW + p.wW * p.wD;
// The lot number picks the sizes, so pairs sitting together get different numbers. s.solved holds '', 'ok' or 'later' for each plan.
function plansFor(s) {
  const n = s.lot, at = (k, i) => OPT[k][Math.floor(i) % OPT[k].length];
  const P = [{ shape: 'rect', rL: at('rL', n), rW: at('rW', n / 4 + n) },
    { shape: (n + (n >> 2)) % 2 ? 'ell' : 'tee', mL: at('mL', n + 1), mW: at('mW', n / 2), wW: at('wW', n / 3), wD: at('wD', n / 5) },
    { shape: 'trap', tz: at('tz', n) }], [r, w] = P;
  if (s.bp && two(planOf(s))) w.shape = planOf(s).shape; // L and T floors use the same math
  if (r.rL * r.rW === w.mL * w.mW + w.wW * w.wD) w.wD = w.wD === 8 ? 12 : 8; // no two plans share an answer
  const used = P.map(planArea), more = { shape: w.shape === 'ell' ? 'tee' : 'ell', mW: at('mW', n / 2 + 1), wW: at('wW', n / 3 + 1), wD: at('wD', n / 5 + 1) }; let k = n + 2;
  do more.mL = at('mL', k++); while (used.includes(planArea(more)));
  return [...P, more, { shape: 'trap', tz: at('tz', n + 2) }];
}
const planHouse = (s, i) => Object.assign({}, s, plansFor(s)[i]);
const isPlan = (s, i) => { const p = plansFor(s)[i]; return Object.keys(p).every(k => p[k] === s[k]); };
// Plans they may build: the ones they got right. If every plan is marked for later, any of them, so nobody gets stuck.
const canBuild = (s, i) => s.solved[i] === 'ok' || !s.solved.includes('ok');
// The steps for a floor area, shown after a right answer.
function floorWork(s) {
  if (s.shape === 'rect') return [`${s.rL} x ${s.rW} = ${s.rL * s.rW}`];
  const [p, q, a, b] = s.shape === 'trap' ? (([l, r, h]) => [`${r} x ${h}`, `1/2 x ${l - r} x ${h}`, r * h, (l - r) * h / 2])(TRAPS[s.tz]) : [`${s.mL} x ${s.mW}`, `${s.wW} x ${s.wD}`, s.mL * s.mW, s.wW * s.wD];
  return [`${p} = ${a}`, `${q} = ${b}`, `${a} + ${b} = ${a + b}`];
}

// Corner points in feet. x runs left to right, z runs from the back of the house to the front.
// Listed: back left, down the left side, across the front, up the right side.
// The left side is always straight with square corners, ready for the addition.
function corners(s) {
  if (s.shape === 'rect') return [[0, 0], [0, s.rW], [s.rL, s.rW], [s.rL, 0]];
  if (s.shape === 'trap') { const [a, b, h] = TRAPS[s.tz]; return [[0, 0], [0, h], [a, h], [b, 0]]; }
  const { mL: L, mW: W, wW: w, wD: d } = s;
  if (s.shape === 'ell') return [[0, 0], [0, W], [L - w, W], [L - w, W + d], [L, W + d], [L, 0]];
  const p = (L - w) / 2;
  return [[0, 0], [0, W], [p, W], [p, W + d], [p + w, W + d], [p + w, W], [L, W], [L, 0]];
}
// Every outside edge: where it starts, which way it goes, and how long it is.
function edges(s) {
  const c = corners(s);
  return c.map((a, i) => { const b = c[(i + 1) % c.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, len, dx: (b[0] - a[0]) / len, dz: (b[1] - a[1]) / len }; });
}
const extent = s => { const c = corners(s); return [Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))]; };
const doorEdge = s => s.shape === 'tee' ? 3 : 1;
// One helpful place to split the shape into easier pieces.
function cutLine(s) {
  if (s.shape === 'rect') return null;
  if (s.shape === 'trap') { const [, b, h] = TRAPS[s.tz]; return [[b, 0], [b, h]]; }
  const x = s.shape === 'ell' ? s.mL - s.wW : (s.mL - s.wW) / 2;
  return [[x, s.mW], [x + s.wW, s.mW]];
}

/* ---------- the deck: four corners on a 2 ft grid behind the house ---------- */
// Saved as [a, b, cx, cy, dx, dy]. Corners A and B slide along the back wall. C and D go anywhere on the grid.
// x is feet from the back left corner of the house. y is feet out from the wall.
const DECK0 = [6, 16, 16, 10, 6, 10], DECK_OUT = 14;
const backWall = s => { const e = edges(s); return e[e.length - 1].len; };
const deckPts = k => [[k[0], 0], [k[1], 0], [k[2], k[3]], [k[4], k[5]]];
const deckFits = (k, B) => k.every(v => v % 2 === 0) && k[0] >= 0 && k[1] <= B && k[1] - k[0] >= 4 && [k[2], k[4]].every(x => x >= 0 && x <= B) && [k[3], k[5]].every(y => y >= 2 && y <= DECK_OUT);
// After the house gets shorter: slide a deck along the wall if that makes it fit. If not, it has to be drawn again.
function slideDeck(k, B) {
  if (deckFits(k, B)) return [...k];
  const d = 2 * Math.ceil((Math.max(k[0], k[1], k[2], k[4]) - B) / 2), z = k.map((v, i) => i === 3 || i === 5 ? v : v - d);
  return d > 0 && deckFits(z, B) ? z : null;
}
function fitDeck(s) {
  const B = backWall(s), was = status(s, 'deck'), k = slideDeck(s.deck, B); s.deck = k || [...DECK0];
  if (k && was) s.pass.deck = { ok: was === 'ok', key: keyOf(s, 'deck') };
  s.drawn = s.drawn.map((d, i) => { const z = d && slideDeck(d, B); if (!z) s.work[2][i] = ''; return z; });
}
// Everything we need to know about the shape. All whole numbers, so nothing depends on rounding.
function deckFacts(k) {
  const p = deckPts(k), side = p.map((a, i) => { const b = p[(i + 1) % 4]; return [b[0] - a[0], b[1] - a[1]]; });
  const cross = (u, v) => u[0] * v[1] - u[1] * v[0], dot = (u, v) => u[0] * v[0] + u[1] * v[1], sq = side.map(d => dot(d, d));
  const turn = p.map((_, i) => cross(side[(i + 3) % 4], side[i])), at = (a, b, c) => cross([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]]);
  const [A, B, C, D] = p, crossed = at(B, C, D) * at(B, C, A) < 0 && at(D, A, B) * at(D, A, C) < 0;
  const right = turn.map((t, i) => t > 0 && dot(side[(i + 3) % 4], side[i]) === 0);
  return { real: !crossed && turn.every(t => t !== 0), crossed, right, rights: right.filter(Boolean).length,
    pairs: (cross(side[0], side[2]) === 0) + (cross(side[1], side[3]) === 0),
    same: sq.every(x => x === sq[0]), legs: cross(side[0], side[2]) === 0 ? sq[1] === sq[3] : sq[0] === sq[2], len: sq.map(Math.sqrt) };
}
function deckName(f) {
  if (f.pairs === 2) return f.rights === 4 ? (f.same ? 'square' : 'rectangle') : f.same ? 'rhombus' : 'parallelogram';
  if (f.pairs === 1) return f.rights === 2 ? 'right trapezoid' : f.legs ? 'isosceles trapezoid' : 'trapezoid';
  return 'quadrilateral';
}
const count = (n, one, many) => n === 0 ? `no ${many}` : `${n} ${n === 1 ? one : many}`;
const PAIRS = f => `Your deck has ${count(f.pairs, 'pair', 'pairs')} of parallel sides.`, RIGHTS = f => `Your deck has ${count(f.rights, 'right angle', 'right angles')}.`;
const RULE = {
  onePair: { t: 'Exactly one pair of parallel sides', ok: f => f.pairs === 1, say: PAIRS }, twoPairs: { t: 'Two pairs of parallel sides', ok: f => f.pairs === 2, say: PAIRS }, noPairs: { t: 'No parallel sides', ok: f => f.pairs === 0, say: PAIRS },
  twoRight: { t: 'Exactly two right angles', ok: f => f.rights === 2, say: RIGHTS }, oneRight: { t: 'Exactly one right angle', ok: f => f.rights === 1, say: RIGHTS }, noRight: { t: 'No right angles', ok: f => f.rights === 0, say: RIGHTS },
  longCD: { t: 'Side CD is 4 ft longer than side AB', ok: f => near(f.len[2] - f.len[0], 4, 0), say: f => `Side AB is ${+f.len[0].toFixed(1)} ft. Side CD is ${+f.len[2].toFixed(1)} ft.` },
  allSame: { t: 'All four sides the same length', ok: f => f.same, say: () => 'Your four sides are not all the same length.' },
  legsSame: { t: 'The other two sides are the same length', ok: f => f.pairs === 1 && f.legs, say: f => f.pairs === 1 ? 'Your other two sides have different lengths.' : 'First make exactly one pair of parallel sides.' },
};
// Four rule cards for each track. Many decks fit each one.
const CARDS = { R: [['onePair', 'twoRight'], ['twoPairs', 'noRight'], ['onePair', 'noRight'], ['noPairs', 'noRight']], A: [['allSame', 'noRight'], ['onePair', 'legsSame'], ['noPairs', 'oneRight'], ['twoRight', 'longCD']] };
// What to do next, shown from the second try on. Same order as the cards.
const CARD_HELP = {
  R: ['Put C and D the same distance from the house. Put D straight out from A. Then slide C sideways.', 'Put C and D the same distance from the house. Make CD as long as AB. Then slide C and D sideways together.', 'Put C and D the same distance from the house. Make CD shorter than AB. Tilt both sides in.', 'Put C and D different distances from the house. Then tilt both sides so there are no square corners.'],
  A: ['Make AB 10 ft. Put C and D 8 ft out. Then slide them until every side is 10 ft.', 'Put C and D the same distance from the house. Make CD shorter than AB. Then center it.', 'Put D straight out from A to make a right angle. Then move C so no sides are parallel.', 'Put D straight out from A. Put C the same distance out. Then slide C until CD is 4 ft longer than AB.'],
};
const cardRules = s => CARDS[s.track][s.card].map(r => RULE[r]);
function checkDeck(s) {
  const f = deckFacts(s.deck), rules = cardRules(s);
  if (!f.real) return { ok: false, f, msg: f.crossed ? 'Two sides of your deck cross. Drag the corners apart.' : 'Your deck needs four real corners. Move a corner so the sides bend there.' };
  const miss = rules.filter(r => !r.ok(f));
  return { ok: !miss.length, f, msg: miss.map(r => r.say(f)).join(' ') };
}

/* ---------- the addition, built on the left side of the house ---------- */
const PI = 3.14, HEX = { side: 8, tri: 7 }; // hexagon sunroom: six triangles, 8 ft sides, about 7 ft high
const ADDS = { R: [{ id: 'garage', n: 'Box garage' }, { id: 'green', n: 'Greenhouse' }, { id: 'hex', n: 'Hexagon sunroom' }], A: [{ id: 'cone', n: 'Tower with a cone roof' }, { id: 'dome', n: 'Tower with a dome roof' }] };
Object.assign(OPT, { gW: [12, 14, 16], gL: [16, 20, 24], gH: [8, 9, 10], tB: [12, 14, 16], tH: [6, 7, 8], tL: [10, 14, 18], hH: [8, 9, 10], cD: [8, 10, 12], cH: [12, 14, 16], cT: [6, 9, 12] });
const ADD_USES = { garage: ['gW', 'gL', 'gH'], green: ['tB', 'tH', 'tL'], hex: ['hH'], cone: ['cD', 'cH', 'cT'], dome: ['cD', 'cH'] };
const isTower = s => s.add === 'cone' || s.add === 'dome';
function addMath(s) { // base = the area V = B x h starts from. cap = the cone or the half sphere.
  const r = s.cD / 2, circle = PI * r * r;
  if (s.add === 'garage') return { base: s.gW * s.gL, add: s.gW * s.gL * s.gH };
  if (s.add === 'green') return { base: s.tB * s.tH / 2, add: s.tB * s.tH / 2 * s.tL };
  if (s.add === 'hex') { const base = 6 * HEX.side * HEX.tri / 2; return { base, add: base * s.hH }; }
  const cyl = circle * s.cH, cap = s.add === 'cone' ? circle * s.cT / 3 : 2 * circle * r / 3;
  return { base: circle, cyl, cap, add: cyl + cap };
}

/* ---------- the roof ---------- */
const ROOFS = [{ id: 'gable', n: 'Gable' }, { id: 'hip', n: 'Hip' }, { id: 'flat', n: 'Flat' }, { id: 'shed', n: 'Shed' }];
OPT.rise = [5, 6, 9]; // how far the roof goes up, from the top of the wall to the peak
const ROOF_COLORS = [['Same as house style', ''], ['Charcoal', '#3d4147'], ['Slate blue', '#4b6a8f'], ['Brick red', '#9c4030'], ['Forest green', '#3f6b4c'], ['Sand', '#b7a488']];
const roofColor = s => ROOF_COLORS[s.rc][1] || styleOf(s).roof;
// Advanced needs rafters, so only gable or hip. A shed roof is one big slope, so it needs a floor with no wing.
const roofsFor = s => ROOFS.filter(r => r.id === 'gable' || r.id === 'hip' || (s.track === 'R' && (r.id === 'flat' || !two(s))));
function fitRoof(s) { if (!roofsFor(s).some(r => r.id === s.roof)) s.roof = 'gable'; } // after the floor shape changes
const roofWidth = s => s.shape === 'rect' ? s.rW : s.shape === 'trap' ? TRAPS[s.tz][2] : s.mW;
// The flat faces of a sloped roof. Each corner is [x, z, feet above the wall tops]. o is how far the roof hangs over the walls.
function roofFaces(s, o = 1.2) {
  if (s.roof === 'flat') return [];
  const W = roofWidth(s), R = s.rise, h = W / 2, m = R / h, e = -m * o, wing = two(s), lo = .3; // lo: a small overhang on the left, where the addition is
  const [a, b, , k] = s.shape === 'trap' ? TRAPS[s.tz] : s.shape === 'rect' ? [s.rL, s.rL, 0, W] : [s.mL, s.mL, 0, W];
  const f = k / W, end = z => b + (a - b) * z / W, far = z => end(z) + o * f; // the right wall, which slants on a trapezoid
  if (s.roof === 'shed') { const y = z => R * z / W; return [[[-lo, -o, y(-o)], [-lo, W + o, y(W + o)], [far(W + o), W + o, y(W + o)], [far(-o), -o, y(-o)]]]; }
  const g = s.wW / 2, c = s.shape === 'ell' ? s.mL - g : s.mL / 2, r = m * g, D = W + s.wD, tee = s.shape === 'tee', L = [c - g - o, W + o, e], T = [c, W - g, r], N = [c + g + o, W + o, e]; // the wing
  if (s.roof === 'gable') return [
    [[-lo, -o, e], [-lo, h, R], [far(h), h, R], [far(-o), -o, e]],
    [[-lo, W + o, e], ...(wing ? [L, T] : []), ...(tee ? [N] : []), [far(W + o), W + o, e], [far(h), h, R], [-lo, h, R]],
    ...(wing ? [[L, [c - g - o, D + o, e], [c, D + o, r], T], [N, [c + g + o, D + o, e], [c, D + o, r], T]] : []),
  ];
  const A = [h, h, R], E = [end(h) - h * f, h, R], P = [c, D - g, r];
  return [
    [[-o, -o, e], [-o, W + o, e], A], [[-o, -o, e], A, E, [far(-o), -o, e]],
    s.shape === 'ell' ? [[far(-o), -o, e], E, T, P, [c + g + o, D + o, e]] : [[far(-o), -o, e], E, [far(W + o), W + o, e]],
    [[-o, W + o, e], ...(wing ? [L, T] : []), ...(tee ? [N] : []), ...(s.shape === 'ell' ? [] : [[far(W + o), W + o, e]]), E, A],
    ...(wing ? [[L, [c - g - o, D + o, e], P, T], [[c - g - o, D + o, e], [c + g + o, D + o, e], P]] : []), ...(tee ? [[N, [c + g + o, D + o, e], P, T]] : []),
  ];
}

// Porch boards: pick 3 of these 5. The longest one lies flat.
const BOARDS = [4, 5, 6, 8, 12];
const boardFacts = b => { const [p, q, big] = [...b].sort((x, y) => x - y), x = (p * p - q * q + big * big) / (2 * big); return { p, q, big, sum: p + q, ok: p + q > big, x, h: p + q > big ? Math.sqrt(p * p - x * x) : 0 }; };
const BOARD_SETS = BOARDS.flatMap((a, i) => BOARDS.slice(i + 1).flatMap((b, j) => BOARDS.slice(i + j + 2).map(c => [a, b, c])));
const GOOD_BOARDS = BOARD_SETS.filter(b => boardFacts(b).ok);
function boardMsg(b, said) { // said: did the pair say yes, it makes a triangle?
  const f = boardFacts(b), add = `${f.p} + ${f.q} = ${f.sum}.`;
  if (f.ok) return said ? '' : `Look again. ${add} That is longer than ${f.big}, so the two short boards can meet.`;
  return `${said ? 'They do not reach.' : 'You are right!'} ${add} ${f.sum === f.big ? `That is the same as ${f.big}, so the boards lie flat.` : `That is ${f.big - f.sum} ft shorter than ${f.big}, so there is a gap.`}`;
}

// Roof braces: (ax + b) and either a given angle or (cx + d). The lot number picks one, so neighbors get different ones.
const BRACES = {
  R: [{ k: 'vert', a: 2, b: 10, g: 64 }, { k: 'supp', a: 3, b: 0, g: 114 }, { k: 'comp', a: 1, b: 15, g: 35 }, { k: 'supp', a: 2, b: 20, g: 110 }, { k: 'comp', a: 2, b: 0, g: 34 }, { k: 'vert', a: 3, b: 0, g: 72 }],
  A: [{ k: 'vert', a: 5, b: -12, c: 3, d: 24 }, { k: 'vert', a: 4, b: 8, c: 2, d: 38 }, { k: 'vert', a: 6, b: -20, c: 4, d: 10 }, { k: 'vert', a: 7, b: -14, c: 4, d: 22 }, { k: 'vert', a: 3, b: 20, c: 5, d: -16 }, { k: 'vert', a: 5, b: 4, c: 2, d: 43 }],
};
const braceOf = s => { const z = BRACES[s.track][s.bz ?? s.lot % 6]; return { ...z, all: { vert: 0, supp: 180, comp: 90 }[z.k] }; };
const term = (a, b) => `${a === 1 ? '' : a}x${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`;
const braceX = z => z.c ? (z.d - z.b) / (z.a - z.c) : (Math.abs(z.all - z.g) - z.b) / z.a;
const onBrace = (track, f) => s => { const z = braceOf(s); return s.track === track ? f(z, braceX(z)) ?? NaN : NaN; }; // NaN: this mistake does not fit this brace

/* ---------- circles: one round thing for the house or the yard ---------- */
// k: where its distance across is kept. No circle is 4 ft across, because then the edge and the area are the same number.
const CIRCLES = [
  { id: 'win', n: 'Round window', k: 'dWin', edge: 'How many feet of trim go around your window?', disc: 'How much glass fills your window?', e: 'Trim', a: 'Glass' },
  { id: 'pool', n: 'Pool', k: 'dPool', edge: 'How many feet of stone go around your pool?', disc: 'What is the area of the water?', e: 'Stone edge', a: 'Water' },
  { id: 'patio', n: 'Patio', k: 'dPatio', edge: 'How many feet of brick go around your patio?', disc: 'How much space will the paving cover?', e: 'Brick edge', a: 'Paving' },
  { id: 'pit', n: 'Fire pit', k: 'dPit', edge: 'How many feet of stone go around your fire pit?', disc: 'How much space will the gravel cover?', e: 'Stone edge', a: 'Gravel' },
];
Object.assign(OPT, { dWin: [3, 5, 6], dPool: [12, 16, 20], dPatio: [10, 14, 18], dPit: [5, 6, 8] });
const circleOf = s => CIRCLES.find(c => c.id === s.circ), across = s => s[circleOf(s).k];
const hasRoundWindow = s => s.stage > 4 && s.circ === 'win'; // it counts as an opening in the siding later

// Doors and windows along one wall, in feet from its left end.
function openings(s) {
  const de = doorEdge(s), E = edges(s), z = WINDOWS[s.stage > 5 ? s.wz : 0], door = L => ({ k: 'door', x: L / 2, w: 3, y: 0, h: 7 });
  return E.map((e, i) => {
    const win = x => ({ k: 'win', x, w: z.w, y: z.y, h: z.h }), L = e.len;
    if (i === 0 && s.stage > 5) return []; // the addition covers this wall, so no windows here once the siding goes on
    if (i === de) return L >= 24 ? [door(L), win(L / 4 - .75), win(L * 3 / 4 + .75)] : [door(L)];
    if (i === E.length - 1 && hasRoundWindow(s)) return [win(L / 4), { k: 'round', x: L / 2, w: s.dWin, y: 5 - s.dWin / 2, h: s.dWin }, win(L * 3 / 4)]; // the round window goes in the middle of the back wall
    return L >= 20 ? [win(L / 3), win(L * 2 / 3)] : L >= 10 ? [win(L / 2)] : [];
  });
}
// Everything the siding question needs. tri: the two big end triangles, [base, height], for Advanced gable roofs only.
function sideFacts(s) {
  const all = openings(s).flat(), z = WINDOWS[s.wz], n = all.filter(o => o.k === 'win').length, W = roofWidth(s), tri = s.track === 'A' && s.roof === 'gable' ? [[W, s.rise], [s.shape === 'trap' ? TRAPS[s.tz][3] : W, s.rise]] : [];
  return { n, win: z.w * z.h, door: 21, round: all.some(o => o.k === 'round') ? PI * s.dWin * s.dWin / 4 : 0, tri, ends: tri.reduce((t, [b, h]) => t + b * h / 2, 0) };
}

/* ---------- slice it: cut one solid and name the flat shape inside ---------- */
const CUT_SHAPES = [{ id: 'tri', n: 'Triangle' }, { id: 'rect', n: 'Rectangle' }, { id: 'trap', n: 'Trapezoid' }, { id: 'pent', n: 'Pentagon' }, { id: 'hex', n: 'Hexagon' }, { id: 'circ', n: 'Circle' }];
// Three slices for every house: two through the addition, one through the house or its roof. A tower loses its roof first, so every cut goes through one solid.
// id: house, roof, flat or down. n: the part. way: the direction. no: a hint for one wrong shape. hint: for any other. why: shown after a right answer.
// Save codes store the place in this list, so add new cuts at the end.
function cutsFor(s) {
  const L = [], flat = 'That is what you get from the other cut. This one is flat, like the floor.', down = 'That is what you get from a flat cut. This one goes from the top to the floor.';
  if (s.roof === 'gable') L.push({ id: 'house', n: 'House', way: 'Cut across', is: 'pent', w: roofWidth(s), h: WALL_H, no: { rect: 'That is only the walls. The cut goes through the roof too.', tri: 'That is only the roof. The cut goes through the walls too.' }, hint: 'Look at the end of the house. Count each edge: the floor, the walls and the roof.' });
  if (s.add === 'garage') L.push({ id: 'flat', n: 'Garage', way: 'Cut flat', is: 'rect', w: s.gW, h: s.gL, no: {}, hint: 'The garage is a box. A flat cut matches its floor.' }, { id: 'down', n: 'Garage', way: 'Cut straight down', is: 'rect', w: s.gW, h: s.gH, no: {}, hint: 'The garage is a box. This cut matches its front wall.' });
  else if (s.add === 'green') L.push({ id: 'down', n: 'Greenhouse', way: 'Cut across', is: 'tri', w: s.tB, h: s.tH, no: { rect: flat.replace('flat, like the floor', 'across, like the end wall') }, hint: 'This cut matches the end of the greenhouse. Count the edges there.' }, { id: 'flat', n: 'Greenhouse', way: 'Cut flat', is: 'rect', w: s.tL, h: s.tB / 2, no: { tri: flat }, hint: 'Look down at the greenhouse from above. The cut has the same corners as the floor.' });
  else if (s.add === 'hex') L.push({ id: 'flat', n: 'Sunroom', way: 'Cut flat', is: 'hex', w: HEX.side, h: HEX.side, no: { rect: flat }, hint: 'A flat cut matches the floor. Count the sides of the floor.' }, { id: 'down', n: 'Sunroom', way: 'Cut straight down', is: 'rect', w: 2 * HEX.tri, h: s.hH, no: { hex: down }, hint: 'The cut has a flat top, a flat bottom and two straight sides.' });
  else L.push({ id: 'flat', n: 'Tower', way: 'Cut flat', is: 'circ', w: s.cD, h: s.cD, no: { rect: flat }, hint: 'A flat cut matches the floor. Look down at the tower from above.' }, { id: 'down', n: 'Tower', way: 'Cut down the middle', is: 'rect', w: s.cD, h: s.cH, no: { circ: down, tri: 'The tower roof is off. Cut only the part with straight walls.', pent: 'The tower roof is off. Cut only the part with straight walls.' }, hint: 'The tower walls go straight up. The cut has a flat top and a flat bottom.' });
  const W = roofWidth(s);
  if (s.roof === 'flat') L.push({ id: 'house', n: 'House', way: 'Cut across', is: 'rect', w: W, h: WALL_H, no: { pent: 'That needs a roof with a point. Your roof is flat.', tri: 'That needs a roof with a point. Your roof is flat.' }, hint: 'Look at the end of the house. Count each edge: the floor, the walls and the flat roof.' });
  if (s.roof === 'shed') L.push({ id: 'house', n: 'House', way: 'Cut across', is: 'trap', w: W, h: WALL_H, tall: WALL_H + s.rise, no: { rect: 'Look at the roof. It slants, so one side is taller.', pent: 'That needs a roof with a point in the middle. Your roof is one slope.' }, hint: 'Look at the end of the house. Count each edge: the floor, the two walls and one slanted roof.' });
  if (s.roof === 'hip') {
    const [, A, E] = roofFaces(s, 0)[1], long = s.shape === 'trap' ? (TRAPS[s.tz][0] + TRAPS[s.tz][1]) / 2 : s.shape === 'rect' ? s.rL : s.mL, top = E[0] - A[0];
    L.push(top > .01 ? { id: 'roof', n: 'Roof', way: 'Cut the long way', is: 'trap', w: long, h: s.rise, from: A[0], top, no: { tri: 'That needs a roof with a point. Your roof has a flat ridge on top.', rect: 'Look at the ends of the roof. They slant in.' }, hint: 'Look at the roof from the front. It has a flat bottom, a flat top and two slanted ends.' }
      : { id: 'roof', n: 'Roof', way: 'Cut down the middle', is: 'tri', w: long, h: s.rise, from: A[0], top: 0, no: { trap: 'That needs a flat top. Your roof comes to a point.' }, hint: 'Your roof comes to a point. Count the edges: one flat bottom and two slants.' });
  }
  const box4 = 'It has a flat top, a flat bottom and straight walls.', why = { house: { gable: ['1 floor + 2 walls + 2 roof edges = 5 sides'], flat: ['1 floor + 2 walls + 1 flat roof = 4 sides', 'All 4 corners are square.'], shed: ['1 floor + 2 walls + 1 slanted roof = 4 sides', 'Only the 2 walls are parallel.'] }[s.roof], roof: s.roof === 'hip' && L.at(-1).is === 'tri' ? ['1 flat bottom + 2 slanted sides = 3 sides'] : ['1 bottom + 1 ridge + 2 slanted ends = 4 sides', 'Only the bottom and the ridge are parallel.'],
    flat: { garage: ['A flat cut matches the floor of the box.'], green: ['It is long and flat, with 4 square corners.'], hex: ['A flat cut matches the floor: 6 equal sides.'] }[s.add] || ['A flat cut matches the round floor.'], down: { garage: ['This cut matches the front wall of the box.'], green: ['This cut matches the end wall: 3 sides.'] }[s.add] || [box4, 'All 4 corners are square.'] };
  for (const c of L) c.why = why[c.id];
  return L;
}
// The order they are asked in. sliceKey: if this changes, that slice is asked again.
const slicesFor = s => { const L = cutsFor(s), big = c => c.id === 'house' || c.id === 'roof'; return [...L.filter(c => !big(c)), ...L.filter(big)]; };
// Next door has the additions this house does not have, so every pair cuts a triangle prism, a box or a hexagon too.
const cutsNextDoor = s => { const all = [{ add: 'green', cut: 'down', tB: spin('tB', s.lot), tH: spin('tH', s.lot), tL: spin('tL', s.lot) }, { add: 'hex', cut: 'flat', hH: spin('hH', s.lot) }, { add: 'garage', cut: 'down', gW: spin('gW', s.lot), gL: spin('gL', s.lot), gH: spin('gH', s.lot) }]; return all.filter(x => x.add !== s.add).slice(0, 2); };
// After the shapes: the area and the perimeter of a rectangle slice from their addition, the area of the big slice, and the perimeter of a slice from next door. No two answers match.
function cutMath(s) {
  const { is, w, h, tall, top } = cutOf(s);
  return { area: is === 'rect' ? w * h : is === 'tri' ? w * h / 2 : is === 'hex' ? 3 * HEX.side * HEX.tri : is === 'circ' ? PI * w * w / 4 : is === 'pent' ? w * h + w * s.rise / 2 : tall ? w * h + w * (tall - h) / 2 : top * h + (w - top) * h / 2,
    around: is === 'rect' ? 2 * (w + h) : is === 'hex' ? 6 * HEX.side : NaN };
}
function measuresFor(s) {
  const L = slicesFor(s), v = (x, k) => cutMath(Object.assign({}, s, x))[k], big = { cut: L[2].id }, rects = L.slice(0, 2).filter(c => c.is === 'rect').map(c => ({ cut: c.id })); if (s.lot % 2) rects.reverse();
  const own = rects.find(x => v(x, 'area') !== v(big, 'area')) || rects[0], next = [cutsNextDoor(s)[1], ...[1, 2, 3].map(k => ({ add: 'garage', cut: 'flat', gW: spin('gW', s.lot + k), gL: spin('gL', s.lot + k), gH: spin('gH', s.lot) }))].find(x => v(x, 'around') !== v(own, 'around'));
  // Very rarely the big slice has the same area as the first one. Then ask about the triangle or the circle in the addition.
  const other = [big, ...L.slice(0, 2).filter(c => ['tri', 'circ', 'rect'].includes(c.is)).map(c => ({ cut: c.id }))].find(x => v(x, 'area') !== v(own, 'area')) || big;
  return [[own, AREA_Q], [own, AROUND_Q], [other, AREA_Q], [next, AROUND_Q]];
}
const sliceKeys = s => [...slicesFor(s).map(sliceKey), ...cutsNextDoor(s).map(x => x.add + x.cut), ...measuresFor(s).map(([x, q]) => { const h = Object.assign({}, s, x), c = cutOf(h); return [q.id, h.add, c.id, c.is, c.w, c.h, c.tall, c.top, c.is === 'pent' ? h.rise : ''].join(' '); })];
const sliceKey = c => `${c.n} ${c.id} ${c.is}`;
const cutOf = s => cutsFor(s).find(c => c.id === s.cut), shapeName = id => CUT_SHAPES.find(x => x.id === id).n.toLowerCase();
function fitCut(s) { if (!cutOf(s)) s.cut = cutsFor(s)[0].id; } // after the roof changes
const checkCut = (s, pick) => { const c = cutOf(s); return pick === c.is ? { ok: true } : { ok: false, msg: c.no[pick] || c.hint }; };
const slicesTower = s => isTower(s) && (s.cut === 'flat' || s.cut === 'down');

/* ---------- the math ---------- */
function math(s) {
  const m = {};
  if (s.shape === 'rect') { m.floor = s.rL * s.rW; m.around = 2 * (s.rL + s.rW); }
  else if (s.shape === 'trap') { const [a, b, h, k] = TRAPS[s.tz]; m.floor = b * h + (a - b) * h / 2; m.around = a + b + h + k; }
  else { m.floor = s.mL * s.mW + s.wW * s.wD; m.around = 2 * (s.mL + s.mW) + 2 * s.wD; }
  m.brace = braceX(braceOf(s)); m.raft = Math.hypot(roofWidth(s) / 2, s.rise);
  const d = across(s); m.edge = PI * d; m.disc = PI * d * d / 4;
  const f = sideFacts(s); m.walls = m.around * WALL_H; m.open = f.door + f.n * f.win + f.round; m.wall = m.walls + f.ends; m.side = m.wall - m.open;
  return Object.defineProperties(Object.assign(m, addMath(s)), { sarea: { get: () => cutMath(s).area }, speri: { get: () => cutMath(s).around } }); // the slice is only worked out when someone asks
}
// Answers that come out exact must match to the nearest tenth.
// Questions where students round along the way will pass a wider "tol".
const near = (a, b, tol = .1) => Math.abs(a - b) <= tol + 1e-9;

const two = s => s.shape === 'ell' || s.shape === 'tee';
// Each question: words, unit, a hint, and traps that name a likely mistake.
const Q = [
  { id: 'floor', st: 1, u: 'square feet',
    t: 'What is the area of your floor?',
    f: s => s.shape === 'rect' ? 'Multiply the length and the width.' : two(s) ? 'Break it into two rectangles. Find each area. Then add.' : 'Break it into a rectangle and a triangle. Find each area. Then add.',
    h: s => s.shape === 'rect' ? 'Area is the space inside. Multiply the length by the width.'
      : two(s) ? 'Look at the dashed line on your plan. Find the area of each rectangle, then add them.'
        : 'Look at the dashed line on your plan. Find the rectangle. Then find the triangle with 1/2 x base x height.',
    traps: [
      { f: (s, m) => m.around, msg: 'That is the distance around the floor. Area is the space inside it.' },
      { on: 'rect', f: s => s.rL + s.rW, msg: 'You added the two sides. To find area, multiply them.' },
      { on: 'rect', f: s => s.rL * s.rW / 2, msg: 'You used one half. That is for triangles. This is a full rectangle.' },
      { on: 'two', f: s => s.mL * s.mW, msg: 'That is the big rectangle. Now add the smaller one.' },
      { on: 'two', f: s => s.wW * s.wD, msg: 'That is the small rectangle. Now add the bigger one.' },
      { on: 'two', f: s => s.mL * (s.mW + s.wD), msg: 'That counts empty space beside the small rectangle. Break the shape into two rectangles.' },
      { on: 'two', f: s => s.mL * s.mW + s.wW * (s.mW + s.wD), msg: 'Your two rectangles overlap, so some floor got counted twice. Check the dashed line.' },
      { on: 'two', f: s => s.mL * s.mW - s.wW * s.wD, msg: 'You subtracted the small rectangle. It is part of the floor, so add it.' },
      { on: 'trap', f: (s, m, [a, b, h]) => a * h, msg: 'That is too big. Either you used the long side for a full rectangle, or you forgot the 1/2 for the triangle.' },
      { on: 'trap', f: (s, m, [a, b, h]) => b * h, msg: 'That is the rectangle. Now add the triangle.' },
      { on: 'trap', f: (s, m, [a, b, h]) => (a - b) * h / 2, msg: 'That is the triangle. Now add the rectangle.' },
      { on: 'trap', f: (s, m, [a, b, h]) => (a + b) * h, msg: 'You are close. Adding the two parallel sides works, but then you need one half.' },
      { on: 'trap', f: (s, m, [a, b, h, k]) => (a + b) / 2 * k, msg: 'You used the slanted side. The height goes straight across, at a square corner.' },
      { on: 'trap', f: (s, m, [a, b, h, k]) => b * h + (a - b) * k / 2, msg: 'You used the slanted side for the triangle. Use the height that makes a square corner.' },
      { on: 'trap', f: (s, m, [a, b, h]) => b * h + a * h / 2, msg: 'Check the bottom of the triangle. It is only the part past the dashed line.' },
    ] },
  { id: 'deck', st: 2 }, // no typing here. checkDeck looks at the shape itself
  { id: 'add', st: 3, u: 'cubic feet',
    t: 'What is the volume of your addition?',
    f: s => ({ garage: 'V = B x h. B is the area of the floor.', green: 'V = B x h. B is the area of the triangle. Here, h is how long it is.', hex: 'V = B x h. B is the area of the floor. It is made of six equal triangles.',
      cone: 'Cylinder: V = 3.14 x r² x h<br>Cone: V = 1/3 x 3.14 x r² x h<br>Add them. Round to the nearest tenth.', dome: 'Cylinder: V = 3.14 x r² x h<br>Half sphere: V = 2/3 x 3.14 x r³<br>Add them. Round to the nearest tenth.' })[s.add],
    // Rounding the circle to the nearest tenth, or 1/3 to 0.33, changes a tower a little. That is fine: about 1 to 6 cubic feet.
    tol: s => isTower(s) ? .2 + .05 * (s.cH + (s.add === 'cone' ? s.cT : s.cD / 2)) + .011 * addMath(s).cap : .1,
    h: s => ({ garage: 'Multiply the length and width to get B. Then multiply by the height.', green: 'Find the triangle first: 1/2 x base x height. Then multiply by how long it is.', hex: 'Find one triangle: 1/2 x 8 x 7. Multiply by 6 to get B. Then multiply by how tall it is.',
      cone: 'The radius is half of the distance across. Find the cylinder. Find the cone. Then add.', dome: 'The radius is half of the distance across. Find the cylinder. Find the half sphere. Then add.' })[s.add],
    traps: [
      { kind: 'garage', f: (s, m) => m.base, msg: 'That is the area of the floor. Now multiply by the height.' },
      { kind: 'garage', f: s => s.gW + s.gL + s.gH, msg: 'You added the three sides. To find volume, multiply them.' },
      { kind: 'garage', f: (s, m) => m.add / 2, msg: 'You used one half. That is for triangles. This is a full box.' },
      { kind: 'garage', f: s => 2 * (s.gW * s.gL + s.gW * s.gH + s.gL * s.gH), msg: 'That is the area of all the outside faces. Volume is the space inside.' },
      { kind: 'green', f: (s, m) => m.base, msg: 'That is the area of the triangle. Now multiply by how long the greenhouse is.' },
      { kind: 'green', f: (s, m) => 2 * m.add, msg: 'You forgot the 1/2. The area of a triangle is 1/2 x base x height.' },
      { kind: 'green', f: (s, m) => m.add / 2, msg: 'You used one half twice. You only need it once, for the triangle.' },
      { kind: 'green', f: s => s.tB + s.tH + s.tL, msg: 'You added the measurements. To find volume, multiply.' },
      { kind: 'hex', f: (s, m) => m.base, msg: 'That is the area of the floor. Now multiply by how tall the room is.' },
      { kind: 'hex', f: (s, m) => m.add / 6, msg: 'That uses only one triangle. The floor has six of them.' },
      { kind: 'hex', f: (s, m) => 2 * m.add, msg: 'You forgot the 1/2. The area of a triangle is 1/2 x base x height.' },
      { kind: 'hex', f: s => 6 * HEX.side * s.hH, msg: 'You used the distance around the floor. B is the area of the floor.' },
      { kind: 'cone', f: (s, m) => m.cyl, msg: 'That is the cylinder. Now add the cone.' },
      { kind: 'cone', f: (s, m) => m.cap, msg: 'That is the cone. Now add the cylinder.' },
      { kind: 'cone', f: (s, m) => 4 * m.add, msg: 'You used the full distance across. The radius is half of that.' },
      { kind: 'cone', f: (s, m) => m.cyl + 3 * m.cap, msg: 'You forgot the 1/3. A cone is one third of a cylinder with the same height.' },
      { kind: 'cone', f: (s, m) => m.cyl - m.cap, msg: 'You subtracted the cone. It sits on top, so add it.' },
      { kind: 'cone', f: (s, m) => (m.cyl + 3 * m.cap) / 3, msg: 'You used 1/3 for everything. Only the cone needs it.' },
      { kind: 'dome', f: (s, m) => m.cyl, msg: 'That is the cylinder. Now add the half sphere.' },
      { kind: 'dome', f: (s, m) => m.cap, msg: 'That is the half sphere. Now add the cylinder.' },
      { kind: 'dome', f: (s, m) => 4 * m.cyl + 8 * m.cap, msg: 'You used the full distance across. The radius is half of that.' },
      { kind: 'dome', f: (s, m) => m.cyl + 2 * m.cap, msg: 'That adds a whole sphere. The dome is only half of one.' },
      { kind: 'dome', f: (s, m) => m.cyl + 1.5 * m.cap, msg: 'You forgot the 2/3 for the half sphere.' },
      { kind: 'dome', f: (s, m) => m.cyl - m.cap, msg: 'You subtracted the half sphere. It sits on top, so add it.' },
    ] },
  { id: 'boards', st: 4 }, // no typing here. boardFacts looks at the three boards
  { id: 'brace', st: 4, u: '', tol: 0, // x is always a whole number
    t: 'What is x?',
    f: () => 'Two braces cross. Use the marked angles to write an equation. Then solve it.',
    h: s => ({ vert: 'These angles are across from each other, so they are equal. Set them equal and solve for x.', supp: 'These angles make a straight line, so they add up to 180°. Write the equation and solve for x.', comp: 'These angles make a square corner, so they add up to 90°. Write the equation and solve for x.' })[braceOf(s).k],
    traps: [
      { f: onBrace('R', (z, x) => z.b ? z.a * x + z.b : NaN), msg: 'That is the whole angle. The question asks for x.' },
      { f: onBrace('R', (z, x) => z.a > 1 ? z.a * x : NaN), msg: 'You are close. One step is left: divide to get x by itself.' },
      { f: onBrace('R', (z, x) => z.b ? ((z.k === 'vert' ? z.g : z.all - z.g) + z.b) / z.a : NaN), msg: 'Check your steps. To undo adding a number, subtract it from both sides.' },
      { f: onBrace('R', z => z.k === 'comp' ? (180 - z.g - z.b) / z.a : NaN), msg: 'You used 180°. These angles make a square corner, so they add up to 90°.' },
      { f: onBrace('R', z => z.k === 'vert' ? (180 - z.g - z.b) / z.a : NaN), msg: 'You made them add up to 180°. These angles are across from each other, so they are equal.' },
      { f: onBrace('R', z => z.k !== 'vert' ? (z.g - z.b) / z.a : NaN), msg: 'You set the angles equal. These angles are side by side, so they add up.' },
      { f: onBrace('A', (z, x) => z.a * x + z.b), msg: 'That is the whole angle. The question asks for x.' },
      { f: onBrace('A', (z, x) => Math.abs(z.a - z.c) * x), msg: 'You are close. One step is left: divide to get x by itself.' },
      { f: onBrace('A', z => (180 - z.b - z.d) / (z.a + z.c)), msg: 'You made them add up to 180°. These angles are across from each other, so they are equal.' },
      { f: onBrace('A', z => (z.d - z.b) / (z.a + z.c)), msg: 'You added the x terms. Subtract the smaller one from both sides.' },
      { f: onBrace('A', z => Math.abs((z.d + z.b) / (z.a - z.c))), msg: 'Check the plain numbers. Do the opposite step to both sides.' },
    ] },
  { id: 'raft', st: 4, adv: true, u: 'feet',
    t: 'How long is each rafter?',
    f: () => 'A rafter is a slanted roof board. Use a² + b² = c². Round to the nearest tenth.',
    h: () => 'The rafter is the longest side of a right triangle. One leg is half of the width. The other leg is the rise.',
    traps: [
      { f: s => Math.hypot(roofWidth(s), s.rise), msg: 'You used the full width. A rafter covers only half of the house.' },
      { f: s => roofWidth(s) / 2 + s.rise, msg: 'You added the two legs. A straight slope is shorter than that. Square them first.' },
      { f: s => (roofWidth(s) / 2) ** 2 + s.rise ** 2, msg: 'That is c². Now take the square root.' },
      { f: s => Math.sqrt(Math.abs((roofWidth(s) / 2) ** 2 - s.rise ** 2)), msg: 'You subtracted. The rafter is the longest side, so add the squares.' },
      { f: s => ((roofWidth(s) / 2) ** 2 + s.rise ** 2) / 2, msg: 'You divided by 2. Take the square root instead.' },
    ] },
  { id: 'edge', st: 5, u: 'feet', tol: s => .1 + .0006 * PI * across(s), // a little extra, in case they press the pi button
    t: s => circleOf(s).edge,
    f: () => 'The distance around a circle is C = 3.14 x d. d is the distance across. Round to the nearest tenth.',
    h: () => 'You need the distance around the circle. Multiply 3.14 by the full distance across.',
    traps: [
      { f: (s, m) => m.disc, msg: 'That is the area inside. This question asks for the distance around.' },
      { f: (s, m) => m.edge / 2, msg: 'You used the radius. Here you need the full distance across.' },
      { f: (s, m) => 2 * m.edge, msg: 'That is two times too big. Use 3.14 x d, or 2 x 3.14 x r, but not both.' },
      { f: s => PI + across(s), msg: 'You added 3.14. Multiply by it.' },
      { f: s => across(s), msg: 'That is the distance across. Now multiply by 3.14.' },
    ] },
  { id: 'disc', st: 5, u: 'square feet', tol: s => .1 + .0006 * PI * across(s) ** 2 / 4,
    t: s => circleOf(s).disc,
    f: () => 'The area of a circle is A = 3.14 x r². r is the radius. Round to the nearest tenth.',
    h: () => 'The radius is half of the distance across. Multiply the radius by itself to get r². Then multiply by 3.14.',
    traps: [
      { f: (s, m) => m.edge, msg: 'That is the distance around. Area is 3.14 x r². r² means r x r, not 2 x r.' },
      { f: (s, m) => 4 * m.disc, msg: 'You used the full distance across. The radius is half of that.' },
      { f: s => PI * across(s) / 2, msg: 'You used the radius one time. r² means r x r.' },
      { f: s => across(s) ** 2 / 4, msg: 'You are close. Now multiply by 3.14.' },
      { f: s => (PI * across(s) / 2) ** 2, msg: 'You used 3.14 two times. Only the radius gets multiplied by itself.' },
      { f: (s, m) => 2 * m.disc, msg: 'You used the full distance once and the radius once. Use the radius both times.' },
    ] },
  { id: 'side', st: 6, u: 'square feet', tol: .15,
    t: 'How much siding do you need?',
    f: s => sideFacts(s).tri.length ? 'Walls plus triangles, minus the openings.' : 'Walls minus the openings.',
    h: s => sideFacts(s).tri.length ? 'Add all the sides to get the perimeter. Multiply by 10. Add both triangles. Then subtract the door and every window.' : 'Add all the sides to get the perimeter. Multiply by 10. Then subtract the door and every window.',
    traps: [
      { f: (s, m) => m.side + m.open, msg: 'That covers the door and windows too. Subtract the openings.' },
      { f: (s, m) => m.side + 2 * m.open, msg: 'You added the openings. They do not get siding, so subtract them.' },
      { f: (s, m) => { const f = sideFacts(s); return f.n > 1 ? m.side + (f.n - 1) * f.win : NaN; }, msg: 'You subtracted only one window. Subtract all of them.' },
      { f: (s, m) => m.side + sideFacts(s).n * sideFacts(s).win, msg: 'You forgot the windows. Subtract those too.' },
      { f: (s, m) => m.side + sideFacts(s).door, msg: 'You forgot the door. Subtract it too.' },
      { f: (s, m) => sideFacts(s).round ? m.side + sideFacts(s).round : NaN, msg: 'You forgot the round window. Subtract it too.' },
      { f: (s, m) => m.around, msg: 'That is the perimeter. Now multiply by the wall height, 10 ft.' },
      { f: (s, m) => m.floor * WALL_H - m.open, msg: 'You used the area of the floor. Use the perimeter, the distance around.' },
      { f: (s, m) => m.floor * WALL_H, msg: 'That is the space inside the house. Siding covers the walls, so start with the perimeter.' },
      { f: (s, m) => sideFacts(s).ends ? m.side - sideFacts(s).ends : NaN, msg: 'You are close. Now add the two end triangles.' },
      { f: (s, m) => sideFacts(s).ends ? m.side + sideFacts(s).ends : NaN, msg: 'Check the triangles. The area of each one is 1/2 x base x height.' },
      { f: (s, m) => sideFacts(s).ends ? m.side - sideFacts(s).tri[1][0] * s.rise / 2 : NaN, msg: 'You added only one triangle. There is one at each end.' },
      { f: (s, m) => sideFacts(s).ends ? m.side - 2 * sideFacts(s).ends : NaN, msg: 'You subtracted the triangles. They get siding too, so add them.' },
    ] },
  { id: 'slice', st: 7 }, // no typing here. checkCut looks at the shape they pick
];
const DEPS = { floor: s => ['shape', ...USES[s.shape]], deck: () => ['card', 'deck'], add: s => ['add', ...ADD_USES[s.add]], boards: () => ['boards'], brace: () => ['track', 'lot'], raft: s => ['shape', { rect: 'rW', trap: 'tz' }[s.shape] || 'mW', 'rise'], edge: s => ['circ', circleOf(s).k], disc: s => ['circ', circleOf(s).k],
  side: s => ['shape', ...USES[s.shape], 'wz', ...(s.circ === 'win' ? ['circ', 'dWin'] : []), ...(s.track === 'A' ? ['roof', ...(s.roof === 'gable' ? ['rise'] : [])] : [])] }; // if one of these changes, the question is asked again

const questions = (s, st) => Q.filter(q => (!st || q.st === st) && (!q.adv || s.track === 'A'));
function parse(t) { const m = String(t).trim().replace(/,/g, '').match(/^(-?(?:\d+\.?\d*|\.\d+))\s*(?:sq|ft|feet|square|cu|°|deg|$)/i); return m ? parseFloat(m[1]) : null; }
function check(s, q, a) {
  const m = math(s), T = TRAPS[s.tz], tol = typeof q.tol === 'function' ? q.tol(s) : q.tol;
  if (near(a, m[q.id], tol)) return { ok: true };
  // If two different mistakes give this same number, we cannot tell which one it was, so give the general hint.
  const hit = q.traps.filter(t => (!t.on || t.on === s.shape || (t.on === 'two' && two(s))) && (!t.kind || t.kind === s.add) && near(a, t.f(s, m, T), tol));
  return { msg: hit.length === 1 ? hit[0].msg : q.h(s) };
}
const keyOf = (s, id) => id === 'slice' ? sliceKeys(s).join() : DEPS[id](s).map(k => s[k]).join();
// '' = not answered, 'ok' = right, 'later' = marked to fix later
const status = (s, id) => { const p = s.pass[id]; return p && p.key === keyOf(s, id) ? (p.ok ? 'ok' : 'later') : ''; };
const stageDone = (s, st) => questions(s, st).every(q => status(s, q.id));

/* ---------- practice: stages 1 to 7 ask several questions. In stages 1 to 6 the pair then chooses one design ---------- */
const WALL_Q = { id: 'wall', u: 'square feet', tol: .1,
  f: s => sideFacts(s).tri.length ? 'Walls: perimeter x 10. Then add both end triangles.' : 'Find the perimeter. Then multiply by the wall height, 10 ft.',
  h: s => sideFacts(s).tri.length ? 'Add all the sides to get the perimeter. Multiply by 10. Then add 1/2 x base x height for each end triangle.' : 'Add all the sides to get the perimeter. Then multiply by 10.',
  traps: [
    { f: (s, m) => m.around, msg: 'That is the perimeter. Now multiply by the wall height, 10 ft.' },
    { f: (s, m) => m.floor, msg: 'That is the area of the floor. For walls, start with the distance around.' },
    { f: (s, m) => m.floor * WALL_H, msg: 'You used the area of the floor. Use the perimeter, the distance around.' },
    { f: (s, m) => sideFacts(s).ends ? m.walls : NaN, msg: 'You are close. Now add the two end triangles.' },
    { f: (s, m) => sideFacts(s).ends ? m.walls + 2 * sideFacts(s).ends : NaN, msg: 'Check the triangles. The area of each one is 1/2 x base x height.' },
    { f: (s, m) => sideFacts(s).ends ? m.walls + sideFacts(s).tri[0][0] * s.rise / 2 : NaN, msg: 'You added only one triangle. There is one at each end.' },
  ] };
const OPEN_Q = { id: 'open', u: 'square feet', tol: .1,
  f: () => 'Find the area of each opening. Then add them all.',
  h: s => `Multiply one window by ${sideFacts(s).n}, because there are ${sideFacts(s).n}. Then add the door${sideFacts(s).round ? ' and the round window' : ''}.`,
  traps: [
    { f: (s, m) => m.open - sideFacts(s).door, msg: 'You forgot the door. Add it too.' },
    { f: s => sideFacts(s).door, msg: 'That is only the door. Now add the windows.' },
    { f: s => sideFacts(s).win, msg: 'That is one window. Count them all, then add the door.' },
    { f: s => { const f = sideFacts(s); return f.n > 1 ? f.door + f.win + f.round : NaN; }, msg: 'You counted only one window. Count them all.' },
    { f: (s, m) => sideFacts(s).round ? m.open - sideFacts(s).round : NaN, msg: 'You forgot the round window. Add it too.' },
  ] };
const TOTAL_Q = { ...Q.find(q => q.id === 'side'), f: () => 'Siding = walls minus openings.', h: () => 'Start with all of the walls. Then subtract all of the openings.' };

// Stage 7: measuring the slices
const cutIs = (s, ...k) => { const c = cutOf(s); return k.includes(c.tall ? 'shed' : c.is) ? c : null; };
const AREA_Q = { id: 'sarea', u: 'square feet', tol: .1,
  t: () => 'What is the area of this cross section?',
  f: s => ({ circ: 'Area of a circle = 3.14 x r².', rect: 'Area of a rectangle = length x width.', tri: 'Area of a triangle = 1/2 x base x height.', pent: 'Split it into a rectangle and a triangle. Find both areas. Then add.', shed: 'Split it into a rectangle and a triangle. Find both areas. Then add.', trap: 'Split it into a rectangle and two triangles. Find the areas. Then add.' })[cutOf(s).tall ? 'shed' : cutOf(s).is],
  h: s => { const c = cutOf(s); return ({ circ: 'The radius is half of the distance across. Multiply the radius by itself. Then multiply by 3.14.', rect: 'Area is the space inside. Multiply the two sides.', tri: 'Area is the space inside. Multiply 1/2 x base x height.', pent: `The rectangle is ${c.w} x ${c.h}. The triangle is 1/2 x ${c.w} x ${s.rise}. Add them.`, shed: `The rectangle is ${c.w} x ${c.h}. The triangle on top is ${c.w} ft wide and ${c.tall} - ${c.h} ft tall.`, trap: `The rectangle in the middle is ${dec(c.top || 0)} x ${c.h}. The rest is two triangles.` })[c.tall ? 'shed' : c.is]; },
  traps: [
    { f: s => cutIs(s, 'rect') ? cutMath(s).around : NaN, msg: 'That is the perimeter, the distance around. For area, multiply the two sides.' },
    { f: s => (c => c ? c.w + c.h : NaN)(cutIs(s, 'rect')), msg: 'You added the sides. For area, multiply them.' },
    { f: s => (c => c ? c.w * c.h / 2 : NaN)(cutIs(s, 'rect')), msg: 'You used one half. That is for triangles. This is a full rectangle.' },
    { f: s => (c => c ? PI * c.w * c.w : NaN)(cutIs(s, 'circ')), msg: 'You used the distance across. The radius is half of that.' },
    { f: s => (c => c ? PI * c.w : NaN)(cutIs(s, 'circ')), msg: 'That is the distance around. For area, use 3.14 x r².' },
    { f: s => (c => c ? c.w * c.h : NaN)(cutIs(s, 'tri')), msg: 'You forgot the 1/2. The area of a triangle is 1/2 x base x height.' },
    { f: s => (c => c ? c.w * c.h : NaN)(cutIs(s, 'pent', 'shed')), msg: 'That is the rectangle. Now add the triangle on top.' },
    { f: s => (c => c ? 2 * cutMath(s).area - c.w * c.h : NaN)(cutIs(s, 'pent', 'shed')), msg: 'You are close. The triangle on top needs the 1/2.' },
    { f: s => (c => c ? cutMath(s).area - c.w * c.h : NaN)(cutIs(s, 'pent', 'shed')), msg: 'That is only the triangle on top. Now add the rectangle.' },
    { f: s => (c => c ? c.w * c.h : NaN)(cutIs(s, 'trap')), msg: 'That is a full rectangle. This shape slants in at the ends, so it is smaller.' },
    { f: s => (c => c ? c.top * c.h : NaN)(cutIs(s, 'trap')), msg: 'That is the rectangle in the middle. Now add the two end triangles.' },
  ] };
const AROUND_Q = { id: 'speri', u: 'feet', tol: .1,
  t: () => 'What is the perimeter of this cross section?',
  f: () => 'Perimeter is the distance around. Add every side.',
  h: s => cutIs(s, 'hex') ? 'A hexagon has 6 sides. Here, they are all the same length. Add all 6.' : 'A rectangle has 4 sides. Opposite sides are equal. Add all 4.',
  traps: [
    { f: s => cutMath(s).area, msg: 'That is the area, the space inside. For perimeter, add the sides.' },
    { f: s => (c => c ? c.w + c.h : NaN)(cutIs(s, 'rect')), msg: 'You added only two sides. A rectangle has 4 sides.' },
    { f: s => cutIs(s, 'hex') ? HEX.side : NaN, msg: 'That is only one side. A hexagon has 6 sides.' },
    { f: s => cutIs(s, 'hex') ? 4 * HEX.side : NaN, msg: 'You added 4 sides. A hexagon has 6 sides.' },
  ] };

// The lot number picks the numbers, so pairs sitting together get different ones.
const spin = (k, i) => OPT[k][Math.floor(i) % OPT[k].length];
const deckCards = s => [s.lot % 3, (s.lot + 1) % 3, (s.lot + 2) % 3, 3];
function addsFor(s) {
  const n = s.lot, L = firstAdds(s), size = x => addMath(x).add, more = make => { let k = 0, x; do x = make(k++); while (k < 9 && L.some(y => size(x) === size(y))); L.push(x); }, up = k => Math.floor(k / 3); // more: another one, with a new answer
  if (s.track === 'R') { more(k => ({ add: 'garage', gW: spin('gW', n + 1 + up(k)), gL: spin('gL', n / 3 + 1), gH: spin('gH', n / 9 + n + 1 + k) })); more(k => ({ add: 'green', tB: spin('tB', n + 2 + up(k)), tH: spin('tH', n / 3 + 2), tL: spin('tL', n / 9 + n + 1 + k) })); }
  else more(k => ({ add: 'dome', cD: spin('cD', n + 2 + up(k)), cH: spin('cH', n / 3 + n + 1 + k) }));
  return L;
}
function firstAdds(s) {
  const n = s.lot;
  return s.track === 'R' ? [{ add: 'garage', gW: spin('gW', n), gL: spin('gL', n / 3), gH: spin('gH', n / 9 + n) }, { add: 'green', tB: spin('tB', n + 1), tH: spin('tH', n / 3 + 1), tL: spin('tL', n / 9 + n) }, { add: 'hex', hH: spin('hH', n) }]
    : [{ add: 'cone', cD: spin('cD', n), cH: spin('cH', n / 3), cT: spin('cT', n / 9) }, { add: 'dome', cD: spin('cD', n + 1), cH: spin('cH', n / 3 + n) }, { add: 'cone', cD: spin('cD', n + 2), cH: spin('cH', n / 3 + 1), cT: spin('cT', n / 9 + 1) }];
}
// Three different kinds of angles for Regular. Three different answers for Advanced.
const bracesFor = s => { const L = firstBraces(s), x = i => braceX(braceOf({ track: s.track, bz: i })), used = L.map(x); for (let k = 0; k < 6; k++) { const i = (s.lot + k) % 6; if (!used.includes(x(i))) return [...L, i]; } };
const firstBraces = s => s.track === 'R' ? [[0, 5][s.lot & 1], [1, 3][s.lot >> 1 & 1], [2, 4][s.lot >> 2 & 1]] : [[0, 1, 3], [4, 2, 5], [1, 3, 4], [2, 5, 0], [3, 0, 5], [5, 4, 1]][s.lot % 6];
const risesFor = s => [0, 1, 2].map(i => spin('rise', s.lot + i));
// The house next door: one of the other floor plans, on the same lot. Its sizes are new, so the numbers from their own house do not work.
function nextDoor(s, p) { const h = Object.assign({}, s, p); return { ...p, deck: slideDeck(s.deck, backWall(h)) || [...DECK0], roof: roofsFor(h).some(r => r.id === s.roof) ? s.roof : 'gable', circ: s.circ === 'win' ? 'pit' : s.circ }; }
const doorsFor = s => { const L = plansFor(s).filter((_, i) => !isPlan(s, i)), big = p => math(Object.assign({}, s, p)).side, own = big({ wz: s.lot % 3 }), out = []; for (let k = 0; k < 12 && out.length < 2; k++) { const x = { ...nextDoor(s, L[(s.lot + k) % L.length]), wz: (s.lot + 1 + out.length + Math.floor(k / L.length)) % 3 }; if (!out.some(y => y.shape === x.shape && k < L.length) && ![own, ...out.map(big)].includes(big(x))) out.push(x); } return out; };
const wideDoor = s => { const L = plansFor(s).filter(p => roofWidth(p) !== roofWidth(s)); return nextDoor(s, L[s.lot % L.length]); }; // one with a different width, for the last rafter
// Triangle checks: two boards, then four choices for the third one. Only one choice works.
const THIRDS = [[5, 8, [2, 3, 10, 13]], [4, 9, [3, 4, 5, 12]], [6, 7, [4, 13, 15, 20]], [7, 12, [3, 5, 14, 20]], [3, 10, [6, 9, 13, 16]], [6, 11, [5, 8, 17, 19]], [8, 9, [1, 16, 17, 20]], [5, 12, [6, 7, 13, 18]]];
const thirdsFor = s => [0, 3, 6].map(k => (s.lot + k) % 8), thirdOk = s => { const [a, b, L] = THIRDS[s.third]; return L.find(x => boardFacts([a, b, x]).ok); }, thirdBoards = (s, x = thirdOk(s)) => [THIRDS[s.third][0], THIRDS[s.third][1], x].sort((p, q) => p - q);
const checkThird = (s, x) => { const b = thirdBoards(s, x); return boardFacts(b).ok ? { ok: true } : { ok: false, msg: boardMsg(b, true) }; };
const THIRD_Q = { id: 'third', f: () => 'Add the two shortest boards. They must be longer than the longest board.' };
function circlesFor(s) { // all four round things, never two the same size. 8 ft and 16 ft never go together, because they share an answer.
  const seen = [], out = s.lot % 4, skip = s.bp && CIRCLES[out].id === planOf(s).circ ? (out + 1) % 4 : out; // a blueprint's own circle is always one of the three
  return [...CIRCLES.filter((_, i) => i !== skip), CIRCLES[skip]].map((c, i) => { let j = Math.floor(s.lot / 4) + s.lot + i, d = spin(c.k, j); while (seen.includes(d) || (d === 8 && seen.includes(16)) || (d === 16 && seen.includes(8))) d = spin(c.k, ++j); seen.push(d); return { circ: c.id, [c.k]: d }; });
}
// Every question in a stage. q: the part it belongs to. set: its numbers. def: how to check it.
function tasksFor(s, n) {
  const def = id => Q.find(q => q.id === id), one = (q, set = {}, d = def(q)) => ({ q, set, def: d });
  return n === 1 ? plansFor(s).map(x => one('floor', x)) : n === 2 ? deckCards(s).map(card => one('deck', { card })) : n === 3 ? addsFor(s).map(x => one('add', x))
    : n === 4 ? [...bracesFor(s).map(bz => one('brace', { bz })), ...thirdsFor(s).map(third => one('boards', { third }, THIRD_Q)), one('boards'), ...(s.track === 'A' ? [...risesFor(s).map(rise => one('raft', { rise })), one('raft', { ...wideDoor(s), rise: spin('rise', s.lot + 1) })] : [])]
      : n === 5 ? circlesFor(s).flatMap(x => [one('edge', x), one('disc', x)]) : n === 6 ? [...[WALL_Q, OPEN_Q, TOTAL_Q].map(d => one('side', { wz: s.lot % 3 }, d)), ...doorsFor(s).map(x => one('side', x))] : n === 7 ? [...slicesFor(s).map(c => one('slice', { cut: c.id })), ...cutsNextDoor(s).map(x => one('slice', x)), ...measuresFor(s).map(([x, q]) => one('slice', x, q))] : [];
}
const workOf = (s, n) => n === 1 ? s.solved : s.work[n], taskHouse = (s, n, i) => Object.assign({}, s, tasksFor(s, n)[i].set);
// The designs to choose from, and which ones are unlocked. If every one was skipped, all of them are open, so nobody gets stuck.
const optionsFor = (s, n) => n === 1 ? plansFor(s) : n === 2 ? deckCards(s).map((card, i) => ({ card, deck: s.drawn[i] || DECK0 })) : n === 3 ? addsFor(s) : n === 5 ? circlesFor(s) : [];
const solvedOption = (s, n, i) => n === 5 ? s.work[5][2 * i] === 'ok' && s.work[5][2 * i + 1] === 'ok' : workOf(s, n)[i] === 'ok';
const openOption = (s, n, i) => solvedOption(s, n, i) || !optionsFor(s, n).some((_, j) => solvedOption(s, n, j));
const openRises = s => { if (s.track === 'R') return OPT.rise; const r = risesFor(s), ok = r.filter((_, i) => s.work[4][PORCH + 1 + i] === 'ok'); return ok.length ? ok : r; };
const laterTask = (s, n, q) => tasksFor(s, n).findIndex((t, i) => workOf(s, n)[i] === 'later' && (!q || t.q === q));
function passes(s, n) { const T = tasksFor(s, n), w = workOf(s, n); for (const q of questions(s, n)) s.pass[q.id] = { ok: !T.some((t, i) => t.q === q.id && w[i] !== 'ok'), key: keyOf(s, q.id) }; }
function taskDone(s, n, i, how) { // how: 'ok' or 'later'
  const had = stageDone(s, n); s.v = CODE_V; workOf(s, n)[i] = how; const T = tasksFor(s, n), w = workOf(s, n), q = T[i].q;
  if (had && !T.some((t, j) => t.q === q && !w[j])) s.pass[q] = { ok: !T.some((t, j) => t.q === q && w[j] !== 'ok'), key: keyOf(s, q) };
}
// Build the chosen design. If it changes numbers a later stage used, those questions are asked again.
function buildStage(s, n, set) {
  const side = keyOf(s, 'side'), wide = roofWidth(s), raft = status(s, 'raft'), cuts = sliceKeys(s); Object.assign(s, set); if (s.bp) s.cut = planOf(s).cut; s.deck = [...s.deck]; s.v = CODE_V; if (n === 1) fitDeck(s); fitRoof(s); fitCut(s);
  if (roofWidth(s) !== wide) s.work[4] = s.work[4].map((x, i) => i > PORCH ? '' : x); else if (raft) s.pass.raft = { ok: raft === 'ok', key: keyOf(s, 'raft') };
  const now = sliceKeys(s); s.work[7] = s.work[7].map((x, i) => now[i] === cuts[i] ? x : '');
  if (n < 6 && keyOf(s, 'side') !== side) s.work[6] = blankWork(s.track)[6]; passes(s, n);
}
/* ---------- blueprints: one ready-made house for each style, in the same order as STYLES ---------- */
// The pair solves the same questions as everyone else. The game makes every design choice. Sizes still come from the lot number.
const BLUEPRINTS = [
  { shape: 'ell', add: { R: 'garage', A: 'cone' }, roof: { R: 'gable', A: 'gable' }, rise: 9, circ: 'pit', cut: 'house' },
  { shape: 'rect', add: { R: 'garage', A: 'dome' }, roof: { R: 'flat', A: 'hip' }, rise: 5, circ: 'pool', cut: 'flat' },
  { shape: 'tee', add: { R: 'green', A: 'cone' }, roof: { R: 'gable', A: 'gable' }, rise: 9, circ: 'win', cut: 'down' },
  { shape: 'trap', add: { R: 'hex', A: 'dome' }, roof: { R: 'hip', A: 'hip' }, rise: 5, circ: 'patio', cut: 'flat' },
  { shape: 'rect', add: { R: 'hex', A: 'cone' }, roof: { R: 'hip', A: 'hip' }, rise: 6, circ: 'pit', cut: 'down' },
];
// What the blueprint builds in each stage. For the deck, it is the first one they got right.
function blueprintSet(s, n) {
  const b = planOf(s), O = optionsFor(s, n), R = openRises(s);
  return n === 1 ? O.find(x => x.shape === b.shape) : n === 2 ? O.find((_, i) => solvedOption(s, 2, i)) || O[0] : n === 3 ? O.find(x => x.add === b.add[s.track]) : n === 4 ? { roof: b.roof[s.track], rise: R.includes(b.rise) ? b.rise : R[0], rc: 0 }
    : n === 5 ? O.find(x => x.circ === b.circ) : n === 7 ? { cut: b.cut } : { wz: s.lot % 3, sid: SIDINGS.findIndex(x => x.id === styleOf(s).mat), sc: 0, dc: 0 };
}
// The finished house, for the picture on the start screen. DEMO_DECKS has one deck that fits each rule card.
const DEMO_DECKS = { R: [[6, 16, 20, 10, 6, 10], [6, 16, 20, 10, 10, 10], [6, 16, 14, 10, 10, 10], [6, 16, 20, 12, 4, 6]], A: [[6, 16, 22, 8, 12, 8], [6, 16, 14, 10, 8, 10], [6, 16, 18, 12, 6, 10], [6, 16, 20, 10, 6, 10]] };
function blueprintHouse(track, lot, style, des = 0) {
  const s = newHouse(track, lot, style, 1, des), fill = w => w.map(() => 'ok'); s.solved = fill(s.solved);
  for (let n = 1; n < 7; n++) { s.stage = n; for (const k in s.work) s.work[k] = fill(s.work[k]); s.drawn = deckCards(s).map(c => [...DEMO_DECKS[track][c]]); buildStage(s, n, blueprintSet(s, n)); }
  s.stage = 8; s.pass.slice = { ok: true, key: keyOf(s, 'slice') }; unlockYard(s); return s;
}
// The steps for each answer, shown after a right one.
const dec = (v, d = 2) => String(+v.toFixed(d));
function braceWork(s) {
  const z = braceOf(s), x = braceX(z), l = term(z.a, z.b), last = `x = ${x}`, once = (t, i, a) => a.indexOf(t) === i;
  if (z.c) return [`${l} = ${term(z.c, z.d)}`, `${term(Math.abs(z.a - z.c), 0)} = ${Math.abs(z.d - z.b)}`, last].filter(once);
  return [z.k === 'vert' ? `${l} = ${z.g}` : `${l} + ${z.g} = ${z.all}`, `${term(z.a, 0)} = ${z.a * x}`, last].filter(once);
}
function taskWork(s, t) {
  if (t.def === AROUND_Q) { const c = cutOf(s); return [c.is === 'hex' ? `P = 6 x ${HEX.side} = ${6 * HEX.side}` : `P = ${c.w} + ${c.h} + ${c.w} + ${c.h} = ${dec(cutMath(s).around)}`]; }
  if (t.def === AREA_Q) {
    const { is, w, h, tall, top } = cutOf(s), A = dec(cutMath(s).area); if (is === 'circ') return [`r = ${w} / 2 = ${w / 2}`, `A = 3.14 x ${w / 2}² = ${A}`]; if (is === 'rect') return [`A = ${w} x ${h} = ${A}`]; if (is === 'tri') return [`A = 1/2 x ${w} x ${h} = ${A}`];
    const [a, b, up] = is === 'pent' ? [w, w, s.rise] : tall ? [w, w, tall - h] : [top, w - top, h];
    return [...(tall ? [`Triangle height = ${tall} - ${h} = ${up}`] : is === 'trap' ? [`Triangle bases = ${w} - ${dec(top)} = ${dec(b)}`] : []), `Rectangle = ${dec(a)} x ${h} = ${dec(a * h)}`, `${is === 'trap' && !tall ? 'Triangles' : 'Triangle'} = 1/2 x ${dec(b)} x ${up} = ${dec(b * up / 2)}`, `${dec(a * h)} + ${dec(b * up / 2)} = ${A}`];
  }
  if (t.q === 'slice') { const c = cutOf(s); return [...c.why, ...(c.is === 'rect' && c.w === c.h ? ['It is a square too. Every square is a rectangle.'] : [])]; }
  const m = math(s), r = s.cD / 2, d = across(s), f = sideFacts(s), c = r => `3.14 x ${r}²`;
  if (t.q === 'floor') return floorWork(s); if (t.q === 'brace') return braceWork(s);
  if (t.q === 'add') return {
    garage: () => [`B = ${s.gW} x ${s.gL} = ${m.base}`, `V = ${m.base} x ${s.gH} = ${m.add}`],
    green: () => [`B = 1/2 x ${s.tB} x ${s.tH} = ${m.base}`, `V = ${m.base} x ${s.tL} = ${m.add}`],
    hex: () => [`B = 6 x 1/2 x ${HEX.side} x ${HEX.tri} = ${m.base}`, `V = ${m.base} x ${s.hH} = ${m.add}`],
    cone: () => [`Cylinder = ${c(r)} x ${s.cH} = ${dec(m.cyl)}`, `Cone = 1/3 x ${c(r)} x ${s.cT} = ${dec(m.cap)}`, `${dec(m.cyl)} + ${dec(m.cap)} = ${dec(m.cyl + m.cap)}`],
    dome: () => [`Cylinder = ${c(r)} x ${s.cH} = ${dec(m.cyl)}`, `Half sphere = 2/3 x 3.14 x ${r}³ = ${dec(m.cap)}`, `${dec(m.cyl)} + ${dec(m.cap)} = ${dec(m.cyl + m.cap)}`] }[s.add]();
  if (t.q === 'raft') { const a = roofWidth(s) / 2, q = a * a + s.rise * s.rise; return [`${2 * a} ÷ 2 = ${a}`, `${a} x ${a} + ${s.rise} x ${s.rise} = ${q}`, `Square root of ${q} = ${dec(m.raft, 1)}`]; }
  if (t.q === 'edge') return [`C = 3.14 x ${d} = ${dec(m.edge)}`];
  if (t.q === 'disc') return [`r = ${d} ÷ 2 = ${d / 2}`, `A = ${c(d / 2)} = ${dec(m.disc, 3)}`];
  if (t.def === WALL_Q) return [`${edges(s).map(e => e.len).join(' + ')} = ${m.around}`, `${m.around} x ${WALL_H} = ${m.walls}`, ...(f.tri.length ? [...f.tri.map(([b, h]) => `Triangle = 1/2 x ${b} x ${h} = ${dec(b * h / 2)}`), `${m.walls} + ${f.tri.map(([b, h]) => dec(b * h / 2)).join(' + ')} = ${dec(m.wall)}`] : [])];
  if (t.def === OPEN_Q) return [`Windows = ${f.n} x ${WINDOWS[s.wz].w} x ${WINDOWS[s.wz].h} = ${f.n * f.win}`, `${f.n * f.win} + ${f.door}${f.round ? ' + ' + dec(f.round, 1) : ''} = ${dec(f.n * f.win + f.door + +dec(f.round, 1), 1)}`];
  if (t.q === 'side' && t.def !== TOTAL_Q) { const tri = f.tri.map(([b, h]) => dec(b * h / 2)); return [`${edges(s).map(e => e.len).join(' + ')} = ${m.around}`, `Walls = ${m.around} x ${WALL_H} = ${m.walls}`, ...(tri.length ? [...new Set(f.tri.map(([b, h]) => `Triangle = 1/2 x ${b} x ${h} = ${dec(b * h / 2)}`)), `${m.walls} + ${tri.join(' + ')} = ${dec(m.wall)}`] : []), `Openings = ${f.n} x ${WINDOWS[s.wz].w} x ${WINDOWS[s.wz].h} + ${f.door} = ${m.open}`, `${dec(m.wall)} - ${m.open} = ${dec(m.side)}`]; }
  if (t.def === TOTAL_Q) return [`${dec(m.wall)} - ${dec(m.open, 1)} = ${dec(m.wall - +dec(m.open, 1), 1)}`];
  return [];
}

/* ---------- the yard: each right answer unlocks one item, and items are never lost ---------- */
const YARD = [{ id: 'trees', n: 'Fruit trees' }, { id: 'flowers', n: 'Flowers' }, { id: 'fence', n: 'Fence' }, { id: 'dog', n: 'Dog' }, { id: 'swing', n: 'Swing set' }, { id: 'tree', n: 'Tree house' }, { id: 'mural', n: 'Mural' }, { id: 'solar', n: 'Solar panels' }, { id: 'string', n: 'String lights' }, { id: 'path', n: 'Path lights' }];
const inYard = (s, i) => !!(s.yard >> i & 1), yardUsed = s => YARD.filter((_, i) => inYard(s, i)).length;
const flagged = s => questions(s).filter(q => status(s, q.id) === 'later'), rightCount = s => questions(s).filter(q => status(s, q.id) === 'ok').length;
// Every answer right unlocks every item, on both tracks.
// On a blueprint, items go in by themselves.
function unlockYard(s) { const n = rightCount(s); s.won = Math.max(s.won, n === questions(s).length ? YARD.length : n); if (s.bp) for (let i = 0; i < YARD.length && yardUsed(s) < s.won; i++) s.yard |= 1 << i; }

/* ---------- the neighborhood ---------- */
const STREET = { cols: 5, w: 114, d: 116 }, streetSpot = i => [(i % STREET.cols - (STREET.cols - 1) / 2) * STREET.w, Math.floor(i / STREET.cols) * STREET.d];
// Finds every save code in pasted text and leaves out everything else, such as names.
const findCodes = t => (String(t).toUpperCase().match(/\bHB(?:\s?-\s?[0-9A-Z]{1,4}(?![0-9A-Z]))+/g) || []).map(c => c.replace(/\s/g, ''));
function readStreet(text) { // the last code for a lot is the one that counts
  const by = new Map(), bad = [], twice = new Set();
  for (const c of findCodes(text)) { const h = decode(c); if (!h) { bad.push(c); continue; } if (by.has(h.lot) && encode(by.get(h.lot)) !== encode(h)) twice.add(h.lot); by.set(h.lot, h); }
  return { list: [...by.values()].sort((a, b) => a.lot - b.lot), bad, twice: [...twice] };
}
function sampleCodes(count = 12) { // made-up houses, for trying the street
  let q = 11; const r = n => (q = q * 48271 % 2147483647) % n, pick = l => l[r(l.length)], out = [];
  for (let i = 1; i <= count; i++) {
    const s = newHouse(i % 3 ? 'R' : 'A', i, i % 5); s.stage = 8; s.shape = SHAPES[i % 4].id; s.add = pick(ADDS[s.track]).id; s.circ = pick(CIRCLES).id;
    for (const k in OPT) s[k] = pick(OPT[k]); s.roof = pick(roofsFor(s)).id; s.boards = [...pick(GOOD_BOARDS)]; s.rc = r(6); s.sid = r(4); s.wz = r(3); s.won = 10; s.yard = r(1024); fitDeck(s); fitRoof(s); fitCut(s);
    for (const x of questions(s)) s.pass[x.id] = { ok: true, key: keyOf(s, x.id) }; out.push(encode(s));
  }
  return out.join('\n');
}

/* ---------- save codes: HB- then groups of 4 letters and numbers, with a check at the end ---------- */
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', CODE_V = 7; // versions 1 and 2 had fewer questions. Version 3 had no blueprints. Version 4 had one slice. Version 5 had three floor plans. Version 6 had no extra designs. Those codes still open. Version 7 is the last number that fits in 3 bits.
// Students never see a code. It is only how the game stores a house. From version 6 on, each list of answers also stores how long it is, so a stage can get more questions later and old houses still open.
// io(value, bits) writes when saving and reads when opening, so both use this one list.
function pack(s, io) {
  s.v = io(s.v, 3); if (s.v < 1 || s.v > CODE_V) return false;
  const from = (list, v, bits) => { const i = io(list.indexOf(v), bits); if (i >= list.length) throw 0; return list[i]; };
  s.track = from(['R', 'A'], s.track, 1); s.lot = io(s.lot, 7); s.style = from([0, 1, 2, 3, 4], s.style, 3); s.stage = io(s.stage, 4); s.bp = s.v > 3 ? io(s.bp ? 1 : 0, 1) : 0; s.des = s.v > 6 ? io(s.des || 0, 2) : 0;
  s.shape = from(SHAPES.map(x => x.id), s.shape, 2);
  for (const k of USES[s.shape]) s[k] = from(OPT[k], s[k], k === 'tz' ? 3 : 2);
  // was: how many there were before version 6. at: where each of those older questions sits now, if new ones went in between.
  const answers = (list, was, at = []) => { const n = s.v > 5 ? io(list.length, 4) : was, out = list.map(() => ''); if (n > list.length) throw 0; for (let i = 0; i < n; i++) { const k = n < list.length ? at[i] ?? i : i; out[k] = from(['', 'ok', 'later'], list[k] || '', 2); } return out; };
  if (s.v > 1) s.solved = answers(s.solved, 3);
  // Stages not reached yet start fresh for this track and lot.
  const fresh = newHouse(s.track, s.lot, s.style, s.bp, s.des); if (s.stage < 2) s.card = fresh.card; if (s.stage < 3) s.add = fresh.add; if (s.stage < 6) s.sid = fresh.sid;
  if (s.stage >= 2) {
    s.card = from([0, 1, 2, 3], s.card, 2); s.deck = s.deck.map((v, i) => io(v / 2, i === 3 || i === 5 ? 3 : 5) * 2);
    if (!deckFits(s.deck, backWall(s))) return false;
  }
  if (s.stage >= 3) { s.add = from(ADDS[s.track].map(x => x.id), s.add, 2); for (const k of ADD_USES[s.add]) s[k] = from(OPT[k], s[k], 2); }
  if (s.stage >= 4) {
    s.roof = from(roofsFor(s).map(x => x.id), s.roof, 2); s.rise = from(OPT.rise, s.rise, 2); s.rc = from(ROOF_COLORS.map((_, i) => i), s.rc, 3);
    s.boards = [...from(GOOD_BOARDS, GOOD_BOARDS.find(b => b.join() === s.boards.join()), 3)];
  }
  if (s.stage >= 5) { s.circ = from(CIRCLES.map(c => c.id), s.circ, 2); const k = circleOf(s).k; s[k] = from(OPT[k], s[k], 2); }
  if (s.stage >= 6) for (const [key, list, bits] of [['sid', SIDINGS, 2], ['sc', SIDE_COLORS, 3], ['dc', DOOR_COLORS, 3], ['wz', WINDOWS, 2]]) s[key] = from(list.map((_, i) => i), s[key], bits);
  const blank = blankWork(s.track);
  if (s.v < 3) s.work = blank;
  else {
    for (const n of [2, 3, 4, 5, 6, 7]) s.work[n] = n > s.stage || (n === 7 && s.v < 5) ? blank[n] : answers(blank[n].map((_, i) => s.work[n][i] || ''), { 2: 2, 3: 3, 4: s.track === 'A' ? 6 : 4, 5: 6, 6: 3, 7: 3 }[n], n === 4 ? [0, 1, 2, 7, 8, 9] : []);
    s.drawn = s.drawn.map((k, i) => { // one bit says "the same as the deck that was built"
      if (!s.work[2][i]) return null; if (io(k && k.join() === s.deck.join() ? 1 : 0, 1)) return [...s.deck];
      const z = (k || DECK0).map((v, j) => io(v / 2, j === 3 || j === 5 ? 3 : 5) * 2); if (!deckFits(z, backWall(s))) throw 0; return z;
    });
  }
  if (s.bp && s.stage < 7) s.cut = planOf(s).cut; fitCut(s); if (s.stage >= 7) s.cut = from(cutsFor(s).map(c => c.id), s.cut, 2);
  if (s.stage >= 8) { s.won = io(s.won, 4); s.yard = io(s.yard, 10); if (s.won > YARD.length || yardUsed(s) > s.won) return false; }
  for (const q of questions(s)) if (q.st <= s.stage) { const v = from(['', 'ok', 'later'], status(s, q.id), 2); if (v) s.pass[q.id] = { ok: v === 'ok', key: keyOf(s, q.id) }; }
  return s.lot > 0 && s.stage > 0 && s.stage <= STAGES.length;
}
const sum = b => { let h = 7; for (const c of b) h = (h * 33 + ABC.indexOf(c) + 1) % 1021; return ABC[h >> 5] + ABC[h & 31]; };
function encode(s0) {
  let bits = ''; pack(JSON.parse(JSON.stringify(s0)), (v, n) => { bits += v.toString(2).padStart(n, '0'); return v; });
  while (bits.length % 5) bits += '0';
  const b = bits.match(/.{5}/g).map(x => ABC[parseInt(x, 2)]).join('');
  return 'HB-' + (b + sum(b)).match(/.{1,4}/g).join('-');
}
function decode(text) {
  const c = String(text).toUpperCase().trim().replace(/^HB/, '').replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'), b = c.slice(0, -2);
  if (b.length < 4 || [...c].some(x => !ABC.includes(x)) || sum(b) !== c.slice(-2)) return null;
  const bits = [...b].map(x => ABC.indexOf(x).toString(2).padStart(5, '0')).join(''), s = newHouse('R', 1, 0); let i = 0;
  try { if (!pack(s, (v, n) => { if (i + n > bits.length) throw 0; const x = parseInt(bits.slice(i, i + n), 2); i += n; return x; })) return null; } catch { return null; }
  return bits.length - i < 5 ? s : null;
}
