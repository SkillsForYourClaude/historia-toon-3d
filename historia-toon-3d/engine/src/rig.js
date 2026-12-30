// 2D puppet rig. Everything is drawn with Canvas2D in head-diameter units (HD = 1):
// origin = ground between the feet, x right, y DOWN (so the head centre sits near y = -2.42).
// drawChar(ctx, spec, pose) is pure: same spec + pose -> same picture.
export const INK = '#1f0361';            // measured in the references: the line is indigo, never black
export const SKIN = '#fbf4f6';
const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
const mixP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
let LW = .024;                            // ink width in HD

// ---------- colour ----------
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => lerp(v, B[i], k))); };
export const dark = (c, k = .25) => mix(c, '#1a0650', k);   // shade goes towards indigo, not towards black
export const light = (c, k = .25) => mix(c, '#fff8ee', k);
const rgba = (c, a) => { const h = hex(c); return `rgba(${h[0]},${h[1]},${h[2]},${a})`; };

// ---------- primitives ----------
function spline(c, P, closed = true, k = .5) {           // Catmull-Rom through points
  const n = P.length, g = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  c.moveTo(...P[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2), s = k / 3 * 2;
    c.bezierCurveTo(b[0] + (d[0] - a[0]) * s / 2, b[1] + (d[1] - a[1]) * s / 2, d[0] - (e[0] - b[0]) * s / 2, d[1] - (e[1] - b[1]) * s / 2, d[0], d[1]);
  }
  if (closed) c.closePath();
}
function shape(c, draw, fill, lw = LW, clipFn) {         // ink outside, fill, then details clipped inside
  c.beginPath(); draw(c); c.lineJoin = 'round'; c.lineCap = 'round';
  if (lw) { c.lineWidth = lw * 2; c.strokeStyle = INK; c.stroke(); }
  c.fillStyle = fill; c.fill();
  if (clipFn) { c.save(); c.clip(); clipFn(c); c.restore(); }
}
function line(c, P, w, col, a = 1) { c.save(); c.globalAlpha *= a; c.beginPath(); P.length > 2 ? spline(c, P, false) : (c.moveTo(...P[0]), c.lineTo(...P[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.restore(); }
function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

// a limb: one bent tube, cel shade on the lower side, soft light on the upper side, little gloss dash
function tube(c, a, b, d, w, col, { butt = false, gloss = false, w2 = w, crease = true } = {}) {
  const p1 = mixP(b, a, .38), p2 = mixP(b, d, .38);
  const L = Math.hypot(d[0] - p2[0], d[1] - p2[1]) || 1, ux = (d[0] - p2[0]) / L, uy = (d[1] - p2[1]) / L;
  const path = ext => { c.beginPath(); c.moveTo(...a); c.lineTo(...p1); c.quadraticCurveTo(b[0], b[1], p2[0], p2[1]); c.lineTo(d[0] + ux * ext, d[1] + uy * ext); };
  const cap = butt ? 'butt' : 'round';
  c.lineJoin = 'round'; c.lineCap = cap;
  path(butt ? LW : 0); c.lineWidth = w + 2 * LW; c.strokeStyle = INK; c.stroke();
  if (butt) { c.beginPath(); c.arc(a[0], a[1], w / 2 + LW, 0, TAU); c.fillStyle = INK; c.fill(); }
  path(0); c.lineWidth = w; c.strokeStyle = dark(col, .2); c.stroke();
  if (butt) { c.beginPath(); c.arc(a[0], a[1], w / 2, 0, TAU); c.fillStyle = dark(col, .2); c.fill(); }
  if (butt) { c.beginPath(); c.arc(a[0] - w * .055, a[1] - w * .045, w * .43, 0, TAU); c.fillStyle = col; c.fill(); }
  c.save(); c.translate(-w * .055, -w * .045); path(-w * .02); c.lineWidth = w * .86; c.strokeStyle = col; c.stroke(); c.restore();
  c.lineCap = 'round';
  c.save(); c.translate(-w * .15, -w * .09); for (const [k, al] of [[.5, .08], [.34, .09], [.18, .10]]) { path(-w * .3); c.lineWidth = w * k; c.strokeStyle = `rgba(255,248,238,${al})`; c.stroke(); } c.restore();
  if (crease) {                                         // folds at the elbow / knee, only when it bends
    const bend = Math.abs((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(d[0] - b[0], d[1] - b[1]) + 1e-6);
    if (bend > .3) { const m = [(a[0] + d[0]) / 2 - b[0], (a[1] + d[1]) / 2 - b[1]], l = Math.hypot(...m) || 1, n = [m[0] / l, m[1] / l], q = [b[0] + n[0] * w * .5, b[1] + n[1] * w * .5]; for (const s of [-.5, .15, .7]) line(c, [q, [q[0] - n[0] * w * .34 - n[1] * w * s * .5, q[1] - n[1] * w * .34 + n[0] * w * s * .5]], LW * .55, INK, .55); }
  }
  if (gloss) { const q = mixP(a, p1, .35), r = mixP(a, p1, .8); line(c, [[q[0] - w * .3, q[1]], [r[0] - w * .3, r[1]]], LW * .8, light(col, .65), .9); }
}
function ik(a, t, l1, l2, dir) {                          // two-bone IK -> [joint, end]
  let dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy) || 1e-4; const m = (l1 + l2) * .999;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), th = Math.atan2(dy, dx) + dir * A;
  return [[a[0] + Math.cos(th) * l1, a[1] + Math.sin(th) * l1], [a[0] + dx, a[1] + dy]];
}

// ---------- hands ----------
const HANDS = {   // fingers [base y, angle, length], thumb [angle, length]
  relax: { f: [[-.06, -.10, .085], [0, 0, .10], [.06, .10, .085]], t: [-.55, .10] },
  open: { f: [[-.065, -.42, .15], [0, 0, .175], [.065, .42, .15]], t: [-1.25, .13] },
  flat: { f: [[-.06, -.08, .15], [0, 0, .165], [.06, .08, .15]], t: [-.9, .11] },
  fist: { f: [[-.062, 0, .045], [0, 0, .055], [.062, 0, .045]], t: [-.25, .06] },
  point: { f: [[-.055, -.02, .2], [.012, .1, .045], [.07, .1, .04]], t: [-.6, .085] },
  thumb: { f: [[-.055, 0, .04], [.005, 0, .045], [.062, 0, .04]], t: [-1.5, .16] },
  hold: { f: [[-.07, -.05, .06], [-.005, 0, .07], [.06, .05, .06]], t: [-.95, .09] },
  two: { f: [[-.06, -.2, .19], [.005, .16, .19], [.07, .1, .04]], t: [-.4, .07] },
};
export function drawHand(c, x, y, ang, kind = 'relax', side = 1, s = 1, skin = SKIN) {
  const H = HANDS[kind] || HANDS.relax, fw = .078;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s * side);
  const cap = (p, a, L) => { const e = [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L]; for (const [w, col] of [[fw + 1.7 * LW, INK], [fw, mix(skin, '#cdb9e6', .35)], [fw * .74, skin]]) { c.beginPath(); c.moveTo(...p); c.lineTo(...e); c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = col; c.stroke(); } };
  shape(c, k => k.ellipse(.075, 0, .105, .108, 0, 0, TAU), skin, LW * .85);
  cap([.04, -.07], H.t[0], H.t[1]);
  for (const [by, a, L] of H.f) cap([.13, by], a, L);
  c.beginPath(); c.ellipse(.075, .008, .088, .09, 0, 0, TAU); c.fillStyle = skin; c.fill();
  c.beginPath(); c.ellipse(.07, .05, .06, .035, 0, 0, TAU); c.fillStyle = 'rgba(170,140,215,.22)'; c.fill();
  c.restore();
}

// ---------- faces ----------
// brow: [height, tilt (+ = angry), curve]; lid 0..1 upper lid; eye: 'open'|'happy'|'shut'|'squeeze'|'dead'; mouth kinds below
export const EXPR = {
  neutral: { brow: [0, .08, .2], lid: 0, mouth: 'flat' }, smile: { brow: [.02, 0, .35], lid: 0, mouth: 'smile' },
  smirk: { brow: [0, .16, .2], lid: .18, mouth: 'smirk' }, happy: { brow: [.05, -.05, .5], eye: 'happy', mouth: 'laugh', blush: 1 },
  joy: { brow: [.06, -.05, .5], lid: 0, mouth: 'grin', blush: 1 }, serious: { brow: [-.045, .2, .05], lid: .22, mouth: 'flat' },
  angry: { brow: [-.07, .42, 0], lid: .3, mouth: 'frown' }, worried: { brow: [.03, -.32, .2], lid: 0, mouth: 'wavy' },
  sad: { brow: [.02, -.42, .1], lid: .16, mouth: 'frown' }, shock: { brow: [.11, -.1, .5], eyeScale: 1.14, mouth: 'o' },
  bored: { brow: [-.02, 0, 0], lid: .48, mouth: 'flat' }, squeeze: { brow: [-.05, .3, 0], eye: 'squeeze', mouth: 'wavy' },
  proud: { brow: [.05, .05, .4], eye: 'shut', mouth: 'smile' }, sleepy: { brow: [.02, -.12, .2], eye: 'shut', mouth: 'small' },
  think: { brow: [.03, .14, .3], lid: .1, mouth: 'side' }, scared: { brow: [.09, -.4, .2], eyeScale: 1.1, mouth: 'teeth', sweat: 1 },
};
function mouth(c, x, y, kind, w, talk) {
  c.save(); c.translate(x, y); c.scale(w, 1); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = .026;
  const open = (rx, ry, top = 0) => { c.beginPath(); c.moveTo(-rx, top); c.quadraticCurveTo(0, top - .02, rx, top); c.bezierCurveTo(rx, ry * 1.25, -rx, ry * 1.25, -rx, top); c.closePath(); c.fillStyle = '#2a0b57'; c.fill(); c.save(); c.clip(); c.beginPath(); c.ellipse(0, ry * .95, rx * .7, ry * .42, 0, 0, TAU); c.fillStyle = '#d2607e'; c.fill(); c.restore(); c.stroke(); };
  if (talk != null && talk > .06) { const k = clamp(talk); open(.05 + .03 * k, .035 + .085 * k); c.restore(); return; }
  c.beginPath();
  switch (kind) {
    case 'smile': c.moveTo(-.065, -.008); c.quadraticCurveTo(0, .05, .065, -.008); c.stroke(); break;
    case 'smirk': c.moveTo(-.06, .012); c.quadraticCurveTo(.02, .035, .075, -.025); c.stroke(); break;
    case 'small': c.moveTo(-.028, 0); c.lineTo(.028, 0); c.stroke(); break;
    case 'frown': c.moveTo(-.055, .022); c.quadraticCurveTo(0, -.025, .055, .022); c.stroke(); break;
    case 'side': c.moveTo(-.02, .01); c.quadraticCurveTo(.03, -.012, .07, .006); c.stroke(); break;
    case 'wavy': c.moveTo(-.07, .01); c.quadraticCurveTo(-.035, -.03, 0, .005); c.quadraticCurveTo(.035, .035, .07, -.002); c.stroke(); break;
    case 'o': c.ellipse(0, .015, .032, .042, 0, 0, TAU); c.fillStyle = '#2a0b57'; c.fill(); c.stroke(); break;
    case 'laugh': open(.105, .125, -.02); break;
    case 'grin': open(.095, .095, -.015); c.beginPath(); c.moveTo(-.075, .004); c.quadraticCurveTo(0, .03, .075, .004); c.lineTo(.08, -.012); c.lineTo(-.08, -.012); c.closePath(); c.fillStyle = '#fff'; c.fill(); break;
    case 'teeth': c.roundRect(-.085, -.025, .17, .06, .025); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.lineWidth = .012; for (const q of [-.04, 0, .04]) { c.beginPath(); c.moveTo(q, -.02); c.lineTo(q, .03); c.stroke(); } break;
    default: c.moveTo(-.05, 0); c.lineTo(.05, 0); c.stroke();
  }
  c.restore();
}
function face(c, S, p) {
  const e = { ...EXPR.neutral, ...(typeof p.expr === 'string' ? EXPR[p.expr] : p.expr) }, tr = p.turn || 0, at = Math.abs(tr);
  const fx = tr * .29, [lx, ly] = p.look || [0, 0], es = (e.eyeScale || 1) * (S.eye || 1), blink = p.blink || 0;
  if (e.blush || S.blush) for (const s of [-1, 1]) glow(c, fx + s * .3 * (1 - at * .3), .13, .1, '#ff6f86', S.blush ? .5 : .38);
  for (const s of [-1, 1]) {
    const far = Math.max(0, s * tr), near = Math.max(0, -s * tr), x = fx + s * .215 * (1 - at * .22) + lx * .035, y = -.055 + ly * .03, rx = .083 * es * (1 - far * .4 + near * .05), ry = .125 * es;
    const by = -.255 - e.brow[0] - (es - 1) * .15, tilt = -e.brow[1] * s, bw = .13 * (1 - far * .35);       // brow
    c.save(); c.translate(fx + s * .225 * (1 - at * .22) + lx * .02, by); c.rotate(tilt);
    c.beginPath(); c.moveTo(-bw, .012); c.quadraticCurveTo(0, -.09 * e.brow[2] - .012, bw, .012); c.lineWidth = S.browW || .042; c.lineCap = 'round'; c.strokeStyle = S.browCol || INK; c.stroke(); c.restore();
    c.lineWidth = .028; c.lineCap = 'round'; c.strokeStyle = INK;
    const kind = blink > .5 ? 'shut' : e.eye || 'open';
    if (kind === 'happy') { c.beginPath(); c.moveTo(x - rx * 1.15, y + .03); c.quadraticCurveTo(x, y - .12, x + rx * 1.15, y + .03); c.stroke(); continue; }
    if (kind === 'shut') { c.beginPath(); c.moveTo(x - rx * 1.15, y + .01); c.quadraticCurveTo(x, y + .085, x + rx * 1.15, y + .01); c.stroke(); if (S.lash) for (const q of [.55, 1.05]) line(c, [[x + s * rx * q, y + .045 - q * .03], [x + s * (rx * q + .035), y + .07 - q * .03]], .016, INK); continue; }
    if (kind === 'squeeze') { c.beginPath(); c.moveTo(x + s * .07, y - .055); c.lineTo(x - s * .055, y); c.lineTo(x + s * .07, y + .055); c.stroke(); continue; }
    const lid = clamp((e.lid || 0) + blink * 1.4);
    c.save(); c.beginPath(); c.rect(x - .3, y - ry + ry * 2 * lid * .95, .6, 1); if (lid > .02) c.clip();
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = '#220161'; c.fill(); c.clip();
    glow(c, x + rx * .1, y + ry * .95, ry * 1.05, S.iris || '#6a3fd0', .75);
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - rx * .22 + lx * .02, y - ry * .42, rx * .36, ry * .27, -.2, 0, TAU); c.fill();
    c.globalAlpha = .85; c.beginPath(); c.arc(x + rx * .3 + lx * .02, y + ry * .42, rx * .16, 0, TAU); c.fill(); c.restore();
    if (lid > .02) line(c, [[x - rx * 1.12, y - ry + ry * 2 * lid * .95], [x + rx * 1.12, y - ry + ry * 2 * lid * .95]], .03, INK);
    if (S.lash) for (const q of [0, 1]) line(c, [[x + s * rx * (.75 + q * .2), y - ry * (.72 - q * .3)], [x + s * (rx * (.95 + q * .2) + .04), y - ry * (.95 - q * .3)]], .02, INK);
  }
  mouth(c, fx * 1.06 + lx * .015, .17, e.mouth, (1 - at * .25) * (S.mouthW || 1), p.talk);
  if (e.sweat || p.sweat) { const y = -.12 + ((p.t || 0) * .25 % .22); shape(c, k => { k.moveTo(.4, y - .07); k.quadraticCurveTo(.46, y + .02, .4, y + .035); k.quadraticCurveTo(.34, y + .02, .4, y - .07); }, '#bfe6ff', .012); }
  if (p.tears) for (const s of [-1, 1]) { c.fillStyle = 'rgba(150,205,250,.75)'; c.beginPath(); c.roundRect(fx + s * .23 - .025, .06, .05, .2 + .03 * Math.sin((p.t || 0) * 9), .025); c.fill(); }
}

// ---------- hair ----------
// S.hair = { style, col, len }. top(θ) bumps the outline; bangs cut the opening.
const HAIR = {
  short: { top: (a) => .05 + .012 * Math.sin(a * 9), side: .02, bangs: 'side' },
  messy: { spikes: 9, amp: .11, top: () => .045, side: .05, bangs: 'teeth' }, spiky: { spikes: 7, amp: .2, top: () => .05, side: -.02, bangs: 'none' },
  quiff: { spikes: 11, amp: .05, top: a => .05 + .17 * Math.exp(-(((a - 1.25) / .55) ** 2)), side: -.02, bangs: 'none' },
  flat: { top: a => .03 + .13 * Math.pow(Math.abs(Math.sin(a)), 6) + .07 * Math.pow(Math.abs(Math.sin(2 * a)), 2), side: -.06, bangs: 'none', comb: 1 },
  bowl: { top: () => .055, side: .1, bangs: 'straight' }, bob: { top: () => .06, side: .1, bangs: 'side', back: .52 },
  long: { top: () => .055, side: .12, bangs: 'side', back: 1.0 }, straight: { top: () => .055, side: .12, bangs: 'straight', back: .95 },
  curly: { scallop: 13, amp: .075, top: () => .1, side: .12, bangs: 'curl', back: .4 }, afro: { scallop: 17, amp: .06, top: () => .22, side: .3, bangs: 'curl', back: .34 },
  bun: { top: () => .05, side: .06, bangs: 'part', bun: 1 }, pony: { top: () => .05, side: .06, bangs: 'side', pony: 1 },
  pigtails: { top: () => .05, side: .08, bangs: 'part', pig: 1 }, braids: { top: () => .055, side: .12, bangs: 'part', braid: 1 },
  tonsure: { top: () => .04, side: .16, bangs: 'bald' },
};
function strands(c, col, tr, n = 6) { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.7, x = Math.sin(a) * .47 + tr * .05; line(c, [[tr * -.12, -.6], [x * .75, -.48], [x * 1.12, -.12 - .1 * Math.cos(a)]], i % 2 ? .014 : .024, i % 2 ? dark(col, .55) : light(col, .3), i % 2 ? .5 : .55); } }
function outerPts(h, y0, y1 = y0) {          // outline points from the left temple over the crown to the right temple
  const P = [], a0 = Math.asin(clamp(-y0 / .54, -1, 1)), a1 = Math.asin(clamp(-y1 / .54, -1, 1)), N = h.spikes ? h.spikes * 2 : h.scallop ? h.scallop * 4 : 26;
  for (let i = 0; i <= N; i++) { const th = Math.PI - a0 - (Math.PI - a0 - a1) * i / N; let r = .5 + h.top(th); if (h.spikes) r += i % 2 ? h.amp * (.35 + .65 * Math.max(0, Math.sin(th))) : 0; if (h.scallop) r += h.amp * Math.abs(Math.sin(i / 4 * Math.PI)); P.push([Math.cos(th) * r + (h.spikes && i % 2 ? .05 * Math.max(0, Math.sin(th)) : 0), -Math.sin(th) * r]); }
  return P;
}
function hairBack(c, S, p) {
  const H = S.hair; if (!H || !HAIR[H.style]) return; const h = HAIR[H.style], col = H.col, tr = p.turn || 0, sw = p.sway || 0;
  const g = c.createLinearGradient(0, -.6, 0, .9); g.addColorStop(0, col); g.addColorStop(1, dark(col, .35));
  if (h.back) { const L = (H.len || 1) * h.back, w = h.scallop ? .62 : .585; shape(c, k => { if (h.scallop) { const P = [], n = 22; for (let i = 0; i < n * 3; i++) { const a = i / (n * 3) * TAU, r = .57 + (h.style === 'afro' ? .1 : .04) + h.top(1) * .5 + .05 * Math.abs(Math.sin(a * n / 2)); P.push([Math.cos(a) * r - tr * .08, Math.sin(a) * r * .88 - .13]); } spline(k, P); return; }
      spline(k, [[-w * .8 - tr * .1, -.3], [-w - tr * .12, .1], [-w * 1.02 - tr * .14 + sw * .3, L * .7], [-w * 1.08 - tr * .16 + sw, L], [-w * .55 - tr * .1 + sw, L * .93], [-tr * .1 + sw, L * .99], [w * .55 - tr * .1 + sw, L * .92], [w * 1.08 - tr * .16 + sw, L], [w * 1.02 - tr * .14 + sw * .3, L * .7], [w - tr * .12, .1], [w * .8 - tr * .1, -.3], [0, -.55]]); }, g, LW, k => { if (!h.scallop) for (let i = -3; i <= 3; i++) line(k, [[i * .15 - tr * .1, .1], [i * .17 - tr * .13 + sw, L]], .018, i % 2 ? light(col, .25) : dark(col, .5), .45); }); }
  if (h.bun) shape(c, k => k.ellipse(-tr * .22, -.62, .2, .17, 0, 0, TAU), g, LW, k => { for (const r of [.05, .1, .15]) { k.beginPath(); k.ellipse(-tr * .22, -.62, r, r * .85, 0, .4, 5); k.lineWidth = .016; k.strokeStyle = dark(col, .5); k.globalAlpha = .6; k.stroke(); } });
  const tail = (x0, y0, x1, y1, w) => shape(c, k => { const dx = x1 - x0; spline(k, [[x0 - w * .3, y0 - .04], [x0 + dx * .4 - w, y0 + (y1 - y0) * .4], [x1 - w * .6 + sw, y1 * .92], [x1 + sw * 1.4, y1], [x1 + w * .7 + sw, y1 * .85], [x0 + dx * .4 + w, y0 + (y1 - y0) * .35], [x0 + w * .4, y0 - .05]]); }, g, LW, k => line(k, [[x0, y0], [x0 + dx2(x0, x1) + sw * .5, (y0 + y1) / 2], [x1 + sw, y1]], .02, light(col, .3), .6));
  const dx2 = (a, b) => (b - a) * .6;
  if (h.pony) { const s = tr > .1 ? -1 : 1; tail(s * .42, -.36, s * .74, .32, .15); }
  if (h.pig) for (const s of [-1, 1]) tail(s * .48 - tr * .1, -.2, s * .74 - tr * .16, .3, .14);
}
function hairFront(c, S, p) {
  const H = S.hair; if (!H || !HAIR[H.style]) return;
  if (H.style === 'tonsure') { const tr = p.turn || 0; for (const s of [-1, 1]) { if (s * tr > .45) continue; const near = Math.max(0, -s * tr), x = s * .5 + tr * .3; shape(c, k => spline(k, [[x - .09 - near * .12, -.2], [x + .04, -.27], [x + .1 + near * .04, -.1], [x + .06, .1], [x - .03, .17], [x - .1 - near * .12, .06]]), H.col, LW, k => { for (const q of [-.05, .01, .06]) line(k, [[x + q, -.24], [x + q * 1.2, .13]], .014, dark(H.col, .45), .5); }); } for (const q of [-.09, 0, .1]) line(c, [[q * .6 - tr * .1, -.485], [q + .02 - tr * .1, -.58], [q * 1.7 + .07 - tr * .1, -.6]], .022, INK); return; } const h = HAIR[H.style], col = H.col, tr = p.turn || 0, sw = p.sway || 0;
  const g = c.createLinearGradient(-.4, -.6, .4, .2); g.addColorStop(0, light(col, .14)); g.addColorStop(.5, col); g.addColorStop(1, dark(col, .28));
  const y0 = h.side, long = h.back ? .5 : 1, yl = y0 + Math.max(0, tr) * .34 * long, yr = y0 + Math.max(0, -tr) * .34 * long, P = outerPts(h, yl, yr), st = P[0];
  const ox = tr * .34, L = ox - .47 + Math.max(0, tr) * .12, R = ox + .47 + Math.min(0, tr) * .12;          // face opening
  const inner = {
    side: [[R - .01, y0], [R - .03, -.16], [ox + .3, -.33], [ox + .02, -.36], [ox - .22, -.29], [L + .06, -.17], [L + .01, y0]],
    straight: [[R - .01, y0], [R - .03, -.17], [ox + .28, -.2], [ox, -.21], [ox - .28, -.2], [L + .03, -.17], [L + .01, y0]],
    teeth: [[R - .01, y0], [R - .04, -.2], [ox + .27, -.36], [ox + .19, -.23], [ox + .05, -.38], [ox - .08, -.24], [ox - .2, -.36], [L + .07, -.2], [L + .01, y0]],
    none: [[R - .01, y0], [R - .04, -.2], [ox + .28, -.37], [ox, -.4], [ox - .28, -.37], [L + .04, -.2], [L + .01, y0]],
    part: [[R - .01, y0], [R - .03, -.12], [ox + .27, -.27], [ox + .02, -.43], [ox - .25, -.27], [L + .03, -.12], [L + .01, y0]],
    curl: [[R - .01, y0], [R - .05, -.17], [ox + .25, -.25], [ox + .1, -.32], [ox - .08, -.27], [ox - .24, -.3], [L + .05, -.17], [L + .01, y0]],
    bald: [[R - .01, y0], [R - .02, -.12], [ox + .4, -.3], [ox, -.62], [ox - .4, -.3], [L + .02, -.12], [L + .01, y0]],
  }[h.bangs];
  const clampHead = q => { const r = Math.hypot(...q); return r > .5 && h.bangs !== 'bald' ? [q[0] / r * .5, q[1] / r * .5] : q; };
  shape(c, k => { if (h.spikes) { k.moveTo(...P[0]); for (let i = 1; i < P.length; i++) { const q = P[i], m = mixP(P[i - 1], q, .5); k.quadraticCurveTo(m[0] + (i % 2 ? -.03 : .035), m[1] - .01, q[0], q[1]); } } else { k.moveTo(...st); for (let i = 1; i < P.length; i++) k.lineTo(...P[i]); }
    const I = inner.map(clampHead), sb = h.bangs === 'bald' ? 0 : .085; I[0] = [I[0][0], y0 + sb]; I[I.length - 1] = [I[I.length - 1][0], y0 + sb]; { const e = P[P.length - 1]; k.quadraticCurveTo(lerp(e[0], I[0][0], .55), Math.max(e[1], y0) + .02, ...I[0]); } const sharp = h.bangs === 'teeth'; for (let i = 1; i < I.length; i++) { if (sharp) { const m = mixP(I[i - 1], I[i], .5); k.quadraticCurveTo(m[0] + .02, m[1] + .02, ...I[i]); } else { const m = mixP(I[i - 1], I[i], .5); if (i === 1) k.lineTo(...m); k.quadraticCurveTo(I[i][0], I[i][1], ...(i < I.length - 1 ? mixP(I[i], I[i + 1], .5) : I[i])); } } { const l = I[I.length - 1]; k.quadraticCurveTo(lerp(st[0], l[0], .55), Math.max(st[1], y0) + .02, ...st); } k.closePath(); }, g, LW,
    k => { if (h.scallop) { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .56 * Math.sqrt((i + 1) / 26) + .08; k.beginPath(); k.arc(Math.cos(a) * r, -.3 + Math.sin(a) * r * .8, .06, .3, 3.6); k.lineWidth = .014; k.strokeStyle = i % 3 ? dark(col, .45) : light(col, .35); k.globalAlpha = .6; k.stroke(); } } else if (h.comb) for (let i = -8; i <= 8; i++) line(k, [[i * .062, -.72], [i * .058, -.36]], .014, dark(col, .6), .5); else strands(k, col, tr); });
  if (h.braid) for (const s of [-1, 1]) { const bx = s * .47 - tr * .12; for (let i = 5; i >= 0; i--) shape(c, k => k.ellipse(bx + s * .02 * i + sw * i * .18, .16 + i * .125, .092 - i * .005, .085, s * .5, 0, TAU), i % 2 ? col : light(col, .12), LW * .8, k => line(k, [[bx - .08, .13 + i * .125], [bx + .08, .19 + i * .125]], .012, dark(col, .5), .6)); shape(c, k => k.ellipse(bx + s * .12 + sw * 1.1, .9, .06, .035, 0, 0, TAU), H.tie || '#ffcf3f', LW * .8); }
  if (h.pig) for (const s of [-1, 1]) shape(c, k => k.arc(s * .485 - tr * .1, -.2, .05, 0, TAU), H.tie || '#33c3b5', LW * .8);
}
function ears(c, S, tr, skin) { if (S.ears === false) return; for (const s of [-1, 1]) { if (s * tr > .15) continue; const x = s * .5 + tr * .36; shape(c, k => k.ellipse(x, .02, .065, .085, 0, 0, TAU), skin, LW * .9, k => { k.beginPath(); k.arc(x, .02, .035, 0, TAU); k.lineWidth = .014; k.strokeStyle = rgba(INK, .4); k.stroke(); }); } }
function extras(c, S, p) {
  const tr = p.turn || 0, fx = tr * .29, at = Math.abs(tr), B = S.beard, Gl = S.glasses, Ht = S.hat;
  if (B) { const col = B.col;
    if (B.kind === 'stubble') { c.save(); c.beginPath(); c.arc(0, 0, .49, 0, TAU); c.clip(); for (let i = 0; i < 90; i++) { const a = .25 + (i * .618 % 1) * 2.65, r = .30 + (i * .37 % 1) * .18; c.fillStyle = rgba(col, .5); c.beginPath(); c.arc(Math.cos(a) * r + fx * .6, Math.sin(a) * r + .03, .0085, 0, TAU); c.fill(); } c.restore(); }
    if (B.kind === 'full') { c.save(); shape(c, k => { k.arc(0, 0, .525, .12, Math.PI - .12); k.quadraticCurveTo(fx - .4, .1, fx - .2, .1); k.quadraticCurveTo(fx, .02, fx + .2, .1); k.quadraticCurveTo(fx + .4, .1, .52, .06); k.closePath(); }, col, LW, k => { for (let i = -6; i <= 6; i++) line(k, [[i * .07 + fx, .16], [i * .08, .55]], .014, i % 2 ? dark(col, .5) : light(col, .3), .5); }); c.restore(); mouth(c, fx, .2, 'smile', 1, Math.max(p.talk || 0, .15)); }
    if (B.kind === 'mustache') shape(c, k => { k.moveTo(fx, .1); k.bezierCurveTo(fx + .08, .06, fx + .2, .1, fx + .26, .19); k.bezierCurveTo(fx + .16, .2, fx + .07, .2, fx, .155); k.bezierCurveTo(fx - .07, .2, fx - .16, .2, fx - .26, .19); k.bezierCurveTo(fx - .2, .1, fx - .08, .06, fx, .1); }, col, LW * .8);
  }
  if (Gl) { const col = Gl.col || INK; for (const s of [-1, 1]) { const x = fx + s * .22 * (1 - at * .22), w = 1 - Math.max(0, s * tr) * .4; c.save(); c.translate(x, -.05); c.scale(w, 1); c.beginPath(); Gl.kind === 'square' ? c.roundRect(-.165, -.12, .33, .24, .05) : c.arc(0, 0, .168, 0, TAU); if (Gl.kind === 'sun') { const g = c.createLinearGradient(-.15, -.15, .15, .15); g.addColorStop(0, '#4b3f78'); g.addColorStop(.45, '#170a3a'); c.fillStyle = g; c.fill(); } else { c.fillStyle = 'rgba(200,225,255,.16)'; c.fill(); } c.lineWidth = Gl.w || .034; c.strokeStyle = col; c.stroke(); line(c, [[-.09, .02], [-.03, -.08]], .022, '#fff', .65); c.restore(); if (s * tr < .5) line(c, [[x + s * .165 * w, -.07], [s * .5 + tr * .34, -.07]], .028, col); } line(c, [[fx - .055, -.06], [fx, -.085], [fx + .055, -.06]], .03, col); }
  if (Ht) { const col = Ht.col, g = c.createLinearGradient(-.4, -.7, .4, -.1); g.addColorStop(0, light(col, .2)); g.addColorStop(1, dark(col, .25));
    if (Ht.kind === 'cap') { shape(c, k => { k.arc(0, -.06, .545, Math.PI * 1.03, -.03 * Math.PI); k.quadraticCurveTo(0, -.3, -.54, -.11); }, g, LW, k => { for (const q of [-.25, 0, .25]) line(k, [[q * 1.8, -.12], [q * .6, -.62]], .012, dark(col, .5), .5); }); shape(c, k => { const x = tr * .4; k.moveTo(x - .4, -.2); k.quadraticCurveTo(x + tr * .3, -.38, x + .4, -.2); k.quadraticCurveTo(x + tr * .5, -.1 + .02, x - .4, -.2); }, dark(col, .12)); }
    if (Ht.kind === 'beanie') { shape(c, k => { k.arc(0, -.08, .555, Math.PI * 1.02, -.02 * Math.PI); k.closePath(); }, g, LW, k => { for (let i = -6; i <= 6; i++) line(k, [[i * .09, -.12], [i * .055, -.66]], .013, dark(col, .4), .5); }); shape(c, k => k.roundRect(-.57, -.24, 1.14, .16, .07), light(col, .08), LW, k => { for (let i = -9; i <= 9; i++) line(k, [[i * .06, -.24], [i * .06, -.08]], .012, dark(col, .4), .5); }); if (Ht.pom) shape(c, k => k.arc(0, -.68, .1, 0, TAU), Ht.pom); }
    if (Ht.kind === 'fedora') { shape(c, k => { k.moveTo(-.4, -.24); k.bezierCurveTo(-.42, -.6, -.3, -.78, -.12, -.72); k.quadraticCurveTo(0, -.66, .12, -.72); k.bezierCurveTo(.3, -.78, .42, -.6, .4, -.24); k.closePath(); }, g, LW, k => { k.fillStyle = Ht.band || '#8a1f3c'; k.fillRect(-.5, -.38, 1, .12); }); shape(c, k => k.ellipse(0, -.24, .72, .1, 0, 0, TAU), dark(col, .1)); }
    if (Ht.kind === 'helmet') shape(c, k => { k.arc(0, -.05, .57, Math.PI * 1.02, -.02 * Math.PI); k.quadraticCurveTo(0, -.32, -.57, -.09); }, g, LW, k => { for (const q of [-.3, 0, .3]) line(k, [[q * 1.2, -.24], [q * .8, -.6]], .07, dark(col, .6), .8); k.fillStyle = '#fff'; k.globalAlpha = .9; k.fillRect(-.6, -.24, 1.2, .035); });
    if (Ht.kind === 'police') { shape(c, k => { k.moveTo(-.46, -.26); k.quadraticCurveTo(-.7, -.5, -.5, -.6); k.quadraticCurveTo(0, -.8, .5, -.6); k.quadraticCurveTo(.7, -.5, .46, -.26); k.closePath(); }, g); shape(c, k => k.roundRect(-.47, -.34, .94, .13, .03), dark(col, .35)); shape(c, k => k.ellipse(tr * .3, -.2, .4, .07, 0, 0, TAU), '#1b1440'); shape(c, k => k.arc(tr * .2, -.46, .065, 0, TAU), '#ffd257', LW * .7); } }
  if (S.pencil) line(c, [[.42, -.18], [.72, -.3]], .06, INK), line(c, [[.43, -.185], [.7, -.29]], .034, '#ffb52e');
  if (S.clip) { c.save(); c.translate(.3 - tr * .15, -.38); c.rotate(.2); shape(c, k => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? .062 : .13; k[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); }, S.clip, LW); c.restore(); }
  if (S.earring) for (const s of [-1, 1]) if (s * tr <= .15) shape(c, k => k.arc(s * .5 + tr * .36, .14, .035, 0, TAU), S.earring, LW * .7);
}
function head(c, S, p) {
  const skin = S.skin || SKIN, tr = p.turn || 0;
  if (!p.back) hairBack(c, S, p);
  if (!p.back) ears(c, S, tr, skin);
  const g = c.createRadialGradient(-.08, -.1, .05, 0, 0, .52); g.addColorStop(0, light(skin, .5)); g.addColorStop(.62, skin); g.addColorStop(1, mix(skin, '#c9b2e2', .42));
  shape(c, k => k.arc(0, 0, .5, 0, TAU), g, LW, k => {                                        // hard crescent on the shade side (signature)
    k.beginPath(); k.arc(0, 0, .6, 0, TAU); k.arc(p.lit === -1 ? -.05 : .05, .035, .475, 0, TAU, true); k.fillStyle = 'rgba(150,112,206,.34)'; k.fill(); if (p.flush) for (const s of [-1, 1]) glow(k, tr * .29 + s * .27, .1, .27, '#ff4f6e', p.flush * .9);
    if (!p.back) { if (p.dirt) for (const [x, y] of [[-.3, .2], [.28, -.3], [.1, .33]]) { k.fillStyle = 'rgba(80,50,40,.5)'; k.beginPath(); k.ellipse(x, y, .07, .035, .5, 0, TAU); k.fill(); } face(k, S, p); } });
  if (p.back) { const H = S.hair && HAIR[S.hair.style]; if (H) { const col = S.hair.col; hairBack(c, S, { ...p, turn: 0 }); ears(c, S, 0, skin); const h = { ...H }, P = outerPts(h, H.side), gg = c.createLinearGradient(0, -.6, 0, .5); gg.addColorStop(0, light(col, .1)); gg.addColorStop(1, dark(col, .25)); shape(c, k => { k.moveTo(...P[0]); for (const q of P) k.lineTo(...q); const b = H.back ? .5 : .3; k.quadraticCurveTo(.42, b, 0, b + .03); k.quadraticCurveTo(-.42, b, ...P[0]); }, gg, LW, k => { if (H.scallop) { for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .62 * Math.sqrt((i + 1) / 34); k.beginPath(); k.arc(Math.cos(a) * r, -.1 + Math.sin(a) * r, .06, .3, 3.6); k.lineWidth = .014; k.strokeStyle = i % 3 ? dark(col, .45) : light(col, .35); k.globalAlpha = .6; k.stroke(); } return; } for (let i = -4; i <= 4; i++) line(k, [[i * .05, -.55], [i * .13, -.1], [i * .1, .32]], i % 2 ? .014 : .022, i % 2 ? dark(col, .5) : light(col, .3), .5); }); if (H.pony) shape(c, k => spline(k, [[-.08, -.3], [-.16, .1], [-.05, .55], [.08, .5], [.17, .1], [.08, -.3]]), col); if (H.bun) shape(c, k => k.ellipse(0, -.5, .2, .18, 0, 0, TAU), col); } if (S.hat) extras(c, { hat: S.hat }, { turn: 0 }); return; }
  hairFront(c, S, p); extras(c, S, p);
}

// ---------- outfit ----------
function torso(c, S, p, tw) {
  const O = S.top, col = O.col, bt = p.body || 0, hem = O.hem || 0, W = (O.wide || 1) * tw, back = p.back, cx = bt * .1;
  const path = k => { k.moveTo(-.17 * tw, -1.99); k.bezierCurveTo(-.3 * W, -1.98, -.4 * W, -1.92, -.41 * W, -1.76); k.bezierCurveTo(-.37 * W, -1.5, -.37 * W, -1.3, -(.39 + hem * .12) * W, -.98 + hem); k.quadraticCurveTo(0, -.94 + hem * 1.03, (.39 + hem * .12) * W, -.98 + hem); k.bezierCurveTo(.37 * W, -1.3, .37 * W, -1.5, .41 * W, -1.76); k.bezierCurveTo(.4 * W, -1.92, .3 * W, -1.98, .17 * tw, -1.99); k.closePath(); };
  const g = c.createLinearGradient(-.4, -1.9, .4, -1); g.addColorStop(0, light(col, .1)); g.addColorStop(.45, col); g.addColorStop(1, dark(col, .24));
  shape(c, path, g, LW, k => {
    glow(k, -.2, -1.62, .35, '#fff8ee', .12); glow(k, .3, -1.1, .4, '#1a0650', .22);
    if (O.stripes) for (const [y, h, cc] of O.stripes) { k.fillStyle = cc; k.beginPath(); k.moveTo(-.6, y); k.quadraticCurveTo(0, y + .04, .6, y); k.lineTo(.6, y + h); k.quadraticCurveTo(0, y + h + .04, -.6, y + h); k.fill(); k.lineWidth = LW * .6; k.strokeStyle = rgba(INK, .75); k.stroke(); }
    if (O.dots) for (let i = 0; i < 26; i++) { k.fillStyle = O.dots; k.beginPath(); k.arc((i * .618 % 1 - .5) * .85, -1.92 + (i * .377 % 1) * 1.1, .026, 0, TAU); k.fill(); }
    if (!back && O.inner) {                               // open jacket / cardigan / suit
      const w = O.gap || .11; k.beginPath(); k.moveTo(cx - .15, -2.02); k.lineTo(cx - w, -1.45); k.lineTo(cx - w * .9, -.5); k.lineTo(cx + w * .9, -.5); k.lineTo(cx + w, -1.45); k.lineTo(cx + .15, -2.02); k.closePath(); k.fillStyle = O.inner; k.fill(); k.lineWidth = LW * 1.1; k.strokeStyle = INK; k.stroke();
      k.fillStyle = 'rgba(80,40,140,.16)'; k.fillRect(cx - w, -2, w * .55, 1.4); }
    if (!back && O.tie) { k.beginPath(); k.moveTo(cx - .045, -1.93); k.lineTo(cx + .045, -1.93); k.lineTo(cx + .03, -1.86); k.lineTo(cx + .065, -1.42); k.lineTo(cx, -1.34); k.lineTo(cx - .065, -1.42); k.lineTo(cx - .03, -1.86); k.closePath(); k.fillStyle = O.tie; k.fill(); k.lineWidth = LW * .8; k.strokeStyle = INK; k.stroke(); }
    if (!back && O.zip) { line(k, [[cx, -1.98], [cx, -.9 + hem]], .034, INK, .9); line(k, [[cx, -1.98], [cx, -.9 + hem]], .016, O.zip); }
    if (!back && O.buttons) for (let i = 0; i < 4; i++) { k.beginPath(); k.arc(cx + (O.inner ? .16 : 0), -1.75 + i * .2, .022, 0, TAU); k.fillStyle = O.buttons; k.fill(); k.lineWidth = .012; k.strokeStyle = INK; k.stroke(); }
    if (!back && O.pocket === 'kangaroo') { k.beginPath(); k.moveTo(cx - .2, -1.34); k.lineTo(cx + .2, -1.34); k.lineTo(cx + .27, -1.09); k.lineTo(cx - .27, -1.09); k.closePath(); k.fillStyle = dark(col, .07); k.fill(); k.lineWidth = LW * .7; k.strokeStyle = rgba(INK, .85); k.stroke(); }
    if (!back && O.pocket === 'slash') for (const s of [-1, 1]) line(k, [[cx + s * .2, -1.32], [cx + s * .27, -1.12]], LW * .9, INK, .8);
    if (!back && O.pocket === 'patch') for (const s of [-1, 1]) { k.beginPath(); k.roundRect(cx + s * .22 - .075, -1.68, .15, .14, .02); k.fillStyle = light(col, .06); k.fill(); k.lineWidth = LW * .7; k.strokeStyle = rgba(INK, .8); k.stroke(); line(k, [[cx + s * .22 - .075, -1.63], [cx + s * .22 + .075, -1.63]], .012, INK, .6); }
    if (O.puffer) for (const y of [-1.72, -1.5, -1.28, -1.08]) { line(k, [[-.5, y], [0, y + .035], [.5, y]], LW * .75, INK, .75); line(k, [[-.33, y + .045], [-.1, y + .07]], .02, light(col, .55), .7); }
    if (O.knit) for (let i = 0; i < 5; i++) line(k, [[-.5, -1.8 + i * .17], [0, -1.77 + i * .17], [.5, -1.8 + i * .17]], .012, dark(col, .4), .35);
    if (O.apron) { k.beginPath(); k.roundRect(cx - .25, -1.72, .5, 1, .06); k.fillStyle = O.apron; k.fill(); k.lineWidth = LW * .8; k.strokeStyle = INK; k.stroke(); }
    if (O.bib && back) { for (const q of [-1, 1]) { line(k, [[cx + q * .24, -2.0], [cx - q * .14, -1.2]], .1 + LW * 1.6, INK); line(k, [[cx + q * .24, -2.0], [cx - q * .14, -1.2]], .1, O.bib); } } else if (O.bib) { k.fillStyle = O.bib; k.strokeStyle = INK; k.lineWidth = LW * .9; for (const s of [-1, 1]) { k.beginPath(); k.moveTo(cx + s * .13, -1.62); k.lineTo(cx + s * .24, -2.05); k.lineTo(cx + s * .32, -2.05); k.lineTo(cx + s * .2, -1.6); k.closePath(); k.fill(); k.stroke(); } k.beginPath(); k.roundRect(cx - .22, -1.64, .44, .4, .04); k.fill(); k.stroke(); k.beginPath(); k.rect(-.6, -1.26, 1.2, .5); k.fill(); k.stroke(); k.beginPath(); k.roundRect(cx - .11, -1.55, .22, .17, .03); k.stroke(); for (const s of [-1, 1]) { k.beginPath(); k.arc(cx + s * .17, -1.6, .028, 0, TAU); k.fillStyle = '#ffd257'; k.fill(); k.stroke(); } }
    line(k, [[-.3 * W, -1.05 + hem], [-.24 * W, -1.12 + hem]], LW * .6, INK, .5); line(k, [[.31 * W, -1.42], [.24 * W, -1.36]], LW * .6, INK, .45);
    if (O.cuff !== 0) line(k, [[-.5, -1.045 + hem], [0, -1.0 + hem], [.5, -1.045 + hem]], LW * .6, INK, .7);
  });
  if (!back) switch (O.collar) {
    case 'shirt': for (const s of [-1, 1]) shape(c, k => { k.moveTo(cx, -1.9); k.lineTo(cx + s * .17, -2.03); k.lineTo(cx + s * .23, -1.9); k.lineTo(cx + s * .1, -1.79); k.closePath(); }, O.collarCol || '#fbf4f6', LW * .85); break;
    case 'lapel': for (const s of [-1, 1]) shape(c, k => { k.moveTo(cx + s * .09, -2.02); k.lineTo(cx + s * .25, -1.98); k.lineTo(cx + s * .29, -1.76); k.lineTo(cx + s * .22, -1.74); k.lineTo(cx + s * .2, -1.66); k.lineTo(cx + s * .1, -1.45); k.closePath(); }, light(col, .08), LW * .85); break;
    case 'turtle': shape(c, k => k.roundRect(-.2, -2.04, .4, .15, .06), light(col, .08), LW * .9, k => { for (let i = -5; i <= 5; i++) line(k, [[i * .035, -2.04], [i * .035, -1.9]], .01, INK, .4); }); break;
    case 'crew': c.beginPath(); c.moveTo(-.2, -1.98); c.quadraticCurveTo(cx, -1.83, .2, -1.98); c.lineWidth = .05; c.strokeStyle = light(col, .18); c.stroke(); c.beginPath(); c.moveTo(-.2, -1.95); c.quadraticCurveTo(cx, -1.8, .2, -1.95); c.lineWidth = LW * .7; c.strokeStyle = INK; c.stroke(); break;
  }
  if (O.scarf) { shape(c, k => spline(k, [[-.32, -2.0], [-.2, -1.86], [0, -1.82], [.2, -1.86], [.32, -2.0], [.18, -2.1], [-.18, -2.1]]), O.scarf, LW, k => { for (let i = -5; i <= 5; i++) line(k, [[i * .07, -2.1], [i * .06 + .03, -1.8]], .012, dark(O.scarf, .45), .5); }); if (!back) shape(c, k => { const s = p.sway || 0; spline(k, [[.1, -1.9], [.09, -1.65], [.08 + s, -1.42], [.24 + s, -1.41], [.24, -1.65], [.22, -1.9]]); }, dark(O.scarf, .06), LW, k => { for (const y of [-1.52, -1.46]) line(k, [[0, y], [.3, y]], .02, light(O.scarf, .6), .8); }); }
}
function hoodBack(c, S, tr) { const O = S.top; if (O.collar !== 'hood') return; const col = O.col; shape(c, k => spline(k, [[-.52, -2.18], [-.56, -1.98], [-.36, -1.82], [0, -1.78], [.36, -1.82], [.56, -1.98], [.52, -2.18], [.3, -2.3], [-.3, -2.3]]), dark(col, .16)); }
function hoodFront(c, S, p, part = 0) {
  const O = S.top; if (O.collar !== 'hood') return; const col = O.col, cx = (p.body || 0) * .1;
  if (part === 1 && p.back) return;
  if (p.back) { shape(c, k => spline(k, [[-.38, -2.05], [-.3, -1.72], [0, -1.5], [.3, -1.72], [.38, -2.05], [0, -2.12]]), light(col, .05), LW, k => { line(k, [[-.2, -2.0], [0, -1.66], [.2, -2.0]], LW * .7, INK, .6); }); return; }
  if (part !== 1) for (const s of [-1, 1]) shape(c, k => spline(k, [[s * .47, -2.12], [s * .4, -1.9], [cx + s * .1, -1.78], [cx, -1.84], [cx + s * .2, -2.0], [s * .34, -2.12]]), light(col, .06), LW * .9);
  if (O.cord && part !== 2) for (const s of [-1, 1]) { const P = [[cx + s * .12, -1.82], [cx + s * .15, -1.72], [cx + s * .1, -1.62], [cx + s * .14, -1.52]]; line(c, P, .042 + LW * 1.3, INK); line(c, P, .042, O.cord); const q = P[3]; shape(c, k => k.roundRect(q[0] - .028, q[1], .056, .06, .015), light(O.cord, .3), LW * .65); }
}
function shoe(c, x, y, bt, S, lift = 0) {
  const col = S.shoe?.col || '#4b3f78', sole = S.shoe?.sole || '#f3ecf7', a = Math.abs(bt);
  c.save(); c.translate(x, y); c.rotate(lift);
  if (a > .35) { const s = Math.sign(bt); c.scale(s, 1); shape(c, k => { k.moveTo(-.13, -.17); k.lineTo(.08, -.17); k.quadraticCurveTo(.14, -.1, .25, -.09); k.quadraticCurveTo(.33, -.07, .32, 0); k.lineTo(-.15, 0); k.quadraticCurveTo(-.17, -.1, -.13, -.17); }, col, LW * .9, k => { k.fillStyle = sole; k.fillRect(-.3, -.045, .8, .06); line(k, [[-.3, -.048], [.5, -.048]], .014, INK); for (const q of [.08, .13, .18]) line(k, [[q, -.15], [q + .03, -.1]], .018, sole); }); }
  else shape(c, k => { k.moveTo(-.09, -.17); k.lineTo(.09, -.17); k.bezierCurveTo(.12, -.12, .145, -.08, .14, 0); k.lineTo(-.14, 0); k.bezierCurveTo(-.145, -.08, -.12, -.12, -.09, -.17); }, col, LW * .9, k => { k.fillStyle = sole; k.beginPath(); k.ellipse(0, .01, .16, .065, 0, 0, TAU); k.fill(); k.lineWidth = .013; k.strokeStyle = INK; k.stroke(); });
  c.restore();
}

// ---------- named gestures: hand targets in HD, x measured outwards from the body ----------
export const phoneProp = (c, s) => { c.save(); c.rotate(s * .16); shape(c, k => k.roundRect(-.115, -.27, .23, .44, .045), '#2c2358', .022, k => { k.fillStyle = '#8fd0e0'; k.beginPath(); k.roundRect(-.085, -.235, .17, .35, .02); k.fill(); k.fillStyle = 'rgba(255,255,255,.45)'; k.beginPath(); k.moveTo(.01, -.235); k.lineTo(.07, -.235); k.lineTo(-.03, .115); k.lineTo(-.085, .115); k.lineTo(-.085, .08); k.fill(); }); c.restore(); };
const G = {
  down: [[.47, -.87], 'relax', 1.5], hip: [[.4, -1.12], 'fist', 2.6], chest: [[.06, -1.52], 'flat', 2.9], chin: [[.1, -2.0], 'fist', 4.4], point: [[1.05, -1.7], 'point', 0], pointup: [[.56, -2.35], 'point', -1.57],
  wave: [[.78, -2.35], 'open', -1.35], open: [[.86, -1.42], 'open', -.2], up: [[.62, -2.75], 'open', -1.5], fists: [[.55, -2.45], 'fist', -1.5], table: [[.15, -1.66], 'flat', 2.85], clasp: [[.05, -1.3], 'relax', 2.7], hold: [[.2, -1.4], 'hold', 3.0],
  phone: [[.585, -2.18], 'hold', -1.75, phoneProp], shrug: [[.82, -1.62], 'open', -.7], cross: [[-.2, -1.42], 'fist', 3.3], face: [[.22, -2.28], 'open', -1.9], thumb: [[.62, -1.62], 'thumb', -.1], reach: [[1.1, -1.55], 'open', 0], steer: [[.24, -1.5], 'fist', -1.6], head: [[.36, -2.72], 'open', -2.2],
};
export const GESTURES = Object.keys(G);
const armOf = a => { if (Array.isArray(a)) return { t: a, hand: 'relax', ang: null }; if (typeof a === 'string') { const g = G[a] || G.down; return { t: g[0], hand: g[1], ang: g[2], prop: g[3] }; } return { t: a.t, hand: a.hand || 'relax', ang: a.ang ?? null, prop: a.prop }; };

// pose: { expr, turn -1..1 (head), body -1..1 (torso), back, tilt, lean, bob, sq, L, R (gesture | [x,y] | {t,hand,ang,prop}), walk (phase), sit, look, blink, talk, sway }
export function drawChar(c, S, pose = {}) {
  const p = { body: 0, turn: 0, tilt: 0, lean: 0, bob: 0, sq: 0, L: 'down', R: 'down', ...pose }; LW = S.ink || .024; if (p.lw) LW = p.lw;
  const bt = p.body, at = Math.abs(bt), tw = (1 - .3 * at) * (S.slim || 1), skin = S.skin || SKIN, B = S.bottom || { col: '#2a2450' }, sit = p.sit || 0;
  const drop = (1 - (S.leg || 1)) * .89, hipY = -1.02 + p.bob * .5 + sit * .42 + drop, dy = p.bob + sit * .42 + drop;
  c.save(); c.scale(1 + p.sq * .5, 1 - p.sq);
  // legs
  const legLen = S.leg || 1, wk = p.walk, legs = [];
  for (const s of [-1, 1]) {
    let ax = s * .165 * (1 - at * .55), ay = 0, lift = 0, dir = bt >= 0 ? -1 : 1;
    if (wk != null) { const ph = wk * TAU + (s > 0 ? Math.PI : 0); if (at > .35) { ax = Math.sin(ph) * .42 * (p.stride || 1) * Math.sign(bt); ay = -Math.max(0, Math.cos(ph)) * .22 * (p.stride || 1); lift = Math.sign(bt) * (-Math.sin(ph) * .3); } else { ay = -Math.max(0, Math.sin(ph)) * .13; } }
    if (sit) { ax = s * (.2 + .04 * sit) + bt * .42 * sit; ay = 0; }
    if (p.legs) { const o = p.legs[s < 0 ? 0 : 1]; ax += o[0]; ay += o[1]; lift += o[2] || 0; }
    legs.push({ s, ax, ay, lift, dir });
  }
  const leg = q => { const hx = q.s * .165 * (1 - at * .6), a = [hx, hipY], [kn, en] = ik(a, [q.ax, q.ay - .13], .449 * legLen, .449 * legLen, q.dir * (at > .2 || sit ? 1 : .0001)); shoe(c, en[0], en[1] + .14, bt, S, q.lift); const w = B.w || .26; if (sit && at < .45) { const kx = q.ax * 1.06, ky = hipY + .13; tube(c, [kx, ky], [kx, (ky + en[1]) / 2], en, w * .94, B.col, { butt: true, crease: false }); shape(c, k => k.ellipse(kx, ky - .02, w * .6, w * .56, 0, 0, TAU), B.col, LW, k => { glow(k, kx - .04, ky - .06, .14, '#fff8ee', .3); glow(k, kx, ky + .14, .13, '#1a0650', .3); }); return; }
    tube(c, a, kn, B.short ? mixP(kn, a, .1) : en, w, B.col, { butt: true }); if (B.short) { tube(c, kn, mixP(kn, en, .5), [en[0], en[1] + .02], .15, B.sock || skin, { butt: true, crease: false }); } };
  // arms (computed before the torso so the far one can go behind)
  const lean = p.lean, bodyX = f => { c.save(); c.translate(0, hipY); c.rotate(lean); c.translate(0, -hipY + dy); f(); c.restore(); };
  const arm = s => { const A = armOf(s < 0 ? p.L : p.R), sh = [s * .37 * (1 - at * .62) * (S.slim || 1), -1.78], t = [s * A.t[0] + (Array.isArray(p.shift) ? p.shift[0] : 0), A.t[1]], O = S.top; const [el, wr] = [1, -1].map(q => ik(sh, t, .5, .47, q)).sort((m, n) => (n[0][1] + .4 * s * n[0][0]) - (m[0][1] + .4 * s * m[0][0]))[A.bend === -1 ? 1 : 0]; /* elbows fall down and out */ const ang = A.ang != null ? (s < 0 ? Math.PI - A.ang : A.ang) : Math.atan2(wr[1] - el[1], wr[0] - el[0]);
    const w = (O.sleeveW || .235), sc = O.sleeveCol || O.col; const prop = A.prop && (() => { c.save(); c.translate(wr[0] + Math.cos(ang) * .1, wr[1] + Math.sin(ang) * .1); A.prop(c, s); c.restore(); });
    const he = [wr[0] - (wr[0] - el[0]) * .06, wr[1] - (wr[1] - el[1]) * .06];
    if (O.sleeve === 'short' || O.sleeve === 'none') { tube(c, sh, el, he, .15, skin, { crease: false }); prop && prop(); drawHand(c, wr[0], wr[1], ang, A.hand, s < 0 ? -1 : 1, S.hand || 1.12, skin); if (O.sleeve === 'short') tube(c, sh, mixP(sh, el, .4), mixP(sh, el, .82), w, sc, { butt: true, gloss: O.gloss, crease: false }); }
    else { prop && !A.propFront && prop(); drawHand(c, wr[0], wr[1], ang, A.hand, s < 0 ? -1 : 1, S.hand || 1.12, skin); tube(c, sh, el, he, w, sc, { butt: true, gloss: O.gloss !== 0 }); const u = Math.atan2(he[1] - el[1], he[0] - el[0]); c.save(); c.translate(...he); c.rotate(u); shape(c, k => k.roundRect(-.075, -w * .52, .085, w * 1.04, .025), O.cuffCol || light(sc, .1), LW * .8); c.restore(); if (O.sleeveBand) { c.save(); const m = mixP(sh, el, .72); c.translate(...m); c.rotate(Math.atan2(el[1] - sh[1], el[0] - sh[0])); c.fillStyle = O.sleeveBand; c.fillRect(-.05, -w / 2, .1, w); for (const q of [-.05, .05]) line(c, [[q, -w / 2], [q, w / 2]], .013, INK); c.restore(); } } };
  const isOver = s => { const A = armOf(s < 0 ? p.L : p.R); return A.over || (A.t[1] < -1.95 && A.t[0] < .6); };
  const farS = bt > 0 ? 1 : -1, farBehind = at > .3, order = farBehind ? [farS, -farS] : [-1, 1];
  const armsBehind = p.back ? order.filter(s => armOf(s < 0 ? p.L : p.R).t[0] < .4) : farBehind ? [farS].filter(s => !isOver(s)) : [];
  if (!p.back) bodyX(() => hoodBack(c, S, bt)); if (S.cape) bodyX(() => shape(c, k => spline(k, [[-.35, -1.95], [-.55 + (p.sway || 0), -1.2], [-.6 + (p.sway || 0) * 2, -.5], [.6 + (p.sway || 0) * 2, -.5], [.55 + (p.sway || 0), -1.2], [.35, -1.95]]), S.cape));
  bodyX(() => armsBehind.forEach(arm));
  legs.sort((a, b) => a.ay - b.ay || a.s * bt - b.s * bt).forEach(leg);
  if (S.pack && !p.back && at > .3) bodyX(() => shape(c, k => k.roundRect(-Math.sign(bt) * .4 - .2, -1.9, .4, .78, .12), S.pack));
  bodyX(() => { torso(c, S, p, tw); if (S.skirt) shape(c, k => { k.moveTo(-.36 * tw, -1.12); k.lineTo(-.5 * tw, -.52); k.quadraticCurveTo(0, -.45, .5 * tw, -.52); k.lineTo(.36 * tw, -1.12); k.closePath(); }, S.skirt, LW, k => { for (let i = -3; i <= 3; i++) line(k, [[i * .1, -1.1], [i * .14, -.45]], LW * .6, INK, .5); });
    if (S.pack && !p.back && at <= .3) for (const s of [-1, 1]) { line(c, [[s * .24, -1.98], [s * .26, -1.6], [s * .33, -1.3]], .1 + LW * 1.6, INK); line(c, [[s * .24, -1.98], [s * .26, -1.6], [s * .33, -1.3]], .1, S.pack); }
    const under = order.filter(s => !armsBehind.includes(s) && !isOver(s)), over = order.filter(s => !armsBehind.includes(s) && isOver(s));
    if (!p.back) hoodFront(c, S, p, 1);
    under.forEach(arm);
    if (S.pack && p.back) shape(c, k => k.roundRect(-.3, -1.93, .6, .82, .14), S.pack, LW, k => { glow(k, -.15, -1.7, .3, '#fff', .18); k.beginPath(); k.roundRect(-.2, -1.48, .4, .3, .06); k.lineWidth = LW; k.strokeStyle = INK; k.stroke(); line(k, [[-.3, -1.62], [0, -1.58], [.3, -1.62]], LW * .8, INK); });
    if (!p.back) hoodFront(c, S, p, 2);
    c.save(); c.translate(bt * .05 + (p.hx || 0), -2.0); c.rotate(p.tilt - lean * .5); c.translate(0, -.43 + (p.hy || 0)); const hs = S.head || 1; c.scale(hs, hs); head(c, S, p); c.restore();
    if (p.back) hoodFront(c, S, p);
    over.forEach(arm); });
  if (p.front) { c.translate(p.lean * 1.4, dy); p.front(c); } c.restore();
}
export { shape, line, tube, spline, glow };

// ---------- extras: an invented passer-by per seed, for backgrounds. crowd() returns cast entries: cast: { nico: ..., ...crowd({ n: 6, x: [-3, 3], z: [-5, -4] }) }
const pick = (a, r) => a[Math.floor(r * a.length) % a.length], h01 = (s, k) => { const q = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return q - Math.floor(q); };
export function extra(seed = 1) { const r = k => h01(seed, k), lady = r(1) > .5, hc = pick(['#2f2a55', '#5a3226', '#8a4a2a', '#e8b93e', '#b5532f', '#33223f', '#8d8aa6'], r(2)), warm = ['#c8453e', '#d9763a', '#5fae8f', '#3f6fae', '#8a6bd0', '#e58aa8', '#6f9a4e', '#4a5a8a', '#a3324f', '#c9973a'], S = { size: .5 + r(3) * .07, lash: lady ? 1 : 0, hair: { style: pick(lady ? ['bob', 'long', 'straight', 'curly', 'bun', 'pony', 'braids'] : ['short', 'messy', 'spiky', 'quiff', 'bowl', 'afro', 'flat'], r(4)), col: hc }, top: { col: pick(warm, r(5)), collar: pick(['hood', 'shirt', 'crew', 'turtle'], r(6)) }, bottom: { col: pick(['#3a3560', '#2f4a78', '#5a4b86', '#4a3a48', '#2f6f78'], r(7)) }, shoe: { col: pick(['#fbf0dc', '#5a2b45', '#e2573a'], r(8)) } }; if (r(9) > .6) S.top.stripes = [[-1.55, .15, '#fbeedd']]; else if (r(9) > .35) S.top.inner = '#fbeedd'; if (r(10) > .72) S.glasses = { kind: r(11) > .5 ? 'round' : 'square' }; if (r(12) > .6) S.pack = pick(warm, r(13)); if (!lady && r(14) > .8) S.hat = { kind: r(15) > .5 ? 'cap' : 'beanie', col: pick(warm, r(16)) }; return S; }
export function crowd({ n = 6, x = [-3, 3], z = [-5, -4], seed = 1, look = 0, expr, walk = 0 } = {}) { const o = {}; for (let i = 0; i < n; i++) { const r = k => h01(seed * 31 + i * 7.7, k), px = x[0] + (x[1] - x[0]) * ((i + .25 + r(1) * .5) / n), pz = z[0] + (z[1] - z[0]) * h01(seed + i * 3.1, 2), d = look === 'cam' ? 0 : look || (r(3) - .5) * 1.3; o['extra' + seed + '_' + i] = { spec: extra(seed * 100 + i), at: [px, pz], ...(walk ? { to: [px + walk, pz] } : {}), pose: { turn: d, body: walk ? .8 * Math.sign(walk) : d * .5, walk: walk ? true : undefined, expr: expr || pick(['neutral', 'smile', 'bored', 'joy', 'serious', 'neutral'], r(4)), L: walk ? 'down' : pick(['down', 'hip', 'clasp', 'down', 'cross'], r(5)), R: walk ? 'down' : pick(['down', 'open', 'clasp', 'phone', 'cross'], r(5)), blink: undefined } }; } return o; }
