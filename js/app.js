// The page: start screen, stage panels, answers and saving.
{
const $ = i => document.getElementById(i), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Every change saves by itself in this browser. Each pair gets a hidden spot (1-57) when they start, and later houses add a number (1-57-3), so classes that share a computer do not erase each other.
// The spot also picks the numbers in the questions, so pairs sitting together get different ones.
const KEY = 'house-builder', LOTS = KEY + '-lots', BLOCK = KEY + '-block', TIMES = KEY + '-times', HERE = KEY + '-here', TOWNS = KEY + '-towns'; // the house being built, every house, the first part of the spot being used, when each house last changed, which house is open, and the name of each community
let saved = true; const mem = {}; // saved: false when the browser blocks saving. Then the work lasts only until the page closes.
const read = k => { try { const v = localStorage.getItem(k); if (v != null || saved) return v || ''; } catch { } return mem[k] || ''; }, load = () => decode(read(KEY));
const store = o => { Object.assign(mem, o); try { for (const k in o) localStorage.setItem(k, o[k]); saved = true; } catch { saved = false; } };
const table = k => { try { const o = JSON.parse(read(k)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }, lots = () => table(LOTS);
let block = +read(BLOCK) || 0, home = 0, nth = 1; // block and home: the pair's spot. nth: which of their houses is open
const hereKey = () => houseKey(block, home, nth);
function recall() { const c = load(); if (c && !block) { const L = lots(); block = 1; while (block < 9 && L[houseKey(block, c.lot)]) block++; } const a = houseAt(read(HERE)), ok = a && c && a.block === block && a.math === c.lot; home = ok ? a.lot : c ? c.lot : 0; nth = ok ? a.nth : 1; return c; } // the house this computer had open last
function keep() {
  if (!s) return; const c = encode(s), o = { [KEY]: c };
  if (block) { const k = hereKey(), L = lots(); o[BLOCK] = block; o[HERE] = k; if (L[k] !== c) { o[TIMES] = JSON.stringify({ ...table(TIMES), [k]: Date.now() }); o[LOTS] = JSON.stringify({ ...L, [k]: c }); } }
  store(o); savedNote(); if (big) try { opener.postMessage({ houses: houses() }, location.origin); } catch { } // keep the copy inside the website up to date
}
// A pair's own community: its name, and every house they have
const townAt = (b, n) => { const t = table(TOWNS)[houseKey(b, n)]; return Array.isArray(t) && TOWN_NAMES[t[0]] || ''; }, town = () => block ? townAt(block, home) : '';
const family = (b, n) => { const L = lots(), F = []; for (let i = 1; i <= TOWN_SIZE; i++) { const h = decode(L[houseKey(b, n, i)] || ''); if (h && h.lot === mathLot(n, i)) F.push({ nth: i, h }); } return F; }, mine = () => family(block, home);
const nextNo = (F = mine()) => { for (let i = 1; i <= TOWN_SIZE; i++) if (!F.some(x => x.nth === i)) return i; return 0; }, building = (F = mine()) => F.find(x => !finished(x.h)); // the next empty lot, and the house that is not done yet
function erase(list) { const L = lots(), t = table(TIMES); for (const i of list) { const k = houseKey(block, home, i); L[k] = ''; t[k] = Date.now(); forgetParty(k); } store({ [LOTS]: JSON.stringify(L), [TIMES]: JSON.stringify(t) }); } // '' stays, so an older copy in another tab does not bring the house back
// Everyone who has a house on this computer, the last one used first
function families() { const L = lots(), t = table(TIMES), here = houseAt(read(HERE)), o = {}; for (const k in L) { const a = houseAt(k); if (a && L[k]) { const id = houseKey(a.block, a.lot); o[id] = Math.max(o[id] || 0, +t[k] || 0); } } if (here) { const id = houseKey(here.block, here.lot); if (o[id] != null) o[id] = Infinity; } return Object.keys(o).sort((a, b) => o[b] - o[a]).map(id => { const a = houseAt(id); return { id, b: a.block, n: a.lot, F: family(a.block, a.lot), name: townAt(a.block, a.lot) }; }).filter(x => x.F.length); }
function freeSpot() { const L = lots(); for (let b = 1; b < 10; b++) { const free = [...Array(127)].map((_, i) => i + 1).filter(n => !Object.keys(L).some(k => L[k] && (k === houseKey(b, n) || k.startsWith(houseKey(b, n) + '-')))); if (free.length) return [b, free[Math.floor(Math.random() * free.length)]]; } return [9, 127]; }
const setTown = i => store({ [TOWNS]: JSON.stringify({ ...table(TOWNS), [houseKey(block, home)]: [i, Date.now()] }) });
/* ---------- full screen ----------
   A website that holds the game in a frame, like Google Sites, can block full screen. Then the button opens the game in its own tab.
   Chrome keeps saved work in a frame apart from saved work in a tab, so the houses travel along, and the newest one always wins. */
const houses = () => { const L = lots(), t = table(TIMES), k = s && block ? hereKey() : ''; if (k && !L[k]) { L[k] = encode(s); t[k] = Date.now(); } return { L, t, k, T: table(TOWNS) }; };
function takeIn(h) { // returns the houses that were newer
  if (!h || typeof h !== 'object') return []; const L = lots(), t = table(TIMES), T = table(TOWNS), won = [], time = v => Math.min(+v || 0, Date.now());
  for (const [k, c] of Object.entries(h.L || {})) { const at = time(h.t?.[k]), a = houseAt(k), d = a && c && typeof c === 'string' && decode(c); if (a && (c === '' || (d && d.lot === a.math)) && L[k] !== c && (L[k] == null || at > (+t[k] || 0))) { L[k] = c; t[k] = at; won.push(k); } }
  for (const [k, v] of Object.entries(h.T || {})) if (houseAt(k)?.nth === 1 && Array.isArray(v) && Number.isInteger(v[0]) && v[0] >= -1 && v[0] < TOWN_NAMES.length && (!T[k] || time(v[1]) > T[k][1])) T[k] = [v[0], time(v[1])];
  const a = houseAt(String(h.k)), o = { [LOTS]: JSON.stringify(L), [TIMES]: JSON.stringify(t), [TOWNS]: JSON.stringify(T) }; if (a && L[h.k]) { Object.assign(o, { [KEY]: L[h.k], [BLOCK]: a.block, [HERE]: h.k }); if (!s) block = a.block; }
  store(o); return won;
}
let big = false; // true in the tab that the button opened
function toStart(t) { leaveHouse(); leaveTown(); s = null; view = 1; mode = 'pick'; form = newForm(); recall(); panel(); draw(); if (V) CAMS.Corner(); say(t, 60000); }
function ownTab() {
  keep(); const w = window.open(location.href.split('#')[0] + '#' + encodeURIComponent(JSON.stringify(houses())), '_blank');
  if (w) toStart('Your game is open in a new tab.'); else say('This page cannot go full screen. Ask your teacher for the link to the game.', 12000);
}
function fullScreen() {
  if (document.fullscreenElement) return document.exitFullscreen(); if (!document.fullscreenEnabled) return ownTab();
  const no = () => { if (!document.fullscreenElement) say('Full screen did not open. Try the button again.'); }; document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(no); clearTimeout(fullScreen.t); fullScreen.t = setTimeout(no, 3000); // some browsers never answer
}
document.addEventListener('fullscreenchange', () => { clearTimeout(fullScreen.t); say(''); $('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
addEventListener('message', e => { if (e.origin !== location.origin || !e.data?.houses) return; const won = takeIn(e.data.houses); if (s ? won.includes(hereKey()) : !comm) toStart('Your game is open in a new tab.'); });
const savedNote = () => { const e = $('save'), t = saved ? '\u2713 Saved' : 'Not saving on this computer'; e.hidden = !s || comm; e.classList.toggle('no', !saved); if (e.textContent !== t) e.textContent = t; };

const INFO = [null, {
  built: 'Look at that! Your floor is down and your walls are up!',
}, {
  why: 'Decks can be almost any shape. Builders draw the shape first, so it fits the rules for the job.',
  built: 'Who is ready for a cookout? Your deck is built!',
}, {
  why: 'An addition is a new part built onto a house. Its volume tells the heating crew how much air is inside.',
  built: 'More room for everybody! Your addition is built!',
}, {
  why: 'Carpenters use triangles in a roof because a triangle does not bend out of shape.',
  built: 'Let it rain! Your roof is on!',
}, {
  why: 'The distance around a circle tells builders how much edging to buy. The area tells them how much it takes to fill it.',
  built: 'Smooth work! Your circle is built!',
}, {
  why: 'Builders subtract the doors and windows so they do not buy too much siding.',
  built: 'What a glow up! Your siding is on!',
}, {
  why: 'Builders draw a house as if it were cut open, so they can see inside. The flat shape you see is called a cross section.',
  built: 'Clean cuts! You can see right inside!',
}, {
  why: 'An inspector checks every part of a new house before anyone moves in. Then the yard gets finished.',
  built: 'Your house is finished!',
}];
let s = null, view = 1, mode = 'pick', V = null, labels = []; // mode: pick, math, fix (a flagged answer) or edit (a finished stage)
const newForm = () => ({ track: '', style: 0, bp: 0, spot: freeSpot(), fresh: false, wipe: '' }); // the start screen. fresh: starting a new house. wipe: 'pick' or the spot they may erase
let form = newForm(), opt = { sizes: 1, night: 0 };

/* ---------- 3D ---------- */
const CAMS = { Corner: () => V.fly(.6, 1.13, 104, 4), Front: () => V.fly(0, 1.36, 100, 6), Above: () => V.fly(0, .02, 112, 0), Back: () => V.fly(Math.PI - .55, 1.05, 104, 3), Side: () => V.fly(-.75, 1.14, 100, 5) };
const camList = () => Object.keys(CAMS).filter(c => !{ Back: 2, Side: 3 }[c] || (s && s.stage >= { Back: 2, Side: 3 }[c]));
const homeCam = () => [CAMS.Corner, CAMS.Back, CAMS.Side, roofCam, circCam, () => V.fly(.5, 1.2, 92, 7), () => V.fly(...cutPlan(house()).cam), () => V.fly(.6, 1.08, 124, 2)][view - 1](); // the best view of what this stage builds
function draw(animate) {
  if (!V) return; V.clear(); labels = []; if (!comm || walk) V.near(...beside()); if (walk) return drawWalk(); if (comm) return drawStreet();
  if (screen) { const h = screen === 'next' ? upHouse() : s; V.put([...siteParts(h), ...builtParts(h)]); if (screen === 'name' && nameNo >= 0) V.sign(TOWN_NAMES[nameNo], -20, 44, 46, 11.5); return tags(); } // naming the community, or picking the next house
  if (!s && form.bp) { const h = blueprintHouse(form.track || 'R', form.spot[1], form.style); V.put([...siteParts(h), ...builtParts(h)]); return tags(); } // the finished blueprint
  if (!s) { V.put([...siteParts({ style: form.style }), ...sampleParts(form.style)]); return tags(); }
  // i: the question on screen, or -1. real: show this stage's piece as built, not as a see-through plan.
  const solve = solving(), i = solve ? cheer ?? curPlan() : -1, real = cheer != null || i < 0, h = house(), P = parts(h), of = (...t) => P.filter(p => t.includes(p.tag));
  V.put(siteParts(h, true));
  if (view === 1 && i >= 0 && mode !== 'fix') { // solving: show this plan in string, then lay its floor when the answer is right
    if (cheer != null) { V.put(of('slab'), animate && 'rise'); V.put(of('floor'), animate && 'drop', .4); } else V.put(P.filter(p => p.st === 0));
    if (opt.sizes) sizeTags(h); return tags();
  }
  const fin = stageDone(s, 1) && !(view === 1 && solve && mode !== 'fix'), on = n => s.stage >= n && stageDone(s, n), busy = n => solve && view === n, pop = n => animate && view === n;
  const piece = (n, plan, list) => { if (busy(n) && !real) V.ghost(of(plan)); else if (busy(n) || on(n)) for (const [t, how, wait] of list) V.put(of(t), pop(n) && how, wait); };
  if (view === 7) drawSlice(h, P, animate);
  else if (!fin) V.put(P.filter(p => p.st === 0));
  else if (deckOpen()) V.put(of('slab', 'floor', 'plate')); // walls are hidden so the deck is easy to see
  else if (busy(6) ? i < 0 || mode === 'fix' : on(6)) { V.put(of('slab', 'floor')); V.put(of('sidewall'), pop(6) && 'rise'); V.put(of('sidetrim'), pop(6) && 'drop', .8); }
  else if (!pop(1)) { V.put(P.filter(p => p.st === 1)); if (view === 6) V.put(of('sample')); }
  else { V.put(of('slab'), 'rise'); V.put(of('floor'), 'drop', .5); V.put(of('plate'), 'drop', 1); V.put(of('stud'), 'rise', 1.4); V.put(of('topplate'), 'drop', 2); }
  if (view !== 7) {
    piece(2, 'deckplan', [['deckbase', 'rise', 0], ['deckboards', 'drop', .5], ['rail', 'rise', 1.3]]);
    piece(3, 'addplan', [['addbase', 'rise', 0], ['addwall', 'rise', .6], ['addtop', 'drop', 1.3]]);
    if (s.stage > 3 && fin && !deckOpen()) { // the porch, then the frame with braces, then the cover
      const w = s.work[4]; if (w[PORCH] === 'ok' || status(s, 'boards')) V.put(of('porch'), pop(4) && cheer === PORCH && 'drop');
      if (busy(4) && i >= 0) { if (w.slice(0, 4).every(Boolean) || on(4)) V.put(of('frame', 'brace'), pop(4) && cheer < 4 && 'drop'); else V.ghost(of('roofplan')); }
      else if (busy(4) || on(4)) { if (pop(4)) V.put(of('frame', 'brace')); V.put(of('cover'), pop(4) && 'drop', .3); }
    }
    if (s.stage > 4 && fin && !(deckOpen() && h.circ === 'win')) { // the edge first, then the inside
      if (busy(5) && !real) { V.ghost(of('circplan')); if (i % 2) V.put(of('circedge')); }
      else if (busy(5) || on(5)) { const full = i < 0 || i % 2; V.put(of('circedge'), pop(5) && (i < 0 || !full) && 'drop'); if (full) V.put(of('circfill'), pop(5) && 'drop', i < 0 ? .6 : 0); }
    }
  }
  if (view === 8) YARD.forEach((y, k) => { if (inYard(s, k)) V.put(yardParts(s, k), animate === y.id && 'drop'); });
  if (view === 2) labels.push(...deckLabels(h));
  if (opt.sizes) sizeTags(h);
  tags();
}
// The T shape has matching sides, so label each pair once to keep the picture clear.
function sizeTags(h) {
  const [X, Z] = extent(h); edges(h).forEach((e, i) => { if (h.shape === 'tee' && (i === 2 || i === 5)) return; labels.push({ p: new TH.Vector3((e.a[0] + e.b[0]) / 2 - X / 2 - e.dz * 2.6, .3, (e.a[1] + e.b[1]) / 2 - Z / 2 + e.dx * 2.6), t: e.len + ' ft' }); });
}
function tags() {
  if (!V) return;
  $('tags').innerHTML = labels.map(l => `<span class="tag ${l.c || ''}"${l.grab != null ? ` data-grab="${l.grab}"` : ''}>${l.t}</span>`).join('');
  V.onframe = () => { const n = $('tags').children; labels.forEach((l, i) => { const [x, y, ok] = V.screen(l.p); n[i].style.display = ok ? '' : 'none'; n[i].style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }); }; V.dirty = 1;
}

/* ---------- floor plan drawing ---------- */
const outline = q => corners(q).map(p => p.join()).join(' ');
function icon(q) { /* a small picture of a floor plan */ const [X, Z] = extent(q); return `<svg viewBox="-2 -2 ${X + 4} ${Z + 4}" aria-hidden="true"><polygon points="${outline(q)}" fill="#ffd75e" stroke="#163f6b" stroke-width="1.6"/></svg>`; }
// The short wall beside a wing. Its label goes inside the shape, so two labels never overlap.
const notch = (h, e) => e.dx > .5 && two(h) && e.a[1] < extent(h)[1] - .1;
function planSvg(cut, h = s) {
  const [X, Z] = extent(h), E = edges(h), c = cut && cutLine(h), grid = [];
  for (let i = 2; i < X; i += 2) grid.push(`M${i} 0V${Z}`); for (let i = 2; i < Z; i += 2) grid.push(`M0 ${i}H${X}`);
  // small squares mark the square corners on the trapezoid
  const sq = h.shape === 'trap' ? `<path d="M0 2H2V0M0 ${Z - 2}H2V${Z}" fill="none" stroke="#163f6b" stroke-width=".25"/>` : '';
  const text = E.map(e => { const x = (e.a[0] + e.b[0]) / 2 - e.dz * 1.1, z = (e.a[1] + e.b[1]) / 2 + e.dx * 1.1, side = Math.abs(e.dz) > .5, left = e.dz > 0; return `<text x="${x}" y="${notch(h, e) ? e.a[1] - .9 : z + (side ? 1 : e.dx > 0 ? 2.1 : 0)}" text-anchor="${side ? left ? 'end' : 'start' : 'middle'}">${e.len} ft</text>`; }).join('');
  return `<svg class="plan" viewBox="-9 -4.4 ${X + 18} ${Z + 11}" role="img" aria-label="Floor plan. Sides in order: ${E.map(e => e.len + ' feet').join(', ')}."><clipPath id="in"><polygon points="${outline(h)}"/></clipPath><polygon points="${outline(h)}" fill="#ffe08a"/><path d="${grid.join('')}" stroke="#eec14f" stroke-width=".12" clip-path="url(#in)"/><polygon points="${outline(h)}" fill="none" stroke="#163f6b" stroke-width=".6"/>${sq}
  ${c ? `<path d="M${c[0]}L${c[1]}" stroke="#e8661b" stroke-width=".45" stroke-dasharray="1.2 .8"/>` : ''}<g font-size="2.9" font-weight="700" fill="#182430">${text}<text x="${X / 2}" y="${Z + 5.8}" text-anchor="middle" font-size="2.3" fill="#182430">Street side</text></g></svg>`;
}

/* ---------- stages 1 to 7: solve every question. In stages 1 to 6, then choose one design to build ---------- */
// planNo: a question opened by a button. cheer: the question just solved. tips: hints they asked for. plan: the design picked to build. bench: the house with the deck being drawn.
let planNo = null, cheer = null, tips = {}, plan = {}, bench = null;
const solving = () => view < 8 && (!stageDone(s, view) || mode === 'edit' || mode === 'fix');
const tasks = () => tasksFor(s, view), qid = i => `${view}-${i}`;
const curPlan = () => planNo ?? workOf(s, view).findIndex(x => !x); // -1: every question is answered, so it is time to choose
const trial = i => Object.assign(taskHouse(s, view, i), view === 2 ? { deck: s.drawn[i] || DECK0 } : {}); // the house with this question's numbers
// The house to show: this question's numbers, the design being picked, or the real house.
function house() { if (!solving()) return s; const i = cheer ?? curPlan(); return i < 0 ? Object.assign({}, s, plan) : view === 1 && mode === 'fix' ? s : view === 2 && cheer == null ? bench : trial(i); }
const using = (h, f) => { const was = s; s = h; try { return f(); } finally { s = was; } }; // draw a picture with another house's numbers
// Get a stage ready to show. One design is always picked on the choosing screen.
function start(i = null) {
  planNo = i; cheer = null; marks = false; sel = null; picks = []; if (view > 7) return; if (view === 7) { plan = {}; return; }
  const k = curPlan(), O = optionsFor(s, view), ready = O.filter((_, j) => openOption(s, view, j)), R = openRises(s); if (s.bp) { bench = view === 2 && k >= 0 ? trial(k) : null; plan = blueprintSet(s, view); return; } if (view === 2) bench = k < 0 ? null : trial(k);
  plan = O.length ? ready.find(x => Object.keys(x).every(y => String(x[y]) === String(s[y]))) || ready[0] : view === 4 ? { roof: s.roof, rise: R.includes(s.rise) ? s.rise : R[0] } : { wz: s.lot % 3 };
}
function solved(i) { delete s.msg[qid(i)]; s.tries[qid(i)] = 0; taskDone(s, view, i, 'ok'); planNo = null; cheer = i; taskShow(true); }
function taskShow(pop) {
  $('panel').scrollTop = 0; panel(cheer != null ? 'on' : 'ans'); draw(pop); keep();
  if (V && !(view === 1 && mode === 'fix')) { V.spin = 0; view === 1 ? V.fly(.25, .75, 100, 0) : deckOpen() ? CAMS.Above() : homeCam(); }
}

const CHIEF = '<svg class="chief" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="29" r="14" fill="#c98a5b"/><path d="M8 24a16 16 0 0 1 32 0Z" fill="#ffc928"/><path d="M21 8h6v16h-6Z" fill="#f0a800"/><path d="M5 23h38v4H5Z" fill="#f0a800"/><circle cx="19" cy="32" r="1.8" fill="#182430"/><circle cx="29" cy="32" r="1.8" fill="#182430"/><path d="M18 36q6 5 12 0" fill="none" stroke="#182430" stroke-width="2" stroke-linecap="round"/></svg>';
const chief = (t, c = '') => `<div class="talk ${c}">${CHIEF}<p>${t}</p></div>`;
const YES = ['Nailed it!', 'Boom! Solid as concrete!', 'Wow, sharp work!', 'High five!', 'Look at you go!', 'That is how it is done!', 'You are on fire!', 'Perfect cut!'], NOPE = ['Not quite.', 'Hold on, crew!', 'Let’s check that again.'];
const SHAPE_TALK = { rect: 'Welcome to the crew! The flooring truck is on its way.', ell: 'Ooh, this one has an extra wing! Two rectangles are hiding in there.', tee: 'Ooh, this one has an extra wing! Two rectangles are hiding in there.', trap: 'Whoa, a slanted wall! You can handle this one.' };
const MORE_ADD = { garage: 'Another garage! This one has new sizes.', green: 'One more greenhouse! Find the triangle first.', dome: 'One more dome! You know the moves now.' };
const ADD_TALK = { garage: 'Beep beep! Somebody needs a place to park.', green: 'Fresh tomatoes, anyone? This greenhouse is a triangle prism.', hex: 'Ooh, fancy! This sunroom has six sides.', cone: 'A tower! Now that is a house with style.', dome: 'Look up! This tower wears half a ball for a hat.' };
const CIRC_TALK = { win: ['Hello, sunshine! Your round window needs trim.', 'Now the glass! This time, find the space inside.'], pool: ['Cannonball! First, the pool needs a stone edge.', 'Now add water! This time, find the space inside.'], patio: ['Taco night on the patio! First, it needs a brick edge.', 'Now the paving! This time, find the space inside.'], pit: ['Who brought the marshmallows? First, the edge.', 'Now the gravel! This time, find the space inside.'] };
const ROOF_TALK = ['Hold that roof steady! Find x to lock in the braces.', 'Next brace! Look at how these two angles fit together.', 'Keep it going! How do these two angles fit?', 'Last brace! You have got this.', 'Wood delivery! Which boards can make a triangle?', 'Next pile! Think before you grab a board.', 'One more pile! Then we build the porch.', 'Porch party! It needs a triangle roof.', 'Up we go! Find the length of a rafter.', 'New height, new rafter. You know this move!', 'One more height! Same steps.', 'The house next door needs rafters too. Check its width!'];
const SIDE_TALK = ['Rain is coming! First, how much wall do we have?', 'Nobody puts siding over a window! Add up the openings.', 'Now put it together! Take the openings out of the walls.', 'Now do every step for a new house!', 'One more house! You know the steps.'];
const SLICE_TALK = ['Grab the giant saw! What shape is hiding inside?', 'Same part, new cut! Think before you pick.', 'Now for the big one! This time, we slice the house itself.', 'Next door has a different addition. What is inside?', 'One more slice! Picture it before you pick.', 'New job! How much space is inside this slice?', 'Same slice! This time, go around the edge.', 'New slice! How much space is inside this one?', 'Last one! Go around the edge of this slice.'];
const MORE_TALK = { ell: 'Another wing! Look for the two rectangles.', tee: 'Another wing! Look for the two rectangles.', trap: 'One more slanted wall. Finish strong!' };
const talkOf = (t, h, i) => view === 1 && i > 2 ? MORE_TALK[h.shape] : view === 7 ? h.cut === 'roof' && i < 3 ? 'Now for the big one! This time, we slice the big roof.' : SLICE_TALK[i] : view === 1 ? SHAPE_TALK[h.shape] : view === 2 ? ['Deck time! Drag the corners until both rules fit.', 'New card, new deck! Can you make this one?', 'Next card! Read both rules first.', 'Last card! Show off your skills.'][i] : view === 3 ? (i > 2 ? MORE_ADD[h.add] : h.add === 'cone' && i ? 'Here comes another tower! You know the moves now.' : ADD_TALK[h.add]) : view === 4 ? ROOF_TALK[i] : view === 5 ? CIRC_TALK[h.circ][i % 2] : SIDE_TALK[i];
const askOf = (t, h, i) => view === 1 ? `How many square feet of floor does Plan ${i + 1} need?` : view === 3 ? `What is the volume of the ${{ garage: 'garage', green: 'greenhouse', hex: 'sunroom' }[h.add] || 'tower'}?` : view === 6 ? ['How much wall is there?', 'How big are all the openings?', 'How much siding do you need?', 'How much siding for House 2?', 'How much siding for House 3?'][i] : typeof t.def.t === 'function' ? t.def.t(h) : t.def.t;
const names = () => tasks().map((t, i) => view === 7 ? i < 5 ? `Slice ${i + 1}` : `${i % 2 ? 'Area' : 'Perimeter'} ${i < 7 ? 1 : 2}` : view === 1 ? `Plan ${i + 1}` : view === 2 ? `Card ${i + 1}` : view === 3 ? (x => x && x + (i > 2 ? ' 2' : ''))({ garage: 'Garage', green: 'Greenhouse', hex: 'Sunroom' }[t.set.add]) || `Tower ${i + 1}` : view === 4 ? { brace: `Brace ${i + 1}`, boards: i === PORCH ? 'Porch' : `Triangle ${i - 3}`, raft: `Rafter ${i - PORCH}` }[t.q] : view === 5 ? `${CIRCLES.find(c => c.id === t.set.circ).n} ${t.q === 'edge' ? 'edge' : 'area'}` : ['Walls', 'Openings', 'Total', 'House 2', 'House 3'][i]);
// The big reminder above the chips: solve every one, and how many are left.
function goal() {
  const w = workOf(s, view), n = w.length, left = w.filter(x => !x).length, late = w.filter(x => x === 'later').length, then = view === 7 ? '' : s.bp ? ', then build' : ', then choose';
  const what = [, `Solve all ${n} plans`, `Solve all ${n} cards`, `Solve all ${n} additions`, `Solve all ${n} questions`, `Solve all ${n} questions`, `Solve all ${n} questions`, `Solve all ${n} questions`][view];
  return mode === 'fix' ? '' : left ? `<p class="goal"><b>${what}${then}!</b><span>${left} left</span></p>` : late ? `<p class="goal"><b>${late} to fix later</b></p>` : `<p class="goal"><b>All ${n} done!</b></p>`;
}
// The box that stays open in every section: what this part of the house is, and the math it uses. It never gives a step or an answer away.
const WHY = [, 'The floor is the flat part you walk on. The space it covers is its <b>area</b>.', 'A deck is a floor outside the house. Its sides and corners make it a <b>quadrilateral</b>, a shape with 4 sides.', 'An addition is a new part joined to a house. The space inside it is its <b>volume</b>.', 'A roof frame is made of boards. They make <b>angles</b> and <b>triangles</b> that keep it strong.', 'Round parts are <b>circles</b>. You can measure around the edge or the space inside.', 'Siding covers the outside walls of a house. It is the <b>surface area</b> of the walls, without the doors and windows.', 'Builders draw a house cut open to see inside. The flat shape at the cut is a <b>cross section</b>.'];
const WHY_Q = { brace: 'Braces are boards that keep a roof from moving. Where two braces meet, they make <b>angles</b>.', boards: 'Roof frames use <b>triangles</b> because triangles do not bend. Some sets of three boards will not make one.', raft: 'Rafters are the slanted boards that hold up a roof. Each one is a side of a <b>right triangle</b>.', edge: 'The edge goes all the way around the circle. That distance is the <b>circumference</b>.', disc: 'The space inside a circle is its <b>area</b>. It tells how much you need to fill the circle.', wall: 'Siding covers the outside walls of a house. All of that wall space is <b>surface area</b>.', open: 'Doors and windows are openings in a wall. They do not get siding, so you need their <b>area</b>.', sarea: 'A <b>cross section</b> is the flat shape you see at a cut. The space inside it is its <b>area</b>.', speri: 'A <b>cross section</b> is the flat shape you see at a cut. The distance around it is its <b>perimeter</b>.' };
const why = i => { const t = i < 0 ? null : tasks()[i]; return `<p class="why"><b class="lead">How is this math?</b> ${t && (WHY_Q[t.def.id] || WHY_Q[t.q]) || WHY[view]}</p>`; };
function banner() { // the stage name, the goal and one chip for each question
  const go = solving(), i = go ? cheer ?? curPlan() : -1, w = workOf(s, view), N = names(), few = w.length < 5;
  return `<div class="banner"><div class="top${go ? ' sr' : ''}"><h2>${view}. ${STAGES[view - 1]}</h2></div>${go && cheer == null ? goal() : ''}${go || w.some(Boolean) ? `<div class="chips${w.length > 5 ? ' slim' : ''}" style="grid-template-columns:repeat(${w.length > 9 ? 6 : w.length},1fr)">${w.map((x, k) => x === 'ok' ? `<span class="chip ok">&#10003; ${few ? N[k] : `<span class="sr">${N[k]}</span>${k + 1}`}<span class="sr"> done</span></span>` : `<button class="chip" data-try="${k}" aria-label="${N[k]}${x ? ', fix later' : ''}" ${k === i ? 'aria-current="step"' : ''}>${few ? N[k] : k + 1}${x ? few && view !== 4 ? ': fix later' : ' !' : ''}</button>`).join('')}</div>` : ''}</div>${why(i)}`;
}
function taskPanel() {
  if (cheer != null) return cheerPanel(cheer); const i = curPlan(); if (i < 0) return choosePanel();
  const T = tasks(), t = T[i], h = trial(i), id = qid(i), n = s.tries[id] || 0, m = s.msg[id], q = t.def, first = T.findIndex(x => x.def === q) === i, tip = n > 0 || tips[id], says = m ? chief(esc(m), t.q === 'boards' && said === 'good' ? 'yes' : 'no') : chief(talkOf(t, h, i));
  const end = (hint = !first && !tip) => `<div class="links">${hint ? `<button data-tip="${i}">Give us a hint</button>` : ''}${n >= 3 && mode !== 'fix' && !workOf(s, view)[i] ? `<button data-skip="${i}">Skip it for now, fix it later</button>` : ''}${mode === 'fix' ? '<button data-unfix>Go back</button>' : mode === 'edit' && stageDone(s, view) ? `<button data-math>Keep the ${view === 1 ? 'house' : THING[view]} I have</button>` : workOf(s, view).every(Boolean) ? '<button data-nextplan>Go back</button>' : ''}</div>`;
  if (t.q === 'deck') return deckPanel(says, i, tips[id] || n > 1, end(!(tips[id] || n > 1)));
  if (t.set.third != null) return banner() + says + thirdBody(h, first || tip, first) + end();
  if (t.q === 'boards') return banner() + says + boardsBody(m) + end(false);
  if (t.def.id === 'slice') return banner() + says + sliceBody(h, first, tip) + end();
  const words = q.id === 'brace' ? q.h(h) : view === 1 ? q.h(h) : q.f(h).replace(' Round to the nearest tenth.', ''); // the note above the answer box says it, on every question that needs it
  const help = view === 1 && !i ? m ? '' : '<ol class="steps"><li>Find the length and the width.</li><li>Multiply them.</li></ol>' : (first || tip) && !(m && m.includes(words)) ? `<p class="tip">${first ? '' : '<b>Hint:</b> '}${words}</p>` : '';
  return `${banner()}${says}<div class="ask"><label for="ans">${askOf(t, h, i)}</label></div>${art(t, h, tip, i)}${help}${rounds(q, h) ? '<p class="round" id="round">Round your answer to the <b>nearest tenth</b>.</p>' : ''}
  <form data-plan="${i}" class="answer">${t.q === 'brace' ? '<b class="x">x =</b>' : ''}<input id="ans" class="big" inputmode="decimal" autocomplete="off" ${rounds(q, h) ? 'aria-describedby="round"' : ''} value="${esc(s.typed[id] ?? '')}"><span class="u">${q.u}</span><button class="go">Check it!</button></form>${end()}`;
}
// Does this question need rounding? Yes for circles, towers and rafters, and any time the exact answer goes past the tenths place.
const rounds = (q, h) => { const v = math(h)[q.id] * 10; return ['raft', 'edge', 'disc'].includes(q.id) || (q.id === 'add' && isTower(h)) || (q.id === 'sarea' && cutOf(h).is === 'circ') || Math.abs(v - Math.round(v)) > 1e-6; };
// The picture for each question. help: also show the part they need next.
const art = (t, h, help, i) => using(h, () => view === 1 ? planSvg(help, h) : { add: () => addSvg(help), brace: braceSvg, raft: () => raftSvg(help), edge: () => circSvg('edge', help), disc: () => circSvg('disc', help), slice: sliceSvg, side: () => i > 2 ? totalInfo(true) : [wallInfo, openSvg, totalInfo][i]() }[t.q]());
const units = (t, h) => { const m = math(h); return t.def.id === 'slice' ? CUT_SHAPES.find(x => x.id === cutOf(h).is).n : t.q === 'brace' ? `x = ${m.brace}` : t.set.third != null ? `The ${thirdOk(h)} ft board works` : t.q === 'boards' ? `${boardWords()} make a triangle` : t.q === 'deck' ? deckIs(h) : `${num(m[t.def.id])} ${t.def.u}`; };
function cheerPanel(i) {
  const T = tasks(), t = T[i], h = trial(i), N = names(), left = workOf(s, view).filter(x => x !== 'ok').length, next = curPlan(), opens = !s.bp && (view < 4 || (view === 5 && solvedOption(s, 5, i >> 1)));
  const lines = t.q === 'deck' ? cardRules(h).map(r => r.t) : t.q === 'boards' ? (f => [`${f.p} + ${f.q} = ${f.sum}`, `${f.sum} is more than ${f.big}, so the short boards meet.`])(boardFacts(t.set.third != null ? thirdBoards(h) : s.boards)) : t.q === 'brace' ? taskWork(h, t).slice(0, -1) : taskWork(h, t);
  const more = laterTask(s, view) >= 0 || questions(s, view).some(q => status(s, q.id) === 'later');
  return `${banner()}${chief(`<b>${YES[i % YES.length]}</b> ${N[i]} is ${opens && view < 4 ? 'unlocked' : 'done'}. ${left ? `${left} to go!` : 'That is all of them!'}`, 'yes')}
  <div class="won">${t.q === 'deck' ? deckSvg(false, h) : t.q === 'boards' ? boardsSvg(t.set.third != null ? thirdBoards(h) : s.boards) : view === 6 && i > 1 ? using(h, wallSvg) : view === 6 && !i ? using(h, wallSvg) : art(t, h, true, i)}<b class="stamp">${opens ? 'Unlocked!' : 'Got it!'}</b></div>
  <div class="work"><b>${t.q === 'deck' ? 'It fits both rules' : t.def.id === 'slice' ? 'Here is why' : 'Here is the math'}</b>${lines.map(x => `<span>${x}</span>`).join('')}<strong>${units(t, h)}</strong></div>
  <button class="go wide" id="on" data-nextplan>${mode === 'fix' ? (more ? 'Fix the next one' : inspect ? 'Back to the inspection' : 'Back to my house') : next < 0 ? view === 7 ? 'See your house sliced!' : s.bp ? `Build your ${view === 1 ? 'house' : THING[view]}!` : CHOOSE[view][2] : `${view < 5 ? 'Bring on' : 'Next up:'} ${N[next].replace('Porch', 'the porch')}!`}</button>`;
}
const CHOOSE = [null, ['Which one will be your house?', 'Build this house!', 'Choose your house!'], ['Which deck will you build?', 'Build this deck!', 'Choose your deck!'], ['Which one will you build?', 'Build this addition!', 'Choose your addition!'], ['The math is done. Now pick your roof!', 'Build this roof!', 'Choose your roof!'], ['Which one will you build?', 'Build this one!', 'Choose your circle!'], ['The math is done. Now make it yours!', 'Put up this siding!', 'Choose your siding!']];
const deckIcon = k => { const p = deckPts(k), x = p.map(q => q[0]), y = p.map(q => q[1]), a = Math.min(...x), w = Math.max(...x) - a, b = Math.max(...y); return `<svg viewBox="${a - 1.5} -1.5 ${w + 3} ${b + 3}" aria-hidden="true"><polygon points="${p.map(q => `${q[0]},${b - q[1]}`).join(' ')}" fill="#ffd75e" stroke="#163f6b" stroke-width=".8"/></svg>`; };
const drawing = (art, box = '0 0 40 38') => `<svg viewBox="${box}" aria-hidden="true"><g fill="#ffd75e" stroke="#163f6b" stroke-width="2" stroke-linejoin="round">${art}</g></svg>`;
// Each design on the choosing screen: picture, name, and the answer they found.
function option(o, i) {
  const h = Object.assign({}, s, o), m = math(h);
  return view === 1 ? [icon(h), `Plan ${i + 1}: ${SHAPES.find(z => z.id === h.shape).n}`, num(m.floor) + ' square feet'] : view === 2 ? [deckIcon(o.deck), deckIs(h), 'Fits both rules'] : view === 3 ? [drawing(ADD_ICON[o.add]), s.track === 'A' ? `Tower ${i + 1}: ${o.add === 'cone' ? 'cone' : 'dome'} roof` : ADDS.R.find(x => x.id === o.add).n, num(m.add) + ' cubic feet']
    : [drawing(CIRC_ICON[o.circ]), `${circleOf(h).n}, ${across(h)} ft across`, `${num(m.edge)} ft around, ${num(m.disc)} sq ft inside`];
}
function choosePanel() {
  if (view === 7) return `${banner()}${chief('That is all of them!', 'yes')}<button class="go wide" data-nextplan>See your house sliced!</button>`; // nothing to choose here
  if (s.bp) return blueprintPanel();
  const w = workOf(s, view), all = w.every(x => x === 'ok'), O = optionsFor(s, view), had = stageDone(s, view), per = view === 5 ? 2 : 1;
  const cards = () => `<div class="picks${O.length > 3 ? ' many' : ''}" role="group" aria-label="Designs">${O.map((o, i) => { const [pic, name, got] = option(o, i), ok = solvedOption(s, view, i), can = openOption(s, view, i), miss = w[per * i] !== 'ok' ? per * i : per * i + 1; return `<button ${can ? `data-choose="${i}" aria-pressed="${JSON.stringify(plan) === JSON.stringify(o)}"` : `data-try="${miss}"`}>${pic}<span><b>${view === 2 && !ok ? `Card ${i + 1}` : name}</b>${ok ? got : can ? 'Marked to fix later' : 'Locked. Solve it to unlock.'}</span></button>`; }).join('')}</div>`;
  return `${banner()}${chief(`${all ? '<b>You earned it!</b> ' : ''}${CHOOSE[view][0]}${all || !O.length ? '' : ' You can still unlock the others.'}`, all ? 'yes' : '')}
  ${O.length ? cards() : view === 4 ? roofPick() : sidePick()}<button class="go wide" data-buildplan>${CHOOSE[view][1]}</button>
  <div class="links">${view === 2 ? (i => i >= 0 && w[i] === 'ok' ? `<button data-try="${i}">Redraw this deck</button>` : '')(O.findIndex(o => JSON.stringify(o) === JSON.stringify(plan))) : ''}${had ? `<button data-math>Keep the ${view === 1 ? 'house' : THING[view]} I have</button>` : ''}</div>`;
}

// Following a blueprint: nothing to choose. Show what it calls for, then build it.
function blueprintPanel() {
  const all = workOf(s, view).every(x => x === 'ok'), h = Object.assign({}, s, plan), flat = plan.roof === 'flat';
  const [pic, name, got] = view === 4 ? [drawing(ROOF_ICON[plan.roof], '0 0 40 36'), ROOFS.find(x => x.id === plan.roof).n + ' roof', flat ? 'Flat on top' : `${plan.rise} ft high`] : view === 6 ? [drawing(SIDE_ICON[plan.sid]), SIDINGS[plan.sid].n, `${styleOf(s).n} colors`] : option(plan, optionsFor(s, view).findIndex(x => JSON.stringify(x) === JSON.stringify(plan)));
  return `${banner()}${chief(`${all ? '<b>You earned it!</b> ' : ''}Here is what your ${styleOf(s).n.toLowerCase()} blueprint calls for.`, all ? 'yes' : '')}
  <div class="picks"><div class="pick">${pic}<span><b>${view === 1 ? SHAPES.find(x => x.id === h.shape).n + ' floor' : name}</b>${workOf(s, view).some(x => x === 'ok') || view > 3 ? got : 'Fix the math later'}</span></div></div><button class="go wide" data-buildplan>Build it!</button>`;
}
// One line that says what is on a blueprint.
const blueprintText = (b, t) => `${SHAPES.find(x => x.id === b.shape).n} floor, ${b.roof[t]} roof, ${{ garage: 'box garage', green: 'greenhouse', hex: 'sunroom', cone: 'cone tower', dome: 'dome tower' }[b.add[t]]} and ${CIRCLES.find(x => x.id === b.circ).n.toLowerCase()}.`;

/* ---------- deck: drag the corners ---------- */
const deckOpen = () => view === 2 && solving() && cheer == null && curPlan() >= 0; // still being drawn
let sel = null; // the corner picked by a click
let marks = false; // after a check, show which rules fit until a corner moves
const deckIs = h => deckName(deckFacts(h.deck)).replace(/^./, c => c.toUpperCase());
function deckSvg(live, h = s) {
  const B = backWall(h), k = h.deck, p = deckPts(k), f = deckFacts(k), grid = [], N = ['A', 'B', 'C', 'D'];
  for (let x = 0; x <= B; x += 2) grid.push(`M${x} 0V-${DECK_OUT}`); for (let y = 0; y <= DECK_OUT; y += 2) grid.push(`M0 ${-y}H${B}`);
  const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const text = f.real ? p.map((a, i) => { const b = p[(i + 1) % 4], [x, y] = unit(a, b), t = Number(f.len[i].toFixed(1)), far = i && f.len[i] < 7 ? 1.4 : 0; return `<text x="${(a[0] + b[0]) / 2 + (i ? y * (3 + far) : 0)}" y="${i ? -((a[1] + b[1]) / 2 - x * (1.4 + far)) + .6 : 2}" text-anchor="middle">${t} ft</text>`; }).join('') : '';
  const sq = marks || !live ? p.map((a, i) => { if (!f.real || !f.right[i]) return ''; const u = unit(a, p[(i + 1) % 4]), w = unit(a, p[(i + 3) % 4]), z = (m, n) => `${a[0] + 2 * (m * u[0] + n * w[0])} ${-(a[1] + 2 * (m * u[1] + n * w[1]))}`; return `<path d="M${z(1, 0)}L${z(1, 1)}L${z(0, 1)}" fill="none" stroke="#163f6b" stroke-width=".25"/>`; }).join('') : '';
  const dots = p.map(([x, y], i) => `<g ${live ? 'data-corner' : 'data-letter'}="${i}" ${live ? 'tabindex="0" role="button"' : ''} aria-label="Corner ${N[i]}, ${x} feet along the wall, ${y} feet out. Use the arrow keys to move it."><circle cx="${x}" cy="${-y}" r="3" fill="transparent"/><circle cx="${x}" cy="${-y}" r="1.45" fill="${i < 2 ? '#163f6b' : '#e8661b'}" stroke="${live && sel === i ? '#182430' : '#fff'}" stroke-width="${live && sel === i ? .7 : .3}"/><text x="${x}" y="${-y + .55}" text-anchor="middle" font-size="1.5" fill="${i < 2 ? '#fff' : '#1b0d04'}">${N[i]}</text></g>`).join('');
  return `<svg class="plan ${live ? 'live' : ''}" id="deckplan" viewBox="-6 ${-DECK_OUT - 3} ${B + 12} ${DECK_OUT + 9}" role="${live ? 'group' : 'img'}" aria-label="Deck plan"><rect y="${-DECK_OUT}" width="${B}" height="${DECK_OUT}" fill="#fff"/><path d="${grid.join('')}" stroke="#c9d7e4" stroke-width=".12"/><rect width="${B}" height="5" fill="#f3dcc0"/><path d="M0 0H${B}" stroke="#163f6b" stroke-width=".6"/>
  <polygon points="${p.map(([x, y]) => `${x},${-y}`).join(' ')}" fill="#ffc928" fill-opacity=".5" stroke="#e8661b" stroke-width=".4" pointer-events="none"/>${sq}<g font-size="1.7" font-weight="700" fill="#182430">${text}<text x="${B / 2}" y="4.2" text-anchor="middle" font-size="1.4" fill="#52616f">Back of your house</text>${dots}</g></svg>`;
}
function moveCorner(i, x, y) {
  const k = [...bench.deck], B = Math.floor(backWall(s) / 2) * 2, fit = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v / 2) * 2));
  if (i === 0) k[0] = fit(x, 0, k[1] - 4); else if (i === 1) k[1] = fit(x, k[0] + 4, B); else { k[i * 2 - 2] = fit(x, 0, B); k[i * 2 - 1] = fit(y, 2, DECK_OUT); }
  if (k.join() === bench.deck.join()) return;
  bench.deck = k; marks = false; delete s.msg[qid(curPlan())]; deckRefresh();
  if (V) { V.ghost(parts(bench).filter(p => p.tag === 'deckplan')); labels = [...labels.filter(l => !l.c), ...deckLabels(bench)]; tags(); }
}
// Redraw inside the same drawing, so the browser never loses hold of the corner being dragged.
function deckRefresh() {
  const box = document.createElement('div'); box.innerHTML = taskPanel();
  for (const id of ['deckplan', 'deckcard', 'deckmsg']) $(id).innerHTML = box.querySelector('#' + id).innerHTML;
}
// The same letters in the 3D picture, so the deck can be matched to the drawing from any side.
const deckLabels = h => { const [X, Z] = extent(h); return deckPts(h.deck).map(([x, y], i) => ({ p: new TH.Vector3(x - X / 2, 1.2, -y - Z / 2), t: 'ABCD'[i], c: i < 2 ? 'wall' : 'free', grab: deckOpen() ? i : null })); };
const stay = f => { const y = $('panel').scrollTop; f(); $('panel').scrollTop = y; }; // redraw without jumping to the top
function deckPanel(says, i, tip, end) {
  const f = deckFacts(bench.deck), show = marks && f.real;
  return `${banner()}<div id="deckmsg" role="status">${says}</div>
  <div class="card" id="deckcard"><b>Rule card ${i + 1}</b><ul>${cardRules(bench).map(x => `<li${show ? ` class="${x.ok(f) ? 'yes' : 'no'}"` : ''}>${x.t}${show ? `<span class="sr">${x.ok(f) ? ', done' : ', not yet'}</span>` : ''}</li>`).join('')}</ul></div>
  ${tip ? `<p class="tip"><b>Hint:</b> ${CARD_HELP[s.track][bench.card]}</p>` : i ? '' : '<p class="small" style="margin:0 0 6px">Drag a corner, or click it and then a new spot.</p>'}${deckSvg(true, bench)}
  <button class="go wide" data-checkdeck>Check our deck!</button>${end}`;
}

/* ---------- addition: find each volume, then pick one ---------- */
const ADD_ICON = { garage: '<path d="M4 14H24V32H4ZM4 14L14 6H34L24 14M34 6V24L24 32"/>', green: '<path d="M4 32L13 10L22 32ZM13 10L27 4L36 26L22 32"/>', hex: '<path d="M12 5H28L36 19L28 33H12L4 19ZM12 5L28 33M28 5L12 33M4 19H36"/>', cone: '<path d="M11 14V34H29V14ZM11 14L20 3L29 14"/>', dome: '<path d="M11 14V34H29V14ZM11 14A9 9 0 0 1 29 14"/>' };
// A labeled drawing of the addition. After a wrong try, "help" shades B or marks the radius.
function addSvg(help) {
  const T = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`, poly = (pts, fill = '#fff') => `<path d="M${pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}Z" fill="${fill}"/>`, hot = help ? '#fbc9a4' : '#fff', dash = d => `<path d="${d}" stroke-dasharray="6 4" stroke-width="1.6" fill="none"/>`;
  const oblique = (w, h, l) => { const k = Math.min(210 / (w + .42 * l), 140 / (h + .24 * l)), dx = .42 * l * k, dy = -.24 * l * k, x0 = 180 - (w * k + dx) / 2, y0 = 168; return { k, dx, dy, x0, y0, W: w * k, H: h * k, back: ([x, y]) => [x + dx, y + dy] }; };
  let art = '', txt = '', say = '';
  if (s.add === 'garage') {
    const { gW: w, gL: l, gH: h } = s, o = oblique(w, h, l), a = [o.x0, o.y0], b = [o.x0 + o.W, o.y0], c = [b[0], o.y0 - o.H], d = [a[0], c[1]];
    art = poly([a, b, c, d]) + poly([b, o.back(b), o.back(c), c], '#f1f5f9') + poly([d, c, o.back(c), o.back(d)], '#f8fafc') + (help ? `<g opacity=".75">${poly([a, b, o.back(b), o.back(a)], hot)}</g>` : dash(`M${a}L${o.back(a)}L${o.back(b)}M${o.back(a)}L${o.back(d)}`));
    txt = T(a[0] + o.W / 2, o.y0 + 19, w + ' ft') + T(b[0] + o.dx / 2 + 9, o.y0 + o.dy / 2 + 13, l + ' ft', 'start') + T(a[0] - 8, o.y0 - o.H / 2 + 5, h + ' ft', 'end'); say = `Box garage, ${w} feet wide, ${l} feet long, ${h} feet tall`;
  } else if (s.add === 'green') {
    const { tB: w, tH: h, tL: l } = s, o = oblique(w, h, l), a = [o.x0, o.y0], b = [o.x0 + o.W, o.y0], p = [o.x0 + o.W / 2, o.y0 - o.H];
    art = poly([b, o.back(b), o.back(p), p], '#f1f5f9') + poly([a, b, p], hot) + dash(`M${p}V${o.y0}`) + `<path d="M${p[0]} ${o.y0 - 9}h9v9" fill="none" stroke-width="1.6"/>`;
    txt = T(a[0] + o.W / 2, o.y0 + 19, w + ' ft') + T(b[0] + o.dx / 2 + 9, o.y0 + o.dy / 2 + 13, l + ' ft', 'start') + T(p[0] - 6, o.y0 - o.H * .3, h + ' ft', 'end'); say = `Triangle prism. Triangle base ${w} feet, triangle height ${h} feet, length ${l} feet`;
  } else if (s.add === 'hex') {
    const cx = 118, cy = 92, R = 76, v = [...Array(6)].map((_, i) => [cx + R * Math.cos(i * Math.PI / 3), cy + R * Math.sin(i * Math.PI / 3)]), f = v[1][1];
    art = poly(v, hot) + `<path d="M${v[0]}L${v[3]}M${v[1]}L${v[4]}M${v[2]}L${v[5]}" stroke-width="1.4"/>` + dash(`M${cx} ${cy}V${f}`) + `<path d="M${cx} ${f - 8}h8v8" fill="none" stroke-width="1.4"/>` + `<rect x="250" y="${168 - s.hH * 9}" width="62" height="${s.hH * 9}" fill="#fff"/>`;
    txt = T(cx, f + 18, HEX.side + ' ft') + `<g paint-order="stroke" stroke="${hot}" stroke-width="6">${T(cx + 5, cy + 52, HEX.tri + ' ft', 'start')}</g>` + T(281, 168 - s.hH * 4.5 + 5, s.hH + ' ft') + `<g fill="#52616f" font-size="13">${T(cx, 193, 'Floor from above')}${T(281, 186, 'Height')}</g>`; say = `Hexagon floor made of six triangles, each with base ${HEX.side} feet and height ${HEX.tri} feet. The room is ${s.hH} feet tall`;
  } else {
    const r = s.cD / 2, t = s.add === 'cone' ? s.cT : r, k = 150 / (s.cH + t), R = r * k, H = s.cH * k, x = 180, y0 = 166, y1 = y0 - H, e = R * .22, L = x - R, Z = x + R;
    art = `<path d="M${L} ${y1}V${y0}A${R} ${e} 0 0 0 ${Z} ${y0}V${y1}" fill="#fff"/>` + (s.add === 'cone' ? `<path d="M${L} ${y1}L${x} ${y1 - t * k}L${Z} ${y1}A${R} ${e} 0 0 1 ${L} ${y1}" fill="#f1f5f9"/>` : `<path d="M${L} ${y1}A${R} ${R} 0 0 1 ${Z} ${y1}A${R} ${e} 0 0 1 ${L} ${y1}" fill="#f1f5f9"/>`)
      + dash(`M${L} ${y0}A${R} ${e} 0 0 1 ${Z} ${y0}`) + `<path d="M${Z + 14} ${y1}V${y0}M${Z + 9} ${y1}h10M${Z + 9} ${y0}h10" stroke-width="1.6"/>` + (s.add === 'cone' ? `<path d="M${Z + 14} ${y1 - t * k}V${y1}M${Z + 9} ${y1 - t * k}h10" stroke-width="1.6"/>` : '') + `<path d="M${L} ${y0 + 16}H${Z}M${L} ${y0 + 11}v10M${Z} ${y0 + 11}v10" stroke-width="1.6"/>` + (help ? `<path d="M${x} ${y0}H${Z}" stroke="#e8661b" stroke-width="3"/>` : '');
    txt = T(L - 8, y0 + 21, s.cD + ' ft across', 'end') + T(Z + 24, (y0 + y1) / 2 + 5, s.cH + ' ft', 'start') + (s.add === 'cone' ? T(Z + 24, y1 - t * k / 2 + 5, t + ' ft', 'start') : T(Z + 14, y1 - R * .6, 'half sphere', 'start')) + (help ? T(x + R / 2, y0 - e - 5, 'r') : ''); say = `Tower ${s.cD} feet across with walls ${s.cH} feet tall and ${s.add === 'cone' ? `a cone ${t} feet tall` : 'a half sphere'} on top`;
  }
  return `<svg class="plan" viewBox="0 0 360 200" role="img" aria-label="${say}."><g stroke="#163f6b" stroke-width="2.4" stroke-linejoin="round" fill="none">${art}</g><g font-size="16" font-weight="700" fill="#182430">${txt}</g></svg>`;
}
const num = v => v.toLocaleString('en-US', { maximumFractionDigits: 1 });
const THING = [null, 'floor plan', 'deck', 'addition', 'roof', 'circle', 'siding', 'slice'];

/* ---------- roof: braces, porch boards and (Advanced) rafters, then pick the roof ---------- */
let picks = [], said = ''; // picks: porch boards chosen so far. said: what the last try showed
function roofCam() { solving() && (cheer ?? curPlan()) === PORCH ? V.fly(.4, 1.3, 78, 7) : V.fly(.55, 1.12, 104, 7); }
const ROOF_ICON = { gable: '<path d="M4 20L20 5L36 20ZM8 20V33H32V20"/>', hip: '<path d="M3 20L13 7H27L37 20ZM8 20V33H32V20"/>', flat: '<path d="M4 13H36V18H4ZM8 18V33H32V18"/>', shed: '<path d="M4 20L36 7V12L4 25ZM8 23V33H32V14"/>' };
function roofPick() {
  const list = roofsFor(s);
  return `<div class="four" role="group" aria-label="Roof" style="grid-template-columns:repeat(${list.length},1fr)">${list.map(x => `<button data-roof="${x.id}" aria-pressed="${plan.roof === x.id}">${drawing(ROOF_ICON[x.id], '0 0 40 36')}${x.n}</button>`).join('')}</div>
  <div class="paint">${plan.roof === 'flat' ? '' : `<div class="row" role="group" aria-label="Height"><span>Height (ft)</span>${openRises(s).map(x => `<button data-rise="${x}" aria-pressed="${plan.rise === x}">${x}</button>`).join('')}</div>`}<div class="row" role="group" aria-label="Color"><span>Color</span>${ROOF_COLORS.map(([n, c], i) => c === styleOf(s).roof ? '' : `<button class="dot" data-set="rc" data-v="${i}" aria-pressed="${s.rc === i}" aria-label="${n}" title="${n}" style="--c:${c || styleOf(s).roof}"></button>`).join('')}</div></div>`;
}
const PIC = (say, art, txt, view = '0 0 360 200') => `<svg class="plan" viewBox="${view}" role="img" aria-label="${say}">${art}<g font-size="16" font-weight="700" fill="#182430">${txt}</g></svg>`, TXT = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const plank = (x1, y1, x2, y2, c = '#d9a866', w = 11) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#7a5228" stroke-width="${w + 3}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
// The boards after a try: a triangle if they reach, or the gap if they do not.
function boardsSvg(b) {
  const f = boardFacts(b), k = Math.min(24, 290 / f.big), W = f.big * k, L = 180 - W / 2, y = 150, end = L + W, up = f.ok ? 0 : 26, gap = (f.big - f.sum) * k;
  if (f.ok) { const ax = L + f.x * k, ay = y - f.h * k; return PIC(`${b.join(', ')} feet boards make a triangle`, plank(L, y, end, y) + plank(L, y, ax, ay, '#f0a26b') + plank(ax, ay, end, y, '#f0a26b'), TXT(180, y + 28, f.big + ' ft') + TXT((L + ax) / 2 - 12, (y + ay) / 2 - 8, f.p + ' ft', 'end') + TXT((ax + end) / 2 + 12, (y + ay) / 2 - 8, f.q + ' ft', 'start')); }
  const a = L + f.p * k, c = end - f.q * k, yy = y - up;
  return PIC(`The short boards cover ${f.sum} feet of ${f.big} feet`, plank(L, y, end, y) + plank(L + 6, yy, a - 6, yy, '#f0a26b') + plank(c + 6, yy, end - 6, yy, '#f0a26b') + (gap ? `<path d="M${a} ${yy - 14}V${yy + 12}M${c} ${yy - 14}V${yy + 12}" stroke="#b3341f" stroke-width="2.5" stroke-dasharray="4 3"/>` : ''),
    TXT(180, y + 28, f.big + ' ft') + TXT((L + a) / 2, yy - 16, f.p + ' ft') + TXT((c + end) / 2, yy - 16, f.q + ' ft') + (gap ? `<g fill="#b3341f">${TXT((a + c) / 2, yy - 38, `${f.big - f.sum} ft gap`)}</g>` : `<g fill="#b3341f">${TXT(180, yy - 40, 'They lie flat. No triangle.')}</g>`), '0 68 360 118');
}
// Triangle check: two boards are given. Pick the one third board that works.
function thirdBody(h, tip, first) {
  const [a, b, L] = THIRDS[h.third], id = qid(curPlan()), pick = s.msg[id] ? s.typed[id] : null, k = Math.min(18, 250 / b), x0 = 180 - b * k / 2, r = 55 * Math.PI / 180;
  return `<div class="ask"><b id="thirdq">Which board makes a triangle with ${a} ft and ${b} ft?</b></div>
  ${pick ? boardsSvg(thirdBoards(h, pick)) : PIC(`A ${a} foot board and a ${b} foot board. The third side is missing.`, `<path d="M${x0 + a * k * Math.cos(r)} ${160 - a * k * Math.sin(r)}L${x0 + b * k} 160" stroke="#b3341f" stroke-width="4" stroke-dasharray="8 6"/>` + plank(x0, 160, x0 + b * k, 160) + plank(x0, 160, x0 + a * k * Math.cos(r), 160 - a * k * Math.sin(r), '#f0a26b'), TXT(180, 188, b + ' ft') + TXT(x0 + a * k * Math.cos(r) / 2 - 14, 160 - a * k * Math.sin(r) / 2, a + ' ft', 'end') + `<g fill="#b3341f">${TXT(x0 + (a * k * Math.cos(r) + b * k) / 2 + 14, 150 - a * k * Math.sin(r) / 2, '? ft', 'start')}</g>`, '0 36 360 160')}
  ${tip && !pick ? `<p class="tip">${first ? '' : '<b>Hint:</b> '}${THIRD_Q.f()}</p>` : ''}<div role="group" aria-labelledby="thirdq" class="four">${L.map(x => `<button class="third" data-third="${x}" ${pick === x ? 'aria-pressed="true"' : ''}>${x} ft</button>`).join('')}</div>`;
}
function boardsBody(m) {
  const full = picks.length === 3, gap = m && full && !boardFacts(picks).ok;
  return `<div class="ask"><b>Pick 3 boards. Will they make a triangle?</b></div>
  <div role="group" aria-label="Boards" class="boards ${gap ? 'tight' : ''}">${BOARDS.map(x => `<button data-board="${x}" aria-pressed="${picks.includes(x)}" ${full && !picks.includes(x) ? 'disabled' : ''}><i style="width:${x / 12 * 100}%"></i><span>${x} ft</span></button>`).join('')}</div>${gap ? boardsSvg(picks) : '<p class="small swap2">The longest board lies flat. The two short ones must meet above it.</p>'}
  <div class="two"><button class="go" data-guess="1" ${full ? '' : 'disabled'}>Yes, a triangle!</button><button class="go" data-guess="0" ${full ? '' : 'disabled'}>No, it will not work</button></div>`;
}
// Two crossing braces with the marked angles, drawn at their true size.
function braceSvg() {
  const z = braceOf(s), v = z.a * braceX(z) + z.b, rad = Math.PI / 180, e1 = `(${term(z.a, z.b)})°`.replace(/^\((\d*x)\)/, '$1'), dir = (a, r) => [r * Math.cos(a * rad), -r * Math.sin(a * rad)];
  const arc = (cx, cy, a, b, r, c) => { const p = dir(a, r), q = dir(b, r); return `<path d="M${cx} ${cy}L${cx + p[0]} ${cy + p[1]}A${r} ${r} 0 0 0 ${cx + q[0]} ${cy + q[1]}Z" fill="${c}" stroke="#163f6b" stroke-width="1.5"/>`; };
  const say = `Two braces cross. One marked angle is ${e1}. The other is ${z.c ? `(${term(z.c, z.d)})°` : z.g + '°'}. `;
  if (z.k === 'comp') {
    const cx = 112, cy = 172, p = dir(v, 205), k = Math.min(1, 152 / -p[1]), t1 = dir(v / 2, 104), t2 = dir(v + z.g / 2, 96);
    return PIC(say + 'Together they make a square corner.', arc(cx, cy, 0, v, 62, '#fbc9a4') + arc(cx, cy, v, 90, 50, '#cfe0f2') + plank(cx, cy, cx + 200, cy) + plank(cx, cy, cx, 18) + plank(cx, cy, cx + p[0] * k, cy + p[1] * k, '#f0a26b') + `<path d="M${cx + 24} ${cy - 7}V${cy - 24}H${cx + 7}" fill="none" stroke="#163f6b" stroke-width="2.5"/>`, TXT(cx + t1[0] + 14, cy + t1[1] + 8, e1, 'start') + TXT(cx + t2[0] + 4, cy + t2[1] - 4, z.g + '°'));
  }
  const cx = 180, cy = 100, h = v / 2, r = 88 / Math.sin(h * rad), at = a => { const p = dir(a, r); return [cx + p[0], cy + p[1]]; }, vert = z.k === 'vert', e2 = z.c ? `(${term(z.c, z.d)})°` : z.g + '°';
  return PIC(say + (vert ? 'They are across from each other.' : 'They are side by side on a straight board.'), arc(cx, cy, -h, h, 44, '#fbc9a4') + (vert ? arc(cx, cy, 180 - h, 180 + h, 44, '#cfe0f2') : arc(cx, cy, h, 180 - h, 32, '#cfe0f2')) + plank(...at(h), ...at(180 + h)) + plank(...at(-h), ...at(180 - h), '#f0a26b'), TXT(cx + 56, cy + 6, e1, 'start') + (vert ? TXT(cx - 56, cy + 6, e2, 'end') : TXT(cx, cy - 46, e2)));
}
function raftSvg(help) {
  const W = roofWidth(s), R = s.rise, k = Math.min(250 / W, 110 / R), w = W * k, h = R * k, L = 180 - w / 2, y = 146, p = [180, y - h];
  return PIC(`End of the roof. The width is ${W} feet and the rise is ${R} feet. Find the slanted board.`, `<path d="M180 ${y}H${L + w}L${p}Z" fill="${help ? '#fbc9a4' : '#fff'}"/>` + plank(L, y, ...p) + plank(L, y, L + w, y) + plank(...p, L + w, y, '#f0a26b') + `<path d="M180 ${p[1] + 10}V${y - 7}" stroke="#163f6b" stroke-width="2" stroke-dasharray="6 4"/><path d="M180 ${y - 18}h11v11" fill="none" stroke="#163f6b" stroke-width="2"/><path d="M${L} ${y + 16}H${L + w}M${L} ${y + 11}v10M${L + w} ${y + 11}v10${help ? `M180 ${y + 11}v10` : ''}" stroke="#163f6b" stroke-width="1.6"/>`,
    (help ? TXT(180 + w / 4, y + 36, W / 2 + ' ft') + TXT(180 - w / 4, y + 36, W / 2 + ' ft') : TXT(180, y + 36, W + ' ft wide')) + TXT(174, y - Math.max(14, h * .3), R + ' ft', 'end') + `<g fill="#b3341f">${TXT(180 + w / 4 + 12, y - h / 2 - 12, 'rafter = ?', 'start')}</g>`);
}
const boardWords = () => `${s.boards[0]}, ${s.boards[1]} and ${s.boards[2]} ft`;
// Did they solve the numbers that were built? Older houses had one question for each part.
const known = id => { const k = tasks().findIndex(t => t.q === id && Object.keys(t.set).every(y => t.set[y] === s[y])), w = workOf(s, view); return k >= 0 && w[k] ? w[k] === 'ok' : status(s, id) === 'ok'; };
const results = (title, list) => `<div class="card"><b>${title}</b><ul>${list.map(([ok, good, bad]) => `<li class="${ok ? 'yes' : 'no'}">${ok ? good : bad + ': fix later'}</li>`).join('')}</ul></div>`;
const roofResult = () => results('Your roof math', [[status(s, 'brace') === 'ok', 'Braces: every angle fits', 'Brace angles'], [status(s, 'boards') === 'ok', `Porch triangle: ${boardWords()}`, 'Porch boards'], ...(s.track === 'A' ? [[known('raft'), `Rafter: ${num(math(s).raft)} ft`, 'Rafter']] : [])]);
/* ---------- circles: find each edge and area, then pick one ---------- */
function circCam() { const h = house(); h.circ === 'win' ? V.fly(Math.PI - .3, 1.25, 84, 5) : V.fly(.95, 1.02, 100, 3); }
const CIRC_ICON = { win: '<circle cx="20" cy="18" r="14"/><path d="M20 4V32M6 18H34"/>', pool: '<circle cx="20" cy="18" r="15"/><path d="M10 16q3-4 6 0t6 0t6 0M12 23q3-4 6 0t6 0t4 0" fill="none"/>', patio: '<circle cx="20" cy="18" r="15"/><path d="M6 12H34M6 24H34M20 3V12M14 12V24M27 12V24M20 24V33"/>', pit: '<circle cx="20" cy="18" r="15"/><path d="M20 7q9 9 5 15a6 6 0 0 1-10 0q-2-5 2-7q3-3 3-8Z"/>' };
// The part being asked about is orange: the edge or the inside. After a wrong area, the radius shows too.
function circSvg(part, help) {
  const d = across(s), cx = 180, cy = 90, r = 72, end = (x, y) => `M${x} ${y - 5}v10`;
  return PIC(`A circle ${d} feet across. ${part === 'edge' ? 'The edge is marked.' : part === 'disc' ? 'The inside is shaded.' : ''}`, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${part === 'disc' ? '#fbc9a4' : '#fff'}" stroke="${part === 'edge' ? '#e8661b' : '#163f6b'}" stroke-width="${part === 'edge' ? 7 : 2.5}"/><path d="M${cx - r} ${cy}H${cx + r}" stroke="#163f6b" stroke-width="2" stroke-dasharray="6 4"/><path d="M${cx - r} 180H${cx + r}${end(cx - r, 180)}${end(cx + r, 180)}" stroke="#163f6b" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="4" fill="#163f6b"/>${help && part === 'disc' ? `<path d="M${cx} ${cy}H${cx + r}" stroke="#e8661b" stroke-width="4"/>` : ''}`,
    TXT(cx + r + 14, 186, d + ' ft across', 'start') + (help && part === 'disc' ? TXT(cx + r / 2, cy - 10, 'radius') : ''));
}
const circResult = () => { const c = circleOf(s), m = math(s); return results(`Your ${c.n.toLowerCase()}, ${across(s)} ft across`, [[known('edge'), `${c.e}: ${num(m.edge)} ft`, c.e], [known('disc'), `${c.a}: ${num(m.disc)} sq ft`, c.a]]); };
/* ---------- siding: walls, openings, total, then pick the look ---------- */
const dots = (label, key, list, own) => `<div class="row" role="group" aria-label="${label}"><span>${label}</span>${list.map(([n, c], i) => c === own ? '' : `<button class="dot" data-set="${key}" data-v="${i}" aria-pressed="${s[key] === i}" aria-label="${n}" title="${n}" style="--c:${c || own}"></button>`).join('')}</div>`;
const SIDE_ICON = ['<path d="M4 6H36V32H4ZM4 13H36M4 19H36M4 26H36"/>', '<path d="M4 6H36V32H4ZM12 6V32M20 6V32M28 6V32"/>', '<path d="M4 6H36V32H4ZM4 19H36M18 6V19M27 19V32M12 19V32"/>', '<path d="M4 6H36V32H4ZM4 13H36M4 19H36M4 26H36M20 6V13M12 13V19M28 13V19M20 19V26M12 26V32M28 26V32"/>'];
const sidePick = () => `<div class="four" role="group" aria-label="Siding">${SIDINGS.map((x, i) => `<button data-set="sid" data-v="${i}" aria-pressed="${s.sid === i}">${drawing(SIDE_ICON[i])}${x.n}</button>`).join('')}</div>
  <div class="paint">${dots('Siding', 'sc', SIDE_COLORS, styleOf(s).side)}${dots('Door', 'dc', DOOR_COLORS, styleOf(s).door)}</div>`;
// The outline with every side length, large enough to read in a small space.
function wallSvg() {
  const [X, Z] = extent(s);
  return `<svg class="plan slim" viewBox="-18 -5.8 ${X + 36} ${Z + 12}" role="img" aria-label="Floor plan. Sides in order: ${edges(s).map(e => e.len + ' feet').join(', ')}."><polygon points="${outline(s)}" fill="#fff" stroke="#163f6b" stroke-width=".6"/><g font-size="4.8" font-weight="700" fill="#182430">${edges(s).map(e => { const side = Math.abs(e.dz) > .5, x = (e.a[0] + e.b[0]) / 2 - e.dz * 1.2, z = (e.a[1] + e.b[1]) / 2 + e.dx * 1.2; return `<text x="${x}" y="${notch(s, e) ? e.a[1] - 1 : z + (side ? 1.3 : e.dx > 0 ? 3 : 0)}" text-anchor="${side ? e.dz > 0 ? 'end' : 'start' : 'middle'}">${e.len} ft</text>`; }).join('')}</g></svg>`;
}
const triList = () => { // the end triangles for Advanced, or what to leave out
  const [p, q] = sideFacts(s).tri, high = s.roof === 'gable' || s.roof === 'shed';
  return p ? `<b>Add these end triangles</b><ul>${p[0] === q[0] ? `<li>2 triangles: base ${p[0]} ft, height ${p[1]} ft each</li>` : `<li>1 triangle: base ${p[0]} ft, height ${p[1]} ft</li><li>1 triangle: base ${q[0]} ft, height ${q[1]} ft</li>`}</ul>${two(s) ? '<p>Leave out the small triangle over the wing.</p>' : ''}` : high ? '<p>Leave out the wall above 10 ft.</p>' : '';
};
const wallInfo = () => `${wallSvg()}<div class="card list"><b>Every wall is 10 ft tall.</b><br>${triList()}</div>`;
// Did they find the area of the round window in stage 5?
const roundKnown = () => { const k = circlesFor(s).findIndex(c => c.circ === 'win' && c.dWin === s.dWin), w = s.work[5]; return k >= 0 && w[2 * k + 1] ? w[2 * k + 1] === 'ok' : status(s, 'disc') === 'ok'; };
// Every door and window is drawn, and each window has a number, so nobody has to guess how many there are.
const openWords = f => `1 door, 3 by 7 feet. ${f.n} windows, each ${WINDOWS[s.wz].w} by ${WINDOWS[s.wz].h} feet.${f.round ? ` 1 round window, ${s.dWin} feet across.` : ''}`, COUNT = (x, y, t, a = 'middle', z = 21) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${z}" font-weight="800" fill="#9b2468">${t}</text>`;
const PANE = (x, y, w, h, c, t = '', z = 13) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c}" stroke="#163f6b" stroke-width="2"/>${t ? `<text x="${x + w / 2}" y="${y + h / 2 + z * .36}" text-anchor="middle" font-size="${z}">${t}</text>` : ''}`;
function openSvg() {
  const f = sideFacts(s), z = WINDOWS[s.wz], rows = f.n > 4 ? 2 : 1, cols = Math.ceil(f.n / rows), [mid, wide] = f.round ? [178, 168] : [222, 230], k = Math.min(12, (wide - (cols - 1) * 7) / (cols * z.w), (98 - (rows - 1) * 7) / (rows * z.h)), y = 130, kd = Math.min(12, Math.max(k, 10)), W = z.w * k, H = z.h * k, r = Math.min(36, s.dWin * k / 2 + 4), dx = f.round ? 46 : 58;
  const wins = Array.from({ length: f.n }, (_, i) => { const row = Math.floor(i / cols), inRow = row === rows - 1 ? f.n - cols * (rows - 1) : cols; return PANE(mid - (inRow * (W + 7) - 7) / 2 + (i % cols) * (W + 7), y - (rows - row) * H - (rows - 1 - row) * 7, W, H, '#cfe8f7', i + 1); }).join('');
  return PIC(openWords(f), PANE(dx - 1.5 * kd, y - 7 * kd, 3 * kd, 7 * kd, doorColor(s)) + `<circle cx="${dx + kd * .9}" cy="${y - 3.4 * kd}" r="2.2" fill="#ffc928"/>` + (f.round ? `<circle cx="312" cy="${y - r}" r="${r}" fill="#cfe8f7" stroke="#163f6b" stroke-width="2"/>` : ''),
    wins + COUNT(dx, 156, '1 door') + TXT(dx, 178, '3 ft x 7 ft') + COUNT(mid, 156, `${f.n} windows`) + TXT(mid, 178, `${z.w} ft x ${z.h} ft each`) + (f.round ? COUNT(312, 156, '1 round') + TXT(312, 178, roundKnown() ? `${num(f.round)} sq ft` : `${s.dWin} ft across`) : ''), '0 24 360 164');
}
// The same thing in a small space, next to the floor plan
function openSmall() {
  const f = sideFacts(s), z = WINDOWS[s.wz], k = Math.min(6.5, (184 - (f.n - 1) * 4) / (f.n * z.w)), W = z.w * k, H = z.h * k, top = 0;
  return PIC(openWords(f), PANE(10, top + 2, 17, 38, doorColor(s)), COUNT(36, top + 18, '1 door', 'start', 19) + `<text x="36" y="${top + 36}" font-size="15.5">3 x 7 ft</text>` + (f.round ? COUNT(112, top + 18, '1 round', 'start', 19) + `<text x="112" y="${top + 36}" font-size="15.5">${s.dWin} ft across</text>` : '')
    + Array.from({ length: f.n }, (_, i) => PANE(10 + i * (W + 4), top + 79 - H, W, H, '#cfe8f7', i + 1, 12)).join('') + COUNT(10, top + 99, `${f.n} windows`, 'start', 19) + `<text x="10" y="${top + 117}" font-size="15.5">${z.w} x ${z.h} ft each</text>`, '0 0 200 122');
}
// The last step uses the two answers they already found. If one was skipped, it shows everything they need.
function totalInfo(next) { // next: the house next door, where nothing is known yet
  const m = math(s), w = next ? [] : s.work[6], f = sideFacts(s);
  return `${w[1] === 'ok' ? w[0] === 'ok' ? '' : wallSvg() : w[0] === 'ok' ? openSvg() : `<div class="low">${wallSvg()}${openSmall()}</div>`}<div class="card list${w[0] === 'ok' && w[1] === 'ok' ? ' roomy' : ''}"><ul><li>${w[0] === 'ok' ? `<b>Walls:</b> ${num(m.wall)} sq ft` : '<b>Walls:</b> perimeter x 10 ft tall'}</li><li>${w[1] === 'ok' ? `<b>Openings:</b> ${num(m.open)} sq ft` : `<b>Openings:</b> 1 door + ${f.n} windows${f.round ? ' + 1 round' : ''}`}</li></ul>${w[0] === 'ok' ? '' : triList()}</div>`;
}
const sideResult = () => results('Your siding math', [[status(s, 'side') === 'ok', `Siding: ${num(math(s).side)} sq ft`, 'Siding']]);
/* ---------- slice it: predict the shape inside each slice, then watch the cut ---------- */
// The orange sheet shows where the cut goes. After the right shape, the cut happens.
const sliceOk = () => { const w = s.work[7]; return w.some(Boolean) ? w[slicesFor(s).findIndex(c => c.id === s.cut)] === 'ok' : status(s, 'slice') === 'ok'; };
function drawSlice(h, P, play) {
  const c = cutPlan(h), house = h.cut === 'house', roof = h.cut === 'roof', ask = solving() && cheer == null ? tasks()[curPlan()] : null, on = cheer != null || (ask && ask.def.id !== 'slice') || (!solving() && sliceOk()), of = (...t) => P.filter(p => t.includes(p.tag)), top = slicesTower(h) ? [] : ['addtop'];
  const cut = roof ? ['cover'] : house ? ['floor', 'sidewall', 'sidetrim', 'cover'] : ['addwall', ...top], away = house ? ['addbase', 'addwall', 'addtop', ...(c.porch ? ['porch'] : [])] : [];
  V.put(of(...['slab', 'floor', 'sidewall', 'sidetrim', 'cover', 'porch', 'deckbase', 'deckboards', 'rail', 'circedge', 'circfill', 'addbase', ...(roof ? ['addwall', 'addtop'] : [])].filter(t => !cut.includes(t) && !away.includes(t))));
  if (on) { V.cut(of(...cut), of(...away), c.plane, play); V.put([{ mat: 'plain', col: '#e8661b', geo: c.cap }]); }
  else { V.put(of(...cut, ...away)); V.ghost([{ mat: 'ghost', col: '#e8661b', geo: c.sheet }]); }
}
const CUT_ICON = { tri: '<path d="M20 5L37 32H3Z"/>', rect: '<path d="M4 8H36V30H4Z"/>', trap: '<path d="M12 8H28L37 30H3Z"/>', pent: '<path d="M20 4L35 16V33H5V16Z"/>', hex: '<path d="M11 4H29L38 19L29 34H11L2 19Z"/>', circ: '<circle cx="20" cy="19" r="15"/>' };
const cutIcon = id => `<svg viewBox="0 0 40 38" aria-hidden="true"><g fill="#f8c9a6" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${CUT_ICON[id]}</g></svg>`;
const towerOff = () => slicesTower(s) ? '<p>The tower roof is off, so you cut only the part with straight walls.</p>' : '';
function sliceBody(h, first, tip) {
  const c = cutOf(h);
  return `<div class="ask"><b id="cutq">What shape will you see inside?</b></div><p class="where"><b>${c.n}:</b> ${c.way.toLowerCase()}, along the orange sheet.</p>${slicesTower(h) ? '<p class="small">The tower roof is off, so you cut only the straight walls.</p>' : ''}${first ? '<p class="tip">Pretend the orange sheet is a giant knife. Picture the flat side it leaves behind.</p>' : tip && !s.msg[qid(curPlan())] ? `<p class="tip"><b>Hint:</b> ${c.hint}</p>` : ''}
  <div role="group" aria-labelledby="cutq" class="four three shapes">${CUT_SHAPES.map(x => `<button data-cutshape="${x.id}" ${s.typed[qid(curPlan())] === x.id ? 'aria-pressed="true"' : ''}>${cutIcon(x.id)}${x.n}</button>`).join('')}</div>`;
}
// The flat shape with its real sizes.
function sliceSvg() {
  const c = cutOf(s), full = c.is === 'pent' ? c.h + s.rise : c.tall ? c.tall : c.is === 'hex' ? HEX.tri * 2 : c.h, wide = c.is === 'hex' ? 16 : c.w, k = Math.min((c.top != null ? 320 : 230) / wide, 128 / full), w = wide * k, h = full * k, L = 180 - w / 2, R = 180 + w / 2, y = 158, t = y - h, a = (d, say, txt) => PIC(say, `<path d="${d}" fill="#f0a26b" stroke="#163f6b" stroke-width="2.5" stroke-linejoin="round"/>`, txt), b = c.w + ' ft';
  if (c.is === 'circ') return a(`M${L} ${y - h / 2}a${w / 2} ${w / 2} 0 1 0 ${w} 0a${w / 2} ${w / 2} 0 1 0 ${-w} 0Z`, `Circle, ${b} across`, TXT(180, y + 24, b + ' across'));
  if (c.is === 'tri') return a(`M${L} ${y}H${R}L180 ${t}Z`, `Triangle, base ${b}, height ${c.h} ft`, `<path d="M180 ${t + 4}V${y}" stroke="#163f6b" stroke-width="2" stroke-dasharray="6 4"/>` + TXT(180, y + 24, b) + TXT(173, y - h * .25, c.h + ' ft', 'end'));
  if (c.is === 'pent') return a(`M${L} ${y}H${R}V${y - c.h * k}L180 ${t}L${L} ${y - c.h * k}Z`, `Pentagon, ${b} wide with walls ${c.h} ft tall. The triangle on top is ${s.rise} ft tall.`, `<path d="M${L} ${y - c.h * k}H${R}M180 ${t + 4}V${y - c.h * k}" stroke="#163f6b" stroke-width="2" stroke-dasharray="6 4"/>` + TXT(180, y + 24, b) + TXT(L - 8, y - c.h * k / 2 + 5, c.h + ' ft', 'end') + TXT(187, y - c.h * k - 7, s.rise + ' ft', 'start'));
  if (c.tall) return a(`M${L} ${y}H${R}V${t}L${L} ${y - c.h * k}Z`, `Trapezoid, ${b} wide, ${c.h} ft tall on one side and ${c.tall} ft on the other`, `<path d="M${L} ${y - c.h * k}H${R}" stroke="#163f6b" stroke-width="2" stroke-dasharray="6 4"/>` + TXT(180, y + 24, b) + TXT(L - 8, y - c.h * k / 2 + 5, c.h + ' ft', 'end') + TXT(R + 8, y - h / 2 + 5, c.tall + ' ft', 'start'));
  if (c.is === 'trap') { const q = L + c.from * k; return a(`M${L} ${y}H${R}L${q + c.top * k} ${t}H${q}Z`, `Trapezoid, ${b} on the bottom, ${c.top} ft on top, ${c.h} ft tall`, TXT(180, y + 24, b) + TXT(q + c.top * k / 2, t - 8, c.top + ' ft') + `<path d="M${q} ${t + 3}V${y}" stroke="#163f6b" stroke-width="2" stroke-dasharray="6 4"/>` + TXT(q + 8, y - h / 2 + 6, c.h + ' ft', 'start')); }
  if (c.is === 'hex') return a(`M${L} ${y - h / 2}L${L + w / 4} ${t}H${R - w / 4}L${R} ${y - h / 2}L${R - w / 4} ${y}H${L + w / 4}Z`, `Hexagon, each side ${b}`, TXT(180, y + 24, `each side ${b}`));
  return a(`M${L} ${y}H${R}V${t}H${L}Z`, `Rectangle, ${b} by ${c.h} ft`, TXT(180, y + 24, b) + TXT(L - 8, y - h / 2 + 5, c.h + ' ft', 'end'));
}
// All three slices when the stage is done. Press one to see it cut again. Older codes have only one slice.
function sliceResult() {
  const w = s.work[7], L = slicesFor(s), c = cutOf(s), ok = sliceOk();
  return `${ok ? sliceSvg() + `<p class="msg good" style="margin:0 0 8px">${c.n}, ${c.way.toLowerCase()}: ${shapeName(c.is)}.</p>` : ''}${w.some(Boolean) ? `<div class="four three" role="group" aria-label="Your slices">${L.map((x, i) => w[i] === 'ok' ? `<button data-cut="${x.id}" aria-pressed="${ok && x.id === s.cut}">${cutIcon(x.is)}Slice ${i + 1}</button>` : `<button disabled>Slice ${i + 1}:<br>fix later</button>`).join('')}</div>` : ''}`;
}
/* ---------- tour: fix flagged answers, finish the yard, then visit the neighborhood ---------- */
let inspect = false; // true while fixing an answer from the inspection list
const FLAG = { floor: 'Floor plans', deck: 'Deck shape', add: 'Addition volume', boards: 'Triangle boards', brace: 'Brace angle', raft: 'Rafter length', edge: 'Distance around your circle', disc: 'Area of your circle', side: 'Siding', slice: 'Cross sections' };
const YARD_ICON = {
  trees: '<path d="M18 22H22V34H18Z"/><circle cx="20" cy="15" r="11"/>', flowers: '<path d="M20 20V35" fill="none"/><circle cx="20" cy="8" r="5"/><circle cx="28" cy="14" r="5"/><circle cx="25" cy="23" r="5"/><circle cx="15" cy="23" r="5"/><circle cx="12" cy="14" r="5"/>', fence: '<path d="M4 14H36M4 25H36" fill="none"/><path d="M6 33V11L9 7L12 11V33ZM17 33V11L20 7L23 11V33ZM28 33V11L31 7L34 11V33Z"/>',
  dog: '<path d="M4 14L11 8H16V17H30L36 10V20L32 24V34H27V26H17V34H12V20H6Z"/>', swing: '<path d="M4 34L10 6H30L36 34M15 6V26M25 6V26" fill="none"/><path d="M13 25H27V29H13Z"/>', tree: '<path d="M17 26H23V35H17ZM8 26V14L20 5L32 14V26Z"/>', mural: '<path d="M3 7H37V32H3Z"/><path d="M7 28L15 15L23 28Z"/><circle cx="29" cy="15" r="4"/>', solar: '<path d="M10 9H36L30 31H4ZM19 9L13 31M28 9L22 31M7 20H33"/>',
  string: '<path d="M2 8Q20 24 38 8" fill="none"/><circle cx="9" cy="17" r="4"/><circle cx="20" cy="21" r="4"/><circle cx="31" cy="17" r="4"/>', path: '<path d="M20 16V35M14 35H26" fill="none"/><path d="M12 16L15 5H25L28 16Z"/>' };
const YARD_CAM = { trees: [.95, 1.05, 78, 4, 33, -19], flowers: [.35, 1.05, 66, 3, 22, 26], fence: [.6, 1, 150, 0], dog: [.25, 1.15, 56, 3, 28, 20], swing: [-.75, 1.1, 66, 4, -36, -25], tree: [.8, 1.12, 72, 8, 36, -24], mural: [-.12, 1.25, 58, 4, -40, 18], solar: [Math.PI - .5, .95, 90, 8], string: [Math.PI - .5, 1.05, 92, 4], path: [.3, 1.1, 84, 3, 0, 12] };
// The big celebration, once for each house, when every answer is right. The tour has a button to see it again.
const PARTY = KEY + '-party', partied = {};
const partyKey = () => hereKey(), rightAnswers = () => [1, 2, 3, 4, 5, 6, 7].reduce((n, k) => n + workOf(s, k).filter(x => x === 'ok').length, 0);
function party() {
  const k = partyKey(); partied[k] = 1; store({ [PARTY]: JSON.stringify({ ...table(PARTY), [k]: 1 }) });
  say(''); if (V) { V.night(1); V.festive(); V.fly(.55, 1.36, 138, 9); V.spin = V.look().level ? .5 : 0; }
  startParty({ solved: rightAnswers(), still: STILL, feat: nth > 1 && town() ? `House ${nth} is done! ${town()} is growing!` : undefined, onend() { if (V) { V.spin = 0; V.night(opt.night); homeCam(); } panel(); document.querySelector('[data-name],[data-newhouse],[data-party]')?.focus({ preventScroll: true }); } });
}
function forgetParty(k) { delete partied[k]; const p = table(PARTY); delete p[k]; store({ [PARTY]: JSON.stringify(p) }); } // a new house on this lot gets its own celebration
function tourPanel() {
  const bad = flagged(s), used = yardUsed(s), left = s.won - used, t = town();
  return `${head()}${bad.length ? `<div class="card fixes"><b>Final inspection</b><ul>${bad.map(q => `<li class="no">${FLAG[q.id]} <button data-inspect="${q.id}">Fix it now</button></li>`).join('')}</ul><p style="margin:6px 0 0"><b>Fix them all to start the big celebration!</b></p></div><button data-walk style="width:100%;margin-top:10px">Walk inside your house</button>` : `<p class="msg good" style="margin:0 0 6px">&#10003; You passed the final inspection!</p>`}
  ${bad.length || !block ? '' : t ? `<div style="margin-top:10px">${nextButton()}</div>` : '<div class="done" style="margin-top:10px"><h3>Start your own community!</h3><p>Pick a name. Then build your next house beside this one.</p><button class="go" data-name>Name our community</button></div>'}
  ${bad.length ? '' : `${s.bp ? `<h3>Your yard</h3><p>Your right answers finished the yard!</p><p><b>In your yard:</b> ${YARD.filter((_, i) => inYard(s, i)).map(y => y.n.toLowerCase()).join(', ')}.</p>` : `<h3>Finish your yard</h3><p style="margin:0 0 6px">Each right answer unlocks one item. ${left ? `You can add ${left} more.` : 'All added!'}</p>
  <div class="four yard" role="group" aria-label="Yard items">${YARD.map((y, i) => `<button data-yard="${i}" aria-pressed="${inYard(s, i)}" ${!inYard(s, i) && !left ? 'disabled' : ''}><svg viewBox="0 0 40 38" aria-hidden="true"><g fill="#f8c9a6" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${YARD_ICON[y.id]}</g></svg>${y.n}</button>`).join('')}</div>`}
  <div class="two" style="margin-top:8px"><button data-walk>Walk inside</button><button data-party>Celebrate again</button></div>${t ? `<button data-street style="width:100%;margin-top:6px">Visit ${t}</button>` : ''}`}`;
}
// After the flagged answers in a stage are fixed, go back to the inspection list.
function backToTour(id) { if (!inspect || (id && status(s, id) !== 'ok')) return false; goTo(8); if (!document.body.classList.contains('party')) say('Fixed. You unlocked a yard item!'); return true; }

/* ---------- walk inside: a finished house, from the front door ---------- */
let walk = null; // the house being walked through
function goInside(h) { if (!V) return say('3D pictures are turned off on this computer, so you cannot walk inside.'); walk = h; say(''); if (comm) V.reach(); draw(); panel(); $('stage3d').querySelector('canvas').focus({ preventScroll: true }); }
function leaveHouse() { if (walk) { walk = null; V.enter(null); } }
function drawWalk() { const home = inside(walk); V.put(siteParts(walk, true)); V.put(walkParts(walk, home)); V.enter(home); tags(); }
const PAD = [['left', 'Turn left'], ['forward', 'Forward'], ['back', 'Back up'], ['right', 'Turn right']];
function walkPanel() {
  return `<h2>Walk inside ${comm ? `House ${com.list[com.pick].nth}` : nth > 1 ? `House ${nth}` : 'your house'}</h2><p>You are at the front door. Walk in and look around.</p><div class="card list" style="font-size:17px"><b>How to move</b><ul><li>Press the arrow keys to walk and turn.</li><li>Drag the picture to look around.</li><li>Or hold the buttons under the picture.</li></ul></div>
  <button class="go" data-walkout style="width:100%;margin-top:8px">Go back outside</button><button data-restart style="width:100%;margin-top:8px">Start at the front door</button>`;
}

/* ---------- the pair's own community: their houses side by side, and an empty lot for the next one ---------- */
let comm = false, com = { list: [], pick: -1 }, screen = '', nameNo = -1, up = { nth: 2, style: 0, des: 1, bp: 1 }; // screen: 'name' while naming the community, 'next' while picking the next house. up: the next house
const houseIs = h => h.des ? styleOf(h).n : STYLES[h.style].n, upHouse = () => blueprintHouse(s.track, mathLot(home, up.nth), up.style, up.des);
const rowsOf = () => Math.ceil(Math.min(TOWN_SIZE, Math.max(1, ...com.list.map(x => x.nth)) + 1) / STREET.cols), freeLot = () => building(com.list) ? 0 : nextNo(com.list);
// The pair's finished houses on the left and right of the lot on screen
function beside() { const i = walk && comm ? com.list[com.pick].nth : screen === 'next' ? up.nth : s && block ? nth : 0, L = i ? lots() : {}, at = k => { const h = decode(L[houseKey(block, home, k)] || ''); return h && finished(h) ? h : null; }; return i ? [i % STREET.cols !== 1 ? at(i - 1) : null, i % STREET.cols ? at(i + 1) : null] : []; }
const wide = () => rowsOf() > 1 ? STREET.cols : Math.max(1, ...com.list.map(x => x.nth)) + 1, middle = () => streetSpot(0)[0] + (wide() - 1) * STREET.w / 2; // how many lots across are in use, and the middle of them
function streetCam() { const r = rowsOf(); V.fly(.17, .98, r > 1 ? 520 + r * 75 : 190 + wide() * 66, 0, middle(), (r - 1) * STREET.d / 2 + 12); }
const lotCam = () => { const [x, z] = streetSpot(com.list[com.pick].nth - 1); V.fly(.5, 1.08, 122, 3, x, z); };
const streetTags = () => { if (!V) return; const tag = (n, t, c) => { const [x, z] = streetSpot(n - 1); return { p: new TH.Vector3(x, 1, z + 37), t, c }; }, free = freeLot(); labels = com.list.map((x, i) => tag(x.nth, 'House ' + x.nth, i === com.pick ? 'free' : 'wall')); if (free) labels.push({ ...tag(free, 'Your next lot', 'free') }); tags(); };
function drawStreet() {
  const rows = rowsOf(), all = [], w = STREET.cols * STREET.w, slab = (x, y, z, a, b, c, mat = 'plain') => all.push({ mat, col: c, geo: box(a, 1, b, x, y - .5, z) }), free = freeLot();
  slab(0, -.05, 0, 2600, 2600, '#a9c98c', 'ground');
  for (let r = 0; r < rows; r++) { const z = r * STREET.d + LOT[1] / 2; slab(0, .02, z + 3, w + 60, 5, '#d5d2ca'); slab(0, .03, z + 18, w + 60, 25, '#5f666c'); for (let i = -Math.floor(w / 40); i <= w / 40; i++) slab(i * 20, .08, z + 18, 8, .7, '#f3d36b'); }
  for (let i = 0; i < (rows - 1) * STREET.cols + wide(); i++) { const [x, z] = streetSpot(i); slab(x, 0, z, LOT[0], LOT[1], '#86bf6b', 'ground'); if (i === free - 1) slab(x, .04, z, 60, 44, '#cdb086', 'ground'); }
  com.list.forEach(({ nth, h }) => { const [x, z] = streetSpot(nth - 1); for (const p of [...builtParts(h), ...lotParts(h)]) { p.geo.translate(x, 0, z); all.push(p); } });
  if (hasModel('oakfar')) for (let i = 0; i < 26; i++) all.push(...modelParts(i % 3 ? 'oakfar' : 'ashfar', (i - 12.5) * 27 + 9 * Math.sin(i * 5), -74 - 26 * Math.abs(Math.sin(i * 2.3)), -.1, undefined, { turn: i * 1.9, size: 1.1 + .5 * Math.abs(Math.sin(i * 3.1)), leaf: ['#78a04e', '#86ab55', '#6f9649', '#93b25c'][i % 4] })); // woods behind the street
  V.put(all); V.sign(town(), middle(), (rows - 1) * STREET.d + LOT[1] / 2 + 48, 24 * wide(), 6 * wide()); streetTags();
}
function pickLot(i) { com.pick = i; panel(); streetTags(); if (V) { V.spin = 0; i < 0 ? streetCam() : lotCam(); } }
// Go on with the house that is not done, or start the next one
function nextButton(F = mine()) { const b = building(F), n = nextNo(F); return b ? `<button class="go wide" data-open="${b.nth}">Keep building House ${b.nth}</button>` : n ? `<button class="go wide" data-newhouse>Build House ${n}</button>` : `<p class="msg good"><b>Your community is full! You built all ${TOWN_SIZE} houses.</b></p>`; }
function streetPanel() {
  const x = com.list[com.pick], h = x?.h, n = com.list.length;
  return `<h2>${town()}</h2>${h ? `<div class="done" style="margin:0 0 12px"><h3>House ${x.nth}: ${houseIs(h)}</h3><p style="margin:0">${SHAPES.find(z => z.id === h.shape).n} floor, ${num(math(h).floor)} square feet.${h.stage > 2 && stageDone(h, 3) ? ` ${ADDS[h.track].find(z => z.id === h.add).n}, ${num(math(h).add)} cubic feet.` : ''}${finished(h) ? '' : ` Now building: ${STAGES[stageNow(h) - 1]}.`}</p>${finished(h) ? `<div class="two"><button data-walk>Walk inside</button><button data-open="${x.nth}">Go to this house</button></div>` : ''}</div>` : `<p>This is your community. ${n === 1 ? 'Your first house is here!' : `You have ${n} houses here.`} Click a house to visit it.</p>`}
  ${nextButton(com.list)}
  <h3>Your houses</h3><div class="lots" role="group" aria-label="Your houses">${com.list.map((z, i) => `<button data-house="${i}" aria-pressed="${i === com.pick}">House ${z.nth}</button>`).join('')}</div>
  <div class="two" style="margin-top:14px"><button data-alllots ${h ? '' : 'disabled'}>See every house</button><button data-name>Change the name</button></div>`;
}
function leaveTown() { screen = ''; if (comm) { comm = false; if (V) V.reach(); } }
function street(on) {
  leaveHouse(); screen = ''; comm = on; if (on) com = { list: mine(), pick: -1 }; say(''); if (V) { V.spin = 0; V.reach(...(on ? [Math.max(330, rowsOf() * 75 + 230), (rowsOf() - 1) * STREET.d / 2] : [])); }
  panel(); draw(); if (V) on ? streetCam() : !s ? CAMS.Corner() : deckOpen() ? CAMS.Above() : homeCam();
}
function enterTown(h) { s = h; tips = {}; view = stageNow(h); mode = 'pick'; inspect = false; start(); opt.sizes = 0; street(true); keep(); }
function openScreen(which) { leaveHouse(); leaveTown(); screen = which; say(''); if (V) V.spin = 0; panel(); draw(); if (V) which === 'name' ? V.fly(.12, 1.32, 140, 9, -14) : CAMS.Corner(); }
function namePanel() {
  const t = town(), used = new Set(families().filter(x => x.id !== houseKey(block, home)).map(x => x.name).filter(Boolean)); // two communities on one computer never share a name
  return `<h2>Name your community</h2><p>${t ? 'Pick a new name.' : 'Your first house is done! What will you call the place where you build?'}</p>
  <div class="names" role="group" aria-label="Community names">${TOWN_NAMES.map((n, i) => `<button data-tname="${i}" aria-pressed="${i === nameNo}" ${used.size < TOWN_NAMES.length - 1 && used.has(n) ? 'disabled title="Another community on this computer has this name"' : ''}>${n}</button>`).join('')}</div>
  <button class="go wide" data-townok ${nameNo < 0 ? 'disabled' : ''}>${nameNo < 0 ? 'Pick a name first' : `${t ? 'Change it to' : 'Start'} ${TOWN_NAMES[nameNo]}!`}</button><div class="links"><button data-cancel>Go back</button></div>`;
}
function nextPanel() {
  const F = mine(), has = i => F.some(x => x.h.style === up.style && x.h.des === i);
  return `<h2>Build House ${up.nth}</h2><h3 style="margin-top:4px">1. Pick a house style</h3><div class="styles tight">${STYLES.map((x, i) => `<button data-nstyle="${i}" aria-pressed="${up.style === i}">${x.n}</button>`).join('')}</div>
  <h3>2. Pick a design</h3><div class="picks plain" role="group" aria-label="Designs">${DESIGNS[up.style].map((x, i) => `<button data-des="${i + 1}" aria-pressed="${up.des === i + 1}">${icon(blueprintHouse(s.track, mathLot(home, up.nth), up.style, i + 1))}<span><b>${x.n}${has(i + 1) ? ' (built)' : ''}</b>${blueprintText(x.bp, s.track)}</span><i style="background:linear-gradient(${x.side} 50%,${x.roof} 50% 80%,${x.door} 80%)"></i></button>`).join('')}</div>
  <h3>3. How do you want to build?</h3><div class="two"><button data-nbp="1" aria-pressed="${!!up.bp}">Follow this blueprint</button><button data-nbp="0" aria-pressed="${!up.bp}">Choose our own floor plan</button></div>
  <div class="onward"><button data-cancel>Go back</button><button class="go wide" data-beginnext>Start building House ${up.nth}!</button></div>`;
}

/* ---------- panel ---------- */

function panel(focus) {
  $('mode').textContent = comm ? `Back to House ${nth}` : 'Our community'; $('mode').hidden = !!walk || !!screen || !s || !(comm || town());
  $('rail').innerHTML = s && !comm && !screen ? STAGES.map((n, i) => `<button data-view="${i + 1}" ${i + 1 > s.stage || i + 1 > BUILT_SO_FAR ? 'disabled' : ''} ${view === i + 1 ? 'aria-current="step"' : ''} class="${questions(s, i + 1).some(q => status(s, q.id) === 'later') ? 'fix' : i + 1 < s.stage && i < 7 && stageDone(s, i + 1) ? 'done_' : ''}"><span>${n}</span></button>`).join('') : '';
  $('lot').innerHTML = s && !comm && !screen ? `<b>${town() || 'Your house'}</b><span>${town() ? `House ${nth}, ` : ''}${s.track === 'A' ? 'Advanced' : 'Regular'}</span>` : ''; savedNote();
  $('tools').innerHTML = V && walk ? PAD.map(([k, t]) => `<button data-go="${k}">${t}</button>`).join('') + `<button data-opt="night" aria-pressed="${!!opt.night}">Evening</button>` : V ? (comm ? [] : camList()).map(c => `<button data-cam="${c}">${c}</button>`).join('') + `<button data-spin aria-pressed="${!!V.spin}">Walk around</button>` + (s && !comm && !screen ? `<button data-opt="sizes" aria-pressed="${!!opt.sizes}">Sizes</button>` : '') + `<button data-opt="night" aria-pressed="${!!opt.night}">Evening</button>` : '';
  if (s && !walk && !comm && !screen && view < 8) document.body.dataset.look = view; else delete document.body.dataset.look;
  $('panel').innerHTML = walk ? walkPanel() : screen === 'name' ? namePanel() : screen ? nextPanel() : comm ? streetPanel() : !s ? startPanel() : view === 8 ? tourPanel() : solving() ? taskPanel() : donePanel();
  if (focus) { $(focus)?.focus(); } else $('panel').scrollTop = 0;
}
// Pick up where they left off, or start new
function savedPanel(S) {
  const now = x => { const h = x.F[x.F.length - 1], n = x.F.length, at = finished(h.h) ? '' : STAGES[stageNow(h.h) - 1]; return `${h.h.track === 'A' ? 'Advanced' : 'Regular'}. ${n > 1 || x.name ? `${n} ${n === 1 ? 'house' : 'houses'}. ` : ''}${at ? `Now building: ${at}` : x.name ? 'Ready for the next house' : 'Finished'}`; }, title = x => x.name || `${houseIs(x.F[0].h)} house`, gone = S.find(x => x.id === form.wipe);
  if (gone) { const n = gone.F.length, last = gone.F[n - 1], all = n > 1 ? `all ${n} houses` : 'the house'; return `<h2>Erase ${title(gone)}?</h2><p>This erases ${all}. You cannot undo it.</p><button class="go wide" data-wipe="no">No, keep ${n > 1 ? 'them' : 'it'}</button>${n > 1 && !finished(last.h) ? `<button data-dropone="${gone.id}" style="width:100%;margin-top:10px">Erase only House ${last.nth}</button>` : ''}<button data-over="${gone.id}" style="width:100%;margin-top:10px">Yes, erase ${all}</button>`; }
  return `<h2>${form.wipe ? 'Erase which one?' : 'Welcome back!'}</h2><p>${form.wipe ? 'Pick the one to erase.' : 'Pick yours to keep building.'}</p>
  <div class="saves">${S.map((x, i) => `<button ${form.wipe ? `data-wipe="${x.id}"` : `data-save="${x.id}"${i ? '' : ' data-resume'}`}><b>${title(x)}</b><span>${now(x)}</span></button>`).join('')}</div>
  ${form.wipe ? '<button data-wipe="no" style="width:100%">Go back</button>' : '<button class="go wide" data-fresh="1">Start a new house</button><div class="links"><button data-wipe="pick">Erase a saved one</button></div>'}`;
}
function startPanel() {
  recall(); const S = families(); if (S.length && !form.fresh) return savedPanel(S);
  return `<h2>Build a house together</h2><p>Get the math right and watch it go up!</p>
  <h3>1. Pick your track</h3><div class="two"><button data-track="R" aria-pressed="${form.track === 'R'}">Regular</button><button data-track="A" aria-pressed="${form.track === 'A'}">Advanced</button></div>
  <h3>2. How do you want to build?</h3><div class="two"><button data-bp="0" aria-pressed="${!form.bp}">Design our own</button><button data-bp="1" aria-pressed="${!!form.bp}">Follow a blueprint</button></div>
  <h3>3. ${form.bp ? 'Pick a blueprint' : 'Pick a house style'}</h3><div class="styles">${STYLES.map((x, i) => `<button data-style="${i}" aria-pressed="${form.style === i}"><i style="background:linear-gradient(90deg,${x.side} 50%,${x.roof} 50% 80%,${x.door} 80%)"></i>${x.n}</button>`).join('')}</div>${form.bp ? `<p class="bpnote"><b>${STYLES[form.style].n}:</b> ${blueprintText(BLUEPRINTS[form.style], form.track || 'R')}</p>` : ''}
  <p class="bad msg" id="err" role="alert"></p><div class="onward">${S.length ? '<button data-fresh="0">Go back</button>' : ''}<button class="go wide" data-begin>Start building!</button></div>`;
}
const head = () => view < 8 ? banner() : `<h2>${view}. ${STAGES[view - 1]}</h2>`;
function donePanel() {
  const m = math(s), fix = questions(s, view).some(q => status(s, q.id) === 'later'), good = t => `<p class="msg good" style="margin:0 0 10px">${t}</p>`;
  const show = [() => planSvg() + (known('floor') ? good(`Your floor is ${num(m.floor)} square feet.`) : ''), () => deckSvg() + (checkDeck(s).ok ? good(`Your deck: ${deckIs(s).toLowerCase()}.`) : ''), () => addSvg() + (known('add') ? good(`Your addition holds ${num(m.add)} cubic feet.`) : ''), roofResult, circResult, sideResult, sliceResult][view - 1]();
  return `${head()}${show}${fix ? `<p class="fixme"><b>You have ${view === 1 ? 'a floor plan' : view === 7 ? 'a slice' : view === 2 ? 'a rule card' : 'a question'} to fix later.</b> <button data-fix>Fix it now</button></p>` : ''}
  <div class="done"><h3>${INFO[view].built}</h3><p>${view === 1 ? 'Spin it around and check your work!' : !fix ? INFO[view].why : 'Turn the house and look around.'}</p><button class="go" data-next>Next stage: ${STAGES[view]}</button></div>
  ${s.bp || view === 7 ? '' : `<p style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0"><button data-pick>Change my ${THING[view]}</button>${view === 4 ? ` <button data-try="${PORCH}">New porch boards</button>` : ''}</p>`}`;
}

/* ---------- actions ---------- */
function say(t, ms = 6000) { $('note').textContent = t; $('note').hidden = !t; clearTimeout(say.t); if (t) say.t = setTimeout(() => say(''), ms); }
function begin() { [block, home] = form.spot; nth = 1; forgetParty(hereKey()); openHouse(newHouse(form.track, home, form.style, form.bp)); keep(); }
const stageNow = h => { let n = 1; while (n < Math.min(h.stage, BUILT_SO_FAR) && stageDone(h, n)) n++; return n; }; // the stage to go back to
function goTo(n) { // move to a stage
  for (let k = 1; k < n; k++) if (!stageDone(s, k)) return say(`Finish your ${THING[k]} first.`);
  leaveHouse(); leaveTown(); if (n === 8) unlockYard(s); inspect = false; say(''); view = n; mode = 'pick'; start(); opt.sizes = 0; if (V) V.spin = 0; panel(); draw(); if (V) deckOpen() ? CAMS.Above() : homeCam(); keep();
  if (n === 8 && !flagged(s).length && !partied[partyKey()] && !table(PARTY)[partyKey()]) party();
}
function openHouse(h) { leaveHouse(); leaveTown(); s = h; view = 1; const n = stageNow(s); tips = {}; inspect = false; if (n > 1) return goTo(n); mode = 'pick'; start(); opt.sizes = stageDone(s, 1) ? 0 : 1; if (V) V.spin = 0; panel(); draw(); if (V) stageDone(s, 1) ? CAMS.Corner() : V.fly(.25, .75, 100, 0); }
function claim(id) { const a = houseAt(id), F = family(a.block, a.lot), x = F[F.length - 1]; block = a.block; home = a.lot; nth = x.nth; return x; } // the pair is back. Take their newest house
function newHouseScreen() { up = { nth: nextNo(), style: (s.style + 1) % 5, des: 1, bp: 1 }; openScreen('next'); }
function redesign(f) { f(); panel(); draw(); keep(); }
function built() { mode = 'pick'; cheer = null; opt.sizes = 0; if (V) homeCam(); panel(); draw(true); keep(); }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  // Buttons are redrawn after a choice, so put the keyboard back on the same one.
  const back = sel => document.querySelector(sel)?.focus({ preventScroll: true });
  if (d.track || d.style || d.bp) { if (d.track) form.track = d.track; else if (d.bp) form.bp = +d.bp; else form.style = +d.style; if (!d.track || form.bp) draw(); panel(); back(d.bp ? `[data-bp="${d.bp}"]` : d.track ? `[data-track=${d.track}]` : `[data-style="${d.style}"]`); }
  else if (b.id === 'full') fullScreen();
  else if (b.id === 'mode' || 'street' in d) street(!comm);
  else if ('name' in d) { nameNo = TOWN_NAMES.indexOf(town()); openScreen('name'); }
  else if (d.tname) { nameNo = +d.tname; panel('ok'); draw(); back(`[data-tname="${d.tname}"]`); }
  else if ('townok' in d) { const first = !town(); setTown(nameNo); street(true); keep(); say(first ? `Welcome to ${town()}! The empty lot next door is yours too.` : `Your community is now called ${town()}.`); }
  else if ('newhouse' in d) newHouseScreen();
  else if (d.nstyle) { up.style = +d.nstyle; up.des = 1; panel('ok'); draw(); back(`[data-nstyle="${d.nstyle}"]`); }
  else if (d.des) { up.des = +d.des; panel('ok'); draw(); back(`[data-des="${d.des}"]`); }
  else if (d.nbp) { up.bp = +d.nbp; panel('ok'); back(`[data-nbp="${d.nbp}"]`); }
  else if ('beginnext' in d) { const h = newHouse(s.track, mathLot(home, up.nth), up.style, up.bp, up.des); nth = up.nth; forgetParty(hereKey()); openHouse(h); keep(); }
  else if ('cancel' in d) town() ? street(true) : goTo(8);
  else if (d.open) { const x = mine().find(z => z.nth === +d.open); if (x) { keep(); nth = x.nth; openHouse(x.h); keep(); } }
  else if ('party' in d) party();
  else if ('walk' in d) goInside(comm ? com.list[com.pick].h : s);
  else if ('restart' in d) V.enter(V.walk.home);
  else if ('walkout' in d) { const i = com.pick; leaveHouse(); if (comm) { street(true); pickLot(i); } else goTo(8); }
  else if (d.go) { } // walking buttons work while they are held down
  else if (d.house) { pickLot(+d.house); back(`[data-house="${d.house}"]`); }
  else if ('alllots' in d) { pickLot(-1); back('[data-house]'); }
  else if (d.yard) { const i = +d.yard, y = YARD[i].id; s.yard ^= 1 << i; const on = inYard(s, i); stay(panel); draw(on && y); if (V && on) V.fly(...YARD_CAM[y]); say(on && (y === 'string' || y === 'path') && !opt.night ? 'Press Evening to see your lights glow.' : ''); back(`[data-yard="${i}"]`); keep(); }
  else if (d.inspect) { const q = Q.find(x => x.id === d.inspect); goTo(q.st); if (view !== q.st) return; inspect = true; mode = 'fix'; const k = laterTask(s, view, q.id); start(k < 0 ? null : k); panel('ans'); draw(); if (V) deckOpen() ? CAMS.Above() : homeCam(); }
  else if (d.dropone) { const x = claim(d.dropone); erase([x.nth]); form = newForm(); const F = mine(), p = F[F.length - 1]; nth = p.nth; s = p.h; view = stageNow(s); mode = 'pick'; start(); keep(); town() ? newHouseScreen() : openHouse(s); }
  else if (d.over) { claim(d.over); erase(mine().map(x => x.nth)); if (town()) setTown(-1); store({ [KEY]: '', [HERE]: '' }); block = 0; form = newForm(); panel(); }
  else if (d.save) { const x = claim(d.save); town() && finished(x.h) ? enterTown(x.h) : openHouse(x.h); keep(); }
  else if ('fresh' in d) { form = { ...newForm(), fresh: d.fresh === '1' }; panel(); draw(); }
  else if ('begin' in d) { if (form.track) begin(); else { $('err').textContent = 'Pick Regular or Advanced first.'; back('[data-track]'); } }
  else if (d.wipe) { form.wipe = d.wipe === 'no' ? '' : d.wipe; panel(); }
  else if (d.cam) { V.spin = 0; CAMS[d.cam](); $('tools').querySelector('[data-spin]').setAttribute('aria-pressed', 'false'); }
  else if ('spin' in d) { V.spin = V.spin ? 0 : 1; V.dirty = 1; b.setAttribute('aria-pressed', !!V.spin); }
  else if (d.opt) { opt[d.opt] = opt[d.opt] ? 0 : 1; b.setAttribute('aria-pressed', !!opt[d.opt]); if (d.opt === 'night') V.night(opt.night); else draw(); }
  else if (d.try) { if (stageDone(s, view) && mode !== 'edit') mode = 'fix'; opt.sizes = view === 1 && mode !== 'fix' ? 1 : 0; start(+d.try); taskShow(); }
  else if (d.tip) { tips[qid(+d.tip)] = 1; if (view === 2) stay(panel); else panel('ans'); }
  else if (d.skip) { const i = +d.skip; if (view === 2) s.drawn[i] = [...(deckFacts(bench.deck).real ? bench.deck : DECK0)]; delete s.msg[qid(i)]; taskDone(s, view, i, 'later'); start(); taskShow(); }
  else if ('nextplan' in d) {
    const k = mode === 'fix' ? laterTask(s, view) : -1; start(k < 0 ? null : k);
    if (view === 7 && mode !== 'fix' && curPlan() < 0) { const w = s.work[7].slice(0, 3).lastIndexOf('ok'); buildStage(s, 7, { cut: slicesFor(s)[w < 0 ? 2 : w].id }); s.cut = slicesFor(s)[w < 0 ? 2 : w].id; mode = 'pick'; opt.sizes = 0; panel(); draw(); if (V) homeCam(); return keep(); }
    if (mode === 'fix' && k < 0 && !questions(s, view).some(q => status(s, q.id) === 'later')) { if (backToTour()) return; mode = 'pick'; }
    taskShow();
  }
  else if (d.choose) { plan = optionsFor(s, view)[+d.choose]; panel(); draw(); if (V && view === 5) circCam(); back(`[data-choose="${d.choose}"]`); }
  else if ('buildplan' in d) { buildStage(s, view, plan); built(); }
  else if (d.roof) { plan.roof = d.roof; panel(); draw(); back(`[data-roof=${d.roof}]`); }
  else if (d.rise) { plan.rise = +d.rise; panel(); draw(); back(`[data-rise="${d.rise}"]`); }
  else if (d.board) { const x = +d.board; picks = picks.includes(x) ? picks.filter(y => y !== x) : [...picks, x].sort((p, q) => p - q); delete s.msg[qid(PORCH)]; panel(); back(`[data-board="${x}"]`); }
  else if (d.guess) {
    const yes = d.guess === '1', f = boardFacts(picks), id = qid(PORCH);
    if (yes && f.ok) { const had = stageDone(s, 4), b = [...picks]; s.boards = b; solved(PORCH); if (had) { s.pass.boards = { ok: true, key: keyOf(s, 'boards') }; panel('on'); keep(); } return; }
    said = !yes && !f.ok ? 'good' : 'bad'; s.msg[id] = boardMsg(picks, yes) + (f.ok ? '' : ' Now find 3 boards that work.'); if (said === 'bad') s.tries[id] = (s.tries[id] || 0) + 1; panel(); back(`[data-guess="${d.guess}"]`);
  }
  else if (d.cut) { s.cut = d.cut; panel(); draw(true); keep(); if (V) homeCam(); back(`[data-cut=${d.cut}]`); }
  else if (d.third) {
    const i = curPlan(), id = qid(i), n = s.tries[id] || 0, x = +d.third, r = checkThird(trial(i), x); if (r.ok) { delete s.typed[id]; return solved(i); }
    s.tries[id] = n + 1; s.typed[id] = x; s.msg[id] = r.msg; said = 'bad'; panel(); back(`[data-third="${x}"]`);
  }
  else if (d.cutshape) {
    const i = curPlan(), id = qid(i), n = s.tries[id] || 0, r = checkCut(trial(i), d.cutshape); if (r.ok) { delete s.typed[id]; return solved(i); }
    s.tries[id] = n + 1; s.typed[id] = d.cutshape; s.msg[id] = `${NOPE[n % 3]} ${r.msg}`; panel(); back(`[data-cutshape=${d.cutshape}]`);
  }
  else if (d.set) { redesign(() => { s[d.set] = +d.v; }); back(`[data-set=${d.set}][data-v="${d.v}"]`); }
  else if ('math' in d) {
    if (stageDone(s, view)) { mode = 'pick'; opt.sizes = 0; panel(); draw(); if (V) homeCam(); } // nothing changed, so the answers still count
    else { mode = 'math'; panel(); draw(); if (V) homeCam(); }
  }
  else if ('next' in d) { s.stage = Math.max(s.stage, view + 1); goTo(view + 1); }
  else if ('checkdeck' in d) {
    const i = curPlan(), id = qid(i), r = checkDeck(bench); marks = true; sel = null;
    if (r.ok) {
      s.drawn[i] = [...bench.deck]; const swap = mode === 'fix' && s.card === bench.card; solved(i);
      if (swap) { s.deck = [...s.drawn[i]]; s.pass.deck = { ok: !s.work[2].includes('later'), key: keyOf(s, 'deck') }; panel('on'); keep(); } // the deck they built was the one to fix
    } else { const n = s.tries[id] || 0; s.tries[id] = n + 1; s.msg[id] = `${NOPE[n % 3]} ${r.msg}`; stay(panel); back('[data-checkdeck]'); }
  }
  else if ('pick' in d) { say(''); mode = stageDone(s, view) ? 'edit' : 'pick'; start(); opt.sizes = view === 1 ? 1 : 0; taskShow(); }
  else if ('unfix' in d) { delete s.msg[qid(curPlan())]; if (inspect) return goTo(8); mode = 'pick'; start(); panel(); draw(); if (V) homeCam(); }
  else if ('fix' in d) { mode = 'fix'; const k = laterTask(s, view); start(k < 0 ? null : k); taskShow(); }
  else if (d.view) goTo(+d.view);
});
// Walking: arrow keys or W A S D, or hold a button.
const KEYS = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', w: 'forward', s: 'back', a: 'left', d: 'right' }, keyGo = e => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener('keydown', e => { const k = walk && !e.ctrlKey && !e.metaKey && !e.altKey && keyGo(e); if (k) { e.preventDefault(); V.go.add(k); } });
addEventListener('keyup', e => { const k = V && keyGo(e); if (k) V.go.delete(k); });
document.addEventListener('pointerdown', e => { const b = walk && e.target.closest('[data-go]'); if (b) { e.preventDefault(); V.go.add(b.dataset.go); } });
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => V?.go.clear());
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-go]')) e.preventDefault(); }); // a long touch should not open a menu
// Deck corners move three ways: drag, click a corner then click a spot, or arrow keys.
let drag = null, moved = false, in3d = false;
const spot = e => { if (in3d) { const p = V.ground(e, 1.2), [X, Z] = extent(s); return p ? [p.x + X / 2, -p.z - Z / 2] : deckPts(bench.deck)[drag]; } const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('deckplan').getScreenCTM().inverse()); return [p.x, -p.y]; };
function drop() { if (drag == null) return; if (moved) sel = null; drag = null; if (deckOpen()) deckRefresh(); }
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-grab]');
  if (g && !e.button) { e.preventDefault(); in3d = true; drag = sel = +g.dataset.grab; moved = false; V.spin = 0; V.tw = null; V.onspin(); deckRefresh(); try { $('stage3d').setPointerCapture(e.pointerId); } catch { } return; } // a letter on the 3D deck
  in3d = false; const svg = e.target.closest('svg.live'); if (!svg || e.button) return; e.preventDefault();
  const [x, y] = spot(e), far = deckPts(bench.deck).map(p => Math.hypot(p[0] - x, p[1] - y)), i = far.indexOf(Math.min(...far));
  try { svg.setPointerCapture(e.pointerId); } catch { }
  if (far[i] <= 1.6 || (sel == null && far[i] <= 3.5)) { drag = i; moved = false; sel = i; deckRefresh(); } // pick up this corner
  else if (sel != null) { drag = sel; moved = true; moveCorner(sel, x, y); } // put the picked corner here
});
addEventListener('pointermove', e => {
  if (drag == null) return; if (!e.buttons || !$('deckplan')) return drop(); // the button was let go outside the window
  const was = bench.deck.join(); moveCorner(drag, ...spot(e)); if (bench.deck.join() !== was) moved = true;
});
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, drop);
document.addEventListener('keydown', e => {
  const c = e.target.closest?.('[data-corner]'), a = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (!c || !a) return;
  e.preventDefault(); const i = +c.dataset.corner, [x, y] = deckPts(bench.deck)[i]; moveCorner(i, x + a[0], y + a[1]); document.querySelector(`[data-corner="${i}"]`).focus({ preventScroll: true });
});
document.addEventListener('submit', e => {
  e.preventDefault(); const d = e.target.dataset;
  if (d.plan) {
    const i = +d.plan, id = qid(i), t = tasks()[i], raw = $('ans').value, a = parse(t.q === 'brace' ? raw.replace(/^\s*x\s*=/i, '') : raw), n = s.tries[id] || 0; s.typed[id] = raw;
    if (a == null) { s.msg[id] = 'Type one number, like 100.'; return panel('ans'); }
    const r = check(trial(i), t.def, a); if (r.ok) return solved(i);
    s.tries[id] = n + 1; s.msg[id] = `${NOPE[n % 3]} ${r.msg}`; panel('ans'); $('ans').select();
  }
});

try { V = makeView($('stage3d')); V.onpick = e => { if (!comm) return; const p = V.ground(e, 3); if (!p) return; const at = [...Array(TOWN_SIZE)].findIndex((_, k) => { const [x, z] = streetSpot(k); return Math.abs(p.x - x) < LOT[0] / 2 && Math.abs(p.z - z) < LOT[1] / 2; }) + 1, i = com.list.findIndex(x => x.nth === at); if (i >= 0) pickLot(i); else if (at && at === freeLot()) newHouseScreen(); }; $('stage3d').querySelector('canvas').tabIndex = -1; V.onspin = () => document.querySelector('[data-spin]')?.setAttribute('aria-pressed', 'false'); if (!STILL) V.spin = 1; }
catch (err) { console.error(err); V = null; say('3D pictures are turned off on this computer. You can still do every stage.', 60000); }
panel(); draw();
if (location.hash.length > 1) { // opened by the Full screen button inside a website
  let h = null; try { h = JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch { } history.replaceState(null, '', location.href.split('#')[0]);
  if (h?.L) { big = !!window.opener; takeIn(h); const c = decode(lots()[h.k] || ''); if (c && houseAt(h.k)) { ({ block, lot: home, nth } = houseAt(h.k)); openHouse(c); keep(); } else panel(); say('Press Full screen again to fill the whole screen.', 12000); }
}
}
