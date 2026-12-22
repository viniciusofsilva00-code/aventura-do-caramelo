// mapa.js — cena do mapa-múndi (Caramelo anda entre as fases).
// Mesmo pipeline e traço das fases: pixel art em coordenadas lógicas inteiras (buffer superamostrado),
// terreno em tiles de 16 px com a paleta de cada tema, mar/brilhos em gradiente liso, texto nítido do motor.
import { W, H, Input, texto, caixa, larguraTexto } from './motor.js';
import { MUNDOS, FASES } from './fases.js';
import { SFX, tocaMusica } from './audio.js';
import { estado, salva, faseLiberada, NOS, CAMINHOS, MAPA_W, MAPA_H,
  caminhoAberto, totalDourados } from './estado.js';
import * as S from './sprites.js';
import { caoAtual } from './caes.js';
import { IMG, artePronta, tingida, TOM } from './arte.js';

const VEL = 80;                      // px/s andando no mapa
const TOPO = 26;                     // altura do painel
const TAU = Math.PI * 2;
const T = 16;                        // tile
const TW = Math.ceil(MAPA_W / T), TH = Math.ceil(MAPA_H / T);
const ELEV = 14;                     // altura do topo do bloco (cão fica em cima)

// ---------- utilidades ----------
const hash = S.hash;
const lerp = (a, b, t) => a + (b - a) * t;
const R = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), w, h); };
const nomeMundo = n => (MUNDOS?.find?.(m => m.n === n)?.nome) || `Mundo ${n}`;
const faseInfo = id => FASES?.find?.(f => f.id === id);
const pal = S.pal;

// Regiões (ilhas) — índice = mundo-1, na ordem esquerda → direita
const REGIOES = [
  { tema: 'quintal', cx: 140, cy: 272, rx: 146, ry: 98 },
  { tema: 'praia',   cx: 392, cy: 272, rx: 136, ry: 94 },
  { tema: 'caverna', cx: 556, cy: 126, rx: 164, ry: 96 },
  { tema: 'cidade',  cx: 792, cy: 228, rx: 140, ry: 90 },
  { tema: 'fabrica', cx: 1000, cy: 122, rx: 160, ry: 98 },
];
REGIOES.forEach((r, i) => { r.ph = [hash(i, 1) * TAU, hash(i, 2) * TAU, hash(i, 3) * TAU]; });
const raioIlha = (G, a) => 1 + 0.07 * Math.sin(3 * a + G.ph[0]) + 0.045 * Math.sin(5 * a + G.ph[1]) + 0.025 * Math.sin(9 * a + G.ph[2]);
function qRegiao(G, x, y) {
  const dx = (x - G.cx) / G.rx, dy = (y - G.cy) / G.ry;
  return Math.hypot(dx, dy) / raioIlha(G, Math.atan2(dy, dx));
}

// ---------- terreno em tiles ----------
// TERRA[i + j*TW] = índice da região (chão), -1 = água. PENH = penhasco (água logo abaixo de terra).
const TERRA = new Int8Array(TW * TH).fill(-1);
const PENH = new Int8Array(TW * TH).fill(-1);
const PENH2 = new Int8Array(TW * TH).fill(-1);        // 2ª fileira do penhasco (base arredondada)
const idx = (i, j) => i + j * TW;
const dentroT = (i, j) => i >= 0 && j >= 0 && i < TW && j < TH;
const terraT = (i, j) => dentroT(i, j) && TERRA[idx(i, j)] >= 0;
const penhT = (i, j) => dentroT(i, j) && PENH[idx(i, j)] >= 0;
(function montaTerreno() {
  for (let j = 0; j < TH - 1; j++) for (let i = 0; i < TW; i++) {
    let melhor = -1, q = 1;
    REGIOES.forEach((G, k) => { const v = qRegiao(G, i * T + 8, j * T + 8); if (v < q) { q = v; melhor = k; } });
    TERRA[idx(i, j)] = melhor;
  }
  // nós sempre em terra firme (com folga para o bloco)
  for (const id in NOS) {
    const n = NOS[id];
    for (let oy = -14; oy <= 10; oy += 8) for (let ox = -12; ox <= 12; ox += 8) {
      const i = Math.floor((n.x + ox) / T), j = Math.floor((n.y + oy) / T);
      if (dentroT(i, j) && j < TH - 1 && TERRA[idx(i, j)] < 0) TERRA[idx(i, j)] = n.mundo - 1;
    }
  }
  // suaviza: fecha frestas de 1 tile e remove pontinhas soltas
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 1; j < TH - 2; j++) for (let i = 1; i < TW - 1; i++) {
      const k = idx(i, j);
      if (TERRA[k] >= 0) continue;
      if (terraT(i, j - 1) && terraT(i, j + 1)) TERRA[k] = TERRA[idx(i, j - 1)];
      else if (terraT(i - 1, j) && terraT(i + 1, j)) TERRA[k] = TERRA[idx(i - 1, j)];
    }
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
      const k = idx(i, j);
      if (TERRA[k] < 0) continue;
      const v = terraT(i - 1, j) + terraT(i + 1, j) + terraT(i, j - 1) + terraT(i, j + 1);
      if (v <= 1) TERRA[k] = -1;
    }
  }
  for (let j = 1; j < TH; j++) for (let i = 0; i < TW; i++)
    if (TERRA[idx(i, j)] < 0 && TERRA[idx(i, j - 1)] >= 0) PENH[idx(i, j)] = TERRA[idx(i, j - 1)];
  for (let j = 1; j < TH; j++) for (let i = 0; i < TW; i++)
    if (TERRA[idx(i, j)] < 0 && PENH[idx(i, j)] < 0 && PENH[idx(i, j - 1)] >= 0) PENH2[idx(i, j)] = PENH[idx(i, j - 1)];
})();
const penh2T = (i, j) => dentroT(i, j) && PENH2[idx(i, j)] >= 0;
const modo = () => (artePronta() && IMG.tileset ? 'arte' : 'pixel');
const temaEm = (x, y) => { const i = Math.floor(x / T), j = Math.floor(y / T); return terraT(i, j) ? REGIOES[TERRA[idx(i, j)]].tema : null; };
const chaoEm = (x, y) => terraT(Math.floor(x / T), Math.floor(y / T));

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
// passos de 1 px de cada trilha (pixel art), com marcação de ponte (sobre água)
GEO.forEach(g => {
  const out = [];
  let ult = '';
  for (let d = 0; d <= g.total; d += 0.5) {
    const [x, y, dx, dy] = pontoEm(g, d);
    const rx = Math.round(x), ry = Math.round(y), k = rx + ',' + ry;
    if (k === ult) continue;
    ult = k;
    out.push({ x: rx, y: ry, d, h: Math.abs(dx) >= Math.abs(dy), ponte: !chaoEm(rx, ry) });
  }
  g.passos = out;
});
function distSeg(px_, py_, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px_ - ax) * dx + (py_ - ay) * dy) / L));
  return Math.hypot(px_ - ax - dx * t, py_ - ay - dy * t);
}
// ponto longe dos caminhos e dos nós?
function livre(x, y, r = 10) {
  for (const id in NOS) if (Math.hypot(NOS[id].x - x, NOS[id].y - y + 4) < r + (NOS[id].chefe ? 16 : 11)) return false;
  for (const g of GEO) for (let i = 0; i < g.pts.length - 1; i++)
    if (distSeg(x, y, g.pts[i][0], g.pts[i][1], g.pts[i + 1][0], g.pts[i + 1][1]) < r) return false;
  return true;
}
// a base do enfeite (largura w) cabe no chão do tema?
function cabe(x, y, w, tema, alto = 8) {
  for (const [ox, oy] of [[-w / 2, 0], [w / 2, 0], [0, 0], [-w / 2, -alto], [w / 2, -alto], [0, 6]])
    if (temaEm(x + ox, y + oy) !== tema) return false;
  return true;
}

// ---------- pixel art: primitivas ----------
function disco(c, cx, cy, r, cor) {
  c.fillStyle = cor;
  for (let dy = -r; dy < r; dy++) {
    const hw = Math.round(Math.sqrt(Math.max(0, r * r - (dy + 0.5) * (dy + 0.5))));
    if (hw > 0) c.fillRect(Math.round(cx) - hw, Math.round(cy) + dy, hw * 2, 1);
  }
}
function elipseP(c, cx, cy, rx, ry, cor) {
  c.fillStyle = cor;
  for (let dy = -ry; dy < ry; dy++) {
    const k = (dy + 0.5) / ry, hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - k * k)));
    if (hw > 0) c.fillRect(Math.round(cx) - hw, Math.round(cy) + dy, hw * 2, 1);
  }
}
// bola sombreada (copa, arbusto): contorno, tom escuro, médio e brilho
function bola(c, cx, cy, r, cores) {
  disco(c, cx, cy, r + 1, cores[0]);
  disco(c, cx, cy, r, cores[1]);
  disco(c, cx - 1, cy - 1, r - 1, cores[2]);
  disco(c, cx - Math.ceil(r * 0.35), cy - Math.ceil(r * 0.4), Math.max(1, Math.round(r * 0.38)), cores[3]);
}
const sombra = (c, x, y, rx, a = 0.3) => elipseP(c, x, y, rx, Math.max(1, Math.round(rx * 0.32)), `rgba(10,30,20,${a})`);

// fonte 3×5 dos dígitos (mesma do motor antigo)
const DIG = {
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
};
function digito(c, ch, x, y, s, cor) {
  const g = DIG[ch]; if (!g) return;
  c.fillStyle = cor;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (g[r * 3 + k] === '1') c.fillRect(x + k * s, y + r * s, s, s);
}

// ---------- chão (tiles 16×16, paleta dos temas) ----------
const BASE = { quintal: '#4fc23a', praia: '#fbe7b0', caverna: '#7b56b8', cidade: '#6a7088', fabrica: '#4c5560' };
const BORDA = { quintal: ['#8ee25a', '#2f8a26'], praia: ['#fff6d8', '#d8b46a'], caverna: ['#a98ae0', '#3c2560'],
  cidade: ['#8088a3', '#343a4e'], fabrica: ['#6c7884', '#2c323a'] };
function chao(c, x, y, i, j, tema) {
  const p = pal(tema), h = hash(i, j);
  const rnd = k => hash(i * 31 + k, j * 17 + k * 7);
  if (tema === 'fabrica') { S.desenhaTile(c, '#', x, y, i, j, 'fabrica', () => true, 0, {}); return; }
  R(c, x, y, 16, 16, BASE[tema]);
  if (tema === 'quintal') {
    if (h < 0.4) { const ax = x + (rnd(9) * 9 | 0), ay = y + (rnd(8) * 11 | 0); R(c, ax, ay, 6, 3, '#48b635'); R(c, ax + 1, ay - 1, 4, 5, '#48b635'); }
    for (let k = 0; k < 3; k++) { const px = x + 1 + (rnd(k) * 12 | 0), py = y + 1 + (rnd(k + 3) * 13 | 0); R(c, px, py, 1, 1, p.topoE); R(c, px + 2, py, 1, 1, p.topoE); R(c, px + 1, py + 1, 1, 1, p.topoE); }
    for (let k = 0; k < 2; k++) R(c, x + (rnd(k + 6) * 14 | 0), y + (rnd(k + 9) * 15 | 0), 2, 1, p.topoC);
    if (h > 0.84) { const fx = x + 3 + (rnd(12) * 9 | 0), fy = y + 3 + (rnd(13) * 9 | 0), cor = ['#ffe040', '#ff6aa0', '#ffffff', '#c890ff'][(h * 40 | 0) % 4];
      R(c, fx - 1, fy, 3, 1, cor); R(c, fx, fy - 1, 1, 3, cor); R(c, fx, fy, 1, 1, '#ffb020'); }
  } else if (tema === 'praia') {
    for (let k = 0; k < 5; k++) R(c, x + (rnd(k) * 15 | 0), y + (rnd(k + 5) * 15 | 0), 1, 1, k < 3 ? p.topoE : '#fffaf0');
    if (h < 0.35) { const ax = x + (rnd(11) * 10 | 0), ay = y + (rnd(12) * 12 | 0); R(c, ax, ay, 5, 2, '#f6dca0'); }
    if (h > 0.9) { R(c, x + 5, y + 8, 3, 2, '#ffa8c0'); R(c, x + 6, y + 7, 1, 1, '#ffd0dc'); }
    else if (h < 0.05) { const sx = x + 8, sy = y + 7; R(c, sx - 2, sy, 5, 1, '#ff8a5a'); R(c, sx, sy - 2, 1, 5, '#ff8a5a'); R(c, sx, sy, 1, 1, '#ffd0a0'); }
  } else if (tema === 'caverna') {
    for (let k = 0; k < 2; k++) { const px = x + (rnd(k) * 12 | 0), py = y + 1 + (rnd(k + 4) * 13 | 0); R(c, px, py, 3, 1, p.topoE); R(c, px + 2, py + 1, 2, 1, p.topoE); }
    for (let k = 0; k < 2; k++) R(c, x + (rnd(k + 7) * 14 | 0), y + (rnd(k + 9) * 14 | 0), 2, 1, p.topoC);
    if (h > 0.88) { R(c, x + 6, y + 8, 2, 3, '#40f0e0'); R(c, x + 6, y + 7, 1, 1, '#c0fff8'); }
    else if (h < 0.08) { R(c, x + 9, y + 9, 2, 2, '#c080ff'); }
  } else if (tema === 'cidade') {
    R(c, x, y + 15, 16, 1, '#555b72'); R(c, x + 15, y, 1, 16, '#555b72');
    R(c, x, y, 15, 1, '#7a809a'); R(c, x, y, 1, 15, '#7a809a');
    if (h < 0.3) { R(c, x + 4 + (rnd(1) * 6 | 0), y + 4 + (rnd(2) * 6 | 0), 2, 1, '#5e647c'); }
    if (h > 0.92) { R(c, x + 6, y + 6, 4, 4, '#4e546a'); R(c, x + 7, y + 7, 2, 2, '#3a3e52'); }
  }
}

// ---------- decorações (pixel art, mesmo traço dos sprites das fases) ----------
const VERDE = ['#1a5a1c', '#2f8a26', '#46b03a', '#8ee25a'];
function arvore(c, x, y, s = 5) {
  sombra(c, x + 1, y, s + 3);
  R(c, x - 1, y - 6, 3, 6, '#6a4020'); R(c, x - 1, y - 6, 1, 6, '#9a6a3a');
  bola(c, x - 3, y - 8, s - 1, VERDE); bola(c, x + 3, y - 8, s - 1, VERDE); bola(c, x, y - 11 - (s - 5), s, VERDE);
}
function arbusto(c, x, y) { sombra(c, x, y, 5, 0.25); bola(c, x - 2, y - 3, 3, VERDE); bola(c, x + 2, y - 3, 3, VERDE); }
function cerca(c, x, y, n) {
  R(c, x, y + 1, n * 4 + 2, 1, 'rgba(20,60,20,.3)');
  R(c, x, y - 5, n * 4 + 2, 1, '#e4dcc8'); R(c, x, y - 2, n * 4 + 2, 1, '#e4dcc8');
  for (let i = 0; i <= n; i++) { const px = x + i * 4; R(c, px, y - 6, 2, 7, '#fffdf4'); R(c, px + 1, y - 6, 1, 7, '#d8ccb4'); R(c, px, y - 7, 1, 1, '#fffdf4'); }
}
function varal(c, x1, x2, y) {
  R(c, x1, y - 11, 1, 11, '#7a4c26'); R(c, x2, y - 11, 1, 11, '#7a4c26');
  for (let x = x1 + 1; x < x2; x++) { const k = (x - x1) / (x2 - x1); R(c, x, y - 11 + Math.round(Math.sin(k * Math.PI) * 2), 1, 1, '#e8e8f0'); }
  [['#e85a5a', 4, 5], ['#4a8ae8', 5, 4], ['#f0d040', 4, 5], ['#ffffff', 3, 4]].forEach(([cor, w, h], i) => {
    const rx = x1 + 3 + Math.round(i * (x2 - x1 - 6) / 4), k = (rx + 1 - x1) / (x2 - x1), ry = y - 10 + Math.round(Math.sin(k * Math.PI) * 2);
    R(c, rx, ry, w, h, cor); R(c, rx + w - 1, ry, 1, h, 'rgba(0,0,0,.18)');
  });
}
function coqueiro(c, x, y, inc = 1) {
  sombra(c, x + inc * 6, y, 7, 0.22);
  let tx = x, ty = y;
  for (let k = 0; k < 20; k++) {
    tx = x + Math.round(inc * (k / 20) * (k / 20) * 6); ty = y - k;
    R(c, tx - 1, ty, 3, 1, k % 3 === 0 ? '#6a4020' : '#8a5a2c'); R(c, tx - 1, ty, 1, 1, '#b07a42');
  }
  const folhas = [[-1, -0.25, 12], [1, -0.25, 12], [-0.85, 0.35, 10], [0.85, 0.35, 10], [-0.3, -0.9, 7], [0.35, -0.85, 7]];
  for (const [dx, dy, L] of folhas) {
    for (let s = 0; s <= L; s++) {
      const k = s / L, fx = tx + dx * s, fy = ty + dy * s * 0.6 + k * k * 6;
      R(c, fx, fy + 1, 2, 1, '#1f6a30'); R(c, fx, fy, 2, 1, s % 3 ? '#3cb858' : '#2f9a44');
    }
  }
  R(c, tx - 2, ty + 1, 2, 2, '#5a3418'); R(c, tx + 1, ty + 1, 2, 2, '#5a3418'); R(c, tx - 1, ty + 3, 2, 2, '#4a2a10');
}
function guardaSol(c, x, y, c1, c2) {
  sombra(c, x + 3, y, 7, 0.22);
  R(c, x - 8, y - 3, 8, 3, c1); R(c, x - 8, y - 3, 8, 1, '#ffffff');
  R(c, x, y - 12, 1, 12, '#e8e8e8');
  [3, 5, 6, 7, 7].forEach((hw, k) => {
    for (let px = -hw; px < hw + 1; px++) R(c, x + px, y - 16 + k, 1, 1, Math.floor((px + 8) / 3) % 2 ? c1 : c2);
  });
  for (let px = -7; px < 8; px += 3) R(c, x + px, y - 11, 2, 1, Math.floor((px + 8) / 3) % 2 ? c1 : c2);
}
function castelinhoAreia(c, x, y) {
  sombra(c, x + 1, y, 7, 0.2);
  R(c, x - 6, y - 6, 12, 6, '#e8c27a'); R(c, x - 6, y - 6, 12, 1, '#f6dca0'); R(c, x + 4, y - 6, 2, 6, '#c9a15a');
  R(c, x - 6, y - 9, 3, 3, '#e8c27a'); R(c, x - 1, y - 9, 3, 3, '#e8c27a'); R(c, x + 3, y - 9, 3, 3, '#c9a15a');
  R(c, x - 1, y - 3, 2, 3, '#8a6232');
  R(c, x, y - 14, 1, 5, '#8a5a2c'); R(c, x + 1, y - 14, 3, 2, '#e83a3a');
}
function farol(c, x, y) {
  elipseP(c, x, y, 8, 3, '#7a6a5a'); elipseP(c, x, y - 1, 7, 2, '#9a8a7a');
  for (let i = 0; i < 4; i++) {
    const w = 9 - i, y0 = y - 2 - (i + 1) * 5;
    R(c, x - Math.floor(w / 2), y0, w, 5, i % 2 ? '#ffffff' : '#e03a3a');
    R(c, x + Math.ceil(w / 2) - 2, y0, 2, 5, i % 2 ? '#c8c8d8' : '#a02020');
  }
  R(c, x - 4, y - 23, 8, 1, '#333333'); R(c, x - 2, y - 27, 4, 4, '#ffe9a0'); R(c, x - 2, y - 27, 1, 4, '#fffbe0');
  R(c, x - 3, y - 28, 6, 1, '#c03030'); R(c, x - 2, y - 29, 4, 1, '#c03030'); R(c, x - 1, y - 30, 2, 1, '#c03030');
}
function montanha(c, x, y, w, h) {
  sombra(c, x + 2, y, Math.round(w * 0.55), 0.3);
  for (let k = 0; k < h; k++) {
    const hw = Math.max(1, Math.round((k + 1) / h * w / 2)), yy = y - h + k;
    R(c, x - hw, yy, hw, 1, '#9a78c8'); R(c, x, yy, hw, 1, '#5e3f86');
    if (hw > 4) R(c, x - Math.round(hw * 0.45), yy, 2, 1, '#7c5aa8');
    const neve = h * 0.3 + hash(x + k, 3) * 2;
    if (k < neve) { R(c, x - hw, yy, hw, 1, '#f4efff'); R(c, x, yy, hw, 1, '#c8bce8'); }
  }
  R(c, x - Math.round(w / 2), y - 1, w, 1, '#3c2560');
}
function cristal(c, x, y, rosa) {
  const cs = rosa ? ['#ffd0f4', '#ff6ad0', '#a02a88'] : ['#c0fff8', '#40e0f0', '#1a7aa8'];
  sombra(c, x, y, 5, 0.3);
  for (const [ox, h] of [[-3, 6], [2, 5], [-1, 9]]) {
    R(c, x + ox, y - h + 1, 2, h - 1, cs[1]); R(c, x + ox + 2, y - h + 2, 1, h - 2, cs[2]);
    R(c, x + ox, y - h + 1, 1, h - 2, cs[0]); R(c, x + ox + 1, y - h, 1, 1, cs[0]);
  }
}
function mina(c, x, y) {
  sombra(c, x, y + 1, 12, 0.3);
  for (let dy = 0; dy < 11; dy++) { const hw = Math.round(Math.sqrt(121 - (11 - dy) * (11 - dy)) ); R(c, x - hw, y - 11 + dy, hw * 2, 1, dy < 2 ? '#6a4a90' : '#4a3466'); }
  for (let dy = 0; dy < 7; dy++) { const hw = Math.round(Math.sqrt(49 - (7 - dy) * (7 - dy))); R(c, x - hw, y - 7 + dy, hw * 2, 1, '#0e0818'); }
  R(c, x - 7, y - 8, 14, 2, '#8a5a2c'); R(c, x - 7, y - 8, 14, 1, '#b07a42'); R(c, x - 7, y - 6, 2, 6, '#8a5a2c'); R(c, x + 5, y - 6, 2, 6, '#6a4020');
  for (let k = 0; k < 4; k++) R(c, x - 4 - k, y + k * 2, 8 + k * 2, 1, '#6a4a2a');
  R(c, x - 3, y, 1, 7, '#a09080'); R(c, x + 2, y, 1, 7, '#a09080');
  R(c, x + 9, y, 7, 4, '#5a5a6a'); R(c, x + 9, y, 7, 1, '#8a8a9a'); R(c, x + 10, y - 2, 2, 2, '#40e0f0'); R(c, x + 13, y - 2, 2, 2, '#ff6ad0');
  R(c, x + 10, y + 4, 2, 1, '#2a2a36'); R(c, x + 14, y + 4, 2, 1, '#2a2a36');
}
function predio(c, x, y, w, h, i) {
  R(c, x + w, y - h + 3, 3, h - 3, 'rgba(0,0,20,.3)'); R(c, x + 2, y, w, 2, 'rgba(0,0,20,.3)');
  R(c, x, y - h, w, h, i % 2 ? '#4a4f78' : '#565a86');
  R(c, x, y - h, 1, h, i % 2 ? '#5e6490' : '#6a6e9a'); R(c, x + w - 2, y - h, 2, h, '#2c2f4c');
  R(c, x - 1, y - h - 1, w + 2, 2, '#1e2036'); R(c, x - 1, y - h - 1, w + 2, 1, '#3a3e60');
  for (let jy = y - h + 4; jy < y - 4; jy += 5) for (let jx = x + 2; jx < x + w - 3; jx += 4) R(c, jx, jy, 2, 3, '#1c1f34');
  R(c, x + Math.floor(w / 2) - 2, y - 4, 4, 4, '#14162a');
  if (i % 3 === 0) { R(c, x + 2, y - h - 5, 5, 4, '#3a3e5e'); R(c, x + w - 4, y - h - 9, 1, 8, '#9a9aaa'); }
}
function poste(c, x, y) { R(c, x, y - 10, 1, 10, '#2a2c40'); R(c, x - 1, y - 11, 3, 1, '#2a2c40'); R(c, x - 1, y - 10, 3, 1, '#fff4c0'); R(c, x - 1, y, 3, 1, 'rgba(0,0,0,.3)'); }
function galpao(c, x, y, w) {
  R(c, x + 3, y, w, 3, 'rgba(0,0,0,.3)');
  R(c, x, y - 14, w, 14, '#7a746c'); R(c, x, y - 14, w, 1, '#9a938a'); R(c, x + w - 2, y - 14, 2, 14, '#5e5852');
  for (let i = 0; i < w; i += 8) {
    for (let k = 0; k < 6; k++) R(c, x + i, y - 15 - k, k + 1, 1, '#b8afa2');
    R(c, x + i + 6, y - 20, 2, 6, '#6a8aa8'); R(c, x + i + 6, y - 20, 1, 6, '#9ac0e0');
  }
  const dx = x + Math.floor(w / 2) - 5;
  R(c, dx, y - 9, 10, 9, '#2a2622'); for (let k = 1; k < 4; k++) R(c, dx, y - 9 + k * 2, 10, 1, '#4a4440');
  for (let k = 0; k < w; k += 4) R(c, x + k, y - 2, 4, 1, (k / 4) % 2 ? '#e8b830' : '#2a2622');
}
function chamine(c, x, y, h) {
  sombra(c, x + 3, y, 6, 0.35);
  for (let k = 0; k < h; k++) {
    const w = 8 - Math.round(k / h * 2), yy = y - k;
    R(c, x - Math.floor(w / 2), yy, w, 1, '#a84a32'); R(c, x - Math.floor(w / 2), yy, 2, 1, '#c45a40'); R(c, x + Math.ceil(w / 2) - 2, yy, 2, 1, '#6a2a1e');
    if (k % 8 === 6) R(c, x - Math.floor(w / 2), yy, w, 1, '#e8e0d8');
  }
  R(c, x - 4, y - h - 2, 8, 2, '#2a2a2a'); R(c, x - 4, y - h - 2, 8, 1, '#4a4a4a');
}
function cano(c, x, y, w) {
  R(c, x, y - 4, w, 4, '#5a5048'); R(c, x, y - 4, w, 1, '#9a8a7a'); R(c, x, y - 1, w, 1, '#3a302a');
  for (let k = 0; k < w; k += 16) { R(c, x + k, y - 5, 2, 6, '#7a6a5a'); }
  R(c, x, y + 1, w, 1, 'rgba(0,0,0,.3)');
}
function tanque(c, x, y) {
  sombra(c, x + 2, y, 11, 0.35);
  elipseP(c, x, y, 9, 2, '#2c323a');
  for (let dx = -9; dx < 9; dx++) R(c, x + dx, y - 14, 1, 14, dx < -6 ? '#c8d0d8' : dx < -2 ? '#a4aeba' : dx < 4 ? '#7a8490' : '#4c5560');
  R(c, x - 9, y - 10, 18, 1, '#e0b020'); R(c, x - 9, y - 4, 18, 1, '#e0b020');
  R(c, x + 5, y - 14, 1, 14, '#2c323a'); for (let k = y - 12; k < y; k += 3) R(c, x + 5, k, 3, 1, '#2c323a');
  elipseP(c, x, y - 14, 9, 3, '#d8e0e8'); elipseP(c, x - 1, y - 14, 6, 2, '#a4aeba');
}
function caixote(c, x, y) {
  R(c, x - 4, y, 10, 1, 'rgba(0,0,0,.3)');
  R(c, x - 5, y - 10, 10, 10, '#5a3a20'); R(c, x - 4, y - 9, 8, 8, '#8a5a30'); R(c, x - 4, y - 9, 8, 1, '#b07a42');
  for (let k = 0; k < 8; k++) { R(c, x - 4 + k, y - 9 + k, 1, 1, '#5a3a20'); R(c, x + 3 - k, y - 9 + k, 1, 1, '#5a3a20'); }
}
function barril(c, x, y, cor) {
  const [a, b, e] = cor ? ['#e05a3a', '#ff8a6a', '#8a2a1a'] : ['#3a7ac0', '#6aa8e8', '#1f4a7a'];
  R(c, x - 3, y, 7, 1, 'rgba(0,0,0,.3)');
  R(c, x - 3, y - 8, 6, 8, a); R(c, x - 2, y - 8, 1, 8, b); R(c, x + 2, y - 8, 1, 8, e);
  R(c, x - 3, y - 6, 6, 1, e); R(c, x - 3, y - 2, 6, 1, e); R(c, x - 2, y - 9, 4, 1, b);
}

// ---------- posições das decorações ----------
const RUA = 290;
const ok = (x, y, r, w, tema, alto) => livre(x, y, r) && cabe(x, y, w, tema, alto);
let DECOR = { cristais: [], janelas: [], postes: [], fumaca: [], engrenagens: [], luzes: [], esteiras: [], borboletas: [], casas: [] };
let ESTATICO_L = [];                   // [y, fn] desenhados no cache (ordenados por y)
const add = (y, fn) => ESTATICO_L.push([y, fn]);
// enfeite do pacote Sunny Land (Props), tingido pelo tom do mundo; (x, y) = base
const ESC_P = 0.5;
function prop(chave, x, y, tema, s = ESC_P, flip = false, tinta = null) {
  add(y, g => {
    let img = tingida(chave, TOM[tema]); if (!img) return;
    if (tinta) {   // escurece só o desenho (ex.: casa da Vó com a luz apagada)
      const k = novoCv(img.width, img.height), kc = k.getContext('2d');
      kc.drawImage(img, 0, 0); kc.globalCompositeOperation = 'source-atop'; kc.fillStyle = tinta; kc.fillRect(0, 0, k.width, k.height);
      img = k;
    }
    const w = img.width * s, h = img.height * s;
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = 'rgba(20,30,50,.22)'; g.beginPath(); g.ellipse(x, y - 1, Math.max(4, w * 0.3), Math.max(1.5, w * 0.07), 0, 0, TAU); g.fill();
    if (flip) { g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(img, -w / 2, y - h, w, h); }
    else g.drawImage(img, x - w / 2, y - h, w, h);
    g.restore();
  });
}
// cabe um enfeite w×h (base em x,y)?
let OCUP = [];
function cabeP(x, y, w, h, tema) {
  if (!cabe(x, y, w * 0.8, tema, h * 0.3)) return false;
  if (tema === 'cidade' && y > RUA - 4 && y - h * 0.6 < RUA + 12) return false;
  for (const fx of [-0.42, 0, 0.42]) for (const fy of [0, 0.35, 0.7, 0.95]) if (!livre(x + fx * w, y - fy * h, 5)) return false;
  for (const [ox, oy, ow, oh] of OCUP) if (Math.abs(ox - x) < (w + ow) * 0.36 && Math.abs(oy - y) < Math.max(8, (h + oh) * 0.22)) return false;
  OCUP.push([x, y, w, h]);
  return true;
}
function posiciona(arte) {
  DECOR = { cristais: [], janelas: [], postes: [], fumaca: [], engrenagens: [], luzes: [], esteiras: [], borboletas: [], casas: [] };
  ESTATICO_L = [];
  OCUP = [];
  if (arte) posicionaArte();
  else posicionaPixel();
  posicionaComum(arte);
  posicionaHistoria();
  ESTATICO_L.sort((a, b) => a[0] - b[0]);
}
function posicionaArte() {
  const espalha = (n, sem, x0, x1, y0, y1, tema, escolhe, esc = ESC_P) => {
    const tam = k => { const im = IMG[k]; return im ? [im.width * esc, im.height * esc] : [20, 20]; };
    for (let i = 0; i < n; i++) {
      const x = Math.round(x0 + hash(i, sem) * (x1 - x0)), y = Math.round(y0 + hash(i, sem + 1) * (y1 - y0));
      const ch = escolhe(hash(i, sem + 2)); if (!ch) continue;
      const [w, h] = tam(ch);
      if (!cabeP(x, y, w, h, tema)) continue;
      prop(ch, x, y, tema, esc, hash(i, sem + 3) < 0.5);
      if (tema === 'cidade' && ch !== 'bush') DECOR.casas.push([x, Math.round(y - h * 0.42), w]);
    }
  };
  // quintal: casa da vó, árvores, pinheiros, arbustos, cogumelos e plaquinha
  const casa = [[40, 262], [36, 280], [44, 244], [182, 228], [96, 340]].find(([x, y]) => cabeP(x, y, 80, 64, 'quintal'));
  if (casa) { prop('bigHouse', casa[0], casa[1], 'quintal', 0.42, false, 'rgba(30,36,80,.28)'); DECOR.casaVo = [casa[0], casa[1], (IMG.bigHouse?.width || 160) * 0.42]; }
  if (ok(40, 306, 6, 10, 'quintal', 10)) prop('sign', 40, 306, 'quintal', 0.75);
  espalha(30, 11, 12, 290, 196, 368, 'quintal', h => h < 0.55 ? 'tree' : h < 0.75 ? 'pine' : 'bush');
  espalha(14, 21, 12, 290, 196, 368, 'quintal', h => h < 0.6 ? 'bush' : 'shrooms');
  for (let i = 0; i < 6; i++) DECOR.borboletas.push([30 + i * 44, 220 + hash(i, 5) * 120, hash(i, 6) * 10]);
  // praia: coqueiros, cabana de palha, pedras
  for (const [x, y, k] of [[300, 220, 1], [330, 356, -1], [420, 346, 1], [512, 272, -1], [276, 320, 1], [458, 236, -1], [350, 228, 1], [500, 324, -1], [392, 200, 1]])
    if (cabeP(x, y, 18, 40, 'praia')) prop('palm', x, y, 'praia', 0.36, k < 0);
  const cabana = [[440, 300], [330, 316], [470, 250]].find(([x, y]) => cabeP(x, y, 52, 40, 'praia'));
  if (cabana) prop('strawHouse', cabana[0], cabana[1], 'praia', 0.4);
  espalha(30, 33, 270, 520, 190, 370, 'praia', h => h < 0.7 ? 'palm' : null, 0.34);
  espalha(12, 31, 270, 520, 190, 370, 'praia', h => h < 0.5 ? 'rock' : 'bush');
  // caverna: rochedos, cogumelos
  espalha(22, 41, 395, 715, 36, 222, 'caverna', h => h < 0.4 ? 'rock1' : h < 0.75 ? 'rock2' : 'shrooms');
  // cidade (à noite): casas com janelas acesas
  espalha(90, 51, 660, 930, 150, 330, 'cidade', h => h < 0.3 ? 'house' : h < 0.55 ? 'woodenHouse' : h < 0.7 ? 'plantHouse' : h < 0.85 ? 'pine' : 'bush', 0.4);
  // fábrica: caixotes e blocos do pacote (1:1, mesma densidade dos tiles)
  espalha(40, 61, 850, 1150, 30, 240, 'fabrica', h => h < 0.45 ? 'crate' : h < 0.65 ? 'bigCrate' : h < 0.8 ? 'blockBig' : h < 0.86 ? 'faceBlock' : 'skulls', 1);
}
function posicionaPixel() {
  // quintal
  const casa = [[40, 238], [34, 262], [30, 282], [44, 226], [180, 228], [96, 330]].find(([x, y]) => ok(x, y, 14, 30, 'quintal', 30));
  if (casa) { const [hx, hy] = casa; add(hy, c => { sombra(c, hx + 2, hy, 16, 0.3); S.desenhaCasinha(c, hx - 8, hy - 16, 0); }); DECOR.casaVo = [hx, hy, 24]; }
  if (ok(84, 218, 8, 30, 'quintal', 10)) add(218, c => varal(c, 70, 100, 218));
  for (const [x, y, n] of [[14, 346, 12], [150, 206, 6], [190, 352, 8]]) if (ok(x + n * 2, y, 5, n * 4, 'quintal', 6)) add(y, c => cerca(c, x, y, n));
  for (let i = 0; i < 40; i++) {
    const x = 16 + hash(i, 11) * 270, y = 196 + hash(i, 12) * 168;
    if (ok(x, y, 9, 16, 'quintal', 16) && livre(x, y - 10, 10)) add(y, c => arvore(c, Math.round(x), Math.round(y), 4 + (hash(i, 13) * 2.5 | 0)));
  }
  for (let i = 0; i < 12; i++) {
    const x = 16 + hash(i, 15) * 270, y = 196 + hash(i, 16) * 168;
    if (ok(x, y, 6, 10, 'quintal', 6)) add(y, c => arbusto(c, Math.round(x), Math.round(y)));
  }
  for (let i = 0; i < 6; i++) DECOR.borboletas.push([30 + i * 44, 220 + hash(i, 5) * 120, hash(i, 6) * 10]);
  // praia
  for (const [x, y, k] of [[300, 216, 1], [330, 356, -1], [420, 344, 1], [512, 268, -1], [276, 318, 1], [458, 232, -1], [350, 226, 1], [500, 320, -1], [392, 196, 1]])
    if (ok(x, y, 9, 10, 'praia', 12) && livre(x + k * 5, y - 18, 12)) add(y, c => coqueiro(c, x, y, k));
  for (const [x, y, a, b] of [[336, 284, '#e8344a', '#ffffff'], [470, 312, '#2a8ae8', '#ffffff'], [400, 246, '#ffb020', '#ffffff']])
    if (ok(x, y, 8, 16, 'praia', 10)) add(y, c => guardaSol(c, x, y, a, b));
  if (ok(384, 344, 7, 12, 'praia', 10)) add(344, c => castelinhoAreia(c, 384, 344));
  DECOR.farol = ok(470, 350, 8, 14, 'praia', 10) ? [470, 350] : (ok(318, 340, 8, 14, 'praia', 10) ? [318, 340] : null);
  if (DECOR.farol) { const [fx, fy] = DECOR.farol; add(fy, c => farol(c, fx, fy)); }
  // caverna
  for (const [x, y, w, h] of [[456, 80, 40, 26], [520, 66, 50, 34], [604, 76, 44, 30], [684, 140, 34, 24], [410, 150, 30, 22], [560, 212, 40, 24], [640, 210, 32, 20], [500, 104, 28, 18], [700, 70, 30, 22], [440, 196, 26, 18]])
    if (ok(x, y, w * 0.3, w, 'caverna', h * 0.6)) add(y, c => montanha(c, x, y, w, h));
  if (ok(548, 144, 10, 24, 'caverna', 12)) add(144, c => mina(c, 548, 144));
  [[470, 120], [508, 150], [570, 84], [620, 124], [520, 186], [654, 166], [430, 104], [592, 196], [614, 60], [400, 128], [486, 64], [676, 196], [540, 38]]
    .forEach(([x, y], i) => { if (ok(x, y, 7, 8, 'caverna', 8)) { const rosa = i % 3 === 1; add(y, c => cristal(c, x, y, rosa)); DECOR.cristais.push([x, y, rosa]); } });
  // cidade
  const pre = [[690, 272, 18, 40], [718, 252, 14, 28], [744, 302, 20, 52], [800, 212, 16, 38], [824, 198, 22, 56],
    [850, 292, 16, 34], [880, 264, 18, 46], [760, 192, 14, 32], [902, 232, 12, 26], [676, 230, 12, 24], [866, 312, 14, 24]];
  pre.forEach(([x, y, w, h], i) => {
    if (!ok(x + w / 2, y, w / 2 + 4, w + 2, 'cidade', h * 0.5) || (y > RUA - 3 && y - h < RUA + 12)) return;
    add(y, c => predio(c, x, y, w, h, i));
    for (let jy = y - h + 4; jy < y - 4; jy += 5) for (let jx = x + 2; jx < x + w - 3; jx += 4)
      DECOR.janelas.push([jx, jy, hash(jx * 3, jy * 7)]);
  });
  for (let i = 0; i < 16; i++) { const x = 664 + i * 18, y = i % 2 ? RUA - 1 : RUA + 14; if (ok(x, y, 4, 4, 'cidade', 10)) { add(y, c => poste(c, x, y)); DECOR.postes.push([x, y]); } }
  for (const [x, y] of [[736, 164], [884, 186]]) if (ok(x + 8, y + 16, 8, 14, 'cidade', 14)) add(y + 16, c => S.desenhaHidrante(c, x, y, true, 0));
  // fábrica
  for (const [x, y, w] of [[930, 194, 40], [1000, 164, 48], [1070, 204, 32], [1100, 90, 36], [950, 76, 32]])
    if (ok(x + w / 2, y, w / 2 + 4, w + 4, 'fabrica', 18)) add(y, c => galpao(c, x, y, w));
  for (const [x, y] of [[941, 192], [1009, 158], [1097, 198], [964, 120], [1140, 150]])
    if (ok(x, y, 7, 10, 'fabrica', 26)) { add(y, c => chamine(c, x, y, 26)); DECOR.fumaca.push([x, y - 28]); }
  for (const [x, y, w] of [[860, 116, 40], [1040, 214, 60], [1120, 64, 40]]) if (ok(x + w / 2, y, 6, w, 'fabrica', 6)) add(y, c => cano(c, x, y, w));
  for (const [x, y, r] of [[1040, 178, 6], [1052, 190, 4], [926, 120, 5], [1124, 168, 6], [990, 60, 5]]) if (ok(x, y, r + 3, r * 2, 'fabrica', r)) DECOR.engrenagens.push([x, y, r]);
  for (const [x, y] of [[930, 178], [1004, 146], [1074, 186], [1110, 108], [948, 96]]) if (livre(x, y, 4)) DECOR.luzes.push([x, y]);
  for (const [x, y] of [[976, 200], [1120, 120]]) if (ok(x + 16, y + 16, 18, 32, 'fabrica', 16)) DECOR.esteiras.push([x, y]);
  for (const [x, y] of [[1150 - 40, 236], [870, 70], [1060, 44], [1140, 210], [960, 236]]) if (ok(x, y, 12, 20, 'fabrica', 16)) add(y, c => tanque(c, x, y));
  for (let i = 0; i < 36; i++) {
    const x = Math.round(860 + hash(i, 41) * 290), y = Math.round(30 + hash(i, 42) * 210), tp = hash(i, 43);
    if (!ok(x, y, 7, 12, 'fabrica', 10)) continue;
    if (tp < 0.4) add(y, c => caixote(c, x, y));
    else if (tp < 0.7) add(y, c => { barril(c, x, y, tp < 0.55); barril(c, x + 7, y + 1, tp >= 0.55); });
  }
}
// no modo arte: enfeites em pixel que o pacote não tem (luzes, fumaça, faróis, cristais), no mesmo tamanho de tile
function posicionaComum(arte) {
  if (!arte) return;
  for (const [x, y, a, b] of [[336, 284, '#e8344a', '#ffffff'], [470, 312, '#2a8ae8', '#ffffff'], [400, 246, '#ffb020', '#ffffff']])
    if (ok(x, y, 8, 16, 'praia', 10)) add(y, c => guardaSol(c, x, y, a, b));
  if (ok(384, 344, 7, 12, 'praia', 10)) add(344, c => castelinhoAreia(c, 384, 344));
  DECOR.farol = ok(470, 350, 8, 14, 'praia', 10) ? [470, 350] : (ok(318, 340, 8, 14, 'praia', 10) ? [318, 340] : null);
  if (DECOR.farol) { const [fx, fy] = DECOR.farol; add(fy, c => farol(c, fx, fy)); }
  if (ok(548, 144, 10, 24, 'caverna', 12)) add(144, c => mina(c, 548, 144));
  [[470, 120], [508, 150], [570, 84], [620, 124], [520, 186], [654, 166], [430, 104], [592, 196], [614, 60], [400, 128], [486, 64], [676, 196], [540, 38]]
    .forEach(([x, y], i) => { if (ok(x, y, 7, 8, 'caverna', 8)) { const rosa = i % 3 === 1; add(y, c => cristal(c, x, y, rosa)); DECOR.cristais.push([x, y, rosa]); } });
  for (let i = 0; i < 16; i++) { const x = 664 + i * 18, y = i % 2 ? RUA - 1 : RUA + 14; if (ok(x, y, 4, 4, 'cidade', 10)) { add(y, c => poste(c, x, y)); DECOR.postes.push([x, y]); } }
  for (const [x, y] of [[1009, 158], [1097, 198], [964, 120], [1140, 150], [941, 192]])
    if (ok(x, y, 7, 10, 'fabrica', 26)) { add(y, c => chamine(c, x, y, 26)); DECOR.fumaca.push([x, y - 28]); }
  for (const [x, y] of [[1110, 236], [870, 70], [1060, 44]]) if (ok(x, y, 12, 20, 'fabrica', 16)) add(y, c => tanque(c, x, y));
  for (const [x, y, r] of [[1040, 178, 6], [1052, 190, 4], [926, 120, 5], [1124, 168, 6], [990, 60, 5]]) if (ok(x, y, r + 3, r * 2, 'fabrica', r)) DECOR.engrenagens.push([x, y, r]);
  for (const [x, y] of [[930, 178], [1004, 146], [1074, 186], [1110, 108], [948, 96]]) if (livre(x, y, 4)) DECOR.luzes.push([x, y]);
  for (const [x, y] of [[976, 200], [1120, 120]]) if (ok(x + 16, y + 16, 18, 32, 'fabrica', 16)) DECOR.esteiras.push([x, y]);
}

// ---------- storytelling ambiental (HISTORIA.md) ----------
function longeTrilha(x, y, r) {
  for (const g of GEO) for (let i = 0; i < g.pts.length - 1; i++)
    if (distSeg(x, y, g.pts[i][0], g.pts[i][1], g.pts[i + 1][0], g.pts[i + 1][1]) < r) return false;
  return true;
}
function pote(c, x, y, cor) {   // pote de ração vazio
  const [a, b, e] = cor ? ['#ff7a6a', '#d23a3a', '#7a1c24'] : ['#8ad0ff', '#3a8ae0', '#1c3a7a'];
  elipseP(c, x, y + 2, 5, 1, 'rgba(10,20,30,.3)');
  R(c, x - 3, y - 2, 7, 1, a); R(c, x - 4, y - 1, 9, 2, b); R(c, x - 3, y + 1, 7, 1, e);
  R(c, x - 2, y - 1, 5, 1, '#3a2a2a'); R(c, x - 3, y - 2, 1, 1, '#ffffff');
}
function coleira(c, x, y, cor) {   // coleira sem dono, meio enterrada
  elipseP(c, x, y + 1, 5, 1, 'rgba(120,80,30,.3)');
  R(c, x - 3, y - 2, 6, 1, cor); R(c, x - 4, y - 1, 1, 2, cor); R(c, x + 3, y - 1, 1, 2, cor); R(c, x - 3, y + 1, 6, 1, cor);
  R(c, x - 2, y - 2, 2, 1, 'rgba(255,255,255,.45)');
  R(c, x + 3, y + 1, 2, 2, '#ffd23a'); R(c, x + 3, y + 1, 1, 1, '#fff6c0');
}
function cartaz(c, x, y, rasgado) {   // "PROCURA-SE" / "VIU ESTE CÃO?" num poste
  R(c, x, y - 15, 1, 15, '#5a3a2a'); R(c, x + 1, y - 15, 1, 15, '#3a2418'); elipseP(c, x + 1, y, 3, 1, 'rgba(0,0,0,.3)');
  const px = x - 6, py = y - 24;
  R(c, px + 1, py + 1, 14, 12, 'rgba(0,0,0,.3)');
  R(c, px, py, 14, 12, '#e6d8a8'); R(c, px, py, 14, 1, '#fff4d0');
  R(c, px + 1, py + 1, 12, 2, rasgado ? '#c8a050' : '#c8463a');
  R(c, px + 2, py + 1, 1, 1, '#fff'); R(c, px + 4, py + 1, 1, 1, '#fff'); R(c, px + 6, py + 1, 1, 1, '#fff'); R(c, px + 8, py + 1, 1, 1, '#fff'); R(c, px + 10, py + 1, 1, 1, '#fff');
  // retrato do cão sumido
  R(c, px + 4, py + 4, 6, 4, '#b07a40'); R(c, px + 4, py + 4, 1, 2, '#6a4020'); R(c, px + 9, py + 4, 1, 2, '#6a4020'); R(c, px + 5, py + 6, 1, 1, '#2a1a10'); R(c, px + 8, py + 6, 1, 1, '#2a1a10');
  R(c, px + 2, py + 9, 10, 1, '#8a7a60'); R(c, px + 3, py + 11, 8, 1, '#a89878');
  R(c, px + 6, py - 1, 2, 2, '#c03030');   // tachinha
  if (rasgado) { R(c, px + 11, py + 8, 3, 4, '#8a6a3a'); R(c, px + 12, py + 9, 2, 3, 'rgba(0,0,0,0)'); c.clearRect(px + 12, py + 10, 2, 2); R(c, px + 12, py + 10, 2, 2, '#e6d8a8'); R(c, px + 13, py + 11, 1, 1, '#5a3a2a'); }
}
function lampiao(c, x, y) {   // lampião da Vó, apagado
  R(c, x, y - 16, 1, 16, '#3a2a30'); R(c, x - 2, y - 18, 5, 1, '#3a2a30'); R(c, x - 2, y - 17, 5, 4, '#4a5068'); R(c, x - 1, y - 16, 3, 2, '#2a3044');
  R(c, x - 2, y - 13, 5, 1, '#3a2a30'); elipseP(c, x, y, 3, 1, 'rgba(0,0,0,.3)');
}
function posicionaHistoria() {
  // potes vazios nos portões (castelos dos chefões)
  let cor = true;
  for (const id in NOS) {
    const n = NOS[id]; if (!n.chefe) continue;
    let postos = 0;
    for (const [ox, oy] of [[17, 9], [-17, 9], [20, -1], [-20, -1], [12, 14], [-12, 14]]) {
      const x = n.x + ox, y = n.y + oy;
      if (postos >= 2 || !chaoEm(x - 5, y) || !chaoEm(x + 5, y + 2) || !longeTrilha(x, y, 6)) continue;
      const c0 = cor; add(y, c => pote(c, x, y, c0)); cor = !cor; postos++;
    }
  }
  // coleiras sem dono na areia da praia
  let col = 0;
  for (let i = 0; i < 40 && col < 5; i++) {
    const x = Math.round(280 + hash(i, 71) * 230), y = Math.round(200 + hash(i, 72) * 160);
    if (!ok(x, y, 6, 12, 'praia', 4)) continue;
    const cc = ['#e83a4a', '#3a7ae8', '#3ac85a', '#a050e0', '#ff9a20'][col]; add(y, c => coleira(c, x, y, cc)); col++;
  }
  // cartazes: "VIU ESTE CÃO?" rasgado no quintal, "PROCURA-SE: BIGODE" desbotado na cidade
  const quintal = [[92, 262], [70, 300], [120, 236], [200, 250], [60, 340]].find(([x, y]) => ok(x, y, 8, 12, 'quintal', 24));
  if (quintal) add(quintal[1], c => cartaz(c, quintal[0], quintal[1], true));
  const cid = [[712, 220], [760, 270], [846, 250], [700, 300], [880, 200], [740, 180]].filter(([x, y]) => ok(x, y, 8, 12, 'cidade', 24)).slice(0, 2);
  for (const [x, y] of cid) add(y, c => cartaz(c, x, y, false));
  // casa da Vó: lampião apagado ao lado
  if (DECOR.casaVo) { const [hx, hy, w] = DECOR.casaVo, lx = Math.round(hx + w * 0.5 + 4); if (chaoEm(lx, hy)) add(hy + 0.5, c => lampiao(c, lx, hy)); }
  // chaminé que emite o Sinal do Esquecimento: a mais central da fábrica
  const f = REGIOES[4];
  DECOR.sinal = DECOR.fumaca.filter(([x, y]) => longeTrilha(x, y - 34, 22) && livre(x, y - 34, 14)).sort((a, b) => Math.hypot(a[0] - f.cx, a[1] - f.cy) - Math.hypot(b[0] - f.cx, b[1] - f.cy))[0] || [f.cx, f.cy - 30];
  // vaga-lumes da cidade
  DECOR.vagalumes = [];
  for (let i = 0; i < 60 && DECOR.vagalumes.length < 18; i++) {
    const x = 670 + hash(i, 81) * 250, y = 150 + hash(i, 82) * 170;
    if (temaEm(x, y) === 'cidade') DECOR.vagalumes.push([x, y, hash(i, 83) * TAU]);
  }
}

// ---------- camadas (offscreen) ----------
const temDOM = () => typeof document !== 'undefined';
function novoCv(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }
let TERRA1 = null;       // terreno + decoração estática, 1 px lógico = 1 px (pixel art)
let RASO1 = null;        // água rasa em degraus de 2 px
let MASC = null;         // máscara de terra, células de 2 px
let COSTA = [];          // células de água que tocam a terra (espuma)
let SOMBRA1 = null;      // silhueta das ilhas (sombra projetada no mar)
let REFLEXO = [];        // água logo abaixo dos penhascos: reflexo tremulando
const MK = 2, MW = MAPA_W / MK, MH = MAPA_H / MK;

// ---------- terreno com o tileset do pacote (modo arte) ----------
const PAL_ARTE = {};
function amostra(img, x, y) {
  const k = novoCv(1, 1), g = k.getContext('2d');
  g.drawImage(img, x, y, 1, 1, 0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return `rgb(${d[0]},${d[1]},${d[2]})`;
}
let POS_ARTE = null;
function posArte() {           // onde ficam, no tileset original, os tons de grama e terra
  if (POS_ARTE) return POS_ARTE;
  const k = novoCv(IMG.tileset.width, IMG.tileset.height), g = k.getContext('2d');
  g.drawImage(IMG.tileset, 0, 0);
  const d = g.getImageData(48, 16, 16, 16).data;
  const acha = (fn, padrao) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = (y * 16 + x) * 4; if (d[i + 3] && fn(d[i], d[i + 1], d[i + 2])) return [48 + x, 16 + y]; } return padrao; };
  POS_ARTE = {
    claro: [52, 16],
    medio: acha((r, gg, b) => gg > r + 40 && gg < 200, [52, 20]),
    terra: [48, 48],
  };
  return POS_ARTE;
}
const rgbDe = s => (String(s).match(/\d+/g) || [0, 0, 0]).slice(0, 3).map(Number);
const mistura = (a, b, f) => { const A = rgbDe(a), B = rgbDe(b); return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * f)).join(',')})`; };
const sstep = v => v * v * (3 - 2 * v);
// ruído de valor (determinístico, sem piscar): manchas grandes e médias de tom no chão
function ruido(x, y, esc, sem = 0) {
  const gx = Math.floor(x / esc), gy = Math.floor(y / esc), fx = sstep(x / esc - gx), fy = sstep(y / esc - gy);
  const a = hash(gx + sem, gy - sem), b = hash(gx + 1 + sem, gy - sem), c = hash(gx + sem, gy + 1 - sem), d = hash(gx + 1 + sem, gy + 1 - sem);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}
function palArte(tema) {
  if (PAL_ARTE[tema]) return PAL_ARTE[tema];
  const T = tingida('tileset', TOM[tema]) || IMG.tileset, p = posArte();
  let claro = amostra(T, ...p.claro), medio = amostra(T, ...p.medio);
  const terra = amostra(T, ...p.terra);
  if (tema === 'praia') { claro = mistura(claro, 'rgb(250,224,160)', 0.6); medio = mistura(medio, 'rgb(222,184,112)', 0.65); }   // areia, não capim
  const escuro = mistura(medio, 'rgb(10,10,30)', 0.3), luz = mistura(claro, 'rgb(255,255,240)', 0.2);
  const ct = { quintal: 0, praia: 0.15, caverna: 0.55, cidade: 0.3, fabrica: 0.6 }[tema] || 0;   // contraste das manchas
  const tons = [mistura(mistura(claro, medio, 0.6), escuro, ct * 0.6), mistura(claro, medio, 0.3 + ct * 0.3), claro, mistura(claro, luz, 0.55 + ct * 0.4)];
  return (PAL_ARTE[tema] = { T, claro, medio, terra, escuro, luz, tons, tonsRGB: tons.map(rgbDe) });
}
// pixel art: tufo de capim, pedrinha, rachadura, poça
function tufo(g, x, y, P) { R(g, x, y, 1, 2, P.escuro); R(g, x + 2, y - 1, 1, 3, P.escuro); R(g, x + 4, y, 1, 2, P.escuro); R(g, x + 1, y + 1, 3, 1, P.medio); R(g, x + 2, y - 1, 1, 1, P.luz); }
function pedrinha(g, x, y, P, cor = '#9c96a0') { R(g, x, y + 2, 4, 1, P.escuro); R(g, x, y, 4, 2, cor); R(g, x + 1, y - 1, 2, 1, cor); R(g, x + 1, y - 1, 1, 1, '#f0ece4'); R(g, x, y, 1, 1, 'rgba(255,255,255,.35)'); }
function racha(g, x, y, n, P, sem) {
  let cx = x, cy = y;
  for (let k = 0; k < n; k++) { R(g, cx, cy, 1, 1, P.escuro); if (k % 2) R(g, cx, cy + 1, 1, 1, 'rgba(255,255,255,.18)'); cx += 1; cy += hash(sem, k) < 0.5 ? -1 : hash(sem, k + 9) < 0.5 ? 0 : 1; if (hash(sem, k + 20) < 0.25) { R(g, cx, cy + 1, 1, 1, P.escuro); } }
}
function poca(g, x, y, rx, cor, brilhoCor) {
  elipseP(g, x, y, rx + 1, 2, 'rgba(10,10,30,.25)');
  elipseP(g, x, y, rx, 2, cor);
  R(g, x - rx + 2, y - 1, 2, 1, brilhoCor); R(g, x + 1, y, 1, 1, brilhoCor);
}
// textura de base em ImageData: manchas de tom com pontilhado ordenado 4×4 e transição orgânica entre biomas
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
function baseArte(g) {
  const img = g.createImageData(MAPA_W, MAPA_H), d = img.data;
  const pals = REGIOES.map(r => palArte(r.tema));
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k0 = TERRA[idx(i, j)]; if (k0 < 0) continue;
    let borda = false;
    for (let dj = -1; dj <= 1 && !borda; dj++) for (let di = -1; di <= 1; di++) { const v = terraT(i + di, j + dj) ? TERRA[idx(i + di, j + dj)] : k0; if (v !== k0) { borda = true; break; } }
    for (let py = j * T; py < j * T + T && py < MAPA_H; py++) for (let px = i * T; px < i * T + T && px < MAPA_W; px++) {
      let k = k0;
      if (borda) {
        const jx = px + (ruido(px, py, 9, 700) - 0.5) * 26 + (hash(px >> 1, py >> 1) - 0.5) * 4;
        const jy = py + (ruido(px, py, 9, 900) - 0.5) * 26 + (hash(py >> 1, px >> 1) - 0.5) * 4;
        const ii = Math.floor(jx / T), jj = Math.floor(jy / T);
        if (terraT(ii, jj)) k = TERRA[idx(ii, jj)];
      }
      const v = ruido(px, py, 52, 300) * 0.6 + ruido(px, py, 17, 500) * 0.3 + ruido(px, py, 5, 800) * 0.1 + BAYER4[(px & 3) + (py & 3) * 4] * 0.12;
      const n = v < 0.37 ? 0 : v < 0.46 ? 1 : v < 0.6 ? 2 : 3;
      const c = pals[k].tonsRGB[n], o = (py * MAPA_W + px) * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
function chaoArte(g, x, y, i, j, tema) {
  const P = palArte(tema), h = hash(i, j), rnd = k => hash(i * 31 + k, j * 17 + k * 7);
  const pt = k => [x + 2 + (rnd(k) * 11 | 0), y + 2 + (rnd(k + 50) * 12 | 0)];
  for (let k = 0; k < 2; k++) { const [px, py] = pt(k); R(g, px, py, 1, 1, P.medio); R(g, px + 2, py, 1, 1, P.medio); R(g, px + 1, py + 1, 1, 1, P.medio); }
  if (h > (tema === 'praia' ? 0.97 : 0.86) && tema !== 'fabrica') g.drawImage(P.T, h > 0.93 ? 48 : 16, 112, 16, 16, x, y, 16, 16);   // tufo de grama do tileset
  if (tema === 'quintal' || tema === 'cidade') {
    if (rnd(3) < 0.55) tufo(g, ...pt(4), P);
    if (rnd(5) < 0.3) tufo(g, ...pt(6), P);
    if (rnd(7) < 0.07) pedrinha(g, ...pt(8), P);
  }
  if (tema === 'quintal') {
    if (h < 0.1) for (let f = 0; f < 1 + (rnd(10) * 3 | 0); f++) {
      const [fx, fy] = pt(11 + f), cor = ['#ffe040', '#ff6aa0', '#ffffff', '#c890ff'][((h * 100 | 0) + f) % 4];
      R(g, fx, fy + 2, 1, 2, P.escuro); R(g, fx - 1, fy, 3, 1, cor); R(g, fx, fy - 1, 1, 3, cor); R(g, fx, fy, 1, 1, '#ffb020');
    }
  } else if (tema === 'praia') {
    if (rnd(3) < 0.5) { const [px, py] = pt(4); for (let k = 0; k < 8; k++) { const dy = [0, 0, -1, -1, 0, 0, 1, 1][k]; R(g, px + k, py + dy, 1, 1, P.luz); R(g, px + k, py + dy + 1, 1, 1, P.tons[0]); } }
    if (rnd(5) < 0.08) { const [px, py] = pt(6); R(g, px, py, 3, 2, '#f4b0b8'); R(g, px + 1, py - 1, 1, 1, '#fff0f0'); R(g, px, py + 2, 3, 1, 'rgba(120,60,40,.35)'); }
    if (rnd(7) < 0.08) pedrinha(g, ...pt(8), P, '#b8a890');
  } else if (tema === 'caverna') {
    if (rnd(3) < 0.4) racha(g, ...pt(4), 4 + (rnd(9) * 5 | 0), P, i * 7 + j);
    if (rnd(5) < 0.35) { const [px, py] = pt(6); R(g, px, py, 1, 1, P.escuro); R(g, px + 3, py + 1, 2, 1, P.escuro); R(g, px + 1, py + 3, 1, 1, P.luz); }
    if (rnd(7) < 0.1) pedrinha(g, ...pt(8), P, '#8a7aa8');
    if (rnd(11) < 0.05) { const [px, py] = pt(12), cc = rnd(13) < 0.5 ? ['#3ad8f0', '#c8fbff'] : ['#ff6ad8', '#ffd0f4']; R(g, px, py, 1, 3, cc[0]); R(g, px + 1, py - 1, 1, 4, cc[0]); R(g, px + 1, py - 1, 1, 1, cc[1]); R(g, px + 2, py + 1, 1, 2, cc[0]); R(g, px - 1, py + 3, 5, 1, P.escuro); }
  } else if (tema === 'cidade') {
    if (rnd(9) < 0.09) poca(g, ...pt(10), 3 + (rnd(12) * 2 | 0), 'rgba(60,80,140,.75)', 'rgba(220,230,255,.8)');
    if (rnd(13) < 0.12) racha(g, ...pt(14), 4, P, i * 5 + j);
  } else if (tema === 'fabrica') {
    if (rnd(3) < 0.5) racha(g, ...pt(4), 4 + (rnd(9) * 6 | 0), P, i * 7 + j);
    if (rnd(5) < 0.08) poca(g, ...pt(6), 3 + (rnd(12) * 3 | 0), '#2a2236', '#9a6ae0');
    if (rnd(7) < 0.4) { const [px, py] = pt(8); R(g, px, py, 2, 2, '#6a6070'); R(g, px, py, 1, 1, '#c8c0d0'); }
    if (h < 0.12) {   // chapa de metal rebitada
      const px = x + 2, py = y + 3; R(g, px, py, 12, 9, P.tons[1]); R(g, px, py, 12, 1, P.luz); R(g, px, py + 9, 12, 1, P.escuro); R(g, px + 12, py, 1, 10, P.escuro);
      for (const [rx, ry] of [[1, 2], [10, 2], [1, 7], [10, 7]]) { R(g, px + rx, py + ry, 1, 1, '#d8d0e0'); R(g, px + rx, py + ry + 1, 1, 1, P.escuro); }
    }
  }
}
// penhasco com os tiles do tileset: fileira de cima (com grama) e de baixo (arredondada)
function penhArte(g, x, y, i, j, tema, base) {
  const T = palArte(tema).T, y0 = base ? 80 : 16;
  const fecha = (ii) => terraT(ii, j) || penhT(ii, j) || penh2T(ii, j);
  const w = !fecha(i - 1), e = !fecha(i + 1);
  if (w && e) { g.drawImage(T, 16, y0, 8, 16, x, y, 8, 16); g.drawImage(T, 88, y0, 8, 16, x + 8, y, 8, 16); }
  else g.drawImage(T, w ? 16 : e ? 80 : 48, y0, 16, 16, x, y, 16, 16);
}
function desenhaTerrenoArte(g) {
  baseArte(g);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = TERRA[idx(i, j)];
    if (k >= 0) chaoArte(g, i * T, j * T, i, j, REGIOES[k].tema);
  }
  // contorno nas bordas expostas, cantos arredondados
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = TERRA[idx(i, j)]; if (k < 0) continue;
    const P = palArte(REGIOES[k].tema), x = i * T, y = j * T;
    const n = !terraT(i, j - 1), w = !terraT(i - 1, j) && !penhT(i - 1, j), e = !terraT(i + 1, j) && !penhT(i + 1, j);
    if (n) R(g, x, y, 16, 1, P.medio);
    if (w) R(g, x, y, 1, 16, P.medio);
    if (e) R(g, x + 15, y, 1, 16, P.medio);
    const canto = dir => [4, 2, 1, 1].forEach((cw, r) => {
      g.clearRect(dir < 0 ? x : x + 16 - cw, y + r, cw, 1);
      R(g, dir < 0 ? x + cw : x + 15 - cw, y + r, 1, 1, P.medio);
    });
    if (n && w && !terraT(i - 1, j - 1)) canto(-1);
    if (n && e && !terraT(i + 1, j - 1)) canto(1);
  }
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    if (PENH[idx(i, j)] >= 0) penhArte(g, i * T, j * T, i, j, REGIOES[PENH[idx(i, j)]].tema, false);
    if (PENH2[idx(i, j)] >= 0) penhArte(g, i * T, j * T, i, j, REGIOES[PENH2[idx(i, j)]].tema, true);
  }
  ruas(g);
}
function ruas(g) {
  for (let x = 650; x < 940; x++) {
    if (temaEm(x, RUA) !== 'cidade' || temaEm(x, RUA + 9) !== 'cidade') continue;
    R(g, x, RUA, 1, 9, '#33354a'); R(g, x, RUA, 1, 1, '#9aa0b8'); R(g, x, RUA + 8, 1, 1, '#9aa0b8'); R(g, x, RUA + 9, 1, 1, '#2a2c3e');
    if (x % 12 < 6) R(g, x, RUA + 4, 1, 1, '#ffd84a');
  }
}

function desenhaTerreno(g) {
  // chão
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = TERRA[idx(i, j)];
    if (k >= 0) chao(g, i * T, j * T, i, j, REGIOES[k].tema);
  }
  // emendas serrilhadas entre temas
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const a = TERRA[idx(i, j)]; if (a < 0) continue;
    const ta = REGIOES[a].tema;
    if (terraT(i + 1, j) && TERRA[idx(i + 1, j)] !== a && ta !== 'fabrica') {
      const bx = (i + 1) * T;
      for (let r = 0; r < 16; r += 2) R(g, bx, j * T + r, 1 + (hash(i * 5 + r, j) * 3 | 0), 2, BASE[ta]);
    }
    if (terraT(i, j + 1) && TERRA[idx(i, j + 1)] !== a && ta !== 'fabrica') {
      const by = (j + 1) * T;
      for (let r = 0; r < 16; r += 2) R(g, i * T + r, by, 2, 1 + (hash(i, j * 5 + r) * 3 | 0), BASE[ta]);
    }
  }
  // bordas expostas
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = TERRA[idx(i, j)]; if (k < 0) continue;
    const tema = REGIOES[k].tema, [cl, es] = BORDA[tema], x = i * T, y = j * T;
    const n = !terraT(i, j - 1), w = !terraT(i - 1, j) && !penhT(i - 1, j), e = !terraT(i + 1, j) && !penhT(i + 1, j);
    if (n) R(g, x, y, 16, 1, cl);
    if (w) R(g, x, y, 1, 16, es);
    if (e) R(g, x + 15, y, 1, 16, es);
    const canto = (dir) => { // arredonda o canto superior
      [4, 2, 1, 1].forEach((cw, r) => {
        const cx0 = dir < 0 ? x : x + 16 - cw;
        g.clearRect(cx0, y + r, cw, 1);
        R(g, dir < 0 ? x + cw : x + 15 - cw, y + r, 1, 1, r < 2 ? cl : es);
      });
    };
    if (n && w && !terraT(i - 1, j - 1)) canto(-1);
    if (n && e && !terraT(i + 1, j - 1)) canto(1);
  }
  // penhascos: o tile de terra das fases (com a borda de grama/areia caindo)
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = PENH[idx(i, j)]; if (k < 0) continue;
    const tema = REGIOES[k].tema, p = pal(tema), x = i * T, y = j * T;
    S.desenhaTile(g, '#', x, y, i, j, tema, tema === 'cidade' ? () => true : () => false, 0, {});
    if (tema === 'cidade') { R(g, x, y, 16, 2, '#8088a3'); R(g, x, y + 2, 16, 1, '#2a2e40'); }
    const dois = penh2T(i, j + 1);
    if (!dois) { R(g, x, y + 14, 16, 2, p.terraE); R(g, x, y + 15, 16, 1, 'rgba(0,0,0,.35)'); }
    const w = !terraT(i - 1, j) && !penhT(i - 1, j), e = !terraT(i + 1, j) && !penhT(i + 1, j);
    if (w) R(g, x, y, 1, 16, p.terraE);
    if (e) R(g, x + 15, y, 1, 16, p.terraE);
    const canto = dir => [4, 2, 1, 1].forEach((cw, r) => {
      const cx0 = dir < 0 ? x : x + 16 - cw, yy = y + 15 - r;
      g.clearRect(cx0, yy, cw, 1);
      R(g, dir < 0 ? x + cw : x + 15 - cw, yy, 1, 1, p.terraE);
    });
    if (!dois) { if (w) canto(-1); if (e) canto(1); }
  }
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = PENH2[idx(i, j)]; if (k < 0) continue;
    const tema = REGIOES[k].tema, p = pal(tema), x = i * T, y = j * T;
    S.desenhaTile(g, '#', x, y, i, j, tema, () => true, 0, {});
    R(g, x, y + 14, 16, 2, p.terraE); R(g, x, y + 15, 16, 1, 'rgba(0,0,0,.35)');
    const w = !terraT(i - 1, j) && !penhT(i - 1, j) && !penh2T(i - 1, j), e = !terraT(i + 1, j) && !penhT(i + 1, j) && !penh2T(i + 1, j);
    if (w) R(g, x, y, 1, 16, p.terraE);
    if (e) R(g, x + 15, y, 1, 16, p.terraE);
    const canto = dir => [4, 2, 1, 1].forEach((cw, r) => {
      const yy = y + 15 - r; g.clearRect(dir < 0 ? x : x + 16 - cw, yy, cw, 1);
      R(g, dir < 0 ? x + cw : x + 15 - cw, yy, 1, 1, p.terraE);
    });
    if (w) canto(-1);
    if (e) canto(1);
  }
  ruas(g);
}

let MODO_CAM = null;
function montaCamadas() {
  if (!temDOM()) return;
  const m = modo();
  if (TERRA1 && MODO_CAM === m) return;
  MODO_CAM = m;
  posiciona(m === 'arte');
  TERRA1 = novoCv(MAPA_W, MAPA_H);
  const g = TERRA1.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  if (m === 'arte') desenhaTerrenoArte(g); else desenhaTerreno(g);
  // máscara 2 px a partir do terreno de verdade (inclui cantos arredondados)
  const d = g.getImageData(0, 0, MAPA_W, MAPA_H).data;
  MASC = new Uint8Array(MW * MH);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    let a = 0;
    for (let oy = 0; oy < MK; oy++) for (let ox = 0; ox < MK; ox++) a = Math.max(a, d[((y * MK + oy) * MAPA_W + x * MK + ox) * 4 + 3]);
    MASC[x + y * MW] = a > 40 ? 1 : 0;
  }
  // distância (chanfro 3-4) até a terra → faixas de água rasa em degraus
  const INF = 1e6, D = new Float32Array(MW * MH);
  for (let i = 0; i < D.length; i++) D[i] = MASC[i] ? 0 : INF;
  const rel = (x, y, v) => { const k = x + y * MW; if (v < D[k]) D[k] = v; };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = x + y * MW; if (!D[k]) continue;
    if (x > 0) rel(x, y, D[k - 1] + 3); if (y > 0) rel(x, y, D[k - MW] + 3);
    if (x > 0 && y > 0) rel(x, y, D[k - MW - 1] + 4); if (x < MW - 1 && y > 0) rel(x, y, D[k - MW + 1] + 4);
  }
  for (let y = MH - 1; y >= 0; y--) for (let x = MW - 1; x >= 0; x--) {
    const k = x + y * MW; if (!D[k]) continue;
    if (x < MW - 1) rel(x, y, D[k + 1] + 3); if (y < MH - 1) rel(x, y, D[k + MW] + 3);
    if (x < MW - 1 && y < MH - 1) rel(x, y, D[k + MW + 1] + 4); if (x > 0 && y < MH - 1) rel(x, y, D[k + MW - 1] + 4);
  }
  SOMBRA1 = novoCv(MAPA_W, MAPA_H);
  const sg = SOMBRA1.getContext('2d');
  sg.drawImage(TERRA1, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgba(8,40,90,0.34)'; sg.fillRect(0, 0, MAPA_W, MAPA_H);
  REFLEXO = [];
  for (let y = 1; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (MASC[x + y * MW]) continue;
    for (let s = 1; s <= 7 && y - s >= 0; s++) if (MASC[x + (y - s) * MW]) { if (s > 1) REFLEXO.push([x * MK, y * MK, s, hash(x, y + 77)]); break; }
  }
  rotasBarcos();
  RASO1 = novoCv(MAPA_W, MAPA_H);
  const r = RASO1.getContext('2d');
  COSTA = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const v = D[x + y * MW] / 3 * MK; // em px
    if (!v) continue;
    let cor = null;
    const A = m === 'arte';
    if (v <= 2) { cor = A ? 'rgba(214,243,255,0.9)' : 'rgba(200,250,255,0.75)'; COSTA.push([x * MK, y * MK, hash(x, y)]); }
    else if (v <= 8) cor = A ? 'rgba(136,252,227,0.75)' : 'rgba(120,225,250,0.55)';
    else if (v <= 16) cor = A ? 'rgba(71,243,255,0.55)' : 'rgba(80,190,245,0.38)';
    else if (v <= 26) cor = A ? 'rgba(45,214,252,0.45)' : 'rgba(60,160,235,0.2)';
    if (cor) { r.fillStyle = cor; r.fillRect(x * MK, y * MK, MK, MK); }
  }
}
// rotas dos barquinhos: faixas de mar aberto verificadas na máscara
let BARCOS = [];
function rotasBarcos() {
  BARCOS = [];
  for (const [x0, x1, y, cor, v] of [[24, 300, 128, '#c8463a', 0.11], [960, 1130, 330, '#3a7ae8', 0.16], [560, 700, 376, '#e8a020', 0.13], [380, 470, 30, '#3ac85a', 0.2]]) {
    let livreMar = true;
    for (let x = x0 - 14; x <= x1 + 14 && livreMar; x += 4) for (const dy of [-14, 0, 5]) if (!agua(x, y + dy)) { livreMar = false; break; }
    if (livreMar) BARCOS.push({ x0, x1, y, cor, v, ph: hash(x0, y) * TAU });
  }
}
function agua(x, y) {
  if (!MASC) return true;
  const cx = Math.floor(x / MK), cy = Math.floor(y / MK);
  if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) return true;
  return !MASC[cx + cy * MW];
}

// cache final em resolução real (k px por px lógico): mar liso + rasos + terreno em pixel nítido + brilhos lisos
let CACHE = null, ESC = 0, MODO_CACHE = null;
function garanteCache(k) {
  if (!temDOM()) return;
  montaCamadas();
  if (CACHE && ESC === k && MODO_CACHE === MODO_CAM) return;
  ESC = k; MODO_CACHE = MODO_CAM;
  const A = MODO_CAM === 'arte';
  CACHE = CACHE || document.createElement('canvas');
  CACHE.width = MAPA_W * k; CACHE.height = MAPA_H * k;
  const g = CACHE.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  g.imageSmoothingEnabled = true;
  const oc = g.createLinearGradient(0, 0, 0, MAPA_H);
  if (A) { oc.addColorStop(0, '#2fc4ff'); oc.addColorStop(0.6, '#2fb4fb'); oc.addColorStop(1, '#2a98ec'); }
  else { oc.addColorStop(0, '#2b84d6'); oc.addColorStop(0.55, '#1a62b4'); oc.addColorStop(1, '#103f88'); }
  g.fillStyle = oc; g.fillRect(0, 0, MAPA_W, MAPA_H);
  if (A && IMG.back) {   // faixas de brilho do mar do pacote (Layers/back.png), repetidas em listras suaves
    g.save(); g.globalAlpha = 0.35; g.imageSmoothingEnabled = false;
    for (let y = 0; y < MAPA_H; y += 64) for (let x = 0; x < MAPA_W; x += 384) g.drawImage(IMG.back, 0, 118, 384, 40, x + (y / 64 % 2) * 120 - 120, y + 10, 384, 40);
    g.restore();
  }
  for (let i = 0; i < (A ? 0 : 34); i++) {
    const x = hash(i, 31) * MAPA_W, y = hash(i, 32) * MAPA_H, rr = 40 + hash(i, 33) * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr), cl = hash(i, 34) < 0.55;
    gr.addColorStop(0, cl ? 'rgba(110,200,255,0.22)' : 'rgba(6,26,80,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  // reflexo do sol no mar (como o brilho dos céus das fases)
  const sol = g.createRadialGradient(220, 40, 0, 220, 40, 260);
  sol.addColorStop(0, 'rgba(255,250,210,0.28)'); sol.addColorStop(1, 'rgba(255,250,210,0)');
  g.fillStyle = sol; g.fillRect(0, 0, MAPA_W, MAPA_H);
  g.imageSmoothingEnabled = false;
  g.drawImage(RASO1, 0, 0, MAPA_W, MAPA_H);
  g.drawImage(SOMBRA1, 4, 7, MAPA_W, MAPA_H);
  g.drawImage(TERRA1, 0, 0, MAPA_W, MAPA_H);
  for (const [, fn] of ESTATICO_L) { g.save(); g.imageSmoothingEnabled = false; fn(g); g.restore(); }
  g.imageSmoothingEnabled = true;
  // luz ambiente lisa por região (como os fundos das fases)
  const luz = (x, y, rr, cor) => { const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); };
  luz(140, 250, 150, 'rgba(255,250,200,0.10)');
  luz(400, 290, 140, 'rgba(255,200,140,0.12)');
  luz(560, 120, 170, 'rgba(150,80,230,0.14)');
  luz(800, 240, 150, 'rgba(255,170,90,0.12)');
  luz(1000, 130, 170, 'rgba(255,130,50,0.12)');
}

// brilho liso reutilizável (sprite radial)
const GLOW = {};
function glow(rgb) {
  if (GLOW[rgb] || !temDOM()) return GLOW[rgb] || null;
  const k = novoCv(64, 64), c = k.getContext('2d');
  const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  return (GLOW[rgb] = k);
}
function brilho(c, x, y, r, rgb, a, luz = false) {
  const k = glow(rgb); if (!k || a <= 0) return;
  c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = Math.min(1, a);
  if (luz) c.globalCompositeOperation = 'lighter';
  c.drawImage(k, x - r, y - r, r * 2, r * 2); c.restore();
}
let VINHETA = null;
function vinheta() {
  if (VINHETA || !temDOM()) return VINHETA;
  VINHETA = novoCv(W * 2, H * 2);
  const c = VINHETA.getContext('2d'); c.scale(2, 2);
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,20,0.38)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  return VINHETA;
}

// ---------- trilhas ----------
const COR_TRILHA = { borda: '#7a5028', meio: '#dcb174', ponto: '#fff6dc' };
const COR_TRILHA_ARTE = { borda: '#964b4c', meio: '#de9a60', ponto: '#ffe6b8' };
const COR_SECRETA = { borda: '#8a3a6a', meio: '#f2a6d4', ponto: '#fff0fa' };
function desenhaTrilha(c, g, lim = Infinity) {
  const cor = g.c.secreto ? COR_SECRETA : MODO_CAM === 'arte' ? COR_TRILHA_ARTE : COR_TRILHA;
  const ps = g.passos;
  let n = 0; while (n < ps.length && ps[n].d <= lim) n++;
  // sombra/borda
  for (let i = 0; i < n; i++) {
    const p = ps[i];
    if (p.ponte) R(c, p.x - 4, p.y - 4, 9, 9, '#4a2a10');
    else R(c, p.x - 3, p.y - 3, 7, 7, cor.borda);
  }
  for (let i = 0; i < n; i++) {
    const p = ps[i];
    if (p.ponte) {
      const tab = Math.floor(p.d / 3) % 2 ? '#b07a3a' : '#c8914e';
      if (p.h) { R(c, p.x, p.y - 3, 1, 7, tab); R(c, p.x, p.y - 3, 1, 1, '#e8c088'); }
      else { R(c, p.x - 3, p.y, 7, 1, tab); R(c, p.x - 3, p.y, 1, 1, '#e8c088'); }
    } else R(c, p.x - 2, p.y - 2, 5, 5, cor.meio);
  }
  let marca = -1;
  for (let i = 0; i < n; i++) {
    const p = ps[i], m = Math.floor(p.d / 8);
    if (m === marca || p.d < 9 || p.d > g.total - 9) continue;
    marca = m;
    if (p.ponte) { if (m % 2 === 0) { if (p.h) { R(c, p.x, p.y - 5, 2, 2, '#6a4020'); R(c, p.x, p.y + 4, 2, 2, '#6a4020'); } else { R(c, p.x - 5, p.y, 2, 2, '#6a4020'); R(c, p.x + 4, p.y, 2, 2, '#6a4020'); } } }
    else { R(c, p.x - 1, p.y - 1, 2, 2, cor.ponto); }
  }
}

// ---------- nós ----------
const CORES_BLOCO = {
  ouro: ['#a06a10', '#ffe07a', '#f0b020'],
  verde: ['#1a6a2a', '#a8f080', '#3ab84a'],
  cinza: ['#5d6270', '#c9ced8', '#9aa0ad'],
};
function bloco(c, x, y, tipo, conteudo) {
  const [esc, cla, base] = CORES_BLOCO[tipo];
  R(c, x, y, 16, 16, esc); R(c, x, y, 15, 15, cla); R(c, x + 1, y + 1, 14, 14, base);
  R(c, x + 2, y + 2, 1, 1, esc); R(c, x + 13, y + 2, 1, 1, esc); R(c, x + 2, y + 13, 1, 1, esc); R(c, x + 13, y + 13, 1, 1, esc);
  if (conteudo === 'ok') {
    for (const [px, py] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]]) { R(c, x + 4 + px, y + 5 + py, 2, 2, esc); R(c, x + 3 + px, y + 4 + py, 2, 2, '#ffffff'); }
  } else if (conteudo === 'tranca') {
    R(c, x + 6, y + 3, 4, 1, '#3a3e4a'); R(c, x + 5, y + 4, 1, 3, '#3a3e4a'); R(c, x + 10, y + 4, 1, 3, '#3a3e4a');
    R(c, x + 4, y + 7, 8, 6, '#3a3e4a'); R(c, x + 4, y + 7, 8, 1, '#5d6270'); R(c, x + 7, y + 9, 2, 2, cla);
  } else if (conteudo != null) {
    digito(c, conteudo, x + 6, y + 4, 2, esc); digito(c, conteudo, x + 5, y + 3, 2, '#fff8e0');
  }
}
function castelo(c, x, y, tipo, t) {
  // (x, y) = centro da base
  const P = { cinza: ['#b8b8c4', '#8a8a96', '#55555f'], aberto: ['#d8d0e8', '#a89cc0', '#5c5470'], ok: ['#d8f0c0', '#9ac880', '#4a7a3a'] }[tipo];
  const teto = tipo === 'ok' ? ['#5ad05a', '#2a8a3a'] : tipo === 'cinza' ? ['#8a8a96', '#5a5a66'] : ['#ff5a4a', '#b02a2a'];
  elipseP(c, x + 1, y + 1, 15, 3, 'rgba(10,10,30,.35)');
  for (const tx of [-9, 9]) {
    R(c, x + tx - 4, y - 18, 8, 18, P[1]); R(c, x + tx - 4, y - 18, 2, 18, P[0]); R(c, x + tx + 2, y - 18, 2, 18, P[2]);
    for (let k = 0; k < 8; k++) { const hw = Math.ceil((k + 1) / 2); R(c, x + tx - hw, y - 27 + k, hw, 1, teto[0]); R(c, x + tx, y - 27 + k, hw, 1, teto[1]); }
    R(c, x + tx - 5, y - 19, 10, 1, teto[1]);
    R(c, x + tx - 1, y - 14, 2, 3, '#20182a');
  }
  R(c, x - 6, y - 13, 12, 13, P[1]); R(c, x - 6, y - 13, 12, 1, P[0]);
  for (let k = 0; k < 3; k++) R(c, x - 6 + k * 5, y - 15, 2, 2, P[1]);
  for (let r = 1; r < 4; r++) for (let b = (r % 2) * 3; b < 12; b += 6) R(c, x - 6 + b, y - r * 4, 3, 1, P[2]);
  R(c, x - 3, y - 5, 6, 5, '#1a1220'); R(c, x - 2, y - 6, 4, 1, '#1a1220'); R(c, x - 1, y - 7, 2, 1, '#1a1220');
  R(c, x - 2, y - 11, 4, 3, '#f4f0e0'); R(c, x - 1, y - 10, 1, 1, '#1a1220'); R(c, x + 1, y - 10, 1, 1, '#1a1220'); R(c, x - 1, y - 8, 2, 1, '#f4f0e0');
  // bandeira animada
  const fx = x + 9, fy = y - 27;
  R(c, fx, fy - 9, 1, 9, '#e8e8e8');
  const cor = tipo === 'ok' ? '#ffd84a' : tipo === 'cinza' ? '#9a9aa4' : '#e8344a';
  for (let i = 0; i < 7; i++) {
    const o = Math.round(Math.sin(t * 6 - i * 0.8) * (i / 6) * 1.2);
    R(c, fx + 1 + i, fy - 9 + o, 1, 4 - (i > 4 ? 1 : 0), cor);
  }
}

// ---------- cena ----------
let revelados = null;              // Set de índices de caminhos já mostrados (sobrevive entre cenas)
let TRILHAS = null, trilhasChave = '';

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

  // ---------- câmera com zoom (mouse/toque) ----------
  let zoom = 1, zoomAlvo = 1, ancora = null, livre = false, rota = [];
  const ZMIN = 0.75, ZMAX = 3;
  const limitaCam = (x, y, z = zoom) => {
    const vw = W / z, vh = H / z, topo = TOPO / z;
    return {
      x: vw >= MAPA_W ? (MAPA_W - vw) / 2 : Math.max(0, Math.min(MAPA_W - vw, x)),
      y: vh + topo >= MAPA_H ? (MAPA_H - vh - topo) / 2 - topo : Math.max(-topo, Math.min(MAPA_H - vh, y)),
    };
  };
  function alvoCamera() {
    return limitaCam(cx - W / zoom / 2, cy - (H / zoom + TOPO / zoom) / 2);
  }
  function vaiPara(x, y) { const ac = limitaCam(x - W / zoom / 2, y - (H / zoom + TOPO / zoom) / 2); cam.x = lerp(cam.x, ac.x, 0.08); cam.y = lerp(cam.y, ac.y, 0.08); }
  const zoomPadrao = () => { zoomAlvo = 1; ancora = null; livre = false; };
  // tela (px CSS do canvas) → coordenadas lógicas W×H
  let tela = null;
  const logico = e => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const ptrs = new Map();
  let arrasto = null, pinca = null;
  function mudaZoom(z, sx, sy) {
    zoomAlvo = Math.max(ZMIN, Math.min(ZMAX, z));
    ancora = { sx, sy, wx: cam.x + sx / zoom, wy: cam.y + sy / zoom };
    livre = true;
  }
  // rota até um nó (clique): BFS pelos caminhos abertos
  function rotaAte(alvo) {
    const prev = { [atual]: null }, fila = [atual];
    while (fila.length) {
      const u = fila.shift(); if (u === alvo) break;
      GEO.forEach(g => {
        if (!caminhoAberto(g.c)) return;
        const v = g.c.de === u ? g.c.para : g.c.para === u ? g.c.de : null;
        if (!v || v in prev || !faseLiberada(v)) return;
        prev[v] = { u, g, sentido: g.c.de === u ? 1 : -1 }; fila.push(v);
      });
    }
    if (!(alvo in prev)) return [];
    const r = []; for (let v = alvo; prev[v]; v = prev[v].u) r.unshift({ g: prev[v].g, sentido: prev[v].sentido, destino: v });
    return r;
  }
  function partida(p) { andando = { g: p.g, sentido: p.sentido, destino: p.destino, dist: p.sentido > 0 ? 0 : p.g.total }; }
  const EV = {
    wheel(e) {
      e.preventDefault();
      const [sx, sy] = logico(e);
      mudaZoom(zoomAlvo * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0018), sx, sy);
    },
    pointerdown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { tela.setPointerCapture?.(e.pointerId); } catch (_) {}
      ptrs.set(e.pointerId, logico(e));
      if (ptrs.size === 1) { const [sx, sy] = ptrs.get(e.pointerId); arrasto = { sx, sy, cx0: cam.x, cy0: cam.y, mov: 0 }; pinca = null; }
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinca = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: zoomAlvo }; arrasto = null;
      }
    },
    pointermove(e) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, logico(e));
      if (pinca && ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()];
        mudaZoom(pinca.z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinca.d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      } else if (arrasto) {
        const [sx, sy] = ptrs.get(e.pointerId);
        arrasto.mov = Math.max(arrasto.mov, Math.hypot(sx - arrasto.sx, sy - arrasto.sy));
        if (arrasto.mov > 3) {
          livre = true; ancora = null;
          const l = limitaCam(arrasto.cx0 - (sx - arrasto.sx) / zoom, arrasto.cy0 - (sy - arrasto.sy) / zoom);
          cam.x = l.x; cam.y = l.y;
        }
      }
    },
    pointerup(e) {
      if (!ptrs.has(e.pointerId)) return;
      const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
      if (arrasto && arrasto.mov <= 3 && !pinca && !andando && !revelando.length && entrando === 0) {   // clique: ir até o nó
        const wx = cam.x + p[0] / zoom, wy = cam.y + p[1] / zoom;
        let melhor = null, dm = 14;
        for (const id in NOS) { const n = NOS[id], d = Math.hypot(n.x - wx, n.y - 4 - wy); if (d < (n.chefe ? 18 : dm) && faseLiberada(id)) { melhor = id; dm = d; } }
        if (melhor && melhor !== atual) { rota = rotaAte(melhor); if (rota.length) { partida(rota.shift()); livre = false; (SFX?.mapMove ?? SFX?.jump)?.(); } }
        else if (melhor === atual && faseLiberada(atual)) { entrando = 0.0001; (SFX?.enter ?? SFX?.clear)?.(); }
      }
      if (ptrs.size < 2) pinca = null;
      if (!ptrs.size) arrasto = null;
      else if (ptrs.size === 1) { const [q] = [...ptrs.values()]; arrasto = { sx: q[0], sy: q[1], cx0: cam.x, cy0: cam.y, mov: 99 }; }
    },
    dblclick(e) { e.preventDefault(); zoomPadrao(); },
    keydown(e) { if (e.key === '0' || e.code === 'Numpad0') zoomPadrao(); else if (e.key === '+' || e.key === '=') mudaZoom(zoomAlvo * 1.25, W / 2, H / 2); else if (e.key === '-') mudaZoom(zoomAlvo / 1.25, W / 2, H / 2); },
  };
  EV.pointercancel = EV.pointerup;
  let toqueAntes = '';
  function ligaMouse() {
    if (!temDOM() || tela) return;
    tela = document.getElementById('tela'); if (!tela) return;
    toqueAntes = tela.style.touchAction; tela.style.touchAction = 'none';
    for (const k in EV) (k === 'keydown' ? window : tela).addEventListener(k, EV[k], { passive: false });
  }
  function desligaMouse() {
    if (!tela) return;
    for (const k in EV) (k === 'keydown' ? window : tela).removeEventListener(k, EV[k], { passive: false });
    tela.style.touchAction = toqueAntes; tela = null; ptrs.clear(); arrasto = pinca = null;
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
    if (rota.length) partida(rota.shift());
    estado.posMapa = atual;
    salva();
  }

  let VW = W, VH = H;              // tamanho da vista em px do mundo (muda com o zoom)
  const visivel = (x, y, m = 30) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m;

  // trilhas já reveladas: camada pixel 1×, refeita só quando o conjunto muda
  function trilhasProntas() {
    if (!temDOM()) return null;
    const ids = GEO.map((g, i) => (caminhoAberto(g.c) && revelados?.has(i) && !revelando.some(r => r.i === i)) ? i : -1).filter(i => i >= 0);
    const chave = MODO_CAM + ids.join(',');
    if (TRILHAS && chave === trilhasChave) return TRILHAS;
    TRILHAS = TRILHAS || novoCv(MAPA_W, MAPA_H);
    const aux = novoCv(MAPA_W, MAPA_H), ac = aux.getContext('2d');
    ids.forEach(i => desenhaTrilha(ac, GEO[i]));
    const c = TRILHAS.getContext('2d');
    c.clearRect(0, 0, MAPA_W, MAPA_H);
    // sombra suave sob a trilha (lê melhor sobre o chão texturizado)
    c.save(); c.globalAlpha = 0.35; c.filter = 'brightness(0)'; c.drawImage(aux, 1, 2); c.restore();
    c.drawImage(aux, 0, 0);
    trilhasChave = chave;
    return TRILHAS;
  }

  function desenhaAgua(c) {
    const x0 = Math.floor(cam.x / 14) - 1, x1 = Math.ceil((cam.x + VW) / 14) + 1;
    const y0 = Math.floor(cam.y / 12) - 1, y1 = Math.ceil((cam.y + VH) / 12) + 1;
    for (let gy = y0; gy < y1; gy++) for (let gx = x0; gx < x1; gx++) {
      const h = hash(gx + 500, gy + 900);
      if (h > 0.3) continue;
      const x = Math.round(gx * 14 + hash(gx, gy) * 10 + Math.sin(t * 0.8 + h * 20) * 2), y = gy * 12 + Math.round(hash(gy, gx) * 8);
      if (!agua(x - 3, y) || !agua(x + 3, y)) continue;
      const f = Math.sin(t * 1.6 + h * 60);
      if (f < 0.1) continue;
      const cor = `rgba(210,240,255,${(Math.round(f * 3) / 3 * 0.6).toFixed(2)})`;
      R(c, x - 3, y, 2, 1, cor); R(c, x - 1, y - 1, 2, 1, cor); R(c, x + 1, y, 2, 1, cor);
      if (h < 0.04 && f > 0.85) { const s = '#ffffff'; R(c, x, y - 4, 1, 3, s); R(c, x - 1, y - 3, 3, 1, s); brilho(c, x + 0.5, y - 2.5, 6, '255,255,255', (f - 0.85) * 4); }
    }
    // reflexo das ilhas: faixas tremulando na água logo abaixo dos penhascos
    for (const [x, y, d, h] of REFLEXO) {
      if (x < cam.x - 4 || x > cam.x + VW + 4 || y < cam.y - 4 || y > cam.y + VH + 4) continue;
      const v = Math.sin(t * 2.6 + y * 0.9 + h * 6 + Math.sin(x * 0.11 + t) * 1.5);
      if (v > 0.72) { c.fillStyle = `rgba(255,255,255,${(0.32 - d * 0.035).toFixed(3)})`; c.fillRect(x + Math.round(Math.sin(t * 1.7 + y) * 1), y, 3, 1); }
      else if (v < -0.8) { c.fillStyle = 'rgba(10,40,90,0.22)'; c.fillRect(x, y, 2, 1); }
    }
    // espuma da costa piscando (3 níveis, em pixel)
    const lv = ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.9)'];
    for (let n = 0; n < 3; n++) {
      c.fillStyle = lv[n];
      for (const [x, y, h] of COSTA) {
        if (x < cam.x - 4 || x > cam.x + VW + 4 || y < cam.y - 4 || y > cam.y + VH + 4) continue;
        const v = Math.sin(t * 2.2 + h * 40 + x * 0.04);
        if (v > 0.25 + n * 0.25 && v <= 0.5 + n * 0.25) c.fillRect(x, y, MK, MK);
      }
    }
  }

  function desenhaAnimados(c) {
    for (const [x, y, rosa] of DECOR.cristais) {
      if (!visivel(x, y)) continue;
      const b = (Math.sin(t * 2.5 + x * 0.13) + 1) / 2;
      brilho(c, x, y - 5, 14 + b * 4, rosa ? '255,110,220' : '90,240,255', 0.2 + b * 0.25, true);
      if (b > 0.8) { const s = '#ffffff'; R(c, x - 1, y - 12, 1, 3, s); R(c, x - 2, y - 11, 3, 1, s); }
      // de vez em quando pisca forte e mostra uma silhueta (Bigode ou Lia) lá dentro
      const fl = Math.sin(t * 0.9 + x * 1.7);
      if (fl > 0.93) {
        brilho(c, x, y - 6, 22, rosa ? '255,140,230' : '140,250,255', (fl - 0.93) * 12, true);
        const sc = 'rgba(40,10,70,0.75)';
        if (rosa) { R(c, x - 1, y - 9, 3, 4, sc); R(c, x - 1, y - 11, 3, 2, sc); R(c, x - 2, y - 11, 1, 1, sc); R(c, x + 1, y - 12, 1, 1, sc); }
        else { R(c, x - 3, y - 7, 5, 2, sc); R(c, x + 1, y - 9, 2, 2, sc); R(c, x + 2, y - 10, 1, 1, sc); R(c, x - 4, y - 8, 1, 1, sc); }
      }
    }
    if (cam.x + VW > 650 && cam.x < 940) {
      for (const [x, y, h] of DECOR.janelas) {
        if (!visivel(x, y, 4)) continue;
        if (Math.sin(t * (0.25 + h * 0.7) + h * 50) <= -0.3) continue;
        R(c, x, y, 2, 3, h < 0.3 ? '#fff0b0' : '#ffc94a'); R(c, x, y, 1, 1, '#fffbe0');
        brilho(c, x + 1, y + 1.5, 4, '255,190,80', 0.35);
      }
      for (const [x, y, w] of DECOR.casas) {
        if (!visivel(x, y)) continue;
        const f = 0.75 + Math.sin(t * 2.3 + x) * 0.1 + (Math.sin(t * 17 + x * 3) > 0.92 ? -0.2 : 0);
        brilho(c, x, y, w * 0.55, '255,180,80', 0.32 * f, true);
      }
      for (const [x, y] of DECOR.postes) {
        if (!visivel(x, y)) continue;
        brilho(c, x + 0.5, y - 9.5, 12, '255,200,110', 0.4 + Math.sin(t * 3 + x) * 0.05, true);
        R(c, x - 1, y - 10, 3, 1, '#ffffff');
      }
    }
    for (const [x, y] of DECOR.fumaca) {
      if (!visivel(x, y, 60)) continue;
      const roxo = DECOR.sinal && DECOR.sinal[0] === x && DECOR.sinal[1] === y;
      c.save();
      for (let p = 0; p < 7; p++) {
        const ph = (t * 0.35 + p / 7 + x * 0.013) % 1;
        const r = 2 + ph * 7, k = 210 - ph * 60;
        c.fillStyle = roxo ? `rgba(${(k * 0.62) | 0},${(k * 0.36) | 0},${(k * 0.95) | 0},${(0.65 * (1 - ph)).toFixed(3)})`
          : `rgba(${k | 0},${k | 0},${(k + 8) | 0},${(0.55 * (1 - ph)).toFixed(3)})`;
        c.beginPath(); c.arc(x + Math.sin(ph * 5 + p) * 2 + ph * 14, y - ph * 34, r, 0, TAU); c.fill();
      }
      c.restore();
    }
    for (const [x, y, r] of DECOR.engrenagens) {
      if (!visivel(x, y)) continue;
      const ang = t * (r > 5 ? 0.9 : -1.4), n = r > 5 ? 8 : 6;
      R(c, x - r, y + r, r * 2 + 2, 1, 'rgba(0,0,0,.3)');
      for (let d = 0; d < n; d++) { const a = ang + d / n * TAU; R(c, Math.round(x + Math.cos(a) * (r + 1)) - 1, Math.round(y + Math.sin(a) * (r + 1)) - 1, 3, 3, '#8a8278'); }
      disco(c, x, y, r, '#8a8278'); disco(c, x - 0.5, y - 0.5, r - 1, '#c8c0b2'); disco(c, x - 1, y - 1, Math.max(1, r - 3), '#e8e0d2');
      disco(c, x, y, Math.max(1, Math.round(r * 0.35)), '#4a4540');
    }
    for (const [x, y] of DECOR.luzes) {
      if (!visivel(x, y)) continue;
      const on = Math.sin(t * 4 + x) > 0.2;
      R(c, x - 1, y - 1, 3, 3, on ? '#ff4a3a' : '#5a1a1a');
      if (on) { R(c, x - 1, y - 1, 1, 1, '#ffc0a0'); brilho(c, x + 0.5, y + 0.5, 10, '255,60,40', 0.6); }
    }
    for (const [x, y] of DECOR.esteiras) if (visivel(x, y)) { S.desenhaTile(c, '>', x, y, 0, 0, 'fabrica', () => false, t, {}); S.desenhaTile(c, '>', x + 16, y, 1, 0, 'fabrica', () => false, t, {}); }
    if (DECOR.farol && visivel(DECOR.farol[0], DECOR.farol[1] - 25, 80)) {
      const [fx, fy] = DECOR.farol;
      c.save(); c.imageSmoothingEnabled = true; c.translate(fx, fy - 25); c.rotate(t * 1.2);
      const gr = c.createLinearGradient(0, 0, 54, 0);
      gr.addColorStop(0, 'rgba(255,245,180,0.5)'); gr.addColorStop(1, 'rgba(255,245,180,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.lineTo(54, -8); c.lineTo(54, 8); c.fill();
      c.restore();
      brilho(c, fx, fy - 25, 9, '255,240,170', 0.7);
    }
    // borboletas no quintal (2 quadros, como as partículas das fases)
    if (cam.x < 320) for (const [bx, by, ph] of DECOR.borboletas) {
      const x = Math.round(bx + Math.sin(t * 0.7 + ph) * 18), y = Math.round(by + Math.sin(t * 1.3 + ph * 2) * 8), a = Math.floor(t * 8 + ph) % 2;
      const cor = ph > 5 ? '#ffe040' : '#ffb0d0';
      R(c, x, y, 1, 2, '#3a2a2a'); R(c, x - 2, y - a, 2, 2 - a, cor); R(c, x + 1, y - a, 2, 2 - a, cor);
    }
    // vaga-lumes na cidade (noite)
    for (const [bx, by, ph] of DECOR.vagalumes || []) {
      const x = Math.round(bx + Math.sin(t * 0.5 + ph) * 10 + Math.sin(t * 1.3 + ph * 3) * 3), y = Math.round(by + Math.sin(t * 0.7 + ph * 2) * 6);
      if (!visivel(x, y)) continue;
      const a = Math.max(0, Math.sin(t * 2 + ph * 5));
      if (a < 0.15) continue;
      brilho(c, x + 0.5, y + 0.5, 6, '200,255,90', a * 0.7, true);
      R(c, x, y, 1, 1, a > 0.6 ? '#f4ffb0' : '#b8e050');
    }
    // barquinhos
    for (const b of BARCOS) {
      const u = (Math.sin(t * b.v + b.ph) + 1) / 2, x = Math.round(lerp(b.x0, b.x1, u)), y = Math.round(b.y + Math.sin(t * 2 + b.ph) * 0.6);
      if (!visivel(x, y)) continue;
      const dir = Math.cos(t * b.v + b.ph) >= 0 ? 1 : -1, bob = Math.sin(t * 3 + b.ph) > 0.4 ? 1 : 0;
      for (let k = 1; k < 5; k++) R(c, x - dir * (6 + k * 3), y + 2 + (k % 2), 2, 1, `rgba(255,255,255,${(0.5 - k * 0.1).toFixed(2)})`);
      elipseP(c, x, y + 3, 7, 1, 'rgba(8,40,90,.35)');
      R(c, x - 6, y - bob, 12, 2, b.cor); R(c, x - 5, y + 2 - bob, 10, 1, '#5a2a1a'); R(c, x - 6, y - bob, 12, 1, '#ffd8a0');
      R(c, x, y - 11 - bob, 1, 11, '#4a2a1a');
      for (let r = 0; r < 8; r++) R(c, dir > 0 ? x + 1 : x - 1 - Math.ceil(r * 0.7), y - 10 + r - bob, Math.ceil(r * 0.7), 1, r < 2 ? '#ffffff' : '#f0ece0');
      R(c, x, y - 12 - bob, 2, 1, '#e8344a');
    }
  }
  // gaivotas voando (por cima de tudo, com sombra no chão/mar)
  function desenhaGaivotas(c) {
    for (let i = 0; i < 6; i++) {
      const v = 14 + hash(i, 91) * 10, x = ((hash(i, 92) * (MAPA_W + 200) + t * v) % (MAPA_W + 200)) - 100;
      const y = Math.round(30 + hash(i, 93) * 300 + Math.sin(t * 0.6 + i) * 10), xr = Math.round(x);
      if (!visivel(xr, y, 40)) continue;
      const a = Math.floor(t * 5 + i * 1.7) % 3;
      c.fillStyle = 'rgba(8,30,60,.18)'; c.fillRect(xr + 10, y + 22, 5, 1);
      c.fillStyle = '#ffffff';
      c.fillRect(xr, y, 1, 1); c.fillRect(xr + 4, y, 1, 1); c.fillRect(xr + 2, y + 1, 1, 1);
      if (a === 0) { c.fillRect(xr - 2, y - 1, 2, 1); c.fillRect(xr + 5, y - 1, 2, 1); c.fillRect(xr + 1, y + 1, 1, 1); c.fillRect(xr + 3, y + 1, 1, 1); }
      else if (a === 1) { c.fillRect(xr - 2, y, 2, 1); c.fillRect(xr + 5, y, 2, 1); c.fillRect(xr + 1, y + 1, 3, 1); }
      else { c.fillRect(xr - 2, y + 1, 3, 1); c.fillRect(xr + 4, y + 1, 3, 1); }
      c.fillStyle = '#ffb020'; c.fillRect(xr + 2, y + 2, 1, 1);
    }
  }
  // Sinal do Esquecimento: anéis violeta pulsando no céu a partir da chaminé da fábrica
  function desenhaSinal(c) {
    if (!DECOR.sinal) return;
    const [sx, sy] = DECOR.sinal, top = sy - 34;
    c.save(); c.imageSmoothingEnabled = true;
    for (let n = 0; n < 3; n++) {
      const ph = (t * 0.22 + n / 3) % 1, r = 8 + ph * 250, a = Math.pow(1 - ph, 1.6) * 0.55;
      if (!(sx + r > cam.x && sx - r < cam.x + VW && top + r * 0.6 > cam.y && top - r * 0.6 < cam.y + VH)) continue;
      c.lineWidth = 1 + 3 * (1 - ph); c.strokeStyle = `rgba(150,70,240,${a.toFixed(3)})`;
      c.beginPath(); c.ellipse(sx, top, r, r * 0.6, 0, 0, TAU); c.stroke();
      c.lineWidth = 1; c.strokeStyle = `rgba(240,200,255,${(a * 0.7).toFixed(3)})`;
      c.beginPath(); c.ellipse(sx, top, r - 1.5, r * 0.6 - 1, 0, 0, TAU); c.stroke();
    }
    c.restore();
    const p = (Math.sin(t * 3) + 1) / 2;
    brilho(c, sx, top, 18 + p * 8, '170,80,255', 0.45 + p * 0.3, true);
    brilho(c, sx, top, 6, '255,220,255', 0.6, true);
  }

  function elevacao() {
    const curva = d => { if (d >= 14) return 0; const l = 1 - d / 14; return ELEV * l + Math.sin(Math.PI * l) * 6; };
    if (andando) {
      const g = andando.g;
      const a = NOS[g.c.de].chefe ? 0 : curva(andando.dist), b = NOS[g.c.para].chefe ? 0 : curva(g.total - andando.dist);
      return Math.max(a, b);
    }
    return NOS[atual].chefe ? 0 : ELEV;
  }

  function desenhaNos(c) {
    const ids = Object.keys(NOS).sort((a, b) => NOS[a].y - NOS[b].y);
    for (const id of ids) {
      const n = NOS[id];
      if (!visivel(n.x, n.y, 40)) continue;
      const lib = faseLiberada(id), ok = !!estado.concluidas[id];
      const dd = estado.dourados[id];
      if (ok && dd && dd.every(Boolean)) {
        const b = (Math.sin(t * 3 + n.x) + 1) / 2;
        brilho(c, n.x, n.y - (n.chefe ? 12 : 3), 24 + b * 5, '255,200,60', 0.35 + b * 0.25, true);
        for (let s = 0; s < 4; s++) {
          const a = t * 1.4 + s * TAU / 4, rr = n.chefe ? 18 : 13;
          const sx = Math.round(n.x + Math.cos(a) * rr), sy = Math.round(n.y - (n.chefe ? 12 : 3) + Math.sin(a) * rr * 0.7);
          if (Math.sin(t * 6 + s * 2) > -0.2) { R(c, sx, sy - 1, 1, 3, '#fff6c0'); R(c, sx - 1, sy, 3, 1, '#fff6c0'); }
        }
      }
      // hierarquia: fase aberta e ainda não vencida pulsa; a fase atual ganha um anel no chão
      if (lib && !ok) { const b = (Math.sin(t * 3.2 + n.x * 0.1) + 1) / 2; brilho(c, n.x, n.y + 2, (n.chefe ? 22 : 15) + b * 4, '255,226,120', 0.18 + b * 0.2, true); }
      if (id === atual && !andando) {
        const b = (Math.sin(t * 4) + 1) / 2, rx = (n.chefe ? 15 : 11) + Math.round(b * 2), yy = n.y + (n.chefe ? 6 : 5);
        c.save(); c.imageSmoothingEnabled = true; c.strokeStyle = `rgba(255,255,255,${(0.45 + b * 0.35).toFixed(2)})`; c.lineWidth = 1;
        c.beginPath(); c.ellipse(n.x, yy, rx, rx * 0.38, 0, 0, TAU); c.stroke(); c.restore();
      }
      if (n.chefe) { castelo(c, n.x, n.y + 4, !lib ? 'cinza' : ok ? 'ok' : 'aberto', t); continue; }
      const bx = n.x - 8, by = n.y - 11;
      R(c, bx + 1, by + 16, 15, 2, 'rgba(10,20,10,.35)');
      bloco(c, bx, by, !lib ? 'cinza' : ok ? 'verde' : 'ouro', !lib ? 'tranca' : ok ? 'ok' : id.split('-')[1]);
    }
  }

  function desenhaNuvens(c) {
    c.save(); c.imageSmoothingEnabled = true;
    const vis = nuvens.filter(nv => !(nv.x + nv.w < cam.x - 30 || nv.x - 30 > cam.x + VW));
    c.fillStyle = 'rgba(10,30,60,0.13)';
    for (const nv of vis) { c.beginPath(); for (const [ox, oy, r] of nv.bolhas) { c.moveTo(nv.x + ox + 10 + r, nv.y + oy + 34); c.arc(nv.x + ox + 10, nv.y + oy + 34, r, 0, TAU); } c.fill(); }
    for (const nv of vis) {
      const g = c.createLinearGradient(0, nv.y - 10, 0, nv.y + 8);
      g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(214,232,250,0.7)');
      c.fillStyle = g; c.beginPath();
      for (const [ox, oy, r] of nv.bolhas) { c.moveTo(nv.x + ox + r, nv.y + oy); c.arc(nv.x + ox, nv.y + oy, r, 0, TAU); }
      c.fill();
    }
    c.restore();
  }

  function desenhaPainel(c) {
    const x = 4, y = 3, w = W - 8, h = 21;
    caixa(c, x, y, w, h);
    const no = NOS[atual], f = faseInfo(atual);
    // bloquinho do mundo
    R(c, x + 4, y + 3, 14, 14, '#a06a10'); R(c, x + 4, y + 3, 13, 13, '#ffe07a'); R(c, x + 5, y + 4, 12, 12, '#f0b020');
    digito(c, String(no.mundo), x + 9, y + 6, 2, '#a06a10'); digito(c, String(no.mundo), x + 8, y + 5, 2, '#fff8e0');
    texto(c, nomeMundo(no.mundo), x + 23, y + 3, { cor: '#f4c06a' });
    const nome = `${atual}  ${f?.nome || (no.chefe ? 'Chefão' : 'Fase')}`;
    const wN = texto(c, nome, x + 23, y + 12, { cor: '#ffffff' });
    if (estado.concluidas[atual]) {
      const vx = x + 27 + Math.ceil(wN);
      R(c, vx, y + 11, 11, 9, '#1a6a2a'); R(c, vx, y + 11, 10, 8, '#3ab84a');
      for (const [px, py] of [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]]) R(c, vx + 2 + px, y + 13 + py, 1, 2, '#ffffff');
    }
    // direita: ossos dourados da fase, vidas e total
    const dd = estado.dourados[atual] || [false, false, false];
    const tot = `${totalDourados()}/${Object.keys(NOS).length * 3}`;
    const wTot = larguraTexto(tot);
    const xTot = W - 10 - wTot;
    texto(c, tot, xTot, y + 7, { cor: '#ffd23a' });
    c.save(); c.globalAlpha = 1; S.desenhaOsso(c, xTot - 17, y + 0.5, 0, true); c.restore();
    const xv = xTot - 50;
    S.desenhaCaramelo(c, xv, y + 18, { estado: 'parado', t: 0, dir: 1, forma: estado.forma, cao: caoAtual() });
    texto(c, 'X' + estado.vidas, xv + 12, y + 7, { cor: '#ffffff' });
    const xb = xv - 62;
    R(c, xb - 3, y + 4, 48, 13, 'rgba(255,255,255,.07)');
    for (let i = 0; i < 3; i++) {
      c.save(); c.globalAlpha = dd[i] ? 1 : 0.2;
      S.desenhaOsso(c, xb - 2 + i * 15, y + 0.5, 0, true);
      c.restore();
    }
  }

  function rodape(c, txt, cor) {
    const w = Math.min(W - 16, larguraTexto(txt) + 16);
    caixa(c, Math.round(W / 2 - w / 2), H - 18, w, 13);
    texto(c, txt, W / 2, H - 14.5, { cor, alinha: 'centro' });
  }

  return {
    _cam(x, y, z) { zoom = zoomAlvo = z || 1; cam = { x, y }; cx = x + W / zoom / 2; cy = y + H / zoom / 2; livre = !!z; ancora = null; },  // depuração
    _zoom: () => zoom,
    entra(dados) {
      montaCamadas();
      ligaMouse(); rota = [];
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
      if (!nuvens.length) for (let i = 0; i < 7; i++) {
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
      if (Math.abs(zoom - zoomAlvo) > 0.0005) {
        zoom = lerp(zoom, zoomAlvo, Math.min(1, dt * 12));
        if (Math.abs(zoom - zoomAlvo) < 0.002) zoom = zoomAlvo;
        if (ancora) { const l = limitaCam(ancora.wx - ancora.sx / zoom, ancora.wy - ancora.sy / zoom); cam.x = l.x; cam.y = l.y; }
      } else ancora = null;
      VW = W / zoom; VH = H / zoom;
      if (bloqueio > 0) bloqueio -= dt;
      for (const nv of nuvens) { nv.x += nv.v * dt; if (nv.x > MAPA_W + 40) nv.x = -nv.w - 20; }

      if (revelando.length) {
        if (Input.puloP || Input.startP || Input.voltarP) { revelando = []; return; }
        const r = revelando[0];
        const vRev = 90 * (1 + (revelando.length - 1) * 0.6);
        r.prog += dt * vRev;
        const g = GEO[r.i];
        const [px_, py_] = pontoEm(g, r.prog);
        vaiPara(px_, py_);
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
          livre = false; ancora = null;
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
      if (andando) livre = false;
      if (!livre) { const a = alvoCamera(); cam.x = lerp(cam.x, a.x, 0.1); cam.y = lerp(cam.y, a.y, 0.1); }
      else { const l = limitaCam(cam.x, cam.y); cam.x = l.x; cam.y = l.y; }
    },

    desenha(c) {
      const k = Math.round(c.getTransform().a) || 1;   // px reais por px lógico (buffer superamostrado)
      garanteCache(k);
      c.fillStyle = '#103f88'; c.fillRect(0, 0, W, H);
      VW = W / zoom; VH = H / zoom;
      const kz = k * zoom, ox = Math.round(cam.x * kz) / kz, oy = Math.round(cam.y * kz) / kz;
      c.save();
      c.scale(zoom, zoom);
      c.translate(-ox, -oy);
      c.imageSmoothingEnabled = false;
      if (CACHE) c.drawImage(CACHE, 0, 0, MAPA_W, MAPA_H);
      desenhaAgua(c);
      const tr = trilhasProntas();
      if (tr) c.drawImage(tr, 0, 0, MAPA_W, MAPA_H);
      for (const r of revelando) {
        const g = GEO[r.i], lim = Math.min(g.total, r.prog);
        if (lim <= 0) continue;
        desenhaTrilha(c, g, lim);
        const [x, y] = pontoEm(g, lim);
        brilho(c, x, y, 14, '255,220,90', 0.8, true);
        const s = Math.floor(t * 12) % 2 ? '#ffffff' : '#fff2a0';
        R(c, Math.round(x), Math.round(y) - 3, 1, 7, s); R(c, Math.round(x) - 3, Math.round(y), 7, 1, s);
      }
      desenhaAnimados(c);
      desenhaNos(c);

      // Caramelo (o cão escolhido), com sombra; em cima do bloco quando parado numa fase
      const elev = elevacao();
      const pulo = entrando > 0 ? Math.abs(Math.sin(entrando * 10)) * 6 : 0;
      const tremor = bloqueio > 0 ? Math.round(Math.sin(t * 60)) : 0;
      const chaoY = Math.round(cy + 3), pes = Math.round(chaoY - elev - pulo);
      const somY = elev > ELEV * 0.6 && !(andando && elev < ELEV) ? Math.round(cy + 3 - ELEV) : chaoY;
      const sw = Math.max(4, 7 - Math.round((somY - pes) / 4));
      R(c, Math.round(cx) - sw, somY - 1, sw * 2, 2, 'rgba(10,20,10,.32)');
      const est = entrando > 0 || (andando && elev > 1 && elev < ELEV - 0.5) ? 'pular' : andando ? 'correr' : 'parado';
      S.desenhaCaramelo(c, Math.round(cx) - (MODO_CAM === 'arte' ? 0 : 2 * dirX) + tremor, pes, {
        estado: est, t, dir: dirX, forma: estado.forma, cao: caoAtual(), piscando: !andando && (t % 3.2) < 0.12,
      });

      desenhaGaivotas(c);
      desenhaNuvens(c);
      desenhaSinal(c);
      c.restore();

      const vin = vinheta(); if (vin) { c.save(); c.imageSmoothingEnabled = true; c.drawImage(vin, 0, 0, W, H); c.restore(); }

      if (entrando > 0) {
        const r = Math.max(0, 260 * (1 - entrando / 0.6));
        c.save();
        c.fillStyle = '#000';
        c.beginPath();
        c.rect(0, 0, W, H);
        c.arc((cx - ox) * zoom, (pes - 8 - oy) * zoom, r, 0, Math.PI * 2, true);
        c.fill('evenodd');
        c.restore();
      }

      desenhaPainel(c);
      if (revelando.length) { if (Math.floor(t * 3) % 2) rodape(c, 'NOVO CAMINHO!', '#ffd23a'); }
      else if (!andando && entrando <= 0) rodape(c, livre || zoom !== 1 ? 'RODA: ZOOM  ·  ARRASTAR: MOVER  ·  0 / DUPLO CLIQUE: VOLTAR' : (Math.floor(t / 5) % 2 ? 'RODA: ZOOM  ·  ARRASTAR: MOVER  ·  CLIQUE: IR À FASE' : '← → ↑ ↓ ANDAR  ·  ESPAÇO ENTRAR  ·  AÇÃO TROCAR CÃO'), '#f4f0ff');
    },

    sai() { andando = null; entrando = 0; rota = []; desligaMouse(); },
  };
}
