// mapa.js — cena do mapa-múndi (Caramelo anda entre as fases).
import { W, H, Input, texto, caixa } from './motor.js';
import { MUNDOS, FASES } from './fases.js';
import { SFX, tocaMusica } from './audio.js';
import { estado, salva, faseLiberada, NOS, CAMINHOS, MAPA_W, MAPA_H,
  caminhoAberto, totalDourados } from './estado.js';

const CEL = 4;                       // célula do terreno (pixel art "gordo")
const CW = MAPA_W / CEL, CH = MAPA_H / CEL;
const VEL = 80;                      // px/s andando no mapa
const TOPO = 26;                     // altura do painel

// Regiões (elipses) — índice = mundo-1
const REGIOES = [
  { tema: 'quintal', cx: 140, cy: 272, rx: 140, ry: 92,  cor: '#5cb848', cor2: '#3f9a36', borda: '#e8d9a0' },
  { tema: 'praia',   cx: 392, cy: 270, rx: 132, ry: 92,  cor: '#f2d58a', cor2: '#e2bd6a', borda: '#fff1c4' },
  { tema: 'caverna', cx: 556, cy: 128, rx: 160, ry: 92,  cor: '#6b4a8a', cor2: '#553872', borda: '#9a86b0' },
  { tema: 'cidade',  cx: 792, cy: 226, rx: 136, ry: 86,  cor: '#3c4258', cor2: '#2e3346', borda: '#8a90a8' },
  { tema: 'fabrica', cx: 996, cy: 124, rx: 156, ry: 94,  cor: '#77706a', cor2: '#5f5954', borda: '#b0a89e' },
];

// ---------- utilidades ----------
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const lerp = (a, b, t) => a + (b - a) * t;
const nomeMundo = n => (MUNDOS?.find?.(m => m.n === n)?.nome) || `Mundo ${n}`;
const faseInfo = id => FASES?.find?.(f => f.id === id);

// máscara de terreno: 0 = água, 1..5 = região, +10 = borda (praia/espuma)
let MASCARA = null;
function geraMascara() {
  const m = new Uint8Array(CW * CH);
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
    const x = cx * CEL + 2, y = cy * CEL + 2;
    let melhor = 9, qual = -1;
    for (let i = 0; i < REGIOES.length; i++) {
      const r = REGIOES[i];
      const dx = (x - r.cx) / r.rx, dy = (y - r.cy) / r.ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < melhor) { melhor = d; qual = i; }
    }
    const ondula = Math.sin(x * 0.09) * 0.04 + Math.cos(y * 0.11 + x * 0.03) * 0.04;
    const lim = 1 + ondula;
    if (melhor < lim - 0.06) m[cx + cy * CW] = qual + 1;
    else if (melhor < lim) m[cx + cy * CW] = qual + 11;
  }
  // garante terra sob os caminhos (pontes de areia)
  for (const c of CAMINHOS) {
    const pts = polilinha(c);
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
      for (let k = 0; k <= n; k++) {
        const x = lerp(ax, bx, k / n), y = lerp(ay, by, k / n);
        const cx = Math.floor(x / CEL), cy = Math.floor(y / CEL);
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const j = (cx + ox) + (cy + oy) * CW;
          if (j >= 0 && j < m.length && m[j] === 0) m[j] = 99; // ponte
        }
      }
    }
  }
  return m;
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

// ---------- fundo estático (cache em canvas) ----------
function px(ctx, cor, x, y, w = 1, h = 1) { ctx.fillStyle = cor; ctx.fillRect(x | 0, y | 0, w, h); }

function desenhaCasinha(g, x, y) { // casinha do Caramelo (base em y)
  px(g, '#7a2e1e', x - 2, y - 18, 20, 3); px(g, '#a33a22', x, y - 21, 16, 3); px(g, '#c44a2a', x + 3, y - 24, 10, 3);
  px(g, '#d98a3a', x, y - 15, 16, 15); px(g, '#b06a22', x, y - 15, 16, 2);
  px(g, '#2a1a10', x + 5, y - 10, 6, 10); px(g, '#f3e3b0', x + 4, y - 14, 8, 2);
}
function desenhaArvore(g, x, y) {
  px(g, '#6b4423', x - 1, y - 6, 3, 6);
  px(g, '#2f7d2a', x - 6, y - 16, 13, 10); px(g, '#3f9a36', x - 4, y - 18, 9, 4); px(g, '#6ccf55', x - 3, y - 15, 3, 2);
}
function desenhaCerca(g, x, y, n) {
  for (let i = 0; i < n; i++) { px(g, '#f4efe2', x + i * 5, y - 7, 2, 7); px(g, '#cfc6b0', x + i * 5, y - 1, 2, 1); }
  px(g, '#e8e0cc', x - 1, y - 5, n * 5, 1); px(g, '#e8e0cc', x - 1, y - 2, n * 5, 1);
}
function desenhaCoqueiro(g, x, y) {
  for (let i = 0; i < 14; i++) px(g, i % 3 ? '#9a6a3a' : '#7a5028', x + Math.round(Math.sin(i * 0.25) * 2), y - i, 2, 1);
  const tx = x + 2, ty = y - 14;
  px(g, '#2f8a3a', tx - 8, ty - 1, 7, 2); px(g, '#2f8a3a', tx + 1, ty - 1, 7, 2);
  px(g, '#3fa84a', tx - 6, ty - 3, 5, 2); px(g, '#3fa84a', tx + 1, ty - 3, 5, 2);
  px(g, '#2f8a3a', tx - 10, ty + 1, 3, 2); px(g, '#2f8a3a', tx + 7, ty + 1, 3, 2);
  px(g, '#6b4423', tx - 2, ty + 1, 2, 2); px(g, '#6b4423', tx + 1, ty + 1, 2, 2);
}
function desenhaGuardaSol(g, x, y) {
  px(g, '#ddd', x, y - 10, 1, 10);
  px(g, '#e23b3b', x - 6, y - 12, 13, 2); px(g, '#fff', x - 2, y - 12, 4, 2); px(g, '#e23b3b', x - 4, y - 14, 9, 2);
}
function desenhaMontanha(g, x, y, l, h, cor, cor2) {
  for (let i = 0; i < h; i++) {
    const w = Math.round(l * (i / h));
    px(g, cor, x - (w >> 1), y - h + i, w, 1);
    px(g, cor2, x, y - h + i, w >> 1, 1);
  }
  px(g, '#e8e0f4', x - 2, y - h, 4, 2);
}
function desenhaPredio(g, x, y, w, h, cor) {
  px(g, cor, x, y - h, w, h); px(g, '#1a1d2a', x + w - 2, y - h, 2, h); px(g, '#555c78', x, y - h, w, 1);
}
function desenhaChamine(g, x, y, h) {
  px(g, '#8a3a2a', x, y - h, 6, h); px(g, '#6a2a1e', x + 4, y - h, 2, h);
  for (let i = 4; i < h; i += 6) px(g, '#a24a36', x, y - h + i, 6, 1);
  px(g, '#3a3a3a', x - 1, y - h - 1, 8, 2);
}
function desenhaGalpao(g, x, y, w) {
  px(g, '#8c8479', x, y - 14, w, 14);
  for (let i = 0; i < w; i += 8) { px(g, '#a89f92', x + i, y - 18, 8, 4); px(g, '#6d6760', x + i + 6, y - 18, 2, 4); }
  px(g, '#3e3a36', x + (w >> 1) - 4, y - 9, 8, 9);
}

// decoração animada (posições fixas)
const DECOR = {
  cristais: [[470, 84], [508, 150], [570, 80], [620, 124], [520, 186], [652, 160], [430, 104], [590, 196]],
  janelas: [],
  fumaca: [[944, 72], [1012, 66], [1100, 92], [960, 180]],
  engrenagens: [[1040, 170, 9], [1064, 186, 6], [928, 104, 7], [1116, 150, 8]],
};
const PREDIOS = [
  [690, 268, 18, 44], [716, 250, 14, 30], [742, 300, 20, 56], [800, 210, 16, 40], [822, 196, 22, 60],
  [848, 290, 16, 36], [880, 262, 18, 48], [760, 190, 14, 34], [900, 230, 12, 28],
];
for (const [x, y, w, h] of PREDIOS) {
  for (let jy = y - h + 4; jy < y - 4; jy += 6) for (let jx = x + 3; jx < x + w - 4; jx += 5)
    DECOR.janelas.push([jx, jy, hash(jx, jy)]);
}

function geraFundo() {
  const cv = document.createElement('canvas');
  cv.width = MAPA_W; cv.height = MAPA_H;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1f5fa8'; g.fillRect(0, 0, MAPA_W, MAPA_H);
  // água mais clara perto da terra
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
    const v = MASCARA[cx + cy * CW];
    const x = cx * CEL, y = cy * CEL;
    if (v === 0) {
      let perto = false;
      for (let o = 1; o <= 3 && !perto; o++)
        for (const [dx, dy] of [[o, 0], [-o, 0], [0, o], [0, -o]]) {
          const j = (cx + dx) + (cy + dy) * CW;
          if (cx + dx >= 0 && cx + dx < CW && cy + dy >= 0 && cy + dy < CH && MASCARA[j] !== 0) { perto = true; break; }
        }
      if (perto) px(g, '#2f7cc4', x, y, CEL, CEL);
      continue;
    }
    if (v === 99) { px(g, '#c9a66b', x, y, CEL, CEL); if (hash(cx, cy) < 0.3) px(g, '#b08a52', x + 1, y + 1, 2, 1); continue; }
    const borda = v > 10;
    const r = REGIOES[(borda ? v - 11 : v - 1)];
    if (borda) { px(g, r.borda, x, y, CEL, CEL); continue; }
    const h = hash(cx, cy);
    px(g, h < 0.5 ? r.cor : r.cor2, x, y, CEL, CEL);
    if (h > 0.93) px(g, r.borda, x + 1, y + 1, 1, 1);
  }
  // sombra da costa (relevo)
  for (let cy = 1; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
    if (MASCARA[cx + cy * CW] === 0 && MASCARA[cx + (cy - 1) * CW] !== 0)
      px(g, '#163f74', cx * CEL, cy * CEL, CEL, 2);
  }
  // ---- Quintal da Vó ----
  desenhaCasinha(g, 30, 248);
  desenhaCerca(g, 20, 330, 12); desenhaCerca(g, 150, 214, 8);
  for (const [x, y] of [[100, 214], [180, 336], [240, 240], [30, 300], [200, 210]]) desenhaArvore(g, x, y);
  for (let i = 0; i < 26; i++) {
    const x = 20 + hash(i, 1) * 230, y = 200 + hash(i, 2) * 140;
    if (MASCARA[Math.floor(x / CEL) + Math.floor(y / CEL) * CW] === 1)
      px(g, ['#ffd84a', '#ff7aa8', '#fff'][i % 3], x, y, 2, 2);
  }
  // varal
  px(g, '#ddd', 60, 222, 1, 12); px(g, '#ddd', 92, 222, 1, 12); px(g, '#bbb', 60, 223, 33, 1);
  px(g, '#e85a5a', 66, 224, 5, 6); px(g, '#4a8ae8', 76, 224, 6, 5); px(g, '#f0d040', 86, 224, 4, 6);
  // ---- Praia ----
  for (const [x, y] of [[290, 220], [330, 352], [420, 336], [508, 270], [262, 316]]) desenhaCoqueiro(g, x, y);
  desenhaGuardaSol(g, 336, 284); desenhaGuardaSol(g, 470, 316);
  px(g, '#e85a5a', 400, 236, 3, 2); px(g, '#ff9a3a', 452, 236, 3, 2); // conchinhas
  px(g, '#c0703a', 380, 340, 8, 4); px(g, '#a05a2a', 382, 338, 4, 2); // castelinho de areia
  // ---- Mina ----
  for (const [x, y, l, h] of [[456, 70, 44, 30], [520, 60, 56, 40], [600, 74, 50, 34], [680, 140, 40, 28], [400, 140, 34, 24], [560, 200, 46, 26]])
    desenhaMontanha(g, x, y, l, h, '#7d5aa0', '#5b3d7a');
  // entrada da caverna
  px(g, '#3a2650', 536, 124, 18, 14); px(g, '#120a1c', 539, 127, 12, 11); px(g, '#120a1c', 541, 125, 8, 2);
  px(g, '#8a6a3a', 536, 138, 18, 2); // trilhos
  for (let i = 0; i < 5; i++) px(g, '#5a4020', 536 + i * 4, 139, 1, 3);
  // ---- Cidade ----
  for (const [x, y, w, h] of PREDIOS) desenhaPredio(g, x, y, w, h, hash(x, y) < 0.5 ? '#2a2f44' : '#343a52');
  px(g, '#55556a', 700, 286, 200, 3); // avenida
  for (let i = 0; i < 20; i++) px(g, '#e8d24a', 704 + i * 10, 287, 5, 1);
  // ---- Fábrica ----
  desenhaGalpao(g, 930, 194, 40); desenhaGalpao(g, 1000, 160, 48); desenhaGalpao(g, 1070, 200, 32);
  for (const [x, y] of DECOR.fumaca) desenhaChamine(g, x - 3, y + 28, 28);
  // canos
  px(g, '#9a9288', 970, 182, 30, 3); px(g, '#9a9288', 1048, 150, 3, 30);
  return cv;
}

// ---------- sprites animados ----------
function desenhaCaramelo(ctx, x, y, dir, passo, rabo) {
  // (x,y) = centro dos pés. 16x16, virado para a direita (dir=1) ou esquerda (dir=-1)
  const C = '#d9902f', E = '#a8621c', L = '#f6d29a', P = '#1a1008';
  const r = (cor, rx, ry, w, h) => {
    const xx = dir > 0 ? x - 8 + rx : x + 8 - rx - w;
    px(ctx, cor, xx, y - 16 + ry, w, h);
  };
  // sombra
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect((x - 6) | 0, (y - 1) | 0, 12, 2);
  // rabo (abana)
  if (rabo) { r(C, 0, 5, 2, 2); r(C, 1, 4, 2, 2); r(L, 0, 4, 1, 1); }
  else { r(C, 0, 8, 2, 2); r(C, 1, 7, 2, 2); r(L, 0, 9, 1, 1); }
  // corpo
  r(C, 2, 8, 9, 5); r(L, 4, 11, 6, 2); r(E, 2, 8, 2, 1);
  // pernas
  const a = passo ? 1 : 0;
  r(E, 3, 13, 2, 3 - a); r(C, 6, 13, 2, 2 + a); r(E, 8, 13, 2, 3 - a); r(C, 10, 13, 1, 2 + a);
  // cabeça
  r(C, 9, 3, 6, 6); r(L, 12, 6, 4, 3); r(P, 15, 6, 1, 1);
  r(P, 12, 4, 1, 2); r('#fff', 12, 4, 1, 1);
  // orelha
  r(E, 9, 1, 3, 3); r(E, 10, 0, 2, 1);
  // coleira
  r('#d0302a', 9, 8, 4, 1); r('#ffd84a', 11, 9, 1, 1);
}

function desenhaOssinho(ctx, x, y, cheio) {
  const c = cheio ? '#ffd84a' : '#4a4a5a', b = cheio ? '#b8901a' : '#2a2a36';
  px(ctx, c, x + 2, y + 2, 6, 2);
  px(ctx, c, x, y + 1, 3, 2); px(ctx, c, x, y + 3, 3, 2);
  px(ctx, c, x + 7, y + 1, 3, 2); px(ctx, c, x + 7, y + 3, 3, 2);
  px(ctx, b, x + 2, y + 4, 6, 1);
}
function desenhaCoracao(ctx, x, y) {
  px(ctx, '#e8344a', x, y + 1, 3, 3); px(ctx, '#e8344a', x + 4, y + 1, 3, 3);
  px(ctx, '#e8344a', x + 1, y + 3, 5, 2); px(ctx, '#e8344a', x + 2, y + 5, 3, 1); px(ctx, '#e8344a', x + 3, y + 6, 1, 1);
  px(ctx, '#ffb0b8', x + 1, y + 1, 1, 1);
}

// ---------- cena ----------
let revelados = null;              // Set de índices de caminhos já mostrados (sobrevive entre cenas)

export function criaCenaMapa({ aoEntrarFase } = {}) {
  let fundo = null;
  let t = 0;
  let atual = estado.posMapa in NOS ? estado.posMapa : '1-1';
  let cx = 0, cy = 0;              // posição do Caramelo
  let dirX = 1;
  let andando = null;              // { g, dist, sentido(+1/-1), destino }
  let cam = { x: 0, y: 0 };
  let revelando = [];              // [{ i, prog }]
  let entrando = 0;                // animação de entrar na fase
  let bloqueio = 0;                // tremidinha quando não dá para andar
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

  return {
    entra(dados) {
      if (!MASCARA) MASCARA = geraMascara();
      if (!fundo && typeof document !== 'undefined') fundo = geraFundo();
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
      if (!nuvens.length) for (let i = 0; i < 9; i++)
        nuvens.push({ x: hash(i, 7) * MAPA_W, y: 20 + hash(i, 8) * (MAPA_H - 60), v: 4 + hash(i, 9) * 6, w: 18 + (hash(i, 3) * 20 | 0) });
      tocaMusica?.('mapa');
    },

    atualiza(dt) {
      t += dt;
      if (bloqueio > 0) bloqueio -= dt;
      for (const nv of nuvens) { nv.x += nv.v * dt; if (nv.x > MAPA_W + 40) nv.x = -nv.w - 20; }

      // revelação de caminhos novos (pontinhos aparecendo)
      if (revelando.length) {
        if (Input.puloP || Input.startP || Input.voltarP) {   // pular a animação
          revelando = []; return;
        }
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

      if (entrando < 0) return;           // já pediu para entrar na fase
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
        if ((Input.puloP || Input.startP) && faseLiberada(atual)) {
          entrando = 0.0001; (SFX?.enter ?? SFX?.clear)?.();
        }
      }
      const a = alvoCamera();
      cam.x = lerp(cam.x, a.x, 0.1); cam.y = lerp(cam.y, a.y, 0.1);
    },

    desenha(ctx) {
      ctx.imageSmoothingEnabled = false;
      const ox = Math.round(cam.x), oy = Math.round(cam.y);
      ctx.fillStyle = '#1f5fa8'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(-ox, -oy);
      if (fundo) ctx.drawImage(fundo, 0, 0);

      // ondas no mar (só células visíveis de água)
      const c0 = Math.max(0, Math.floor(ox / 8)), c1 = Math.min(MAPA_W / 8, Math.ceil((ox + W) / 8));
      const r0 = Math.max(0, Math.floor(oy / 8)), r1 = Math.min(MAPA_H / 8, Math.ceil((oy + H) / 8));
      if (MASCARA) for (let ry = r0; ry < r1; ry++) for (let rx = c0; rx < c1; rx++) {
        const h = hash(rx, ry + 100);
        if (h > 0.18) continue;
        const m = MASCARA[(rx * 2) + (ry * 2) * CW];
        if (m !== 0) continue;
        const f = Math.sin(t * 2 + h * 40);
        if (f < -0.2) continue;
        px(ctx, f > 0.7 ? '#cfe8ff' : '#7fb8ef', rx * 8 + Math.round(Math.sin(t + h * 9) * 2), ry * 8 + 3, 4, 1);
        if (f > 0.5) px(ctx, '#cfe8ff', rx * 8 + 1 + Math.round(Math.sin(t + h * 9) * 2), ry * 8 + 2, 2, 1);
      }
      // espuma batendo na praia (mundo 2)
      for (let i = 0; i < 14; i++) {
        const x = 290 + i * 16, yb = 352 + Math.sin(t * 2.4 + i * 0.7) * 3;
        px(ctx, 'rgba(255,255,255,0.8)', x, yb, 10, 1);
      }

      // cristais brilhando (mina)
      for (const [x, y] of DECOR.cristais) {
        const b = (Math.sin(t * 3 + x * 0.1) + 1) / 2;
        px(ctx, '#3fd0e8', x, y - 6, 3, 6); px(ctx, '#ff5ad8', x + 3, y - 4, 3, 4); px(ctx, '#8ef0ff', x, y - 6, 1, 2);
        if (b > 0.8) { px(ctx, '#fff', x + 1, y - 9, 1, 3); px(ctx, '#fff', x, y - 8, 3, 1); }
      }
      // janelas piscando (cidade)
      for (const [x, y, h] of DECOR.janelas) {
        const on = Math.sin(t * (0.3 + h * 0.8) + h * 50) > -0.3;
        px(ctx, on ? (h < 0.3 ? '#ffe9a0' : '#ffd84a') : '#20243a', x, y, 2, 3);
      }
      // lua
      px(ctx, '#f4f0c8', 860, 150, 8, 8); px(ctx, '#3c4258', 864, 150, 4, 4);
      // fumaça (fábrica)
      for (const [x, y] of DECOR.fumaca) for (let k = 0; k < 4; k++) {
        const ph = (t * 0.5 + k / 4 + x * 0.01) % 1;
        const s = 3 + ph * 6;
        ctx.fillStyle = `rgba(210,210,210,${0.8 - ph * 0.8})`;
        ctx.fillRect(Math.round(x + Math.sin(ph * 6 + k) * 3 + ph * 6 - s / 2), Math.round(y - ph * 26), s | 0, s | 0);
      }
      // engrenagens
      for (const [x, y, r] of DECOR.engrenagens) {
        const ang = t * (r % 2 ? 1.5 : -1.5);
        ctx.fillStyle = '#b8b0a4';
        for (let d = 0; d < 8; d++) {
          const a = ang + d * Math.PI / 4;
          ctx.fillRect(Math.round(x + Math.cos(a) * r - 1.5), Math.round(y + Math.sin(a) * r - 1.5), 3, 3);
        }
        ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5f5954'; ctx.fillRect(x - 2, y - 2, 4, 4);
      }

      // caminhos (pontilhado)
      GEO.forEach((g, i) => {
        let lim;
        const rv = revelando.find(r => r.i === i);
        if (rv) lim = rv.prog;
        else if (caminhoAberto(g.c) && revelados?.has(i)) lim = g.total;
        else return;
        for (let d = 6; d < g.total - 5 && d <= lim; d += 6) {
          const [x, y] = pontoEm(g, d);
          const novo = rv && d > lim - 12;
          px(ctx, '#5a3a1a', x - 1, y, 3, 2);
          px(ctx, novo ? '#fff' : (g.c.secreto ? '#ff9ad8' : '#fff4d0'), x - 1, y - 1, 3, 2);
        }
      });

      // nós
      for (const id in NOS) {
        const n = NOS[id];
        const lib = faseLiberada(id), ok = !!estado.concluidas[id];
        if (!lib) { px(ctx, 'rgba(0,0,0,0.35)', n.x - 4, n.y - 2, 8, 5); continue; }
        if (n.chefe) {
          // castelinho com caveira
          const cor = ok ? '#7ac850' : '#8a8a9a';
          px(ctx, '#2a2a36', n.x - 9, n.y - 15, 18, 17);
          px(ctx, cor, n.x - 8, n.y - 14, 16, 15);
          for (let k = 0; k < 4; k++) px(ctx, cor, n.x - 8 + k * 5, n.y - 18, 3, 4);
          px(ctx, '#2a2a36', n.x - 3, n.y - 6, 6, 7);
          px(ctx, '#f4f0e0', n.x - 3, n.y - 13, 6, 5); px(ctx, '#2a2a36', n.x - 2, n.y - 11, 1, 1); px(ctx, '#2a2a36', n.x + 1, n.y - 11, 1, 1);
          px(ctx, ok ? '#ffd84a' : '#e8344a', n.x + 6, n.y - 24, 6, 4); px(ctx, '#ddd', n.x + 5, n.y - 24, 1, 8);
        } else {
          const pulso = !ok && id === atual ? Math.round(Math.sin(t * 6)) : 0;
          const r = 7 + pulso;
          ctx.fillStyle = '#3a2a10';
          ctx.beginPath(); ctx.arc(n.x, n.y + 1, r + 1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = ok ? '#4cc850' : '#ffd23a';
          ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill();
          px(ctx, ok ? '#a8f0a0' : '#fff6b0', n.x - 4, n.y - 4, 3, 2);
          texto(ctx, id.split('-')[1], n.x, n.y - 3, { cor: '#2a1a08', alinha: 'centro', escala: 1 });
        }
        // estrelinhas dos dourados
        const dd = estado.dourados[id];
        if (ok && dd && dd.every(Boolean)) {
          const b = (Math.sin(t * 4 + n.x) + 1) / 2;
          px(ctx, b > 0.5 ? '#fff' : '#ffd84a', n.x + 7, n.y - 10, 2, 2);
        }
      }

      // nuvens (por cima do mapa, com sombra)
      for (const nv of nuvens) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(nv.x | 0, (nv.y + 18) | 0, nv.w, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(nv.x | 0, nv.y | 0, nv.w, 5);
        ctx.fillRect((nv.x + 4) | 0, (nv.y - 3) | 0, nv.w - 10, 3);
        ctx.fillRect((nv.x + 8) | 0, (nv.y - 5) | 0, (nv.w / 3) | 0, 2);
      }

      // Caramelo
      const pulo = entrando > 0 ? -Math.abs(Math.sin(entrando * 10)) * 6 : 0;
      const tremor = bloqueio > 0 ? Math.round(Math.sin(t * 60) * 1) : 0;
      const parado = !andando;
      const rabo = Math.floor(t * (parado ? 6 : 12)) % 2 === 0;
      const passo = andando ? Math.floor(t * 10) % 2 === 0 : false;
      const quique = andando ? -Math.abs(Math.sin(t * 12)) * 1.5 : 0;
      desenhaCaramelo(ctx, cx + tremor, cy + 3 + pulo + quique, dirX, passo, rabo);
      ctx.restore();

      // vinheta de entrada
      if (entrando > 0) {
        const r = Math.max(0, 260 * (1 - entrando / 0.6));
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(cx - ox, cy - oy - 6, r, 0, Math.PI * 2, true);
        ctx.fill('evenodd');
        ctx.restore();
      }

      // ---------- painel ----------
      caixa(ctx, 2, 2, W - 4, TOPO - 2);
      const no = NOS[atual];
      const f = faseInfo(atual);
      texto(ctx, `MUNDO ${no.mundo} - ${nomeMundo(no.mundo).toUpperCase()}`, 8, 6, { cor: '#ffd84a', sombra: true });
      texto(ctx, `${atual}  ${(f?.nome || (no.chefe ? 'Chefao' : 'Fase')).toUpperCase()}${estado.concluidas[atual] ? '  OK' : ''}`, 8, 15, { cor: '#fff', sombra: true });
      const dd = estado.dourados[atual] || [false, false, false];
      for (let i = 0; i < 3; i++) desenhaOssinho(ctx, W - 136 + i * 12, 8, !!dd[i]);
      desenhaCoracao(ctx, W - 94, 7);
      texto(ctx, `x${estado.vidas}`, W - 85, 8, { cor: '#fff', sombra: true });
      desenhaOssinho(ctx, W - 60, 8, true);
      texto(ctx, `${totalDourados()}/${Object.keys(NOS).length * 3}`, W - 48, 8, { cor: '#ffd84a', sombra: true });

      // dica no rodapé
      if (!andando && !revelando.length && entrando <= 0 && Math.floor(t * 2) % 2 === 0) {
        texto(ctx, 'SETAS: ANDAR   PULO/START: JOGAR', W / 2, H - 10, { cor: '#fff', alinha: 'centro', sombra: true });
      }
      if (revelando.length) texto(ctx, 'NOVO CAMINHO!', W / 2, H - 12, { cor: '#ffd84a', alinha: 'centro', sombra: true });
    },

    sai() { andando = null; entrando = 0; },
  };
}
