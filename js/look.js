// How everything looks: noise, textures, normal maps, light, shadows, reflections and grass.
// scene.js builds the pieces. This file only changes how they are drawn.
// LEVEL: 2 = everything. 1 = no ambient occlusion, less grass. 0 = plainest, for slow computers.
// The game starts at a level that suits the computer and steps down by itself if it runs slowly. ?look=0, 1 or 2 fixes the level.
const LOOK = { ref: { value: null }, refMat: { value: new THREE.Matrix4() }, sky: { value: new THREE.Color('#cfe6f2') }, rim: { value: new THREE.Color('#fff0d6') }, rimK: { value: .22 } };
const SUN_DIR = new THREE.Vector3(55, 90, 70).normalize(), WATER_Y = .28;

// Noise that repeats without a seam: 256 x 256, four layers.
const NOISE = (() => {
  const S = 256, out = new Float32Array(S * S); let q = 11; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (const [cells, amp] of [[8, .5], [16, .26], [32, .15], [64, .09]]) {
    const g = Float32Array.from({ length: cells * cells }, rnd), k = S / cells, f = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / k, Y = y / k, a = X | 0, b = Y | 0, u = f(X - a), v = f(Y - b), c = (a + 1) % cells, d = (b + 1) % cells; out[y * S + x] += amp * ((g[b * cells + a] * (1 - u) + g[b * cells + c] * u) * (1 - v) + (g[d * cells + a] * (1 - u) + g[d * cells + c] * u) * v); }
  }
  return (x, y) => out[(y & 255) * 256 + (x & 255)];
})();
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// One texture and its normal map. f(x, y) gives [brightness 0 to 1, height 0 to 1] for each dot.
function skinTex(f, ru, rv, bump) {
  const S = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, a = mk(), b = mk(), ga = a.getContext('2d'), gb = b.getContext('2d'), A = ga.createImageData(S, S), B = gb.createImageData(S, S), H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const [s, h] = f(x, y), i = y * S + x, v = Math.max(0, Math.min(255, s * 255)); H[i] = h; A.data[i * 4] = A.data[i * 4 + 1] = A.data[i * 4 + 2] = v; A.data[i * 4 + 3] = 255; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const at = (p, q) => H[(q & 255) * S + (p & 255)], i = (y * S + x) * 4, nx = (at(x - 1, y) - at(x + 1, y)) * bump, ny = (at(x, y + 1) - at(x, y - 1)) * bump, l = Math.hypot(nx, ny, 1); B.data[i] = (nx / l * .5 + .5) * 255; B.data[i + 1] = (ny / l * .5 + .5) * 255; B.data[i + 2] = (1 / l * .5 + .5) * 255; B.data[i + 3] = 255; }
  ga.putImageData(A, 0, 0); gb.putImageData(B, 0, 0);
  const t = c => { const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(ru, rv); q.anisotropy = 4; return q; }, map = t(a), normalMap = t(b); map.colorSpace = THREE.SRGBColorSpace; return { map, normalMap };
}

// Four painted twigs, each with many small leaves. Every card on a tree shows one of them. The model gives the green.
function leafTex() {
  const S = 512, Q = S / 2, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = S; let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  const leaf = (x, y, a, l, v) => {
    const w = l * (.27 + .08 * r()), tone = k => { const t = Math.min(255, v * k); return `rgb(${t * .97 | 0},${t | 0},${t * .86 | 0})`; }, side = d => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, d * w * 1.25, l * .66, d * w, l, 0); g.closePath(); };
    g.save(); g.translate(x, y); g.rotate(a); side(1); g.fillStyle = tone(1.04); g.fill(); side(-1); g.fillStyle = tone(.86); g.fill();
    g.strokeStyle = tone(1.24); g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .92, 0); g.stroke(); g.lineWidth = .7; g.strokeStyle = tone(.72); for (const d of [-1, 1]) for (const k of [.28, .48, .66]) { g.beginPath(); g.moveTo(l * k, 0); g.lineTo(l * (k + .14), d * w * .55); g.stroke(); } g.restore();
  };
  for (let n = 0; n < 4; n++) {
    g.save(); g.beginPath(); g.rect((n & 1) * Q + 3, (n >> 1) * Q + 3, Q - 6, Q - 6); g.clip(); g.translate((n & 1) * Q + Q / 2, (n >> 1) * Q + Q - 14);
    const twig = (x, y, a, l, w, deep) => { // a: the way it grows. Up is -90 degrees.
      const N = deep ? 6 : 4; g.strokeStyle = '#8d7a5e'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); const pts = [[x, y]]; let A = a; for (let i = 0; i < N; i++) { A += (r() - .5) * .3; x += Math.cos(A) * l / N; y += Math.sin(A) * l / N; pts.push([x, y]); g.lineTo(x, y); } g.stroke();
      if (deep) for (let i = 1; i < N; i++) twig(...pts[i], a + (i % 2 ? 1 : -1) * (.75 + .3 * r()), l * (.5 - .045 * i), w * .6, 0);
      pts.forEach(([X, Y], i) => { if (i) for (const d of [-1, 1]) leaf(X, Y, A + d * (.55 + .5 * r()), 30 + 15 * r(), 168 + 62 * r()); }); leaf(x, y, A, 40, 215);
    };
    twig(0, 0, -Math.PI / 2 + (r() - .5) * .2, 178, 4.5, 1); g.restore();
  }
  const d = new Uint8Array(g.getImageData(0, 0, S, S).data.buffer); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 24) { d[i] = 184; d[i + 1] = 190; d[i + 2] = 163; } // clear spots get a leaf color too, so edges stay clean far away
  const t = new THREE.DataTexture(d, S, S); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// Blocks in rows, each row shifted over by half. Gives [which block, distance to the joint in dots].
const blocks = (x, y, w, h) => { const r = Math.floor(y / h), X = (x + (r % 2) * w / 2) & 255, c = Math.floor(X / w), u = X - c * w, v = y - r * h; return [r * 31 + c, Math.min(u, w - u, v, h - v)]; };
function makeMats() {
  const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, N = NOISE;
  // Lap siding: four boards up, 8 ft across. The bottom of each board stands out and casts a line.
  const lap = skinTex((x, y) => { const r = y >> 6, v = (y & 63) / 63, end = Math.abs(((x + [0, 150, 70, 210][r]) & 255) - 128) < 1, g = N(x, y * 6 + r * 40), under = step(.9, 1, v); return [.93 + .1 * (g - .5) - .34 * under - (end ? .16 : 0) + .02 * (r % 2), v * .8 - under * .9 + g * .12 - (end ? .4 : 0)]; }, .125, .4, 2.4);
  const batten = skinTex((x, y) => { const u = x & 127, on = step(48, 51, u) - step(72, 75, u), side = u > 74 && u < 82 ? 1 - (u - 74) / 8 : 0, g = N(x * 6, y); return [.91 + .1 * (g - .5) + .05 * on - .26 * side, on + g * .14]; }, .3, .125, 1.8);
  const stone = skinTex((x, y) => { const w = (N(x + 60, y) - .5) * 11, z = (N(x, y + 90) - .5) * 11, [id, e] = blocks((x + w + 256) & 255, (y + z + 256) & 255, 64, 32), k = step(1, 5.5, e), g = N(x * 3, y * 3); return [(.6 + k * (.2 + .17 * hash(id))) * (.86 + .28 * g), k * (.75 + .25 * hash(id + 5)) + g * .4]; }, .2, .25, 2.6);
  const brick = skinTex((x, y) => { const [id, e] = blocks(x, y, 32, 16), k = step(.6, 2.4, e), g = N(x * 4, y * 4); return [(.73 + k * (.1 + .16 * hash(id))) * (.9 + .2 * g), k + g * .35]; }, .3, .36, 1.7);
  const shingle = skinTex((x, y) => { const r = y >> 5, w = 32, X = (x + (r % 2) * 16) & 255, id = r * 31 + (X >> 5), u = X & 31, v = (y & 31) / 31, gap = u < 2 ? 1 : 0, g = N(x * 5, y * 5), low = step(.86, 1, v); return [(.76 + .2 * hash(id)) * (.82 + .36 * g) * (1 - .4 * gap) * (1 - .38 * low), v * .8 + hash(id + 3) * .25 - gap * .7 - low * .9 + g * .35]; }, .15, .15, 1.9);
  const boards = skinTex((x, y) => { const r = y >> 6, v = y & 63, e = Math.min(v, 63 - v), end = ((x + r * 97) & 255) < 2, k = step(0, 2.5, e) * (end ? 0 : 1), g = N(x + r * 60, y * 7 + r * 31), ring = .5 + .5 * Math.sin((N(x, y + r * 70) * 34)); return [(.56 + .34 * k + .05 * hash(r + 9)) * (.88 + .16 * g + .07 * ring), k + g * .25]; }, .14, .25, 1.6);
  const grass = skinTex((x, y) => { const g = N(x * 4, y * 4), b = N(x * 2 + 80, y * 2 + 30), s = N(x * 7 + 9, y * 3); return [.72 + .3 * g + .16 * (b - .5) + .1 * (s - .5), g * .7 + s * .5]; }, .12, .12, 2.2);
  const fine = skinTex((x, y) => { const g = N(x * 3, y * 3); return [1, g]; }, .25, .25, .7);
  // Bark: long plates that run up the trunk, with deep cracks between them and short cracks across.
  const bark = skinTex((x, y) => { const w = (N(x * 2 + 40, y) - .5) * 70, a = Math.abs(N(x * 4 + w + 512, y + 30) - .5), b = Math.abs(N(x * 3 + 512 - w, y * 2 + 140) - .5), c = Math.abs(N(x * 2 + 77, y * 5 + w + 512) - .5), up = step(0, .085, a) * (.45 + .55 * step(0, .06, b)), g = N(x * 7, y * 3 + 11), k = up * (.72 + .28 * step(0, .035, c)); return [(.34 + .56 * k) * (.78 + .42 * g), k + g * .3]; }, 1, 1, 3.4);
  const m = (o, look) => dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: THREE.DoubleSide, ...o }), look);
  return {
    lap: m({ ...lap }), batten: m({ ...batten }), stone: m({ ...stone, roughness: .95 }), brick: m({ ...brick, roughness: .95 }), shingle: m({ ...shingle, roughness: .96 }), boards: m({ ...boards, roughness: .68 }), bark: m({ ...bark, roughness: 1 }), leaf: m({ map: leafTex(), alphaTest: .42, roughness: .74 }, 'LEAF'), ground: m({ ...grass, roughness: 1 }, 'GROUND'),
    plain: m({ normalMap: fine.normalMap, roughness: .8 }), water: m({ roughness: .1, metalness: 0 }, 'WATER'), panel: m({ roughness: .16, metalness: .5 }, 'SMOOTH'), glass: m({ roughness: .08, metalness: .35, emissive: new THREE.Color('#ffc861'), emissiveIntensity: 0 }, 'SMOOTH'),
    ghost: m({ transparent: true, opacity: .55, depthWrite: false }, 'SMOOTH'), pane: m({ transparent: true, opacity: .42, roughness: .15, depthWrite: false }, 'SMOOTH')
  };
}

// Adds noise in world space, a soft rim of light (fresnel) and, for water, the mirror image.
const GLSL = `varying vec3 vWP; uniform vec3 uRim; uniform float uRimK; uniform sampler2D uRef; uniform mat4 uRefMat; uniform vec3 uSkyC;
float hN(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hN(i),hN(i+vec3(1,0,0)),f.x),mix(hN(i+vec3(0,1,0)),hN(i+vec3(1,1,0)),f.x),f.y),mix(mix(hN(i+vec3(0,0,1)),hN(i+vec3(1,0,1)),f.x),mix(hN(i+vec3(0,1,1)),hN(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
function dress(mat, look = 'SOLID') {
  mat.defines = { STANDARD: '', ['LOOK_' + look]: '' };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRim: LOOK.rim, uRimK: LOOK.rimK, uRef: LOOK.ref, uRefMat: LOOK.refMat, uSkyC: LOOK.sky });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpL = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      wpL = instanceMatrix * wpL;
      #endif
      vWP = (modelMatrix * wpL).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 np = vWP + 700.;
      #ifdef LOOK_GROUND
      diffuseColor.rgb = mix(vColor.rgb * .87, diffuseColor.rgb, clamp(1.35 - length(vViewPosition) / 150., .12, 1.)); // hides the repeating pattern far away
      { float far = clamp(1.25 - length(vViewPosition) / 260., 0., 1.), big = vN(np * vec3(.045, 0., .045)) * .6 + vN(np * vec3(.13, 0., .13)) * .4, mid = vN(np * vec3(.6, 0., .6)), green = step(diffuseColor.r, diffuseColor.g);
        diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.74, .82, .68), vec3(1.14, 1.02, .92), big), mix(.35, 1., green));
        diffuseColor.rgb *= 1. + far * (.26 * (mid - .5) + .22 * (vN(np * vec3(3.1, 0., 3.1)) - .5));
        diffuseColor.rgb *= 1. + green * .035 * smoothstep(-.25, .25, sin(vWP.x * .52)); }
      #elif defined(LOOK_LEAF)
      { vec2 tx = vMapUv * 512.; float mip = max(0., .5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))))); diffuseColor.a *= 1. + mip * .3; } // keeps the leaves full far away
      { float hue = vN(np * .5); diffuseColor.rgb *= mix(vec3(.86, .92, .9), vec3(1.14, 1.04, .84), hue) * (.88 + .24 * vN(np * 1.9)); }
      #elif defined(LOOK_SOLID)
      diffuseColor.rgb *= .9 + .13 * vN(np * .55) + .08 * vN(np * vec3(2.6, 1.7, 2.6));
      #endif`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef LOOK_LEAF
      normal = normalize(vNormal); // both sides of a leaf catch the same light
      #endif
      #ifdef LOOK_GRASS
      normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
      #endif
      #ifdef LOOK_WATER
      vec2 rip = vec2(vN(vWP * vec3(1.1, 0., 1.6) + 40.) - .5, vN(vWP * vec3(1.6, 0., 1.1) + 90.) - .5) + .5 * vec2(vN(vWP * vec3(3.3, 0., 2.7) + 9.) - .5, vN(vWP * vec3(2.7, 0., 3.3) + 60.) - .5);
      normal = normalize((viewMatrix * vec4(normalize(vec3(rip.x * .22, 1., rip.y * .22)), 0.)).xyz);
      #endif`).replace('#include <opaque_fragment>', `
      float fr = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
      #ifdef LOOK_LEAF
      outgoingLight += diffuseColor.rgb * uRim * uRimK * .55; // sun glowing through the leaves
      #endif
      #ifdef LOOK_SOLID
      outgoingLight += uRim * uRimK * pow(fr, 3.5) * (.35 + diffuseColor.rgb);
      #endif
      #ifdef LOOK_WATER
      { vec4 q = uRefMat * vec4(vWP, 1.); vec4 m = texture2D(uRef, q.xy / q.w + rip * .022); vec3 seen = m.rgb + uSkyC * (1. - m.a); outgoingLight = mix(outgoingLight, seen, clamp(.16 + .84 * pow(fr, 2.6), 0., .92)); }
      #endif
      #include <opaque_fragment>`);
  };
  return mat;
}

// Cascaded shadows: three shadow maps from one sun. The closest is the sharpest. Each spot uses the best map that covers it.
{
  const C = THREE.ShaderChunk, t = C.lights_fragment_begin, a = t.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = t.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (a >= 0 && b > a) {
    const info = 'getDirectionalLightInfo( directionalLight, directLight );', RE = t.slice(a, b).match(/RE_Direct\( directLight[^;]+;/)[0], get = i => `getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] )`, edge = i => `max( abs( vDirectionalShadowCoord[ ${i} ].x - .5 ), abs( vDirectionalShadowCoord[ ${i} ].y - .5 ) )`;
    C.lights_fragment_begin = t.slice(0, a) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
      DirectionalLight directionalLight = directionalLights[ 0 ]; ${info}
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
      if ( receiveShadow ) {
        float e0 = ${edge(0)}, e1 = ${edge(1)}, lit = 1.;
        if ( e0 < .48 ) { lit = ${get(0)}; if ( e0 > .42 ) lit = mix( lit, ${get(1)}, ( e0 - .42 ) / .06 ); }
        else if ( e1 < .48 ) { lit = ${get(1)}; if ( e1 > .42 ) lit = mix( lit, ${get(2)}, ( e1 - .42 ) / .06 ); }
        else lit = ${get(2)};
        directLight.color *= lit;
      }
      #elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if ( receiveShadow ) directLight.color *= ${get(0)};
      #endif
      ${RE}
      #if NUM_DIR_LIGHTS > NUM_DIR_LIGHT_SHADOWS && NUM_DIR_LIGHT_SHADOWS > 0
      directionalLight = directionalLights[ NUM_DIR_LIGHT_SHADOWS ]; ${info}
      ${RE}
      #endif
    #endif
    ` + t.slice(b);
  }
}
function makeSuns(scene, size) {
  const list = [0, 1, 2].map(() => { const l = new THREE.DirectionalLight('#fff3dc', 2.6); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -.0005; scene.add(l, l.target); return l; }), keys = ['', '', ''];
  return {
    list, set: (k, c) => { for (const l of list) { l.intensity = k; l.color.set(c); } },
    // Fit the three maps around the spot you are looking at. True if any of them moved, so shadows must be drawn again.
    fit(x, z, dist, far, farZ) {
      const q = r => 1.35 ** Math.round(Math.log(r) / Math.log(1.35)), r2 = far, r1 = Math.min(q(dist * .5), far), r0 = Math.min(q(dist * .22), r1); let moved = false;
      [[r0, x, z], [r1, x, z], [r2, 0, farZ]].forEach(([r, X, Z], i) => {
        const g = r / 6, a = i < 2 ? Math.round(X / g) * g : X, b = i < 2 ? Math.round(Z / g) * g : Z, key = [r, a, b].map(v => v.toFixed(2)).join(); if (key === keys[i]) return; keys[i] = key; moved = true;
        const l = list[i], c = l.shadow.camera, d = Math.max(130, r * 1.6); l.target.position.set(a, 4, b); l.position.copy(SUN_DIR).multiplyScalar(d).add(l.target.position); l.target.updateMatrixWorld(); l.updateMatrixWorld();
        const w = r * 1.12; Object.assign(c, { left: -w, right: w, top: w, bottom: -w, near: 1, far: d * 2 }); c.updateProjectionMatrix(); l.shadow.normalBias = .02 + .05 * r / 62;
      }); return moved;
    }
  };
}

// A small sky for windows, water and metal to reflect
function skyMap(R) {
  const g = new THREE.SphereGeometry(50, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), top = new THREE.Color('#5fa5dd'), mid = new THREE.Color('#eef6f8'), low = new THREE.Color('#7f9c63'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; k.copy(mid).lerp(y > 0 ? top : low, Math.min(1, Math.abs(y) * (y > 0 ? 1.5 : 5))); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const s = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), P = new THREE.PMREMGenerator(R); s.add(new THREE.Mesh(g, m)); const t = P.fromScene(s).texture; g.dispose(); m.dispose(); P.dispose(); return t;
}

// Planar reflections: draw the scene again from under the water, looking up, and paint that on the pool.
function makeMirror(R, size) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 0 }), mc = new THREE.PerspectiveCamera(), dir = new THREE.Vector3(), at = new THREE.Vector3(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(); LOOK.ref.value = rt.texture;
  return (scene, cam, hide) => {
    if (cam.position.y < WATER_Y + .1) return;
    cam.getWorldDirection(dir); mc.position.copy(cam.position); mc.position.y = 2 * WATER_Y - cam.position.y; at.copy(cam.position).add(dir); at.y = 2 * WATER_Y - at.y; mc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mc.up.y *= -1; mc.lookAt(at); mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix); mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    LOOK.refMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    // Leave out everything below the water
    pl.set(new THREE.Vector3(0, 1, 0), -WATER_Y).applyMatrix4(mc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = mc.projectionMatrix.elements;
    q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); LOOK.ref.value = null; R.setRenderTarget(rt); R.clear(); R.render(scene, mc); R.setRenderTarget(null); LOOK.ref.value = rt.texture; hide.forEach((o, i) => { o.visible = was[i]; });
  };
}

// Ambient occlusion: draw the scene, find corners and gaps from the depth, darken them, then apply ACES color.
function makeAO(R) {
  const size = new THREE.Vector2(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), S = new THREE.Scene(), vs = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'; quad.frustumCulled = false; S.add(quad);
  const find = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vs, uniforms: { tD: { value: rt.depthTexture }, uP: { value: new THREE.Matrix4() }, uI: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } }, fragmentShader: `
    varying vec2 vUv; uniform sampler2D tD; uniform mat4 uP, uI; uniform vec2 uPx;
    vec3 at(vec2 u){vec4 c=uI*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return c.xyz/c.w;}
    void main(){
      if(texture2D(tD,vUv).r>=.99999){gl_FragColor=vec4(1.);return;}
      vec3 p=at(vUv),r=at(vUv+vec2(uPx.x,0.))-p,l=p-at(vUv-vec2(uPx.x,0.)),t=at(vUv+vec2(0.,uPx.y))-p,b=p-at(vUv-vec2(0.,uPx.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float R=2.6,s=min(R*uP[1][1]*.5/-p.z,.12),turn=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),sum=0.;
      for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,a=turn+float(i)*2.4;vec3 v=at(vUv+vec2(cos(a)*uPx.x/uPx.y,sin(a))*s*k)-p;float d=dot(v,v);sum+=max(0.,dot(v,n)-.012-.0011*-p.z)/(d+.12)*max(0.,1.-d/(R*R));}
      gl_FragColor=vec4(vec3(clamp(1.-sum*.21,0.,1.)),1.);
    }` });
  const join = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: vs, uniforms: { tC: { value: rt.texture }, tA: { value: ao.texture }, tD: { value: rt.depthTexture }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() } }, fragmentShader: `
    varying vec2 vUv; uniform sampler2D tC,tA,tD; uniform vec2 uPx,uNF;
    float z(vec2 u){float d=texture2D(tD,u).r;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
    void main(){
      vec4 c=texture2D(tC,vUv); float z0=z(vUv),a=0.,w=0.;
      for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 u=vUv+(vec2(float(x),float(y))+.5)*uPx;float k=1./(1e-3+abs(z(u)-z0)/z0*60.+.05);a+=texture2D(tA,u).r*k;w+=k;}
      a=pow(a/w,1.35); float al=max(c.a,1e-4); gl_FragColor=vec4(c.rgb/al*mix(vec3(.10,.12,.2),vec3(1.),a),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a);
    }` });
  return (scene, cam) => {
    R.getDrawingBufferSize(size); if (rt.width !== size.x || rt.height !== size.y) { rt.setSize(size.x, size.y); ao.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2)); find.uniforms.uPx.value.set(1 / size.x, 1 / size.y); join.uniforms.uPx.value.set(1 / ao.width, 1 / ao.height); }
    R.setRenderTarget(rt); R.clear(); R.render(scene, cam); find.uniforms.uP.value.copy(cam.projectionMatrix); find.uniforms.uI.value.copy(cam.projectionMatrixInverse); join.uniforms.uNF.value.set(cam.near, cam.far);
    quad.material = find; R.setRenderTarget(ao); R.render(S, cam2); quad.material = join; R.setRenderTarget(null); R.render(S, cam2);
  };
}

// Instanced grass: thousands of small tufts drawn in one go, plus a few wildflowers and pebbles. None grow under something you built.
function makeTurf(scene, level) {
  const W = 220, H = 160, mask = new Uint8Array(W * H), one = new THREE.Matrix4(), e = new THREE.Euler(), qt = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  const build = (n, geo, look, tint, scale, seed) => {
    const g = new THREE.InstancedMesh(geo, dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), look), n); g.receiveShadow = true; g.castShadow = false; g.frustumCulled = false; g.count = 0; scene.add(g);
    let q = seed; const r = () => (q = q * 16807 % 2147483647) / 2147483647, c = new THREE.Color(), M = new Float32Array(n * 16), K = new Float32Array(n * 3), cell = new Int32Array(n); r(); r();
    for (let i = 0; i < n; i++) { const x = (r() - .5) * 109, z = (r() - .5) * 79, k = scale(r); one.compose(pos.set(x, 0, z), qt.setFromEuler(e.set(0, r() * 6.283, 0)), sc.set(k, k * (.75 + r() * .5), k)).toArray(M, i * 16); tint(c, r, x, z); K.set([c.r, c.g, c.b], i * 3); cell[i] = Math.floor((z + 40) * 2) * W + Math.floor((x + 55) * 2); }
    g.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); return { g, M, K, cell, n };
  };
  const mesh = (pts, cols) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); return g; };
  const bp = [], bc = []; for (let i = 0; i < 4; i++) { const a = i * 1.9, x = Math.cos(a) * .16, z = Math.sin(a) * .16, dx = Math.cos(a + 1.4) * .05, dz = Math.sin(a + 1.4) * .05, h = .42 + .14 * (i % 3); bp.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.1, h, z * 2.1); bc.push(.62, .68, .55, .62, .68, .55, 1.15, 1.18, .95); }
  const fp = [], fc = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = a + .8; fp.push(0, .5, 0, Math.cos(a) * .26, .56, Math.sin(a) * .26, Math.cos(b) * .26, .56, Math.sin(b) * .26); fc.push(1, .8, .3, 1, 1, 1, 1, 1, 1); } fp.push(-.03, 0, 0, .03, 0, 0, 0, .5, 0); fc.push(.3, .5, .2, .3, .5, .2, .3, .5, .2);
  const stone = new THREE.IcosahedronGeometry(.3, 0); stone.scale(1.2, .5, 1); stone.setAttribute('color', new THREE.BufferAttribute(new Float32Array(stone.attributes.position.count * 3).fill(1), 3));
  const patch = (x, z) => NOISE(Math.floor(x * 2 + 300), Math.floor(z * 2 + 300));
  const sets = [build([2600, 8000, 15000][level], mesh(bp, bc), 'GRASS', (c, r, x, z) => c.set('#80ab60').multiplyScalar(.66 + .5 * patch(x, z) + .16 * r()), r => .7 + .6 * r(), 77), build(90, mesh(fp, fc), 'GRASS', (c, r) => c.set(['#ffffff', '#ffe08a', '#e9c4f2'][Math.floor(r() * 3)]), r => .8 + .5 * r(), 501), build(46, stone, 'SOLID', (c, r) => c.set('#b5b0a5').multiplyScalar(.7 + .4 * r()), r => .5 + .8 * r(), 903)];
  const show = on => sets.forEach(s => { s.g.visible = on; });
  // Mark every half-foot square that has something low on it
  const mark = a => { for (let i = 0; i < a.length; i += 9) {
    const y0 = Math.min(a[i + 1], a[i + 4], a[i + 7]), y1 = Math.max(a[i + 1], a[i + 4], a[i + 7]); if (y1 <= .03 || y0 > 1) continue;
    const ax = (a[i] + 55) * 2, az = (a[i + 2] + 40) * 2, bx = (a[i + 3] + 55) * 2, bz = (a[i + 5] + 40) * 2, cx = (a[i + 6] + 55) * 2, cz = (a[i + 8] + 40) * 2, x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - .3)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) + .3)), z0 = Math.max(0, Math.floor(Math.min(az, bz, cz) - .3)), z1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz) + .3)), D = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (Math.abs(D) < .02 || (x1 - x0) * (z1 - z0) < 5) { if (x1 - x0 < 5 && z1 - z0 < 5) for (let z = z0; z <= z1; z++) mask.fill(1, z * W + x0, z * W + x1 + 1); continue; }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const px = x + .5 - ax, pz = z + .5 - az, u = (px * (cz - az) - pz * (cx - ax)) / D, v = (pz * (bx - ax) - px * (bz - az)) / D; if (u > -.04 && v > -.04 && u + v < 1.04) mask[z * W + x] = 1; }
  } };
  return {
    show, meshes: sets.map(s => s.g),
    grow(world) {
      mask.fill(0); world.traverse(o => { if (o.isMesh) mark(o.geometry.attributes.position.array); });
      for (const s of sets) { let k = 0; const m = s.g.instanceMatrix.array, c = s.g.instanceColor.array; for (let i = 0; i < s.n; i++) if (!mask[s.cell[i]]) { m.set(s.M.subarray(i * 16, i * 16 + 16), k * 16); c.set(s.K.subarray(i * 3, i * 3 + 3), k * 3); k++; } s.g.count = k; s.g.instanceMatrix.needsUpdate = s.g.instanceColor.needsUpdate = true; }
    },
    thin(k) { sets[0].g.count = Math.floor(sets[0].g.count * k); }
  };
}

// The best level to start with. A basic Chromebook starts at 1.
function startLevel(R) {
  const ask = new URLSearchParams(location.search).get('look'); if (/^[012]$/.test(ask ?? '')) return { level: +ask, fixed: true };
  const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), name = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
  return { level: /swiftshader|llvmpipe|software|basic render/i.test(name) ? 0 : (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4 || matchMedia('(pointer: coarse)').matches ? 1 : 2, fixed: false };
}
