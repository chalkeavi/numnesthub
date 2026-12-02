// Themed element effects on one canvas: metals and stones fall, gases drift (and make the table dizzy),
// liquids drip, radioactive elements glow. No assets, canvas only; skipped for reduced-motion users.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Material colours [light, dark] for elements that have a recognisable look
const LOOK = {
  Au: ['#ffe27a', '#b8860b'], Ag: ['#f4f6f8', '#9aa3ad'], Pt: ['#eef0f3', '#8d96a1'], Pd: ['#eceef0', '#8a929b'], Rh: ['#f0f1f4', '#959ca6'],
  Cu: ['#f5a26b', '#9c4a1a'], Fe: ['#b9c0c8', '#5d6670'], Zn: ['#cfdbe6', '#7a8b9c'], Ni: ['#d9d5c8', '#8a8577'], Co: ['#b7c2d6', '#4f6080'],
  Cr: ['#e6ecf2', '#7f8c99'], Ti: ['#c8cdd3', '#6f7781'], Al: ['#e3e8ee', '#9aa5b1'], Pb: ['#9aa1b0', '#4c5260'], Sn: ['#dde2e6', '#8c959c'],
  Bi: ['#f0c4ff', '#4f7fd6'], Os: ['#b9c9de', '#56657d'], W: ['#c6c9cc', '#6b7076'], Mg: ['#eef1f4', '#a0a9b2'], Cs: ['#f3dc8a', '#b39434'],
  C: ['#5b6168', '#1d2126'], S: ['#fff07a', '#c9a800'], P: ['#ff8a7a', '#b3261e'], I: ['#9b6bd1', '#3d1f66'], Se: ['#b3616b', '#4d2a2f'],
  Si: ['#a9b8cc', '#3f4d63'], B: ['#8a6d55', '#3b2a1d'], As: ['#a3a7ab', '#55595d'], Sb: ['#c9ced3', '#6d737a'], Te: ['#c5cbd1', '#6a7178'],
  Ge: ['#c3c8cf', '#6a727c'], Ca: ['#f5f2ea', '#b9b2a0'], Na: ['#eef1f4', '#9fa8b2'], K: ['#e9edf1', '#98a2ad'], Li: ['#eef0f2', '#a3abb3'],
  U: ['#b8d98a', '#4f6b2a'], Nd: ['#c9ced6', '#5e6672'],
};
const GAS = { Cl: '#c8e86b', F: '#f3f19b', He: '#ffc2d8', Ne: '#ff7a3a', Ar: '#b48cff', Kr: '#e3ecff', Xe: '#7fb0ff', Rn: '#9fe0a8', O: '#cfe6ff', N: '#d7e2ee', H: '#dff1ff' };
const LIQUID = { Hg: ['#f2f4f7', '#8b939c'], Br: ['#c2462a', '#5e1608'] };
// Everyday things made from (or famous for) the element
const THINGS = {
  H: ['💧'], He: ['🎈'], Li: ['🔋'], Be: ['🔭'], C: ['💎', '✏️'], N: ['🌱'], O: ['🫧'], F: ['🪥'], Ne: ['💡'], Na: ['🧂'], Mg: ['🎆'],
  Al: ['🥫'], Si: ['💻'], P: ['🔥'], S: ['🌋'], Cl: ['🏊'], Ar: ['💡'], K: ['🍌'], Ca: ['🦴', '🥛'], Ti: ['✈️'], Fe: ['🔩', '🧲'],
  Ni: ['🪙'], Cu: ['🔌'], Zn: ['🔋'], Ga: ['🫠'], Br: ['🧪'], Kr: ['💡'], Sr: ['🎆'], Ag: ['🥄', '🥈'], Sn: ['🥫'], I: ['🩹'],
  Xe: ['🔦'], Cs: ['⏱️'], Ba: ['🎆'], Nd: ['🧲', '🎧'], Eu: ['💶'], W: ['💡'], Pt: ['💍'], Au: ['🪙', '👑', '🏆'], Hg: ['🌡️'],
  Pb: ['🔋'], U: ['⚛️'], Pu: ['🛰️'], Am: ['🚨'], Co: ['🔵'], Cr: ['🚿'], Pd: ['🚗'], Rh: ['💍'], In: ['📱'], Ge: ['📡'], Sc: ['🚲'],
};

function theme(e) {
  const things = THINGS[e.s] || [];
  if (e.pred) return { kind: 'atoms', colors: ['#cfe0ff', '#5b7bd6'], things: ['⚛️'] };
  if (e.ph === 'gas') return { kind: 'gas', color: GAS[e.s] || '#d9e6f2', things, dizzy: true };
  if (e.ph === 'liquid') return { kind: 'liquid', colors: LIQUID[e.s], things };
  const look = LOOK[e.s];
  const metal = !['nonmetal', 'halogen', 'metalloid'].includes(e.c);
  const colors = look || (metal ? ['#d7dde3', '#7d8792'] : ['#cfc6b8', '#6e6556']);
  return { kind: metal ? 'nugget' : 'crystal', colors, things, rad: !!e.rad, shine: e.s === 'Au' || e.s === 'Ag' || e.s === 'Pt' };
}

let canvas, ctx, parts = [], raf = 0, w = 0, h = 0, dpr = 1, last = 0;
function ensure() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'pt-fx'; canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
}
const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function shape(n) { // irregular stone / nugget outline
  const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * R(0.7, 1), Math.sin(a) * R(0.7, 1)]); }
  return pts;
}

function spawn(t, origin) {
  const small = w < 700; const n = small ? 22 : 36; const out = [];
  for (let i = 0; i < n; i++) {
    const useThing = t.things.length && Math.random() < (t.kind === 'gas' ? 0.14 : 0.28);
    const base = { life: 0, delay: R(0, 1.6), max: R(4.5, 6), rot: R(0, 6.28), vr: R(-0.9, 0.9), thing: useThing ? pick(t.things) : null };
    if (t.kind === 'gas') {
      out.push({ ...base, type: useThing ? 'thing' : 'puff', x: R(0, w), y: R(h * 0.35, h + 60), vx: R(-8, 8), vy: R(-26, -9), r: R(34, small ? 70 : 110), ph: R(0, 6.28), size: R(34, 48), max: R(5, 6.5) });
    } else if (t.kind === 'liquid') {
      out.push({ ...base, type: useThing ? 'thing' : 'drop', x: R(0, w), y: R(-h * 0.3, -20), vx: 0, vy: R(110, 190), r: R(9, 16), size: R(34, 48) });
    } else if (t.kind === 'atoms') {
      out.push({ ...base, type: 'atom', x: origin ? origin.x + R(-140, 140) : R(0, w), y: origin ? origin.y + R(-100, 100) : R(0, h), vx: R(-15, 15), vy: R(-15, 15), r: R(4, 8), size: R(28, 40), max: R(1.8, 3.2), thing: Math.random() < 0.3 ? '⚛️' : null });
    } else {
      out.push({ ...base, type: useThing ? 'thing' : t.kind, x: R(-20, w + 20), y: R(-h * 0.25, -40), vx: R(-15, 15), vy: R(20, 60), g: R(120, 190), r: R(small ? 13 : 16, small ? 24 : 34), pts: shape(Math.floor(R(6, 9))), size: R(36, 52), facets: Math.floor(R(4, 7)) });
      if (t.rad && Math.random() < 0.5) out.push({ ...base, type: 'glow', x: R(0, w), y: R(0, h), vx: R(-6, 6), vy: R(-12, -4), r: R(3, 6), max: R(3, 4.5) });
    }
  }
  return out;
}

function metal(c, colors, r) {
  const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, colors[0]); g.addColorStop(0.55, colors[1]); g.addColorStop(1, colors[0]); return g;
}

function draw(t, dt) {
  ctx.clearRect(0, 0, w, h);
  parts = parts.filter((p) => p.life < p.max && p.y < h + 80);
  for (const p of parts) {
    if (p.delay > 0) { p.delay -= dt; continue; }
    p.life += dt;
    const fadeIn = Math.min(1, p.life / 0.35); const fadeOut = Math.min(1, (p.max - p.life) / 1); const a = Math.max(0, Math.min(fadeIn, fadeOut));
    if (p.g) p.vy += p.g * dt;
    if (p.type === 'puff' || (t.kind === 'gas' && p.type === 'thing')) { p.ph += dt * 1.3; p.vx += Math.sin(p.ph) * 12 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = a;
    if (p.type === 'thing') {
      ctx.rotate(p.rot * 0.3); ctx.font = `${p.size}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.thing, 0, 0);
    } else if (p.type === 'puff') {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r); g.addColorStop(0, t.color + 'cc'); g.addColorStop(1, t.color + '00');
      ctx.globalAlpha = a * 0.75; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.28); ctx.fill();
    } else if (p.type === 'drop') {
      const [lt, dk] = t.colors; const g = ctx.createLinearGradient(-p.r, -p.r * 2, p.r, p.r); g.addColorStop(0, lt); g.addColorStop(1, dk);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -p.r * 2.2); ctx.bezierCurveTo(p.r, -p.r * 0.6, p.r, p.r, 0, p.r); ctx.bezierCurveTo(-p.r, p.r, -p.r, -p.r * 0.6, 0, -p.r * 2.2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-p.r * 0.35, -p.r * 0.2, p.r * 0.22, 0, 6.28); ctx.fill();
    } else if (p.type === 'nugget') {
      ctx.rotate(p.rot); ctx.fillStyle = metal(ctx, t.colors, p.r); ctx.beginPath();
      p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * p.r, y * p.r) : ctx.moveTo(x * p.r, y * p.r))); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1; ctx.stroke();
      if (t.shine) { const s = (Math.sin(p.life * 6 + p.rot) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${0.35 + s * 0.5})`; ctx.beginPath(); ctx.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.18, 0, 6.28); ctx.fill(); }
    } else if (p.type === 'crystal') {
      ctx.rotate(p.rot); const n = p.facets; ctx.beginPath();
      for (let i = 0; i < n; i++) { const ang = (i / n) * 6.28; const rr = i % 2 ? p.r * 0.75 : p.r * 1.15; i ? ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr) : ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      ctx.closePath(); ctx.fillStyle = metal(ctx, t.colors, p.r); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(0, p.r); ctx.moveTo(-p.r * 0.8, 0); ctx.lineTo(p.r * 0.8, 0); ctx.stroke();
    } else if (p.type === 'glow' || p.type === 'atom') {
      const col = p.type === 'glow' ? '#7dff9a' : t.colors[1];
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 4); g.addColorStop(0, col); g.addColorStop(1, col + '00');
      ctx.globalAlpha = a * (p.type === 'atom' ? (Math.sin(p.life * 25) + 1) / 2 : 0.8);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.r * 4, 0, 6.28); ctx.fill();
      if (p.thing) { ctx.font = `${p.size}px system-ui, "Apple Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.thing, 0, 0); }
    }
    ctx.restore();
  }
}

let current = null; let dizzyEl = null;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
  draw(current, dt);
  if (parts.length) raf = requestAnimationFrame(loop);
  else { raf = 0; ctx.clearRect(0, 0, w, h); }
}

// Play the effect for an element. `origin` = {x, y} in viewport pixels (optional). `dizzyTarget` gets a sway class for gases.
export function playElement(e, { origin, dizzyTarget } = {}) {
  if (reduce || !e) return;
  ensure();
  current = theme(e);
  parts = spawn(current, origin);
  if (current.dizzy && dizzyTarget) {
    dizzyEl = dizzyTarget; dizzyEl.classList.remove('fx-dizzy'); void dizzyEl.offsetWidth; dizzyEl.classList.add('fx-dizzy');
    setTimeout(() => dizzyEl && dizzyEl.classList.remove('fx-dizzy'), 3200);
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
}
export function stopFx() { parts = []; if (dizzyEl) dizzyEl.classList.remove('fx-dizzy'); }
export const fxEnabled = !reduce;
