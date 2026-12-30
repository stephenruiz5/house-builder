// The big finish: fireworks, confetti and a huge "Congratulations!" over the finished house.
// It only draws on top of the page. app.js decides when it starts and what happens after.
"use strict";
const PARTY_SKILLS = ['Area and perimeter', 'Quadrilaterals', 'Volume', 'Angles', 'Triangles', 'Circles', 'Surface area', 'Cross sections'];

// solved: how many questions they got right. onend: called once, when they close it. still: no moving parts, for people who turned motion off.
function startParty({ solved, still, onend, feat = 'You built a whole house with math!' }) { // feat: the line under the big word
  const el = document.createElement('div'), word = 'CONGRATULATIONS!'; el.id = 'party'; if (still) el.className = 'still';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Congratulations! Your house is finished.');
  el.innerHTML = `<canvas></canvas><canvas></canvas><div class="cheers"><h2 aria-label="Congratulations!">${[...word].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}</h2><p class="feat">${feat}</p></div>
  <div class="proud"><p class="count"><b>${still ? solved : 0}</b> questions solved</p><ul>${PARTY_SKILLS.map((x, i) => `<li style="--i:${i}">${x}</li>`).join('')}</ul><p class="grit">That took real hard work. Be proud of it!</p><button class="go" id="partyend">See our finished house</button></div>`;
  document.body.append(el); document.body.classList.add('party'); const rest = [...document.body.children].filter(x => x !== el && x.tagName !== 'SCRIPT'); rest.forEach(x => { x.inert = true; });
  let live = true; const [fire, paper] = el.querySelectorAll('canvas'), num = el.querySelector('.count b');
  const end = () => { if (!live) return; live = false; removeEventListener('keydown', key); removeEventListener('resize', fit); el.remove(); document.body.classList.remove('party'); rest.forEach(x => { x.inert = false; }); onend(); }, key = e => { if (e.key === 'Escape') end(); };
  const fit = () => { for (const c of [fire, paper]) { c.width = innerWidth; c.height = innerHeight; } }; fit(); addEventListener('keydown', key); addEventListener('resize', fit);
  el.querySelector('#partyend').addEventListener('click', end); el.querySelector('#partyend').focus({ preventScroll: true }); if (still) return end;

  const g = fire.getContext('2d'), p = paper.getContext('2d'), R = (a, b) => a + (b - a) * Math.random(), pick = l => l[Math.floor(Math.random() * l.length)], TAU = 2 * Math.PI;
  const COLS = [['#ffd24a', '#fff3c4'], ['#ff5d73', '#ffd0d6'], ['#57d3ff', '#e0f7ff'], ['#8dff7a', '#e9ffd9'], ['#c98bff', '#f1e0ff'], ['#ff9a3d', '#ffe6c2']];
  let sparks = [], rockets = [], bits = [], t = 0, next = .2, last = performance.now(), begun = last, easy = 1, slow = 0, big = false, thrown = false;
  // The outline of a house, for the special burst
  const HOUSE = [[-1, 1], [1, 1], [1, -.1], [1.3, -.1], [0, -1.25], [-1.3, -.1], [-1, -.1], [-1, 1]], along = k => { const n = HOUSE.length - 1, a = Math.floor(k * n), f = k * n - a, q = HOUSE[a], w = HOUSE[Math.min(n, a + 1)]; return [q[0] + (w[0] - q[0]) * f, q[1] + (w[1] - q[1]) * f]; };
  const launch = (kind, x, y) => rockets.push({ x: (x ?? R(.1, .9)) * fire.width, y: fire.height * .62, to: (y ?? R(.1, .4)) * fire.height, kind: kind || pick(['ball', 'ball', 'ring', 'willow', 'two']), col: pick(COLS) });
  const burst = r => {
    const S = Math.min(fire.width, fire.height), n = Math.round({ ball: 84, ring: 54, willow: 70, two: 96, house: 130 }[r.kind] * easy), turn = R(0, TAU), tilt = R(.35, 1), other = pick(COLS);
    for (let i = 0; i < n; i++) {
      let vx, vy, life = R(1, 1.7), fall = .16, c = r.col, a = i / n * TAU + turn, v = S * .38 * Math.sqrt(R(.05, 1));
      if (r.kind === 'ring') { const X = Math.cos(a), Y = Math.sin(a) * tilt; vx = X * S * .42; vy = Y * S * .42; } else if (r.kind === 'house') { const [X, Y] = along(i / n); vx = X * S * .34; vy = Y * S * .34; life = R(1.9, 2.3); fall = .05; c = COLS[0]; }
      else { if (r.kind === 'willow') { life = R(1.8, 2.7); fall = .3; c = COLS[0]; v *= .85; } if (r.kind === 'two' && i % 2) { v = S * .17; c = other; } vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
      sparks.push({ x: r.x, y: r.y, vx, vy, t: 0, life, fall: fall * S, c, w: r.kind === 'house' ? 3.4 : R(1.8, 3.2) });
    }
  };
  const confetti = () => { for (let i = 0; i < 150 * easy; i++) bits.push({ x: R(0, paper.width), y: R(-.9, -.02) * paper.height, vy: R(120, 240), sway: R(0, TAU), spin: R(3, 9), w: R(7, 13), h: R(5, 9), c: pick(COLS)[0] }); };
  const count = () => { const k = Math.max(0, Math.min(1, (t - 2.7) / 1.8)); num.textContent = Math.round(solved * (1 - (1 - k) ** 3)); };
  const frame = now => {
    if (!live) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); slow = now - last > 48 ? slow + 1 : Math.max(0, slow - 1); last = now; if (slow > 20) { easy = Math.max(.35, easy * .6); slow = 0; } // fewer sparks on a slow computer
    t = (now - begun) / 1000; count(); // the show keeps real time, even on a slow computer
    if (!thrown && t > .9) { thrown = true; confetti(); }
    next -= dt; if (next < 0) { launch(); if (t < 12 && Math.random() < .4) launch(); next = t < 12 ? R(.3, .65) : R(1, 2); }
    if (!big && t > 5) { big = true; launch('house', .5, .36); for (const x of [.12, .26, .74, .88]) launch('willow', x, .2); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 7.5)})`; g.fillRect(0, 0, fire.width, fire.height); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    rockets = rockets.filter(r => { const y = r.y; r.y -= Math.max(fire.height * .12, (r.y - r.to) * 3) * dt; g.strokeStyle = '#ffe2a0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(r.x, y + 6); g.lineTo(r.x, r.y); g.stroke(); if (r.y > r.to + 6) return true; burst(r); return false; });
    sparks = sparks.filter(q => { q.t += dt; if (q.t > q.life) return false; const x = q.x, y = q.y, drag = Math.exp(-1.7 * dt); q.vx *= drag; q.vy = q.vy * drag + q.fall * dt; q.x += q.vx * dt; q.y += q.vy * dt; const k = 1 - q.t / q.life; g.globalAlpha = Math.min(1, k * 1.7) * (k < .4 ? R(.45, 1) : 1); g.strokeStyle = q.t < .16 ? q.c[1] : q.c[0]; g.lineWidth = q.w * (.5 + .5 * k); g.beginPath(); g.moveTo(x, y); g.lineTo(q.x, q.y + .1); g.stroke(); return true; }); g.globalAlpha = 1;
    if (bits.length) { p.clearRect(0, 0, paper.width, paper.height); bits = bits.filter(b => { b.sway += dt * 2.2; b.y += b.vy * dt; b.x += Math.sin(b.sway) * 45 * dt; p.fillStyle = b.c; p.save(); p.translate(b.x, b.y); p.rotate(b.sway); p.scale(1, Math.cos(b.sway * b.spin * .5)); p.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); p.restore(); return b.y < paper.height + 20; }); if (!bits.length) p.clearRect(0, 0, paper.width, paper.height); }
  };
  for (const x of [.22, .78]) launch('ball', x, .24); requestAnimationFrame(frame); return end;
}
