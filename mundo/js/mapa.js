// mapa.js — cena do mapa-múndi (Caramelo anda entre as fases).
// Cena HD: desenha direto na tela real em coordenadas lógicas W×H (vetor nítido).
import { W, H, Input } from './motor.js';
import { MUNDOS, FASES } from './fases.js';
import { SFX, tocaMusica } from './audio.js';
import { estado, salva, faseLiberada, NOS, CAMINHOS, MAPA_W, MAPA_H,
  caminhoAberto, totalDourados } from './estado.js';

const VEL = 80;                      // px/s andando no mapa
const TOPO = 26;                     // altura do painel
const TAU = Math.PI * 2;
const FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// cão escolhido (opcional: caes.js pode não existir)
let CAES = null;
import('./caes.js').then(m => { CAES = m; }).catch(() => {});

// Regiões (elipses com contorno orgânico) — índice = mundo-1
const REGIOES = [
  { tema: 'quintal', cx: 140, cy: 272, rx: 140, ry: 92, chao: ['#8fdc5a', '#4fae3c'], areia: '#f3e2a8', rocha: ['#9a7446', '#5e4426'], raso: '#5cc8e0' },
  { tema: 'praia',   cx: 392, cy: 270, rx: 132, ry: 92, chao: ['#fbe8a8', '#e9c674'], areia: '#fff6d8', rocha: ['#c89a5a', '#8a6232'], raso: '#46e0d8' },
  { tema: 'caverna', cx: 556, cy: 128, rx: 160, ry: 92, chao: ['#9a7cc4', '#5e4488'], areia: '#cdb8e6', rocha: ['#4a3468', '#2a1c40'], raso: '#5aa8e8' },
  { tema: 'cidade',  cx: 792, cy: 226, rx: 136, ry: 86, chao: ['#5a5f86', '#33374f'], areia: '#a8a4c0', rocha: ['#2e3048', '#191a2a'], raso: '#4a8ad8' },
  { tema: 'fabrica', cx: 996, cy: 124, rx: 156, ry: 94, chao: ['#8f8780', '#57514c'], areia: '#c4b8a6', rocha: ['#45403b', '#25221f'], raso: '#4a7ab8' },
];
REGIOES.forEach((r, i) => { r.ph = [hash(i, 1) * TAU, hash(i, 2) * TAU, hash(i, 3) * TAU]; });

// ---------- utilidades ----------
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const lerp = (a, b, t) => a + (b - a) * t;
const nomeMundo = n => (MUNDOS?.find?.(m => m.n === n)?.nome) || `Mundo ${n}`;
const faseInfo = id => FASES?.find?.(f => f.id === id);
const raioIlha = (R, a) => 1 + 0.07 * Math.sin(3 * a + R.ph[0]) + 0.045 * Math.sin(5 * a + R.ph[1]) + 0.025 * Math.sin(9 * a + R.ph[2]);

// contorno suave da ilha, expandido "e" px e deslocado "dy"
function ilhaPath(g, R, e = 0, dy = 0, novo = true) {
  const N = 80, p = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, f = raioIlha(R, a);
    p.push([R.cx + Math.cos(a) * (R.rx * f + e), R.cy + dy + Math.sin(a) * (R.ry * f + e)]);
  }
  if (novo) g.beginPath();
  g.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
  for (let i = 1; i <= N; i++) {
    const a = p[i % N], b = p[(i + 1) % N];
    g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  g.closePath();
}

// ---------- geometria dos caminhos ----------
function polilinha(c) {
  const a = NOS[c.de], b = NOS[c.para];
  return [[a.x, a.y], ...c.pts, [b.x, b.y]];
}
const GEO = CAMINHOS.map(c => {
  const pts = polilinha(c);
  const seg = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    seg.push(L); total += L;
  }
  return { c, pts, seg, total };
});
function pontoEm(g, dist) {
  let d = Math.max(0, Math.min(g.total, dist));
  for (let i = 0; i < g.seg.length; i++) {
    if (d <= g.seg[i] || i === g.seg.length - 1) {
      const t = g.seg[i] ? d / g.seg[i] : 0;
      const [ax, ay] = g.pts[i], [bx, by] = g.pts[i + 1];
      return [lerp(ax, bx, t), lerp(ay, by, t), bx - ax, by - ay];
    }
    d -= g.seg[i];
  }
  const p = g.pts[g.pts.length - 1];
  return [p[0], p[1], 0, 0];
}
function tracaCaminho(ctx, g, lim) {
  ctx.beginPath();
  ctx.moveTo(g.pts[0][0], g.pts[0][1]);
  let d = 0;
  for (let i = 0; i < g.seg.length; i++) {
    if (d + g.seg[i] <= lim) { ctx.lineTo(g.pts[i + 1][0], g.pts[i + 1][1]); d += g.seg[i]; continue; }
    const [x, y] = pontoEm(g, lim); ctx.lineTo(x, y); break;
  }
}
function distSeg(px_, py_, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px_ - ax) * dx + (py_ - ay) * dy) / L));
  return Math.hypot(px_ - ax - dx * t, py_ - ay - dy * t);
}
// ponto longe dos caminhos e dos nós?
function livre(x, y, r = 10) {
  for (const id in NOS) if (Math.hypot(NOS[id].x - x, NOS[id].y - y) < r + (NOS[id].chefe ? 16 : 9)) return false;
  for (const g of GEO) for (let i = 0; i < g.pts.length - 1; i++)
    if (distSeg(x, y, g.pts[i][0], g.pts[i][1], g.pts[i + 1][0], g.pts[i + 1][1]) < r) return false;
  return true;
}
function dentro(R, x, y, k = 0.86) {
  const a = Math.atan2((y - R.cy) / R.ry, (x - R.cx) / R.rx);
  const dx = (x - R.cx) / R.rx, dy = (y - R.cy) / R.ry;
  return Math.hypot(dx, dy) < raioIlha(R, a) * k;
}

// ---------- primitivas vetoriais ----------
function elipse(g, x, y, rx, ry, cor) { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function sombraChao(g, x, y, rx, a = 0.28) { elipse(g, x + 1.5, y + 0.5, rx, rx * 0.38, `rgba(20,30,20,${a})`); }
function radial(g, x, y, r, c1, c2) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, c1); gr.addColorStop(1, c2); return gr;
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function estrela(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.2, y - s * 0.2); g.lineTo(x + s, y); g.lineTo(x + s * 0.2, y + s * 0.2);
  g.lineTo(x, y + s); g.lineTo(x - s * 0.2, y + s * 0.2); g.lineTo(x - s, y); g.lineTo(x - s * 0.2, y - s * 0.2); g.fill();
}

// ---------- decorações estáticas ----------
function arvore(g, x, y, s = 1, tons = ['#7fd45a', '#2f8a32']) {
  sombraChao(g, x, y, 7 * s);
  g.fillStyle = '#7a4c26'; rrect(g, x - 1.3 * s, y - 7 * s, 2.6 * s, 7 * s, 1); g.fill();
  for (const [ox, oy, r] of [[-3.5, -9, 4.6], [3.5, -9.5, 4.4], [0, -13, 5.6]]) {
    g.fillStyle = radial(g, x + ox * s, y + oy * s, r * s, tons[0], tons[1]);
    g.beginPath(); g.arc(x + ox * s, y + oy * s, r * s, 0, TAU); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - 2 * s, y - 15 * s, 1.6 * s, 0, TAU); g.fill();
}
function casinha(g, x, y) {
  sombraChao(g, x + 2, y, 14, 0.3);
  g.fillStyle = '#f2c27a'; g.fillRect(x - 10, y - 13, 20, 13);
  g.fillStyle = '#d99a52'; g.fillRect(x + 4, y - 13, 6, 13);
  g.fillStyle = '#c4422c'; g.beginPath(); g.moveTo(x - 13, y - 12); g.lineTo(x, y - 24); g.lineTo(x + 13, y - 12); g.closePath(); g.fill();
  g.fillStyle = '#e25a3a'; g.beginPath(); g.moveTo(x - 13, y - 12); g.lineTo(x, y - 24); g.lineTo(x, y - 12); g.closePath(); g.fill();
  g.fillStyle = '#6b3a1e'; rrect(g, x - 3.5, y - 8, 7, 8, 3); g.fill();
  g.fillStyle = '#3a2210'; g.beginPath(); g.arc(x, y - 4, 2.6, Math.PI, 0); g.fill();
  g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x + 7, y - 7, 1.2, 0, TAU); g.fill();
  elipse(g, x + 13, y - 1, 3, 1.4, '#d33b3b'); elipse(g, x + 13, y - 1.6, 2.2, 0.8, '#8a4a22');
}
function cerca(g, x, y, n) {
  g.fillStyle = 'rgba(30,60,20,0.25)'; g.fillRect(x, y, n * 5, 1.5);
  g.fillStyle = '#ece6d6'; g.fillRect(x - 1, y - 5.2, n * 5 + 1, 1.2); g.fillRect(x - 1, y - 2.4, n * 5 + 1, 1.2);
  for (let i = 0; i <= n; i++) {
    const px_ = x + i * 5 - 1;
    g.fillStyle = '#fffdf4'; g.beginPath(); g.moveTo(px_, y); g.lineTo(px_, y - 6.5); g.lineTo(px_ + 1, y - 7.8); g.lineTo(px_ + 2, y - 6.5); g.lineTo(px_ + 2, y); g.fill();
    g.fillStyle = '#cfc6b0'; g.fillRect(px_ + 1.4, y - 6.5, 0.6, 6.5);
  }
}
function varal(g, x1, x2, y) {
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(x1, y); g.lineTo(x1, y - 12); g.moveTo(x2, y); g.lineTo(x2, y - 12); g.stroke();
  g.strokeStyle = '#eee'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x1, y - 11); g.quadraticCurveTo((x1 + x2) / 2, y - 8, x2, y - 11); g.stroke();
  const roupas = [['#e85a5a', 5, 5], ['#4a8ae8', 6, 4], ['#f0d040', 4, 5.5], ['#fff', 4, 4]];
  roupas.forEach(([c, w, h], i) => {
    const rx = x1 + 3 + i * (x2 - x1 - 6) / 4, ry = y - 10.2 + Math.sin((i + 0.5) / 4 * Math.PI) * 1.8;
    g.fillStyle = c; rrect(g, rx, ry, w, h, 0.8); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(rx + w - 1, ry, 1, h);
  });
}
function flor(g, x, y, cor) {
  g.fillStyle = cor;
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1, 0.9, 0, TAU); g.fill(); }
  g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(x, y, 0.6, 0, TAU); g.fill();
}
function coqueiro(g, x, y, inc = 1) {
  sombraChao(g, x + inc * 6, y, 8, 0.22);
  const tx = x + inc * 5, ty = y - 20;
  g.strokeStyle = '#8a5a2c'; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + inc * 0.5, y - 12, tx, ty); g.stroke();
  g.strokeStyle = '#b07a42'; g.lineWidth = 1;
  for (let i = 1; i < 6; i++) { const t = i / 6; const bx = lerp(x, tx, t * t), by = lerp(y, ty, t);
    g.beginPath(); g.moveTo(bx - 1.2, by); g.lineTo(bx + 1.2, by - 0.4); g.stroke(); }
  const folhas = [[-1, -0.2], [1, -0.2], [-0.7, 0.6], [0.7, 0.6], [0, -1], [-0.3, 0.9]];
  for (const [dx, dy] of folhas) {
    const ex = tx + dx * 11, ey = ty + dy * 6 + 3;
    g.fillStyle = dy > 0.5 ? '#2e8a3a' : '#3fb24a';
    g.beginPath(); g.moveTo(tx, ty);
    g.quadraticCurveTo(tx + dx * 6, ty + dy * 6 - 5, ex, ey);
    g.quadraticCurveTo(tx + dx * 5, ty + dy * 3 - 1, tx, ty); g.fill();
  }
  for (const [ox, oy] of [[-1.2, 1.2], [1.3, 1.4], [0, 2]]) elipse(g, tx + ox, ty + oy, 1.3, 1.3, '#6b4423');
}
function guardaSol(g, x, y, c1, c2) {
  sombraChao(g, x + 3, y, 7, 0.2);
  g.fillStyle = c1; rrect(g, x - 7, y - 3, 9, 4, 1); g.fill();
  g.strokeStyle = '#eee'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y - 12); g.stroke();
  for (let k = 0; k < 6; k++) {
    g.fillStyle = k % 2 ? c1 : c2;
    const a0 = Math.PI + k / 6 * Math.PI, a1 = Math.PI + (k + 1) / 6 * Math.PI;
    g.beginPath(); g.moveTo(x + 1, y - 11); g.ellipse(x + 1, y - 11, 8, 4.5, 0, a0, a1); g.closePath(); g.fill();
  }
}
function farol(g, x, y) {
  sombraChao(g, x + 3, y, 7, 0.3);
  elipse(g, x, y, 6, 2.2, '#8a7a6a');
  for (let i = 0; i < 4; i++) {
    const y0 = y - i * 5, w0 = 4.4 - i * 0.5, w1 = 4.4 - (i + 1) * 0.5;
    g.fillStyle = i % 2 ? '#fff' : '#e03a3a';
    g.beginPath(); g.moveTo(x - w0, y0); g.lineTo(x - w1, y0 - 5); g.lineTo(x + w1, y0 - 5); g.lineTo(x + w0, y0); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 1, y - 20); g.lineTo(x + 2.4, y - 20); g.lineTo(x + 4.4, y); g.fill();
  g.fillStyle = '#333'; g.fillRect(x - 3, y - 21, 6, 1.2);
  g.fillStyle = '#ffe9a0'; g.fillRect(x - 2, y - 25, 4, 4);
  g.fillStyle = '#c03030'; g.beginPath(); g.moveTo(x - 3, y - 25); g.lineTo(x, y - 28.5); g.lineTo(x + 3, y - 25); g.fill();
}
function montanha(g, x, y, w, h) {
  const l = x - w / 2, r = x + w / 2, top = y - h;
  sombraChao(g, x + 3, y, w * 0.55, 0.3);
  g.fillStyle = '#5e3f86';
  g.beginPath(); g.moveTo(l, y); g.lineTo(x - w * 0.12, top + h * 0.08); g.lineTo(x, top); g.lineTo(x + w * 0.15, top + h * 0.12); g.lineTo(r, y); g.closePath(); g.fill();
  g.fillStyle = '#9a78c8';
  g.beginPath(); g.moveTo(l, y); g.lineTo(x - w * 0.12, top + h * 0.08); g.lineTo(x, top); g.lineTo(x + 1, y); g.closePath(); g.fill();
  g.fillStyle = '#7c5aa8';
  g.beginPath(); g.moveTo(x - w * 0.2, y); g.lineTo(x - w * 0.05, top + h * 0.5); g.lineTo(x + 1, y); g.fill();
  g.fillStyle = '#f4efff';
  g.beginPath(); g.moveTo(x - w * 0.12, top + h * 0.08); g.lineTo(x, top); g.lineTo(x + w * 0.15, top + h * 0.12);
  g.lineTo(x + w * 0.1, top + h * 0.3); g.lineTo(x + w * 0.03, top + h * 0.22); g.lineTo(x - w * 0.04, top + h * 0.32); g.lineTo(x - w * 0.16, top + h * 0.2); g.closePath(); g.fill();
  g.fillStyle = 'rgba(160,150,220,0.6)';
  g.beginPath(); g.moveTo(x, top); g.lineTo(x + w * 0.15, top + h * 0.12); g.lineTo(x + w * 0.1, top + h * 0.3); g.lineTo(x + w * 0.03, top + h * 0.22); g.closePath(); g.fill();
}
function caverna(g, x, y) {
  sombraChao(g, x, y + 1, 12, 0.3);
  g.fillStyle = '#4a3466'; g.beginPath(); g.ellipse(x, y, 12, 11, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#0e0818'; g.beginPath(); g.ellipse(x, y, 7.5, 8, 0, Math.PI, 0); g.fill();
  g.strokeStyle = '#8a5a2c'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(x - 7.5, y); g.lineTo(x - 7.5, y - 7); g.lineTo(x + 7.5, y - 7); g.lineTo(x + 7.5, y); g.stroke();
  g.strokeStyle = '#a09080'; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(x - 3, y - 1); g.lineTo(x - 5, y + 7); g.moveTo(x + 3, y - 1); g.lineTo(x + 5, y + 7); g.stroke();
  g.strokeStyle = '#6a4a2a'; g.lineWidth = 0.8;
  for (let i = 0; i < 4; i++) { const yy = y + 0.5 + i * 2; const k = (yy - y) / 8; g.beginPath(); g.moveTo(x - 3.5 - k * 2.5, yy); g.lineTo(x + 3.5 + k * 2.5, yy); g.stroke(); }
  g.fillStyle = '#6a6a7a'; rrect(g, x + 8, y + 1, 6, 4, 0.8); g.fill();
  g.fillStyle = '#3fd0e8'; g.beginPath(); g.arc(x + 10, y + 1, 1.4, 0, TAU); g.arc(x + 12.4, y + 1.2, 1.2, 0, TAU); g.fill();
}
function predio(g, x, y, w, h, i) {
  g.fillStyle = 'rgba(0,0,10,0.35)'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w + 6, y + 3); g.lineTo(x + 6, y + 3); g.lineTo(x, y); g.fill();
  const gr = g.createLinearGradient(x, y - h, x + w, y);
  gr.addColorStop(0, i % 2 ? '#4a4f78' : '#565a86'); gr.addColorStop(1, i % 2 ? '#262a44' : '#2c2f4c');
  g.fillStyle = gr; g.fillRect(x, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + w - 3, y - h, 3, h);
  g.fillStyle = 'rgba(255,179,106,0.35)'; g.fillRect(x, y - h, w, 1);
  g.fillStyle = '#1e2036'; g.fillRect(x - 0.5, y - h - 1.5, w + 1, 1.6);
  if (i % 3 === 0) { g.fillStyle = '#3a3e5e'; g.fillRect(x + 3, y - h - 5, 5, 4); g.strokeStyle = '#aaa'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + w - 4, y - h - 1); g.lineTo(x + w - 4, y - h - 9); g.stroke(); }
}
function galpao(g, x, y, w) {
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 3, y, w, 3);
  const gr = g.createLinearGradient(x, y - 16, x, y);
  gr.addColorStop(0, '#9a938a'); gr.addColorStop(1, '#5e5852');
  g.fillStyle = gr; g.fillRect(x, y - 14, w, 14);
  for (let i = 0; i < w; i += 8) {
    g.fillStyle = '#b8afa2'; g.beginPath(); g.moveTo(x + i, y - 14); g.lineTo(x + i + 6, y - 20); g.lineTo(x + i + 6, y - 14); g.fill();
    g.fillStyle = '#6a8aa8'; g.fillRect(x + i + 6, y - 20, 2, 6);
  }
  g.fillStyle = '#2a2622'; rrect(g, x + w / 2 - 5, y - 9, 10, 9, 1); g.fill();
  g.strokeStyle = '#4a4440'; g.lineWidth = 0.5;
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + w / 2 - 5, y - 9 + k * 2.2); g.lineTo(x + w / 2 + 5, y - 9 + k * 2.2); g.stroke(); }
  for (let k = 0; k < w; k += 4) { g.fillStyle = (k / 4) % 2 ? '#e8b830' : '#2a2622'; g.fillRect(x + k, y - 2, 4, 1.4); }
}
function chamine(g, x, y, h) {
  sombraChao(g, x + 3, y, 6, 0.35);
  const gr = g.createLinearGradient(x - 4, 0, x + 4, 0);
  gr.addColorStop(0, '#c45a40'); gr.addColorStop(1, '#6a2a1e');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 3, y - h); g.lineTo(x + 3, y - h); g.lineTo(x + 4, y); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 6; i < h; i += 8) g.fillRect(x - 3.6, y - h + i, 7.2, 1.2);
  g.fillStyle = '#2a2a2a'; g.fillRect(x - 4, y - h - 1.5, 8, 2);
}

// decoração animada (posições fixas)
const DECOR = {
  cristais: [[470, 84], [508, 150], [570, 80], [620, 124], [520, 186], [652, 160], [430, 104], [590, 196], [612, 70], [400, 128]],
  janelas: [],
  fumaca: [[941, 166], [1009, 132], [1097, 172], [964, 98]],
  engrenagens: [[1040, 172, 7], [1052, 184, 4.5], [926, 120, 6], [1122, 160, 6.5]],
  luzes: [[930, 178], [1004, 144], [1074, 184], [1110, 110], [948, 92]],
};
const PREDIOS = [
  [690, 268, 18, 44], [716, 250, 14, 30], [742, 300, 20, 56], [800, 210, 16, 40], [822, 196, 22, 60],
  [848, 290, 16, 36], [880, 262, 18, 48], [760, 190, 14, 34], [900, 230, 12, 28],
].filter(([x, y, w]) => livre(x + w / 2, y - 6, w / 2 + 4));
PREDIOS.forEach(([x, y, w, h]) => {
  for (let jy = y - h + 4; jy < y - 4; jy += 5) for (let jx = x + 2.5; jx < x + w - 5; jx += 4)
    DECOR.janelas.push([jx, jy, hash(jx * 3 | 0, jy * 7 | 0)]);
});
DECOR.cristais = DECOR.cristais.filter(([x, y]) => livre(x, y, 8));
DECOR.fumaca = DECOR.fumaca.filter(([x, y]) => livre(x, y + 26, 7));
DECOR.engrenagens = DECOR.engrenagens.filter(([x, y, r]) => livre(x, y, r + 2));
DECOR.luzes = DECOR.luzes.filter(([x, y]) => livre(x, y, 4));
const POSTES = [];
for (let i = 0; i < 10; i++) { const x = 680 + i * 22, y = 292 - (i % 3) * 3;
  if (dentro(REGIOES[3], x, y, 0.92) && livre(x, y, 4)) POSTES.push([x, y]); }
const FAROL = livre(456, 350, 8);

// lista de decorações estáticas: [y, fn]
function listaDecor() {
  const L = [];
  const add = (x, y, r, fn) => { if (livre(x, y, r)) L.push([y, fn]); };
  const [Q] = REGIOES;
  add(36, 250, 12, g => casinha(g, 36, 250));
  add(76, 236, 8, g => varal(g, 60, 92, 236));
  L.push([336, g => cerca(g, 20, 336, 10)]);
  add(170, 214, 6, g => cerca(g, 150, 214, 8));
  for (let i = 0; i < 26; i++) {
    const x = 20 + hash(i, 11) * 250, y = 196 + hash(i, 12) * 160;
    if (dentro(Q, x, y, 0.82)) add(x, y, 9, g => arvore(g, x, y, 0.8 + hash(i, 13) * 0.45));
  }
  for (let i = 0; i < 70; i++) {
    const x = 10 + hash(i, 21) * 270, y = 190 + hash(i, 22) * 170;
    if (dentro(Q, x, y, 0.9)) add(x, y, 4, g => flor(g, x, y, ['#ffd84a', '#ff7aa8', '#ffffff', '#c58cff'][i % 4]));
  }
  for (const [x, y, k] of [[300, 218, 1], [330, 352, -1], [420, 338, 1], [508, 272, -1], [272, 316, 1], [455, 230, -1], [350, 230, 1]])
    add(x, y, 9, g => coqueiro(g, x, y, k));
  add(336, 284, 8, g => guardaSol(g, 336, 284, '#e8344a', '#fff'));
  add(470, 316, 8, g => guardaSol(g, 470, 316, '#2a8ae8', '#fff'));
  add(392, 248, 8, g => guardaSol(g, 392, 248, '#ffb020', '#fff'));
  if (FAROL) L.push([350, g => farol(g, 456, 350)]);
  add(384, 344, 6, g => {
    g.fillStyle = '#d8a860'; g.fillRect(380, 338, 9, 6); g.fillRect(381, 334, 3, 4); g.fillRect(385, 334, 3, 4);
    g.fillStyle = '#e83a3a'; g.beginPath(); g.moveTo(382.5, 334); g.lineTo(382.5, 330); g.lineTo(385, 331); g.lineTo(382.5, 332); g.fill(); });
  for (const [x, y, w, h] of [[456, 76, 44, 32], [520, 66, 56, 44], [600, 80, 50, 36], [680, 140, 40, 30], [404, 150, 34, 26], [560, 212, 46, 28], [640, 214, 36, 24], [500, 100, 30, 22]])
    add(x, y, w * 0.3, g => montanha(g, x, y, w, h));
  add(548, 142, 9, g => caverna(g, 548, 142));
  PREDIOS.forEach(([x, y, w, h], i) => L.push([y, g => predio(g, x, y, w, h, i)]));
  for (const [x, y] of POSTES) L.push([y, g => { g.fillStyle = '#2a2c40'; g.fillRect(x - 0.4, y - 8, 0.8, 8); }]);
  add(950, 194, 14, g => galpao(g, 930, 194, 40));
  add(1024, 160, 14, g => galpao(g, 1000, 160, 48));
  add(1086, 200, 12, g => galpao(g, 1070, 200, 32));
  for (const [x, y] of DECOR.fumaca) L.push([y + 26, g => chamine(g, x, y + 26, 26)]);
  add(985, 181, 5, g => { g.fillStyle = '#9a9288'; g.fillRect(970, 180, 30, 3); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(970, 180, 30, 1); });
  L.sort((a, b) => a[0] - b[0]);
  return L;
}

// ---------- camada estática (offscreen, escala S) ----------
function desenhaEstatico(g, S) {
  const blur = px_ => { g.filter = `blur(${px_ * S}px)`; };
  const oc = g.createLinearGradient(0, 0, 0, MAPA_H);
  oc.addColorStop(0, '#1a5aa8'); oc.addColorStop(0.5, '#164e98'); oc.addColorStop(1, '#0f3a78');
  g.fillStyle = oc; g.fillRect(0, 0, MAPA_W, MAPA_H);
  for (let i = 0; i < 40; i++) {
    const x = hash(i, 31) * MAPA_W, y = hash(i, 32) * MAPA_H, r = 30 + hash(i, 33) * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const cl = hash(i, 34) < 0.5;
    gr.addColorStop(0, cl ? 'rgba(60,140,220,0.25)' : 'rgba(8,30,80,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // água rasa
  blur(9);
  g.globalAlpha = 0.55;
  for (const R of REGIOES) { g.fillStyle = R.raso; ilhaPath(g, R, 18); g.fill(); }
  blur(4);
  g.globalAlpha = 0.45;
  for (const R of REGIOES) { g.fillStyle = '#9ef0f0'; ilhaPath(g, R, 6); g.fill(); }
  g.globalAlpha = 1;
  // sombra projetada
  blur(3);
  g.fillStyle = 'rgba(6,24,60,0.5)';
  for (const R of REGIOES) { ilhaPath(g, R, 1, 9); g.fill(); }
  g.strokeStyle = 'rgba(6,24,60,0.5)'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 16;
  for (const gg of GEO) { g.beginPath(); gg.pts.forEach(([x, y], i) => i ? g.lineTo(x, y + 6) : g.moveTo(x, y + 6)); g.stroke(); }
  g.filter = 'none';
  // pontes de areia sob os caminhos
  for (const [lw, cor, dy] of [[17, '#a07a46', 3], [15, '#efd8a0', 0], [10, '#f6e6b8', -0.5]]) {
    g.strokeStyle = cor; g.lineWidth = lw;
    for (const gg of GEO) { g.beginPath(); gg.pts.forEach(([x, y], i) => i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)); g.stroke(); }
  }
  // cada ilha: penhasco, borda, chão com relevo
  for (const R of REGIOES) {
    const grR = g.createLinearGradient(0, R.cy, 0, R.cy + R.ry + 10);
    grR.addColorStop(0, R.rocha[0]); grR.addColorStop(1, R.rocha[1]);
    g.fillStyle = grR; ilhaPath(g, R, 0, 6); g.fill();
    g.fillStyle = R.areia; ilhaPath(g, R, 0); g.fill();
    g.save(); ilhaPath(g, R, -4); g.clip();
    const gr = g.createLinearGradient(0, R.cy - R.ry, 0, R.cy + R.ry);
    gr.addColorStop(0, R.chao[0]); gr.addColorStop(1, R.chao[1]);
    g.fillStyle = gr; g.fillRect(R.cx - R.rx * 1.3, R.cy - R.ry * 1.3, R.rx * 2.6, R.ry * 2.6);
    for (let i = 0; i < 60; i++) { // textura macia (sem filter: filter ignora o clip no Chrome)
      const x = R.cx + (hash(i, 41 + R.cx) - 0.5) * R.rx * 2, y = R.cy + (hash(i, 42 + R.cx) - 0.5) * R.ry * 2;
      const r = 6 + hash(i, 43) * 14;
      const gb = g.createRadialGradient(x, y, 0, x, y, r);
      gb.addColorStop(0, hash(i, 44) < 0.5 ? 'rgba(255,255,230,0.16)' : 'rgba(0,20,0,0.13)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gb; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const lw of [10, 6, 3]) { // luz em cima, sombra embaixo
      g.lineWidth = lw;
      g.strokeStyle = 'rgba(255,255,255,0.07)'; ilhaPath(g, R, -4, 3); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.08)'; ilhaPath(g, R, -4, -4); g.stroke();
    }
    if (R.tema === 'cidade') {
      g.fillStyle = '#2a2c3e'; g.fillRect(660, 293, 260, 7);
      g.fillStyle = '#ffd84a'; for (let x = 664; x < 920; x += 10) g.fillRect(x, 296, 5, 0.8);
      g.fillStyle = 'rgba(255,170,90,0.12)'; g.fillRect(660, 160, 260, 140);
    }
    if (R.tema === 'fabrica') {
      g.strokeStyle = 'rgba(30,26,22,0.35)'; g.lineWidth = 0.6;
      for (let x = 804; x < 1180; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 260); g.stroke(); }
      for (let y = 6; y < 260; y += 12) { g.beginPath(); g.moveTo(800, y); g.lineTo(1180, y); g.stroke(); }
    }
    if (R.tema === 'praia') {
      g.fillStyle = 'rgba(200,160,90,0.25)'; ilhaPath(g, R, -10, 4); g.fill();
      g.fillStyle = R.chao[0]; ilhaPath(g, R, -14, 0); g.fill();
    }
    g.restore();
  }
  for (const [, fn] of listaDecor()) { g.save(); fn(g); g.restore(); }
}

let ESTATICO = null, ESCALA = 0;
function garanteEstatico() {
  if (typeof document === 'undefined') return;
  const tw = (typeof window !== 'undefined' && window.__tela) ? window.__tela().tw : W * 2;
  const S = Math.max(1, Math.min(4, tw / W));
  if (ESTATICO && Math.abs(S - ESCALA) < 0.01) return;
  ESCALA = S;
  const cv = ESTATICO || document.createElement('canvas');
  cv.width = Math.ceil(MAPA_W * S); cv.height = Math.ceil(MAPA_H * S);
  const g = cv.getContext('2d');
  g.setTransform(S, 0, 0, S, 0, 0);
  g.imageSmoothingEnabled = true;
  desenhaEstatico(g, S);
  ESTATICO = cv;
}

// máscara de terra (baixa resolução) para ondas/brilhos só na água
let MASC = null;
const MK = 4;
function garanteMascara() {
  if (MASC || typeof document === 'undefined') return;
  const cv = document.createElement('canvas'); cv.width = MAPA_W / MK; cv.height = MAPA_H / MK;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(1 / MK, 1 / MK);
  g.fillStyle = '#fff';
  for (const R of REGIOES) { ilhaPath(g, R, 10, 3); g.fill(); }
  g.strokeStyle = '#fff'; g.lineWidth = 24; g.lineCap = 'round';
  for (const gg of GEO) { g.beginPath(); gg.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  MASC = new Uint8Array(cv.width * cv.height);
  for (let i = 0; i < MASC.length; i++) MASC[i] = d[i * 4 + 3] > 20 ? 1 : 0;
}
function agua(x, y) {
  if (!MASC) return true;
  const cx = Math.floor(x / MK), cy = Math.floor(y / MK);
  if (cx < 0 || cy < 0 || cx >= MAPA_W / MK || cy >= MAPA_H / MK) return true;
  return !MASC[cx + cy * (MAPA_W / MK)];
}

// ---------- sprites animados ----------
function desenhaCaramelo(ctx, x, y, dir, t, andando, sombraY) {
  // (x,y) = centro dos pés. ~15px de altura. dir 1 = direita.
  let C = '#e09a3e', E = '#a8621c', C1 = '#f2b560';
  const L = '#fbe0b0', P = '#2a1a0c';
  try { const c = CAES?.caoAtual?.(); if (c && c.id !== 'caramelo' && c.cor) { C = c.cor; C1 = c.cor; E = c.cor2 || c.cor; } } catch (_) {}
  elipse(ctx, x, sombraY, 6.5, 2, 'rgba(10,20,10,0.32)');
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  const ph = t * 14;
  ctx.lineCap = 'round'; ctx.lineWidth = 1.7;
  [[-3.5, 0], [3, Math.PI], [-2, Math.PI], [4.5, 0]].forEach(([px_, o], i) => {
    const s = andando ? Math.sin(ph + o) * 1.6 : 0;
    ctx.strokeStyle = i < 2 ? E : C;
    ctx.beginPath(); ctx.moveTo(px_, -5); ctx.lineTo(px_ + s, -0.8); ctx.stroke();
  });
  const ab = Math.sin(t * (andando ? 18 : 10)) * 0.5;
  ctx.save(); ctx.translate(-5.5, -7.5); ctx.rotate(-0.9 + ab);
  ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-1, -3, 0.5, -5); ctx.stroke();
  ctx.fillStyle = L; ctx.beginPath(); ctx.arc(0.5, -5, 1, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = radial(ctx, 0, -7, 7, C1, C);
  ctx.beginPath(); ctx.ellipse(0, -7, 6.5, 3.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(1, -5.2, 4, 1.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = radial(ctx, 5.5, -11.5, 4.5, C1, C);
  ctx.beginPath(); ctx.arc(5.2, -11.5, 4, 0, TAU); ctx.fill();
  ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(8.3, -10.3, 2.6, 1.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = P; ctx.beginPath(); ctx.arc(10.6, -10.8, 0.9, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(6.6, -12.6, 0.75, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(6.85, -12.9, 0.28, 0, TAU); ctx.fill();
  ctx.fillStyle = E; ctx.beginPath(); ctx.moveTo(3, -15); ctx.quadraticCurveTo(0.6, -14.5, 1, -10.2);
  ctx.quadraticCurveTo(2.6, -10.5, 4.6, -14.6); ctx.fill();
  ctx.strokeStyle = '#d0302a'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(5.2, -11.5, 3.9, 1.6, 2.6); ctx.stroke();
  ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(4.4, -7.6, 0.8, 0, TAU); ctx.fill();
  ctx.restore();
}

function osso(ctx, x, y, s, cheio, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = cheio ? '#ffd84a' : 'rgba(255,255,255,0.18)';
  if (cheio) { ctx.shadowColor = 'rgba(255,200,60,0.8)'; ctx.shadowBlur = 4 * k; }
  ctx.beginPath();
  ctx.rect(-3, -0.9, 6, 1.8);
  for (const [cx_, cy_] of [[-3, -1], [-3, 1], [3, -1], [3, 1]]) { ctx.moveTo(cx_ + 1.1, cy_); ctx.arc(cx_, cy_, 1.1, 0, TAU); }
  ctx.fill();
  ctx.shadowBlur = 0;
  if (cheio) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-2.5, -0.8, 4, 0.5); }
  ctx.restore();
}
function coracao(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = radial(ctx, 0, 0, 4, '#ff7a8a', '#d8203a');
  ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-4.5, 0, -3, -3.5, 0, -1.4); ctx.bezierCurveTo(3, -3.5, 4.5, 0, 0, 3); ctx.fill();
  ctx.restore();
}

// ---------- cena ----------
let revelados = null;              // Set de índices de caminhos já mostrados (sobrevive entre cenas)

export function criaCenaMapa({ aoEntrarFase } = {}) {
  let t = 0;
  let atual = estado.posMapa in NOS ? estado.posMapa : '1-1';
  let cx = 0, cy = 0;
  let dirX = 1;
  let andando = null;              // { g, dist, sentido(+1/-1), destino }
  let cam = { x: 0, y: 0 };
  let revelando = [];              // [{ i, prog }]
  let entrando = 0;
  let bloqueio = 0;
  let nuvens = [];

  function alvoCamera() {
    return {
      x: Math.max(0, Math.min(MAPA_W - W, cx - W / 2)),
      y: Math.max(-TOPO, Math.min(MAPA_H - H, cy - (H + TOPO) / 2)),
    };
  }

  function escolheCaminho(vx, vy) {
    let melhor = null, nota = 0.3;
    GEO.forEach((g, i) => {
      if (!caminhoAberto(g.c) || revelando.some(r => r.i === i)) return;
      let sentido;
      if (g.c.de === atual) sentido = 1; else if (g.c.para === atual) sentido = -1; else return;
      const destino = sentido > 0 ? g.c.para : g.c.de;
      if (!faseLiberada(destino)) return;
      const p0 = sentido > 0 ? g.pts[0] : g.pts[g.pts.length - 1];
      const p1 = sentido > 0 ? g.pts[1] : g.pts[g.pts.length - 2];
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1;
      const dot = (dx * vx + dy * vy) / L;
      if (dot > nota) { nota = dot; melhor = { g, sentido, destino }; }
    });
    return melhor;
  }

  function terminouCaminho() {
    atual = andando.destino;
    const n = NOS[atual]; cx = n.x; cy = n.y;
    andando = null;
    estado.posMapa = atual;
    salva();
  }

  const visivel = (x, y, m = 30) => x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m;

  function desenhaAgua(ctx) {
    const x0 = Math.floor(cam.x / 14) - 1, x1 = Math.ceil((cam.x + W) / 14) + 1;
    const y0 = Math.floor(cam.y / 12) - 1, y1 = Math.ceil((cam.y + H) / 12) + 1;
    ctx.lineCap = 'round';
    for (let gy = y0; gy < y1; gy++) for (let gx = x0; gx < x1; gx++) {
      const h = hash(gx + 500, gy + 900);
      if (h > 0.32) continue;
      const x = gx * 14 + hash(gx, gy) * 10 + Math.sin(t * 0.8 + h * 20) * 2, y = gy * 12 + hash(gy, gx) * 8;
      if (!agua(x, y)) continue;
      const f = Math.sin(t * 1.6 + h * 60);
      if (f < 0) continue;
      ctx.strokeStyle = `rgba(200,235,255,${f * 0.55})`; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.quadraticCurveTo(x - 1.5, y - 1.3, x, y); ctx.quadraticCurveTo(x + 1.5, y + 1.3, x + 3, y); ctx.stroke();
      if (h < 0.05 && f > 0.85) { ctx.fillStyle = `rgba(255,255,255,${(f - 0.85) * 6})`; estrela(ctx, x, y, 2.5); }
    }
    for (const R of REGIOES) {
      if (R.cx + R.rx + 30 < cam.x || R.cx - R.rx - 30 > cam.x + W) continue;
      ctx.save(); // espuma não invade as ilhas vizinhas
      ctx.beginPath(); ctx.rect(R.cx - R.rx * 2, R.cy - R.ry * 2, R.rx * 4, R.ry * 4);
      for (const O of REGIOES) if (O !== R && Math.abs(O.cx - R.cx) < O.rx + R.rx + 20) ilhaPath(ctx, O, 0, 3, false);
      ctx.clip('evenodd');
      for (let j = 0; j < 2; j++) {
        const ph = (t * 0.35 + j * 0.5) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - ph)})`; ctx.lineWidth = 1.4 - ph;
        ilhaPath(ctx, R, 2 + ph * 9, 5); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 4, 2, 5]); ctx.lineDashOffset = -t * 6;
      ilhaPath(ctx, R, 1.5, 5.5); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }
  }

  function desenhaAnimados(ctx, k) {
    for (const [x, y] of DECOR.cristais) {
      if (!visivel(x, y)) continue;
      const b = (Math.sin(t * 2.5 + x * 0.13) + 1) / 2;
      elipse(ctx, x + 1, y, 5, 1.6, 'rgba(20,0,40,0.3)');
      ctx.save(); ctx.shadowColor = `rgba(120,240,255,${0.5 + b * 0.5})`;
      for (const [ox, h, w, c1, c2] of [[-2.5, 7, 2.4, '#7ff0ff', '#2a9ad0'], [2, 5, 2.2, '#ff9ae8', '#c03aa8'], [0, 10, 2.8, '#b8fbff', '#3fc0e8']]) {
        ctx.shadowBlur = (4 + b * 6) * k;
        ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(x + ox - w, y); ctx.lineTo(x + ox - w, y - h * 0.7); ctx.lineTo(x + ox, y - h); ctx.lineTo(x + ox + w, y - h * 0.7); ctx.lineTo(x + ox + w, y); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(x + ox - w, y); ctx.lineTo(x + ox - w, y - h * 0.7); ctx.lineTo(x + ox, y - h); ctx.lineTo(x + ox, y); ctx.fill();
      }
      ctx.restore();
      if (b > 0.85) { ctx.fillStyle = `rgba(255,255,255,${(b - 0.85) * 6.6})`; estrela(ctx, x - 1, y - 11, 3); }
    }
    if (cam.x + W > 660 && cam.x < 930) {
      ctx.save();
      for (const [x, y, h] of DECOR.janelas) {
        const on = Math.sin(t * (0.25 + h * 0.7) + h * 50) > -0.35;
        if (on) { ctx.fillStyle = h < 0.3 ? '#fff0b0' : '#ffc94a'; ctx.shadowColor = '#ffb040'; ctx.shadowBlur = 3 * k; }
        else { ctx.fillStyle = '#1c1f34'; ctx.shadowBlur = 0; }
        ctx.fillRect(x, y, 1.8, 2.4);
      }
      ctx.restore();
      for (const [x, y] of POSTES) {
        const gr = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, 9);
        gr.addColorStop(0, 'rgba(255,210,120,0.55)'); gr.addColorStop(1, 'rgba(255,180,80,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 9, y - 17, 18, 18);
        elipse(ctx, x, y - 8, 1.2, 1.2, '#fff4c0');
      }
      ctx.save(); ctx.shadowColor = '#fff6c8'; ctx.shadowBlur = 10 * k;
      elipse(ctx, 868, 152, 6, 6, '#fff6d0'); ctx.restore();
      elipse(ctx, 871, 150, 5, 5, 'rgba(70,74,110,0.9)');
    }
    for (const [x, y] of DECOR.fumaca) {
      if (!visivel(x, y, 60)) continue;
      for (let p = 0; p < 7; p++) {
        const ph = (t * 0.35 + p / 7 + x * 0.013) % 1;
        const r = 2 + ph * 7, c = 200 - ph * 60;
        ctx.fillStyle = `rgba(${c},${c},${c + 5},${0.55 * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(ph * 5 + p) * 2 + ph * 14, y - ph * 34, r, 0, TAU); ctx.fill();
      }
    }
    for (const [x, y, r] of DECOR.engrenagens) {
      if (!visivel(x, y)) continue;
      const ang = t * (r > 6 ? 0.9 : -1.4);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.fillStyle = '#c8c0b2';
      ctx.beginPath();
      const n = 10;
      for (let d = 0; d < n * 2; d++) {
        const a0 = d / (n * 2) * TAU, rr = d % 2 ? r : r + 1.8;
        ctx.lineTo(Math.cos(a0 - 0.12) * rr, Math.sin(a0 - 0.12) * rr); ctx.lineTo(Math.cos(a0 + 0.12) * rr, Math.sin(a0 + 0.12) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = radial(ctx, 0, 0, r, '#e8e0d2', '#7a746c'); ctx.beginPath(); ctx.arc(0, 0, r - 0.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a4540'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.fill();
      ctx.restore();
    }
    for (const [x, y] of DECOR.luzes) {
      if (!visivel(x, y)) continue;
      const on = Math.sin(t * 4 + x) > 0.2;
      ctx.save();
      if (on) { ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 8 * k; }
      elipse(ctx, x, y, 1.3, 1.3, on ? '#ff4a3a' : '#5a1a1a');
      ctx.restore();
    }
    if (FAROL && visivel(456, 330, 80)) {
      ctx.save(); ctx.translate(456, 327); ctx.rotate(t * 1.2);
      const gr = ctx.createLinearGradient(0, 0, 50, 0);
      gr.addColorStop(0, 'rgba(255,245,180,0.5)'); gr.addColorStop(1, 'rgba(255,245,180,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(50, -7); ctx.lineTo(50, 7); ctx.fill();
      ctx.restore();
    }
  }

  function desenhaCaminhos(ctx) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    GEO.forEach((g, i) => {
      let lim;
      const rv = revelando.find(r => r.i === i);
      if (rv) lim = Math.min(g.total, rv.prog);
      else if (caminhoAberto(g.c) && revelados?.has(i)) lim = g.total;
      else return;
      if (lim <= 0) return;
      const sec = g.c.secreto;
      tracaCaminho(ctx, g, lim);
      ctx.strokeStyle = 'rgba(40,20,0,0.25)'; ctx.lineWidth = 8; ctx.save(); ctx.translate(0, 1.2); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = sec ? '#8a3a6a' : '#7a5028'; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = sec ? '#f2a6d4' : '#dcb174'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = sec ? 'rgba(255,220,240,0.6)' : 'rgba(255,240,200,0.55)'; ctx.lineWidth = 1.4;
      ctx.save(); ctx.translate(-0.4, -0.9); ctx.stroke(); ctx.restore();
      ctx.fillStyle = sec ? '#fff0fa' : '#fff6dc';
      for (let d = 8; d < lim - 4 && d < g.total - 8; d += 7) {
        const [x, y] = pontoEm(g, d);
        ctx.beginPath(); ctx.arc(x, y, 0.95, 0, TAU); ctx.fill();
      }
      if (rv) {
        const [x, y] = pontoEm(g, lim);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 12);
        gr.addColorStop(0, 'rgba(255,250,200,0.95)'); gr.addColorStop(0.4, 'rgba(255,210,80,0.5)'); gr.addColorStop(1, 'rgba(255,180,40,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
        ctx.restore();
      }
    });
  }

  function desenhaCastelo(ctx, n, ok, lib) {
    const x = n.x, y = n.y + 3;
    elipse(ctx, x + 2, y + 1, 13, 4, 'rgba(10,10,20,0.35)');
    const pedra = !lib ? ['#9a9aa4', '#4a4a56'] : ok ? ['#bfe8a0', '#5a9a40'] : ['#b8b0c8', '#5c5470'];
    const gr = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    gr.addColorStop(0, pedra[0]); gr.addColorStop(1, pedra[1]);
    for (const tx of [-9, 9]) {
      ctx.fillStyle = gr; ctx.fillRect(x + tx - 3.5, y - 19, 7, 19);
      ctx.fillStyle = ok ? '#3a8a3a' : '#c03040';
      ctx.beginPath(); ctx.moveTo(x + tx - 4.5, y - 19); ctx.lineTo(x + tx, y - 27); ctx.lineTo(x + tx + 4.5, y - 19); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(x + tx, y - 27); ctx.lineTo(x + tx + 4.5, y - 19); ctx.lineTo(x + tx, y - 19); ctx.fill();
      ctx.fillStyle = '#20182a'; rrect(ctx, x + tx - 1, y - 15, 2, 3.5, 1); ctx.fill();
    }
    ctx.fillStyle = gr; ctx.fillRect(x - 7, y - 14, 14, 14);
    for (let c = 0; c < 4; c++) ctx.fillRect(x - 7 + c * 4, y - 17, 2.6, 3);
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 0.5;
    for (let r = 1; r < 4; r++) { ctx.beginPath(); ctx.moveTo(x - 7, y - r * 3.5); ctx.lineTo(x + 7, y - r * 3.5); ctx.stroke(); }
    ctx.fillStyle = '#1a1220'; ctx.beginPath(); ctx.moveTo(x - 3.5, y); ctx.lineTo(x - 3.5, y - 5); ctx.arc(x, y - 5, 3.5, Math.PI, 0); ctx.lineTo(x + 3.5, y); ctx.fill();
    elipse(ctx, x, y - 10.5, 2.4, 2.2, '#f4f0e0');
    ctx.fillStyle = '#1a1220'; ctx.fillRect(x - 1.4, y - 11.2, 0.9, 0.9); ctx.fillRect(x + 0.5, y - 11.2, 0.9, 0.9);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - 2.6, y - 9); ctx.quadraticCurveTo(x, y - 10.4, x + 2.6, y - 9); ctx.stroke();
    const fx = x + 9, fy = y - 27;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 8); ctx.stroke();
    ctx.fillStyle = ok ? '#ffd84a' : '#e8344a';
    ctx.beginPath(); ctx.moveTo(fx, fy - 8);
    for (let i = 0; i <= 8; i++) ctx.lineTo(fx + i, fy - 8 + Math.sin(t * 6 - i * 0.7) * 0.8 * (i / 8));
    for (let i = 8; i >= 0; i--) ctx.lineTo(fx + i, fy - 4 + Math.sin(t * 6 - i * 0.7) * 0.8 * (i / 8));
    ctx.fill();
  }

  function desenhaNos(ctx) {
    const ids = Object.keys(NOS).sort((a, b) => NOS[a].y - NOS[b].y);
    for (const id of ids) {
      const n = NOS[id];
      if (!visivel(n.x, n.y)) continue;
      const lib = faseLiberada(id), ok = !!estado.concluidas[id];
      const dd = estado.dourados[id];
      if (ok && dd && dd.every(Boolean)) {
        const b = (Math.sin(t * 3 + n.x) + 1) / 2;
        const gr = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 18 + b * 4);
        gr.addColorStop(0, `rgba(255,220,80,${0.55 + b * 0.3})`); gr.addColorStop(1, 'rgba(255,200,40,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(n.x, n.y, 18 + b * 4, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(t * 0.6);
        ctx.fillStyle = `rgba(255,240,170,${0.25 + b * 0.2})`;
        for (let r = 0; r < 8; r++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -1.4); ctx.lineTo(16, 1.4); ctx.fill(); }
        ctx.restore();
      }
      if (n.chefe) { desenhaCastelo(ctx, n, ok, lib); continue; }
      const atualPulsa = id === atual && !andando;
      const r = 6.2 + (atualPulsa ? Math.sin(t * 4) * 0.6 : 0);
      if (atualPulsa) {
        const ph = (t * 0.9) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - ph)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(n.x, n.y + 1, r + 2 + ph * 8, (r + 2 + ph * 8) * 0.8, 0, 0, TAU); ctx.stroke();
      }
      elipse(ctx, n.x + 1, n.y + 3, r + 1.5, (r + 1.5) * 0.55, 'rgba(10,15,10,0.35)');
      const cores = !lib ? ['#c8c8d0', '#6a6a78', '#3a3a46'] : ok ? ['#b8ff9a', '#2fa040', '#1a5a22'] : ['#fff2a0', '#f5a020', '#8a4a10'];
      ctx.fillStyle = cores[2]; ctx.beginPath(); ctx.arc(n.x, n.y + 1.4, r + 0.9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(n.x, n.y, r + 0.9, 0, TAU); ctx.fill();
      ctx.fillStyle = radial(ctx, n.x, n.y, r, cores[0], cores[1]); ctx.beginPath(); ctx.arc(n.x, n.y, r - 0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(n.x - 1.6, n.y - 2.6, 2.6, 1.3, -0.5, 0, TAU); ctx.fill();
      if (!lib) {
        ctx.strokeStyle = '#2a2a36'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(n.x, n.y - 1, 1.7, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#2a2a36'; rrect(ctx, n.x - 2.4, n.y - 1, 4.8, 3.6, 0.6); ctx.fill();
      } else if (ok) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(n.x - 2.6, n.y + 0.2); ctx.lineTo(n.x - 0.6, n.y + 2.2); ctx.lineTo(n.x + 2.8, n.y - 2); ctx.stroke();
      } else {
        ctx.fillStyle = '#5a2a06'; ctx.font = `800 7px ${FONTE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(id.split('-')[1], n.x, n.y + 0.5);
      }
    }
  }

  function desenhaNuvens(ctx) {
    const vis = nuvens.filter(nv => !(nv.x + nv.w < cam.x - 20 || nv.x - 20 > cam.x + W));
    ctx.fillStyle = 'rgba(10,30,60,0.12)';
    for (const nv of vis) for (const [ox, oy, r] of nv.bolhas) { ctx.beginPath(); ctx.arc(nv.x + ox + 10, nv.y + oy + 34, r, 0, TAU); ctx.fill(); }
    for (const nv of vis) {
      ctx.fillStyle = 'rgba(200,215,240,0.55)';
      for (const [ox, oy, r] of nv.bolhas) { ctx.beginPath(); ctx.arc(nv.x + ox, nv.y + oy + 1.5, r, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      for (const [ox, oy, r] of nv.bolhas) { ctx.beginPath(); ctx.arc(nv.x + ox, nv.y + oy, r, 0, TAU); ctx.fill(); }
    }
  }

  function desenhaPainel(ctx, k) {
    const x = 4, y = 3, w = W - 8, h = TOPO - 4;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 6 * k;
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, 'rgba(40,36,70,0.82)'); gr.addColorStop(1, 'rgba(18,16,36,0.82)');
    ctx.fillStyle = gr; rrect(ctx, x, y, w, h, 6); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.6; rrect(ctx, x + 0.3, y + 0.3, w - 0.6, h - 0.6, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; rrect(ctx, x + 1, y + 1, w - 2, h / 2 - 1, 5); ctx.fill();

    const no = NOS[atual];
    const f = faseInfo(atual);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = radial(ctx, x + 11, y + h / 2, 8, '#ffe27a', '#e8901a');
    ctx.beginPath(); ctx.arc(x + 11, y + h / 2, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a2a06'; ctx.font = `900 8px ${FONTE}`; ctx.textAlign = 'center';
    ctx.fillText(String(no.mundo), x + 11, y + h / 2 + 3);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd84a'; ctx.font = `700 6.5px ${FONTE}`;
    ctx.fillText(nomeMundo(no.mundo).toUpperCase(), x + 22, y + 8.5);
    ctx.fillStyle = '#ffffff'; ctx.font = `800 8.5px ${FONTE}`;
    const nome = `${atual}  ${f?.nome || (no.chefe ? 'Chefão' : 'Fase')}`;
    ctx.fillText(nome, x + 22, y + 18);
    if (estado.concluidas[atual]) {
      const wN = ctx.measureText(nome).width;
      ctx.fillStyle = '#4cc850'; rrect(ctx, x + 25 + wN, y + 11, 10, 8, 3); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 27.5 + wN, y + 15); ctx.lineTo(x + 29.3 + wN, y + 16.8); ctx.lineTo(x + 32.5 + wN, y + 13); ctx.stroke();
    }
    const dd = estado.dourados[atual] || [false, false, false];
    const bx = W - 128;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; rrect(ctx, bx - 6, y + 4, 40, h - 8, 5); ctx.fill();
    for (let i = 0; i < 3; i++) osso(ctx, bx + 2 + i * 12, y + h / 2, 1.1, !!dd[i], k);
    coracao(ctx, W - 74, y + h / 2, 1.35);
    ctx.fillStyle = '#fff'; ctx.font = `800 8px ${FONTE}`;
    ctx.fillText(`×${estado.vidas}`, W - 67, y + h / 2 + 3);
    osso(ctx, W - 44, y + h / 2, 1, true, k);
    ctx.fillStyle = '#ffd84a'; ctx.font = `800 7.5px ${FONTE}`;
    ctx.fillText(`${totalDourados()}/${Object.keys(NOS).length * 3}`, W - 38, y + h / 2 + 2.8);
  }

  function rodape(ctx, txt, cor, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = `700 6.5px ${FONTE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = 'rgba(15,14,32,0.6)'; rrect(ctx, W / 2 - w / 2, H - 15, w, 11, 5.5); ctx.fill();
    ctx.fillStyle = cor; ctx.fillText(txt, W / 2, H - 9.3);
    ctx.restore();
  }

  return {
    hd: true,
    _cam(x, y) { cam = { x, y }; cx = x + W / 2; cy = y + H / 2; },  // depuração
    entra(dados) {
      garanteMascara();
      garanteEstatico();
      atual = estado.posMapa in NOS ? estado.posMapa : '1-1';
      if (dados?.id && dados.id in NOS) atual = dados.id;
      const n = NOS[atual]; cx = n.x; cy = n.y;
      andando = null; entrando = 0; bloqueio = 0;
      const ab = GEO.map((g, i) => caminhoAberto(g.c) ? i : -1).filter(i => i >= 0);
      if (!revelados) revelados = new Set(ab);
      else {
        for (const i of ab) if (!revelados.has(i)) { revelados.add(i); revelando.push({ i, prog: 0 }); }
      }
      if (revelando.length) SFX?.clear?.();
      cam = alvoCamera();
      if (!nuvens.length) for (let i = 0; i < 9; i++) {
        const w = 26 + hash(i, 3) * 26, bolhas = [];
        const nb = 4 + (hash(i, 4) * 3 | 0);
        for (let b = 0; b < nb; b++) {
          const fx = b / (nb - 1);
          bolhas.push([fx * w, -Math.sin(fx * Math.PI) * 5 + (hash(i, b + 10) - 0.5) * 2, 4 + Math.sin(fx * Math.PI) * 4 + hash(i, b + 20) * 2]);
        }
        nuvens.push({ x: hash(i, 7) * MAPA_W, y: 10 + hash(i, 8) * (MAPA_H - 80), v: 4 + hash(i, 9) * 6, w, bolhas });
      }
      tocaMusica?.('mapa');
    },

    atualiza(dt) {
      t += dt;
      if (bloqueio > 0) bloqueio -= dt;
      for (const nv of nuvens) { nv.x += nv.v * dt; if (nv.x > MAPA_W + 40) nv.x = -nv.w - 20; }

      if (revelando.length) {
        if (Input.puloP || Input.startP || Input.voltarP) { revelando = []; return; }
        const r = revelando[0];
        const vRev = 90 * (1 + (revelando.length - 1) * 0.6);
        r.prog += dt * vRev;
        const g = GEO[r.i];
        const [px_, py_] = pontoEm(g, r.prog);
        const ac = { x: Math.max(0, Math.min(MAPA_W - W, px_ - W / 2)), y: Math.max(-TOPO, Math.min(MAPA_H - H, py_ - (H + TOPO) / 2)) };
        cam.x = lerp(cam.x, ac.x, 0.08); cam.y = lerp(cam.y, ac.y, 0.08);
        if (Math.floor((r.prog - dt * vRev) / 30) !== Math.floor(r.prog / 30)) SFX?.mapMove?.();
        if (r.prog >= g.total + 20) revelando.shift();
        return;
      }

      if (entrando < 0) return;
      if (entrando > 0) {
        entrando += dt;
        if (entrando > 0.6) { entrando = -1; aoEntrarFase?.(atual); }
        return;
      }

      if (andando) {
        andando.dist += VEL * dt * andando.sentido;
        const fim = andando.sentido > 0 ? andando.dist >= andando.g.total : andando.dist <= 0;
        const [x, y, dx] = pontoEm(andando.g, andando.dist);
        cx = x; cy = y;
        const vx = dx * andando.sentido;
        if (Math.abs(vx) > 0.5) dirX = vx > 0 ? 1 : -1;
        if (fim) terminouCaminho();
      } else {
        let vx = 0, vy = 0;
        if (Input.esq) vx = -1; else if (Input.dir) vx = 1;
        else if (Input.cima) vy = -1; else if (Input.baixo) vy = 1;
        if (vx || vy) {
          const esc = escolheCaminho(vx, vy);
          if (esc) {
            andando = { g: esc.g, sentido: esc.sentido, destino: esc.destino, dist: esc.sentido > 0 ? 0 : esc.g.total };
            (SFX?.mapMove ?? SFX?.jump)?.();
          } else if ((Input.esqP || Input.dirP || Input.cimaP || Input.baixoP) && bloqueio <= 0) {
            bloqueio = 0.25; SFX?.bump?.();
          }
          if (vx) dirX = vx;
        }
        if (Input.acaoP) { try { window.__caramelo?.abreEscolhaCao?.(); } catch (_) {} }
        if ((Input.puloP || Input.startP) && faseLiberada(atual)) {
          entrando = 0.0001; (SFX?.enter ?? SFX?.clear)?.();
        }
      }
      const a = alvoCamera();
      cam.x = lerp(cam.x, a.x, 0.1); cam.y = lerp(cam.y, a.y, 0.1);
    },

    desenha(ctx) {
      garanteEstatico();
      const k = ctx.getTransform().a || 1;   // px reais por px lógico
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = '#0f3a78'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      if (ESTATICO) ctx.drawImage(ESTATICO, 0, 0, MAPA_W, MAPA_H);
      desenhaAgua(ctx);
      desenhaCaminhos(ctx);
      desenhaAnimados(ctx, k);
      desenhaNos(ctx);

      const pulo = entrando > 0 ? -Math.abs(Math.sin(entrando * 10)) * 6 : 0;
      const tremor = bloqueio > 0 ? Math.sin(t * 60) : 0;
      const quique = andando ? -Math.abs(Math.sin(t * 12)) * 1.6 : -Math.abs(Math.sin(t * 2.5)) * 0.4;
      desenhaCaramelo(ctx, cx + tremor, cy + 2 + pulo + quique, dirX, t, !!andando, cy + 2.5);

      desenhaNuvens(ctx);
      ctx.restore();

      if (entrando > 0) {
        const r = Math.max(0, 260 * (1 - entrando / 0.6));
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(cx - cam.x, cy - cam.y - 6, r, 0, Math.PI * 2, true);
        ctx.fill('evenodd');
        ctx.restore();
      }

      desenhaPainel(ctx, k);
      if (revelando.length) rodape(ctx, 'NOVO CAMINHO!', '#ffd84a', 1);
      else if (!andando && entrando <= 0) rodape(ctx, '← → ↑ ↓ andar  ·  ESPAÇO entrar  ·  AÇÃO trocar cão', '#f4f0ff', 0.6 + Math.sin(t * 2) * 0.25);
    },

    sai() { andando = null; entrando = 0; },
  };
}
