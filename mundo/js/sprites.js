// sprites.js — tudo desenhado com fillRect. Paletas fortes por tema.
import { W, H, TILE } from './motor.js';
import * as CEN from './cenario.js';
import { IMG, artePronta, recolorida, tingida, solida, quadro, PALETA_CAO, caoSprite, caoSolida, caoMeta } from './arte.js';

const R = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export { hash };

// ---------------- paletas por tema ----------------
export const PAL = {
  quintal: { ceuA: '#5fb8ff', ceuB: '#bfe8ff', terra: '#8b5a2b', terraE: '#6b3f1d', terraC: '#a86f3a', topo: '#4fc23a', topoC: '#8ee25a', topoE: '#2f8a26', bloco: '#9aa0ad', blocoE: '#5d6270', blocoC: '#c9ced8', tij: '#c4583a', tijE: '#7e2f1e', tijC: '#e9825d' },
  praia: { ceuA: '#ff9e6b', ceuB: '#ffe2a8', terra: '#e8c27a', terraE: '#c9a15a', terraC: '#f6dca0', topo: '#fbe7b0', topoC: '#fff6d8', topoE: '#d8b46a', bloco: '#c98f5a', blocoE: '#8a5a32', blocoC: '#e8b886', tij: '#e07a5a', tijE: '#9a4630', tijC: '#ffa684' },
  caverna: { ceuA: '#140b26', ceuB: '#2b1650', terra: '#4a2e6e', terraE: '#2c1a45', terraC: '#6a45a0', topo: '#7b56b8', topoC: '#a98ae0', topoE: '#3c2560', bloco: '#5d4a7a', blocoE: '#33264a', blocoC: '#8a74ad', tij: '#7a3a6a', tijE: '#45203c', tijC: '#a85a92' },
  cidade: { ceuA: '#0b1030', ceuB: '#2a2460', terra: '#3b3b52', terraE: '#24243a', terraC: '#55556e', topo: '#b0434a', topoC: '#e0646a', topoE: '#6e252b', bloco: '#5a6178', blocoE: '#343a4e', blocoC: '#8088a3', tij: '#a0483a', tijE: '#5e2820', tijC: '#cc6a58' },
  fabrica: { ceuA: '#2a1a14', ceuB: '#6a3820', terra: '#4c5560', terraE: '#2c323a', terraC: '#6c7884', topo: '#e0b020', topoC: '#ffd84a', topoE: '#202020', bloco: '#707a86', blocoE: '#3a4048', blocoC: '#a4aeba', tij: '#8a6a4a', tijE: '#4e3a26', tijC: '#b08c66' },
  ceu: { ceuA: '#7ec8ff', ceuB: '#f0fbff', terra: '#f4f4ff', terraE: '#c8cce8', terraC: '#ffffff', topo: '#ffffff', topoC: '#ffffff', topoE: '#b8c0e0', bloco: '#ffd86a', blocoE: '#c09030', blocoC: '#fff0b0', tij: '#e8a0c0', tijE: '#a0607e', tijC: '#ffd0e4' },
};
export const pal = tema => PAL[tema] || PAL.quintal;

// ---------------- CARAMELO ----------------
const CA0 = '#d98a3a', CAE0 = '#a65a1e', CAC0 = '#f6c787', NAR0 = '#2a1610', OLH0 = '#140c08', LIN0 = '#ec5470';


// ---------------- CÃES com o pacote Sunny Land (foxy.png 33×32, 6×12) ----------------
// linhas: 0 parado(4) · 1 correr(6) · 2 escalar(4) · 3 agachar(3) · 4 machucado(2) · 5 pular/cair(2) · 7 sentado · 8 bola(6) · 9 cavar(4) · 10 latir(1) · 11 planar
const FX_W = 33, FX_H = 32;
const COLEIRA = ['#3a7ae0', '#e03a3a', '#2fa84a'];
function quadroCao(e, t, rapido) {
  switch (e) {
    case 'correr': return [Math.floor(t * (rapido ? 16 : 12)) % 6, 1];
    case 'pular': return [0, 5];
    case 'cair': return [1, 5];
    case 'parede': return [Math.floor(t * 8) % 4, 2];
    case 'latir': return [0, 10];
    case 'bola': return [Math.floor(t * 18) % 6, 8];   // Pipoca rolando
    case 'cavar': return [Math.floor(t * 14) % 4, 9];  // Paçoca cavando
    case 'planar': return [0, 11];                     // orelhas abertas
    case 'sentado': return [0, 7];
    case 'nadar': return [Math.floor(t * 6) % 6, 1];
    case 'morto': return [Math.floor(t * 6) % 2, 4];
    default: return [Math.floor(t * 7) % 4, 0];
  }
}
function desenhaCaoArte(c, x, y, st) {
  const cao = st.cao || {}, id = cao.id || 'caramelo';
  const img = st.silhueta ? caoSolida(id, '#000000') : caoSprite(id);
  const meta = caoMeta(id);
  if (!img) return false;
  const dir = (st.dir || 1) < 0 ? -1 : 1;
  c.save(); c.imageSmoothingEnabled = false;
  // ícone (HUD/mapa: t=0 parado): só a cabeça, 14 px de altura
  if (st.icone || (st.t === 0 && st.estado === 'parado' && !st.sx && !st.sy)) {
    const [cx, cy] = meta ? meta.cabeca : [15, 16];
    c.drawImage(img, cx - 10, cy - 7, 20, 14, Math.round(x) - 10, Math.round(y) - 14, 20, 14);
    c.restore(); return true;
  }
  const [fx, fy] = quadroCao(st.estado, st.t || 0, st.rapido);
  c.translate(Math.round(x), Math.round(y));
  if (st.sx || st.sy) c.scale(st.sx || 1, st.sy || 1);
  let oy = st.estado === 'nadar' ? 4 + (Math.floor((st.t || 0) * 4) % 2) : 0;
  if (st.estado === 'pular' || st.estado === 'cair') oy += 2;
  quadro(c, img, fx, fy, FX_W, FX_H, dir > 0 ? -15 : -18, -32 + oy, dir);
  if (!st.silhueta) {
    // coleira (1 px) na base do pescoço + plaquinha; forma 2 = bolinha de tênis no peito
    const parado = st.estado === 'parado' || st.estado === 'correr' || st.estado === 'latir' || st.estado === 'nadar';
    if (parado) {
      const [pc, pr] = meta ? meta.pescoco : [16, 23];
      const bob = meta ? ((st.estado === 'correr' || st.estado === 'nadar') ? meta.dyCorrer[fx] : st.estado === 'parado' ? meta.dyParado[fx] : 0) || 0 : 0;
      const nx = dir > 0 ? pc - 15 : 10 - pc, ny = pr - 32 + oy + bob;
      const cor = COLEIRA[st.forma || 0] || COLEIRA[0];
      R(c, nx, ny, 5, 1, cor);
      R(c, nx + (dir > 0 ? 3 : 1), ny + 1, 1, 1, '#ffd23a');
      if (st.forma === 2) { R(c, nx + (dir > 0 ? 5 : -3), ny + 2, 3, 3, '#d8f040'); R(c, nx + (dir > 0 ? 5 : -3), ny + 3, 3, 1, '#fff'); R(c, nx + (dir > 0 ? 5 : -3), ny + 4, 3, 1, '#8aa020'); }
    }
  }
  c.restore();
  return true;
}

// st: {estado:'parado'|'correr'|'pular'|'cair'|'parede'|'latir'|'nadar'|'morto', t, dir, forma, sx, sy, piscando}
export function desenhaCaramelo(c, x, y, st) {
  if (artePronta() && desenhaCaoArte(c, x, y, st)) return;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale((st.dir || 1) * (st.sx || 1), st.sy || 1);
  const t = st.t || 0, e = st.estado;
  // cão escolhido (caes.js): cores e traços; st.silhueta = tudo preto (bloqueado)
  const cao = st.cao || {}, sil = st.silhueta ? '#000' : null;
  const CA = sil || cao.cor || CA0, CAE = sil || cao.cor2 || CAE0, CAC = sil || cao.detalhe || CAC0;
  const NAR = sil || NAR0, OLH = sil || cao.olho || OLH0, LIN = sil || LIN0;
  let bob = 0, pernas = [0, 0, 0, 0], orelha = 0, rabo = Math.sin(t * 22) > 0 ? -1 : 0;
  if (e === 'correr') {
    const f = Math.floor(t * (st.rapido ? 18 : 12)) % 4;
    bob = f % 2 ? -1 : 0;
    pernas = [[-1, 1, 1, -1], [0, 0, 0, 0], [1, -1, -1, 1], [0, 0, 0, 0]][f];
    orelha = f % 2;
    rabo = -1;
  } else if (e === 'pular') { pernas = [-2, -2, 1, 1]; orelha = -2; rabo = -2; }
  else if (e === 'cair') { pernas = [1, 1, -1, -1]; orelha = -3 + (Math.floor(t * 16) % 2); rabo = -2; }
  else if (e === 'nadar') { const f = Math.floor(t * 8) % 2; pernas = f ? [-1, 1, -1, 1] : [1, -1, 1, -1]; orelha = 1; }
  else if (e === 'parado') { bob = Math.floor(t * 2) % 2 ? 0 : 0; }
  const dy = bob;
  // rabo
  R(c, -9, -11 + dy + rabo, 2, 2, CA); R(c, -10, -13 + dy + rabo * 2, 2, 2, CA); R(c, -10, -14 + dy + rabo * 2, 2, 1, CAC);
  // pernas (de trás são mais escuras)
  const pe = (px, off, cor) => { R(c, px, -4 + Math.min(0, off), 2, 4 - Math.abs(Math.min(0, off)) + Math.max(0, off) - Math.max(0, off), cor); R(c, px + (off > 0 ? 1 : 0), -1 + Math.min(0, off), 2, 1, CAC); };
  pe(-6 + pernas[2], pernas[2] ? -1 : 0, CAE); pe(3 + pernas[0], pernas[0] ? -1 : 0, CAE);
  pe(-4 + pernas[3], pernas[3] ? -1 : 0, CA); pe(5 + pernas[1], pernas[1] ? -1 : 0, CA);
  // corpo
  R(c, -7, -10 + dy, 13, 6, CA);
  R(c, -6, -11 + dy, 10, 1, CA);
  R(c, -5, -5 + dy, 9, 1, CAC);
  R(c, -6, -10 + dy, 3, 2, CAE); // mancha
  // coleira / forma
  if (st.forma === 1) { R(c, 2, -10 + dy, 2, 5, '#e03a3a'); R(c, 1, -6 + dy, 3, 2, '#ff6a5a'); }
  else if (st.forma === 2) { R(c, 2, -10 + dy, 2, 5, '#2fa84a'); R(c, 1, -5 + dy, 3, 3, '#d8f040'); R(c, 1, -4 + dy, 3, 1, '#fff'); }
  else { R(c, 2, -10 + dy, 2, 5, '#3a7ae0'); }
  // cabeça
  const hy = -15 + dy;
  R(c, 3, hy, 7, 6, CA);
  R(c, 4, hy - 1, 5, 1, CA);
  if (e === 'latir') {
    R(c, 9, hy + 2, 4, 2, CAC); R(c, 9, hy + 5, 4, 1, CAC); R(c, 9, hy + 4, 3, 1, LIN); R(c, 12, hy + 1, 2, 2, NAR);
  } else {
    R(c, 9, hy + 2, 4, 3, CAC); R(c, 12, hy + 1, 2, 2, NAR);
    if (e === 'correr' && st.rapido) R(c, 10, hy + 5, 2, 2, LIN);
  }
  // olho
  if (e === 'morto') { R(c, 7, hy + 1, 1, 1, OLH); R(c, 8, hy + 2, 1, 1, OLH); R(c, 7, hy + 3, 1, 1, OLH); R(c, 9, hy + 1, 1, 1, OLH); R(c, 9, hy + 3, 1, 1, OLH); }
  else if (!st.piscando) { R(c, 8, hy + 1, 1, 2, OLH); R(c, 8, hy + 1, 1, 1, '#fff'); }
  else R(c, 7, hy + 2, 2, 1, OLH);
  // orelha (caída, em pé, fofa ou antena)
  if (cao.orelha === 'pe') { R(c, 3, hy - 3 + Math.max(-1, orelha), 2, 3, CAE); R(c, 5, hy - 2 + Math.max(-1, orelha), 1, 2, CAE); R(c, 4, hy - 2, 1, 1, CAC); }
  else if (cao.orelha === 'antena') { R(c, 4, hy - 4, 1, 4, CAE); R(c, 3, hy - 6 + (Math.floor(t * 4) % 2), 3, 2, sil || '#ff4040'); R(c, 2, hy + 1, 2, 3, CAE); }
  else if (cao.orelha === 'fofa') { R(c, 1, hy + Math.min(0, orelha), 4, 6 + Math.max(0, orelha), CAE); R(c, 3, hy - 3, 6, 3, CA); R(c, 4, hy - 4, 4, 1, CAC); }
  else {
    R(c, 3, hy - 1 + Math.min(0, orelha), 3, 2, CAE);
    R(c, 2, hy + 1 + Math.min(0, orelha), 2, 4 + Math.max(0, orelha), CAE);
  }
  // rabo especial
  if (cao.rabo === 'enrolado') { R(c, -11, -14 + dy, 3, 3, CA); R(c, -10, -13 + dy, 1, 1, CAE); }
  else if (cao.rabo === 'pompom') R(c, -12, -16 + dy + rabo, 4, 4, CAC);
  if (cao.id === 'parafuso' && !sil) { R(c, -3, -9 + dy, 2, 2, '#40e0ff'); R(c, 0, -8 + dy, 1, 1, '#ffe060'); }
  c.restore();
}

// ---------------- inimigos ----------------
function olhos(c, x, y, cor = '#fff', pup = '#111') { R(c, x, y, 2, 2, cor); R(c, x + 1, y + 1, 1, 1, pup); }


// ---------------- inimigos com o pacote ----------------
const TOM_INI = {
  g: { dh: -195, ds: 0.75, dl: 0.06 },          // gambá pardo (gato valentão)
  r: { dh: 0, ds: 0.12, dl: 0.08 },             // gambá cinza (rato)
  p: { dh: 0, ds: 0.15, dl: 0.18 },             // pombo cinza
  b: { dh: 40, ds: 1.6, dl: -0.06 },            // morcego roxo escuro
};
// desenha um quadro com escala (inteira ou não) ancorado pelo centro-base (0,0 já transladado); vira se olhaEsq
function quadroEsc(c, img, fx, fy, fw, fh, ax, ay, esc = 1) {
  c.drawImage(img, fx * fw, fy * fh, fw, fh, -ax * esc, -ay * esc, fw * esc, fh * esc);
}
function inimigoArte(c, en, t) {
  const tp = en.tipo;
  if (tp !== 's' && tp !== 'g' && tp !== 'r' && tp !== 'p' && tp !== 'b') return false;
  const img = tp === 's' ? IMG.frog : tp === 'g' || tp === 'r' ? tingida('opossum', TOM_INI[tp]) : tingida('eagle', TOM_INI[tp]);
  if (!img) return false;
  const d = en.dir || 1;
  c.save(); c.imageSmoothingEnabled = false;
  c.translate(Math.round(en.x + en.w / 2), Math.round(en.y + en.h));
  c.scale(-d, en.achatado ? 0.4 : 1); // as folhas olham para a esquerda
  if (en.atordoado > 0) c.translate(Math.round(Math.sin(t * 60)), 0);
  const tt = en.t ?? t;
  if (tp === 's') {
    const no = en.noChao !== false && en.vy === 0;
    if (!en.noChao && en.vy < 0) quadroEsc(c, img, 1, 1, 35, 32, 17, 31);
    else if (!en.noChao && en.vy > 0) quadroEsc(c, img, 2, 1, 35, 32, 17, 31);
    else quadroEsc(c, img, Math.floor(tt * 2) % 2 && no ? 0 : 0, Math.floor(tt * 2) % 2, 35, 32, 17, 27);
  } else if (tp === 'g' || tp === 'r') {
    const f = Math.floor(tt * (tp === 'r' ? 12 : 10)) % 6;
    quadroEsc(c, img, f, 0, 36, 28, 17, 28, tp === 'r' ? 0.75 : 1);
  } else {
    if (tp === 'b' && en.estado === 'dorme') { c.scale(1, -1); c.translate(0, en.h); }
    const f = tp === 'b' && en.estado === 'dorme' ? 2 : Math.floor(tt * 10) % 4;
    quadroEsc(c, img, f, 0, 40, 41, 19, 39, tp === 'p' ? 0.55 : 0.5);
  }
  c.restore();
  return true;
}

// Contorno escuro de 1 px (acabamento do pacote) para o que ainda é desenhado em código:
// desenha num buffer 1:1, carimba a silhueta escura deslocada nas 4 direções e põe o desenho por cima.
const _cA = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const _cB = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const CONTORNO = '#21162b';
function comContorno(c, en, fn, t) {
  if (!_cA) return false;
  const m = 20, w = Math.ceil(en.w + m * 2 + 24), h = Math.ceil(en.h + m * 2 + 24);
  if (_cA.width < w || _cA.height < h) { _cA.width = _cB.width = Math.max(_cA.width, w); _cA.height = _cB.height = Math.max(_cA.height, h); }
  const a = _cA.getContext('2d'), b = _cB.getContext('2d');
  a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, _cA.width, _cA.height);
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, _cB.width, _cB.height);
  const ox = Math.round(en.x) - m - 12, oy = Math.round(en.y) - m - 24;
  fn(a, { ...en, x: en.x - ox, y: en.y - oy, _semContorno: true }, t);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.drawImage(_cA, dx, dy);
  b.globalCompositeOperation = 'source-in'; b.fillStyle = CONTORNO; b.fillRect(0, 0, _cB.width, _cB.height);
  b.globalCompositeOperation = 'source-over'; b.drawImage(_cA, 0, 0);
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(_cB, ox, oy); c.restore();
  return true;
}
// explosão do pacote (enemy-deadth 6×40×41) tocando uma vez no lugar onde o inimigo caiu
export function desenhaMorteInimigo(c, en) {
  if (!artePronta() || !IMG.morte) return false;
  if (en._mx === undefined) { en._mx = en.x + en.w / 2; en._my = en.y + en.h / 2; }
  const f = Math.floor((en.morto || 0) * 14);
  if (f < 6) { c.save(); c.imageSmoothingEnabled = false; c.drawImage(IMG.morte, f * 40, 0, 40, 41, Math.round(en._mx) - 20, Math.round(en._my) - 21, 40, 41); c.restore(); }
  return true;
}
// brilho do pacote (item-feedback 5×32) ao pegar o osso dourado; k = 0..1
export function desenhaBrilhoColeta(c, x, y, k) {
  if (!artePronta() || !IMG.brilho) return;
  const f = Math.min(3, Math.floor(k * 4));
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(IMG.brilho, f * 32, 0, 32, 32, Math.round(x) - 16, Math.round(y) - 16, 32, 32); c.restore();
}

export function desenhaInimigo(c, en, t) {
  if (artePronta() && inimigoArte(c, en, t)) return;
  if (!en._semContorno && comContorno(c, en, desenhaInimigo, t)) return;
  const x = Math.round(en.x), y = Math.round(en.y), d = en.dir || 1;
  c.save();
  c.translate(x + en.w / 2, y + en.h);
  c.scale(d, en.achatado ? 0.4 : 1);
  if (en.atordoado > 0) c.translate(Math.sin(t * 60) * 1, 0);
  const f = Math.floor(t * 8) % 2;
  switch (en.tipo) {
    case 'g': { // gato cinza listrado
      R(c, -7, -9, 12, 6, '#7d7f94'); R(c, -4, -9, 2, 6, '#5a5c70'); R(c, 0, -9, 2, 6, '#5a5c70');
      R(c, 3, -14, 7, 6, '#7d7f94'); R(c, 3, -16, 2, 2, '#7d7f94'); R(c, 8, -16, 2, 2, '#7d7f94'); R(c, 4, -15, 1, 1, '#ffb0c0');
      olhos(c, 7, -12, '#f8e040', '#111'); R(c, 9, -10, 1, 1, '#ff8aa0');
      R(c, -9, -13 + f, 2, 5, '#7d7f94'); R(c, -10, -14 + f, 2, 2, '#5a5c70');
      R(c, -6 + f, -3, 2, 3, '#5a5c70'); R(c, 2 - f, -3, 2, 3, '#5a5c70'); break;
    }
    case 'r': { // rato
      R(c, -5, -6, 9, 5, '#9a8a80'); R(c, 3, -7, 4, 4, '#9a8a80'); R(c, 6, -5, 2, 2, '#ffa0b0'); R(c, 2, -9, 3, 3, '#c8b8b0');
      R(c, 4, -6, 1, 1, '#111'); R(c, -9, -4 + f, 4, 1, '#e08a9a'); R(c, -4 + f, -1, 2, 1, '#6a5a50'); R(c, 1 - f, -1, 2, 1, '#6a5a50'); break;
    }
    case 'p': { // pombo
      R(c, -5, -10, 10, 7, '#8a92a8'); R(c, 3, -13, 5, 5, '#6a7290'); R(c, 4, -10, 3, 2, '#4ab08a'); R(c, 8, -11, 2, 1, '#f0a030');
      R(c, 5, -12, 1, 1, '#f04020');
      if (f) { R(c, -3, -15, 6, 5, '#b0b8cc'); } else { R(c, -3, -5, 7, 3, '#b0b8cc'); }
      R(c, -7, -9, 2, 3, '#5a6280'); R(c, -1, -3, 1, 3, '#f0a030'); R(c, 2, -3, 1, 3, '#f0a030'); break;
    }
    case 's': { // sapo
      const pula = en.vy < 0 || !en.noChao;
      R(c, -6, -8, 12, 7, '#3ab84a'); R(c, -5, -3, 10, 2, '#b8f070');
      R(c, -5, -11, 4, 4, '#3ab84a'); R(c, 2, -11, 4, 4, '#3ab84a'); olhos(c, -4, -10); olhos(c, 3, -10);
      R(c, -2, -5, 5, 1, '#1a6a2a');
      if (pula) { R(c, -8, -4, 3, 5, '#2a9a3a'); R(c, 5, -4, 3, 5, '#2a9a3a'); } else { R(c, -8, -2, 4, 2, '#2a9a3a'); R(c, 4, -2, 4, 2, '#2a9a3a'); } break;
    }
    case 'a': { // robô aspirador
      const raiva = en.vida < 2;
      R(c, -8, -7, 16, 6, raiva ? '#d04040' : '#3a3e4a'); R(c, -7, -8, 14, 1, '#5a6070'); R(c, -8, -2, 16, 2, '#1a1c22');
      R(c, -3, -9, 6, 2, '#2a2c34'); R(c, -1, -10, 2, 1, (Math.floor(t * 6) % 2) ? '#40ff80' : '#ff4040');
      R(c, 4, -5, 3, 2, '#90f0ff'); R(c, -7 + f * 2, -1, 3, 1, '#888'); R(c, 4 - f * 2, -1, 3, 1, '#888'); break;
    }
    case 'e': { // ouriço
      R(c, -7, -8, 13, 8, '#7a4a2a');
      for (let i = 0; i < 6; i++) { R(c, -8 + i * 2, -11 + (i % 2), 2, 4, '#3a2412'); R(c, -7 + i * 2, -12 + (i % 2), 1, 1, '#e8e0c0'); }
      R(c, 4, -6, 4, 4, '#e8c8a0'); R(c, 8, -5, 1, 1, '#111'); R(c, 5, -6, 1, 1, '#111');
      R(c, -5 + f, -1, 2, 1, '#3a2412'); R(c, 2 - f, -1, 2, 1, '#3a2412'); break;
    }
    case 'c': { // caranguejo
      R(c, -7, -7, 14, 5, '#e84a3a'); R(c, -6, -8, 12, 1, '#ff7a5a');
      R(c, -3, -11, 1, 3, '#e84a3a'); R(c, 2, -11, 1, 3, '#e84a3a'); olhos(c, -4, -12); olhos(c, 2, -12);
      const p = f ? -1 : 0; R(c, -11, -10 + p, 4, 4, '#ff5a40'); R(c, 7, -10 - p, 4, 4, '#ff5a40'); R(c, -10, -10 + p, 1, 2, '#fff'); R(c, 9, -10 - p, 1, 2, '#fff');
      for (let i = 0; i < 3; i++) { R(c, -7 + i * 2, -2, 1, 2 + (f ^ (i % 2)), '#b02a20'); R(c, 2 + i * 2, -2, 1, 2 + (f ^ (i % 2)), '#b02a20'); } break;
    }
    case 'b': { // morcego
      if (en.estado === 'dorme') { c.scale(1, -1); c.translate(0, en.h); }
      R(c, -3, -9, 6, 6, '#3a2a4a'); R(c, -2, -11, 1, 2, '#3a2a4a'); R(c, 1, -11, 1, 2, '#3a2a4a');
      if (en.estado !== 'dorme') { olhos(c, -2, -8, '#ff4060', '#600'); }
      else R(c, -2, -7, 4, 1, '#120a1a');
      const a = en.estado === 'dorme' ? 0 : f ? -3 : 1;
      R(c, -9, -9 + a, 6, 3, '#5a3a7a'); R(c, 3, -9 + a, 6, 3, '#5a3a7a'); R(c, -9, -7 + a, 2, 2, '#5a3a7a'); R(c, 7, -7 + a, 2, 2, '#5a3a7a'); break;
    }
  }
  c.restore();
}


// chefes com o pacote: Gatão = gambá 2×, Gato Rei da Mina = sapo roxo 2×, Pombo-Rei = águia dourada
function coroa(c, x, y, k = 1) {
  R(c, x - 1, y + 3 * k, 10 * k + 2, 1, CONTORNO);
  R(c, x, y, 10 * k, 3 * k, '#f0c020'); R(c, x, y, 10 * k, 1, '#fff0a0'); R(c, x, y + 2 * k, 10 * k, k, '#b07a10');
  for (const px of [0, 4, 8]) { R(c, x + px * k, y - 2 * k, 2 * k, 2 * k, '#f0c020'); R(c, x + px * k, y - 2 * k, k, k, '#fff0a0'); }
  R(c, x + 4 * k, y + k, 2 * k, k, '#e0304a');
}
function chefeArte(c, en, t) {
  const m = en.modelo;
  if (m !== 'gatao' && m !== 'gato' && m !== 'pombo') return false;
  const d = en.dir || 1, f8 = Math.floor(t * 8);
  c.save(); c.imageSmoothingEnabled = false;
  c.translate(Math.round(en.x + en.w / 2), Math.round(en.y + en.h)); c.scale(-d, 1);
  if (en.pisca > 0 && Math.floor(t * 30) % 2) c.globalAlpha *= 0.4;
  if (m === 'gatao') {
    const img = tingida('opossum', { dh: -195, ds: 0.3, dl: 0.06 }); if (!img) { c.restore(); return false; }
    const f = en.fase === 'pula' ? 1 : Math.floor(t * (en.fase === 'corre' ? 14 : 6)) % 6;
    quadroEsc(c, img, f, 0, 36, 28, 17, 28, 2);
    R(c, -30, -46, 3, 2, '#e8e4dc'); // orelha rasgada
  } else if (m === 'gato') {
    const img = tingida('frog', { dh: 165, ds: 1.1, dl: -0.02 }); if (!img) { c.restore(); return false; }
    const no = !(en.vy < 0 || en.vy > 0) || en.noChao;
    if (!no) quadroEsc(c, img, en.vy < 0 ? 1 : 2, 1, 35, 32, 17, 31, 2);
    else quadroEsc(c, img, 0, Math.floor(t * 2) % 2, 35, 32, 17, 27, 2);
    if (no) coroa(c, -16, -44, 1);
  } else {
    const img = tingida('eagle', { dh: 115, ds: 2.2, dl: 0.22 }); if (!img) { c.restore(); return false; }
    const tonto = en.fase === 'tonto';
    const f = tonto ? 2 : f8 % 4;
    quadroEsc(c, img, f, 0, 40, 41, 19, 39, 1);
    const cy = tonto ? -25 : f === 0 ? -21 : f === 1 ? -14 : -25;
    coroa(c, -16, cy - 3, 1);
    if (tonto) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; R(c, -12 + Math.round(Math.cos(a) * 10), -34 + Math.round(Math.sin(a) * 3), 3, 3, '#ffe040'); }
  }
  c.restore();
  return true;
}

// Chefões (en.w/h grandes)
export function desenhaChefe(c, en, t) {
  if (artePronta() && chefeArte(c, en, t)) return;
  if (!en._semContorno && comContorno(c, en, desenhaChefe, t)) return;
  const x = Math.round(en.x + en.w / 2), y = Math.round(en.y + en.h), d = en.dir || 1;
  c.save(); c.translate(x, y); c.scale(d, 1);
  if (en.pisca > 0 && Math.floor(t * 30) % 2) { c.globalAlpha = 0.4; }
  const f = Math.floor(t * 8) % 2;
  if (en.modelo === 'gatao') {
    // Gatão do Muro: malhado cinza com listras, orelha rasgada, cara de bravo
    const pulo = en.fase === 'pula', corre = en.fase === 'corre';
    R(c, -17, -24, 32, 18, '#8a8f98'); R(c, -17, -24, 32, 3, '#b4b9c2');
    for (let i = 0; i < 5; i++) R(c, -14 + i * 6, -22, 3, 14, '#555a64');
    R(c, -13, -9, 24, 4, '#e8e4dc');
    R(c, 6, -38, 16, 15, '#8a8f98'); R(c, 6, -42, 4, 4, '#8a8f98'); R(c, 18, -42, 4, 4, '#8a8f98'); R(c, 19, -42, 2, 2, '#e8e4dc');
    R(c, 7, -41, 2, 2, '#ff9ab0'); R(c, 9, -36, 12, 2, '#555a64');
    R(c, 9, -33, 4, 2, '#ffd030'); R(c, 16, -33, 4, 2, '#ffd030'); R(c, 11, -33, 1, 2, '#111'); R(c, 18, -33, 1, 2, '#111');
    R(c, 8, -35, 5, 1, '#222'); R(c, 15, -35, 5, 1, '#222');
    R(c, 13, -28, 4, 2, '#ff8aa0'); R(c, 12, -26, 6, 2, '#e8e4dc'); R(c, 13, -25, 1, 2, '#fff'); R(c, 16, -25, 1, 2, '#fff');
    R(c, 21, -29, 6, 1, '#fff'); R(c, 21, -27, 6, 1, '#fff');
    const cauda = Math.floor(t * 6) % 3;
    R(c, -23, -28 + cauda, 6, 4, '#8a8f98'); R(c, -25, -34 + cauda, 4, 7, '#555a64');
    const p1 = corre ? f * 4 - 2 : 0;
    if (pulo) { R(c, -14, -8, 6, 5, '#555a64'); R(c, 6, -8, 6, 5, '#555a64'); }
    else { R(c, -14 + p1, -6, 6, 6, '#555a64'); R(c, 6 - p1, -6, 6, 6, '#555a64'); R(c, -14 + p1, -1, 7, 1, '#e8e4dc'); R(c, 6 - p1, -1, 7, 1, '#e8e4dc'); }
  } else if (en.modelo === 'caranguejo') {
    // Rei Caranguejo: vermelho, coroinha, olhos em antenas, pinças gigantes
    const ergue = en.fase === 'ergue';
    const anda = en.fase === 'anda' ? f * 2 : 0;
    for (let i = 0; i < 3; i++) { R(c, -20 - i * 2, -8 + (i + anda) % 2 * 2, 6, 2, '#a8281a'); R(c, 14 + i * 2, -8 + (i + anda + 1) % 2 * 2, 6, 2, '#a8281a'); R(c, -21 - i * 2, -6, 2, 6, '#a8281a'); R(c, 19 + i * 2, -6, 2, 6, '#a8281a'); }
    R(c, -16, -20, 32, 13, '#e0402a'); R(c, -14, -22, 28, 3, '#f06a4a'); R(c, -12, -10, 24, 3, '#a8281a');
    R(c, -10, -18, 3, 2, '#ff9a7a'); R(c, 6, -18, 3, 2, '#ff9a7a');
    R(c, -6, -30, 2, 9, '#a8281a'); R(c, 4, -30, 2, 9, '#a8281a');
    R(c, -8, -34, 5, 5, '#fff'); R(c, 3, -34, 5, 5, '#fff'); R(c, -6, -33, 2, 3, '#111'); R(c, 5, -33, 2, 3, '#111');
    R(c, -4, -40, 9, 3, '#f0d020'); R(c, -4, -43, 2, 3, '#f0d020'); R(c, 0, -44, 2, 4, '#f0d020'); R(c, 3, -43, 2, 3, '#f0d020'); R(c, 0, -39, 2, 1, '#30a0ff');
    R(c, -4, -14, 8, 2, '#5a1008');
    const py = ergue ? -44 : -20, ab = Math.floor(t * 6) % 2 && ergue ? 3 : 1;
    for (const sx of [-1, 1]) {
      const bx = sx < 0 ? -30 : 18;
      R(c, sx < 0 ? -22 : 14, ergue ? py + 12 : -18, 8, ergue ? 20 : 4, '#c8341f');
      R(c, bx, py, 12, 10, '#e0402a'); R(c, bx + 1, py, 10, 2, '#f8806a');
      R(c, bx + (sx < 0 ? 0 : 6), py - 3 - ab, 6, 4 + ab, '#e0402a'); R(c, bx + 4, py + 4, 4, 2, '#7a1a0e');
    }
    if (ergue && Math.floor(t * 8) % 2) { R(c, -32, -50, 2, 2, '#fff'); R(c, 30, -50, 2, 2, '#fff'); }
  } else if (en.modelo === 'pombo') {
    // Pombo-Rei: cinza-azulado, pescoço furta-cor, coroa torta, asas batendo
    const tonto = en.fase === 'tonto', voa = !tonto;
    R(c, -14, -22, 26, 16, '#8890a8'); R(c, -14, -22, 26, 3, '#aab2c8'); R(c, -10, -10, 18, 4, '#c8cede');
    R(c, -20, -20, 8, 4, '#4a5068'); R(c, -22, -18, 4, 4, '#3a4058');
    R(c, 6, -30, 10, 10, '#4a8a7a'); R(c, 6, -26, 10, 3, '#8a4aa0');
    R(c, 8, -38, 12, 10, '#8890a8'); R(c, 12, -35, 4, 4, '#ff7a20'); R(c, 13, -34, 2, 2, '#111');
    R(c, 19, -34, 6, 3, '#e8b070'); R(c, 19, -32, 4, 1, '#a07040');
    R(c, 9, -43, 10, 4, '#f0d020'); R(c, 9, -46, 2, 3, '#f0d020'); R(c, 13, -47, 2, 4, '#f0d020'); R(c, 17, -46, 2, 3, '#f0d020');
    if (voa) {
      const a = Math.floor(t * 12) % 2;
      if (a) { R(c, -10, -40, 16, 6, '#6a7290'); R(c, -14, -46, 10, 6, '#4a5068'); }
      else { R(c, -10, -16, 16, 6, '#6a7290'); R(c, -14, -10, 10, 5, '#4a5068'); }
      R(c, -2, -6, 2, 5, '#e88a6a'); R(c, 4, -6, 2, 5, '#e88a6a');
    } else {
      R(c, -8, -20, 16, 8, '#6a7290');
      R(c, -4, -6, 3, 6, '#e88a6a'); R(c, 4, -6, 3, 6, '#e88a6a');
      for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; R(c, 12 + Math.round(Math.cos(a) * 10), -52 + Math.round(Math.sin(a) * 3), 3, 3, '#ffe040'); }
    }
  } else if (en.modelo === 'gato') {
    // Gato Rei da Mina: gordo, laranja, coroa, capacete de mineiro com lanterna
    R(c, -14, -22, 26, 16, '#e07a2a'); R(c, -10, -22, 3, 16, '#b0561a'); R(c, -3, -22, 3, 16, '#b0561a'); R(c, 4, -22, 3, 16, '#b0561a');
    R(c, -12, -8, 22, 4, '#f8c890');
    R(c, 4, -34, 14, 13, '#e07a2a'); R(c, 4, -37, 4, 3, '#e07a2a'); R(c, 14, -37, 4, 3, '#e07a2a');
    R(c, 3, -41, 16, 5, '#f0d020'); R(c, 4, -44, 2, 3, '#f0d020'); R(c, 10, -45, 2, 4, '#f0d020'); R(c, 16, -44, 2, 3, '#f0d020'); R(c, 10, -40, 2, 2, '#e02a4a');
    R(c, 14, -30, 3, 3, '#a0ff40'); R(c, 15, -29, 1, 2, '#111'); R(c, 8, -30, 3, 3, '#a0ff40'); R(c, 9, -29, 1, 2, '#111');
    R(c, 15, -25, 3, 1, '#ff8aa0'); R(c, 18, -26, 5, 1, '#fff'); R(c, 18, -24, 5, 1, '#fff');
    R(c, -20, -26 + f * 2, 6, 4, '#e07a2a'); R(c, -22, -30 + f * 2, 4, 5, '#b0561a');
    R(c, -12 + f * 2, -6, 5, 6, '#b0561a'); R(c, 4 - f * 2, -6, 5, 6, '#b0561a');
  } else {
    // MECA-BIGODE: robô de lata com bigode enorme
    R(c, -14, -30, 28, 22, '#8a96a6'); R(c, -14, -30, 28, 3, '#c0ccda'); R(c, -14, -11, 28, 3, '#4a5260');
    for (let i = 0; i < 4; i++) R(c, -12 + i * 7, -27, 2, 2, '#4a5260');
    R(c, -4, -42, 20, 13, '#a4b0c0'); R(c, -4, -42, 20, 2, '#d8e2ee');
    const brilho = Math.floor(t * 10) % 2 ? '#ff3030' : '#ffa030';
    R(c, 2, -38, 4, 3, brilho); R(c, 10, -38, 4, 3, brilho);
    R(c, -2, -33, 22, 3, '#2a1a10'); R(c, -5, -32, 4, 3, '#2a1a10'); R(c, 19, -32, 4, 3, '#2a1a10'); R(c, -6, -30, 2, 2, '#2a1a10'); R(c, 22, -30, 2, 2, '#2a1a10');
    R(c, 4, -47, 2, 5, '#4a5260'); R(c, 3, -49, 4, 2, Math.floor(t * 4) % 2 ? '#ff4040' : '#ffd040');
    R(c, 14, -24, 8, 5, '#5a6270'); R(c, 20, -23, 4, 3, '#2a2e36');
    R(c, -12, -8, 8, 8, '#3a4048'); R(c, 4, -8, 8, 8, '#3a4048'); R(c, -11 + f, -2, 6, 2, '#20242a'); R(c, 5 - f, -2, 6, 2, '#20242a');
  }
  c.restore();
}

// projéteis dos chefões (vaso, bolha, pena); devolve true se desenhou
export function desenhaProjetilChefe(c, p, t) {
  const x = Math.round(p.x), y = Math.round(p.y);
  if (p.tipo === 'vaso') { R(c, x + 1, y + 3, 8, 7, '#c8643a'); R(c, x, y + 2, 10, 2, '#e08050'); R(c, x + 2, y + 4, 2, 5, '#e89a70'); R(c, x + 3, y - 2, 4, 4, '#4aa040'); R(c, x + 1, y - 1, 2, 2, '#ff5a8a'); return true; }
  if (p.tipo === 'bolha') { R(c, x + 1, y, 6, 8, '#9ad8ff'); R(c, x, y + 1, 8, 6, '#9ad8ff'); R(c, x + 2, y + 2, 4, 4, '#d8f4ff'); R(c, x + 2, y + 1, 2, 2, '#fff'); return true; }
  if (p.tipo === 'pena') { const k = Math.floor(t * 4) % 2; R(c, x + 2, y, 2, 8, '#e0e4f0'); R(c, x + k, y + 1, 6, 5, '#c0c6d8'); R(c, x + 3, y + 7, 1, 2, '#6a7290'); return true; }
  return false;
}

// ---------------- itens ----------------

// osso em pixel art (contorno + 3 tons, como o pacote)
const OSSO_MAPA = ['.OO........OO.', 'OLLO......OLMO', 'OLMLOOOOOOLMMO', '.OMLLLLLLLLMO.', '.OMMMMMMMMMDO.', 'OLMDOOOOOODMDO', 'OMDO......ODDO', '.OO........OO.'];
const OSSO_COR = { O: '#4a3426', L: '#ffffff', M: '#efe0bf', D: '#bfa077' };
const OSSO_OURO = { O: '#6a3e08', L: '#fff7b8', M: '#ffcc30', D: '#c4820e' };
function ossoPixel(c, x, y, t, dourado) {
  const b = Math.round(Math.sin(t * 4 + x * 0.1) * 1.5);
  const P = dourado ? OSSO_OURO : OSSO_COR, x0 = Math.round(x) + 1, y0 = Math.round(y) + 4 + b;
  for (let j = 0; j < 8; j++) { const r = OSSO_MAPA[j]; for (let i = 0; i < 14; i++) { const k = r[i]; if (k !== '.') R(c, x0 + i, y0 + j, 1, 1, P[k]); } }
  if (dourado) { // brilho correndo pelo osso
    const k = Math.floor((t * 10) % 16);
    if (k < 10) { R(c, x0 + 2 + k, y0 + 3, 1, 1, '#ffffff'); R(c, x0 + 3 + k, y0 + 3, 1, 1, '#fff7b8'); }
    if (Math.floor(t * 3) % 3 === 0) { R(c, x0 + 12, y0 - 2, 1, 3, '#fff'); R(c, x0 + 11, y0 - 1, 3, 1, '#fff'); }
  }
}
export function desenhaOsso(c, x, y, t, dourado = false) {
  if (artePronta()) { ossoPixel(c, x, y, t, dourado); return; }
  const b = Math.round(Math.sin(t * 4 + x * 0.1) * 1.5);
  const cor = dourado ? '#ffd23a' : '#fff6e0', esc = dourado ? '#c08a10' : '#c8b89a';
  y += b;
  c.save();
  if (dourado) {
    const g = c.createRadialGradient(x + 8, y + 8.5, 1, x + 8, y + 8.5, 11);
    g.addColorStop(0, 'rgba(255,230,120,.55)'); g.addColorStop(1, 'rgba(255,220,80,0)');
    c.fillStyle = g; c.fillRect(x - 3, y - 3, 22, 23);
  }
  const osso = () => {
    c.beginPath();
    for (const [cx, cy] of [[x + 3, y + 6.5], [x + 3, y + 10.5], [x + 13, y + 6.5], [x + 13, y + 10.5]]) { c.moveTo(cx + 2.2, cy); c.arc(cx, cy, 2.2, 0, Math.PI * 2); }
    c.rect(x + 3, y + 7, 10, 3);
  };
  const gr = c.createLinearGradient(0, y + 4, 0, y + 13);
  gr.addColorStop(0, dourado ? '#fff1a0' : '#ffffff'); gr.addColorStop(0.55, cor); gr.addColorStop(1, esc);
  osso(); c.lineWidth = 1.4; c.strokeStyle = dourado ? '#7a5208' : '#6a5a44'; c.stroke();
  osso(); c.fillStyle = gr; c.fill();
  if (dourado) {
    const k = (t * 1.5) % 1, sx = x + 2 + k * 12, sy = y + 6;
    c.fillStyle = '#fff'; c.beginPath();
    c.moveTo(sx, sy - 2.5); c.lineTo(sx + 0.6, sy - 0.6); c.lineTo(sx + 2.5, sy); c.lineTo(sx + 0.6, sy + 0.6);
    c.lineTo(sx, sy + 2.5); c.lineTo(sx - 0.6, sy + 0.6); c.lineTo(sx - 2.5, sy); c.lineTo(sx - 0.6, sy - 0.6); c.fill();
  }
  c.restore();
}
export function desenhaPernil(c, x, y) {
  R(c, x + 3, y + 4, 9, 8, '#b8562a'); R(c, x + 4, y + 5, 5, 3, '#e08048'); R(c, x + 10, y + 3, 4, 3, '#fff6e0'); R(c, x + 13, y + 2, 2, 2, '#fff6e0'); R(c, x + 3, y + 11, 9, 1, '#7a3018');
}
export function desenhaBola(c, x, y, r = 4) {
  c.save();
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#f8ffb0'); g.addColorStop(0.6, '#d8f040'); g.addColorStop(1, '#8aa818');
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  c.lineWidth = 0.8; c.strokeStyle = '#4a5a10'; c.stroke();
  c.beginPath(); c.arc(x - r * 1.1, y, r * 0.8, -0.9, 0.9); c.arc(x + r * 1.1, y, r * 0.8, Math.PI - 0.9, Math.PI + 0.9);
  c.strokeStyle = '#fff'; c.lineWidth = 0.7; c.stroke();
  c.restore();
}
export function desenhaHidrante(c, x, y, ativo, t) {
  const cor = ativo ? '#ff3a3a' : '#8a3030';
  R(c, x + 4, y + 4, 8, 12, cor); R(c, x + 3, y + 2, 10, 3, cor); R(c, x + 6, y, 4, 2, cor); R(c, x + 2, y + 8, 12, 3, cor);
  R(c, x + 5, y + 5, 2, 10, ativo ? '#ff8a7a' : '#a84a4a');
  if (ativo) { const k = Math.floor(t * 8) % 3; R(c, x + 7, y - 3 - k, 2, 2, '#9ad8ff'); R(c, x + 3 - k, y - 1, 2, 2, '#9ad8ff'); R(c, x + 11 + k, y - 1, 2, 2, '#9ad8ff'); }
}
export function desenhaCasinha(c, x, y, t) {
  if (CEN.casaArte(c, x, y, t)) return;
  // ocupa 2x2 tiles acima do ponto (x,y = canto superior do tile G)
  const bx = x - 8, by = y - 16;
  R(c, bx + 2, by + 12, 28, 20, '#e8483a'); R(c, bx + 4, by + 14, 24, 16, '#f0604a');
  for (let i = 0; i < 16; i++) R(c, bx + 16 - i - 1, by + i, 2 * i + 2, 1, i % 4 === 0 ? '#5a2a1a' : '#8a3a22');
  R(c, bx + 11, by + 18, 10, 14, '#2a1410'); R(c, bx + 11, by + 18, 10, 2, '#3a2018');
  R(c, bx + 10, by + 9, 12, 5, '#f6e7c0'); R(c, bx + 12, by + 11, 8, 1, '#8a4a20');
  const s = Math.floor(t * 3) % 2; R(c, bx + 27, by - 4 + s, 3, 3, '#ffe060');
}
export function desenhaMola(c, x, y, comprime) {
  const k = Math.round(comprime * 6);
  R(c, x + 1, y + 13, 14, 3, '#4a4a5a');
  for (let i = 0; i < 3; i++) R(c, x + 3, y + 5 + k * 0.6 + i * (3 - k / 3), 10, 1, '#c0c0d0');
  R(c, x, y + 3 + k, 16, 3, '#ff3a6a'); R(c, x + 1, y + 3 + k, 14, 1, '#ff8aa8');
}

// ---------------- tiles ----------------
export function desenhaTile(c, ch, x, y, tx, ty, tema, vizinho, t, extra) {
  if (CEN.tileArte(c, ch, x, y, tx, ty, tema, vizinho, t, extra)) return;
  const p = pal(tema), h = hash(tx, ty);
  switch (ch) {
    case '#': {
      const topo = !vizinho(tx, ty - 1);
      R(c, x, y, 16, 16, p.terra);
      if (tema === 'cidade') { // telhado / parede de prédio
        R(c, x, y, 16, 16, p.terra); if (h < 0.35) { R(c, x + 4, y + 4, 4, 5, (Math.floor(t + h * 9) % 7) ? '#ffd860' : '#e0a030'); }
        R(c, x, y + 15, 16, 1, p.terraE);
      } else if (tema === 'fabrica') {
        R(c, x + 1, y + 1, 14, 14, p.terraC); R(c, x + 2, y + 2, 12, 12, p.terra); R(c, x + 2, y + 2, 1, 1, '#aab'); R(c, x + 13, y + 13, 1, 1, '#222');
      } else {
        if (h < 0.3) R(c, x + 3 + h * 20, y + 7, 3, 2, p.terraE);
        if (h > 0.7) R(c, x + (h * 37 % 10), y + 11, 2, 2, p.terraC);
        if (tema === 'caverna' && h > 0.85) { R(c, x + 6, y + 6, 3, 4, '#40f0e0'); R(c, x + 7, y + 5, 1, 1, '#c0fff8'); }
      }
      if (topo) {
        if (tema === 'cidade') { R(c, x, y, 16, 4, p.topo); R(c, x, y, 16, 1, p.topoC); for (let i = 0; i < 4; i++) R(c, x + i * 4, y + 3, 3, 1, p.topoE); }
        else if (tema === 'fabrica') { for (let i = 0; i < 4; i++) { R(c, x + i * 4, y, 2, 3, p.topo); R(c, x + i * 4 + 2, y, 2, 3, p.topoE); } }
        else {
          R(c, x, y, 16, 4, p.topo); R(c, x, y, 16, 1, p.topoC);
          for (let i = 0; i < 16; i += 2) R(c, x + i, y + 4, 2, (hash(tx * 16 + i, ty) * 3) | 0, p.topo);
          if (tema === 'quintal' && h > 0.82) { R(c, x + 6, y - 3, 1, 3, '#2f8a26'); R(c, x + 5, y - 5, 3, 2, h > 0.9 ? '#ffe040' : '#ff6aa0'); }
          if (tema === 'praia' && h > 0.85) { R(c, x + 9, y + 1, 3, 2, '#ffa8c0'); }
          if (tema === 'caverna' && h > 0.75) { R(c, x + 3, y - 2, 2, 2, '#c080ff'); }
        }
      }
      break;
    }
    case 'B': {
      R(c, x, y, 16, 16, p.blocoE); R(c, x, y, 15, 15, p.blocoC); R(c, x + 1, y + 1, 14, 14, p.bloco);
      R(c, x + 3, y + 3, 2, 2, p.blocoC); R(c, x + 11, y + 11, 2, 2, p.blocoE); break;
    }
    case '=': {
      R(c, x, y, 16, 16, p.tijE);
      R(c, x, y, 7, 7, p.tij); R(c, x + 8, y, 8, 7, p.tij); R(c, x, y + 8, 3, 7, p.tij); R(c, x + 4, y + 8, 8, 7, p.tij); R(c, x + 13, y + 8, 3, 7, p.tij);
      R(c, x, y, 7, 1, p.tijC); R(c, x + 8, y, 8, 1, p.tijC); R(c, x + 4, y + 8, 8, 1, p.tijC); break;
    }
    case '?': case '!': {
      const brilho = Math.floor(t * 4 + tx) % 4;
      const base = ch === '?' ? '#f0b020' : '#3ad0ff', esc = ch === '?' ? '#a06a10' : '#1a7aa8', cla = ch === '?' ? '#ffe07a' : '#b0f4ff';
      R(c, x, y, 16, 16, esc); R(c, x, y, 15, 15, cla); R(c, x + 1, y + 1, 14, 14, base);
      R(c, x + 2, y + 2, 1, 1, esc); R(c, x + 13, y + 2, 1, 1, esc); R(c, x + 2, y + 13, 1, 1, esc); R(c, x + 13, y + 13, 1, 1, esc);
      const cs = brilho === 0 ? '#fff' : '#fff8e0';
      if (ch === '?') { R(c, x + 5, y + 3, 6, 2, cs); R(c, x + 10, y + 4, 2, 4, cs); R(c, x + 7, y + 7, 3, 2, cs); R(c, x + 7, y + 11, 2, 2, cs); }
      else { R(c, x + 7, y + 3, 2, 7, cs); R(c, x + 7, y + 11, 2, 2, cs); }
      break;
    }
    case 'u': { R(c, x, y, 16, 16, '#5a3a20'); R(c, x + 1, y + 1, 14, 14, '#8a5a30'); R(c, x + 2, y + 2, 1, 1, '#5a3a20'); R(c, x + 13, y + 13, 1, 1, '#5a3a20'); break; }
    case '-': {
      if (tema === 'fabrica' || tema === 'cidade') { R(c, x, y, 16, 3, '#9aa4b4'); R(c, x, y + 3, 16, 1, '#4a5260'); R(c, x + 2, y + 4, 2, 3, '#4a5260'); R(c, x + 12, y + 4, 2, 3, '#4a5260'); }
      else { R(c, x, y, 16, 4, '#b07a3a'); R(c, x, y, 16, 1, '#e0a860'); R(c, x + 3, y + 4, 1, 1, '#6a4420'); R(c, x + 12, y + 4, 1, 1, '#6a4420'); }
      break;
    }
    case '^': {
      for (let i = 0; i < 4; i++) { R(c, x + i * 4 + 1, y + 10, 3, 6, '#c8ccd8'); R(c, x + i * 4 + 2, y + 6, 1, 4, '#eef'); R(c, x + i * 4 + 1, y + 15, 3, 1, '#6a6e7a'); }
      break;
    }
    case 'L': {
      const topo = !extra.ehL(tx, ty - 1);
      const corA = tema === 'fabrica' ? '#7aff3a' : '#ff5a1a', corB = tema === 'fabrica' ? '#3ab020' : '#c81a0a', corC = tema === 'fabrica' ? '#d8ff9a' : '#ffd040';
      R(c, x, y, 16, 16, corB);
      if (topo) { const o = Math.floor(t * 6 + tx * 3) % 4; R(c, x, y + 2, 16, 4, corA); R(c, x + o * 4, y + 1, 4, 2, corC); R(c, x + ((o + 2) % 4) * 4, y + 3, 3, 1, corC); }
      else if (hash(tx, ty + Math.floor(t * 2)) > 0.8) R(c, x + 5, y + 6, 3, 3, corA);
      break;
    }
    case 'w': {
      const topo = !extra.ehW(tx, ty - 1);
      c.fillStyle = 'rgba(40,140,255,.45)'; c.fillRect(x, y, 16, 16);
      if (topo) { const o = Math.sin(t * 3 + tx) * 1.5; R(c, x, y + 1 + Math.round(o), 16, 2, 'rgba(200,240,255,.8)'); }
      else if (hash(tx, ty + Math.floor(t)) > 0.93) R(c, x + 6, y + 8, 2, 2, 'rgba(220,250,255,.7)');
      break;
    }
    case '<': case '>': {
      R(c, x, y, 16, 16, '#3a3e48'); R(c, x, y, 16, 4, '#5a606e');
      const o = Math.floor(t * 20) % 4 * (ch === '>' ? 1 : -1);
      for (let i = -1; i < 5; i++) R(c, x + ((i * 4 + o + 16) % 16), y + 1, 2, 2, '#ffd040');
      R(c, x + 2, y + 7, 4, 4, '#20242a'); R(c, x + 10, y + 7, 4, 4, '#20242a'); R(c, x + 3, y + 8, 2, 2, '#888'); R(c, x + 11, y + 8, 2, 2, '#888');
      break;
    }
    case '|': { R(c, x + 7, y, 2, 16, '#e8e0d0'); R(c, x + 9, y + 1, 6, 4, '#e03a3a'); break; }
  }
}

export function desenhaPlataforma(c, pl, tema, t) {
  if (CEN.plataformaArte(c, pl, tema, t)) return;
  const x = Math.round(pl.x), y = Math.round(pl.y);
  if (pl.tipo === 'F') {
    const tremor = pl.timer > 0 ? Math.round(Math.sin(t * 80)) : 0;
    R(c, x + tremor, y, 16, 6, '#c07a3a'); R(c, x + tremor, y, 16, 1, '#f0b070'); R(c, x + tremor + 2, y + 6, 12, 2, '#7a4420');
    R(c, x + tremor + 4, y + 2, 1, 2, '#7a4420'); R(c, x + tremor + 10, y + 2, 1, 2, '#7a4420');
  } else {
    const met = tema === 'fabrica' || tema === 'cidade';
    R(c, x, y, pl.w, 6, met ? '#8a96a6' : '#d0a050'); R(c, x, y, pl.w, 1, met ? '#d0dae6' : '#ffe090'); R(c, x, y + 5, pl.w, 1, met ? '#3a4048' : '#7a5020');
    for (let i = 4; i < pl.w; i += 8) R(c, x + i, y + 2, 2, 2, met ? '#ffd040' : '#7a5020');
  }
}

// ---------------- fundos parallax ----------------
function gradiente(c, a, b) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const mod = (a, n) => ((a % n) + n) % n;

// ---- céu rico pré-renderizado por tema (cache offscreen) ----
const CEUS = {
  quintal: ['#2f7fe0', '#5fb0ff', '#a8dcff', '#e8f6ff'],
  ceu: ['#5aa8f0', '#8ccfff', '#d0f0ff', '#ffffff'],
  praia: ['#3a2a6a', '#c04a7a', '#ff8a5a', '#ffd08a'],
  caverna: ['#07030f', '#140b26', '#24123f', '#3a1c5e'],
  cidade: ['#03051a', '#0b1030', '#1c1e52', '#3a2a6a'],
  fabrica: ['#1a0806', '#4a140c', '#a0381a', '#e0782a'],
};
const _ceu = {}, _vin = { c: null };
function novoCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const k = document.createElement('canvas'); k.width = w * 3; k.height = h * 3; k.getContext('2d').scale(3, 3); return k;
}
function ceuCache(tema) {
  if (_ceu[tema] !== undefined) return _ceu[tema];
  const k = novoCanvas(W, H); _ceu[tema] = k; if (!k) return null;
  const c = k.getContext('2d'), cs = CEUS[tema] || CEUS.quintal;
  const g = c.createLinearGradient(0, 0, 0, H); cs.forEach((cor, i) => g.addColorStop(i / (cs.length - 1), cor));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // bandas pixeladas (dithering) entre tons
  for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2; x < W; x += 4) if (hash(x, y) > 0.86) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x, y, 1, 1); }
  const brilho = (x, y, r, cor) => { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, cor); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2); };
  if (tema === 'quintal' || tema === 'ceu') {
    brilho(320, 36, 110, 'rgba(255,250,200,0.55)');
    c.save(); c.globalAlpha = 0.10; c.fillStyle = '#fffbe0';
    for (let i = 0; i < 9; i++) { const a = 1.7 + i * 0.22; c.beginPath(); c.moveTo(320, 36); c.lineTo(320 + Math.cos(a) * 400, 36 + Math.sin(a) * 400); c.lineTo(320 + Math.cos(a + 0.08) * 400, 36 + Math.sin(a + 0.08) * 400); c.fill(); }
    c.restore();
    c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(320, 36, 10, 0, 7); c.fill();
  } else if (tema === 'praia') {
    brilho(240, 112, 140, 'rgba(255,200,120,0.6)');
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,${120 + i * 20},${150 - i * 10},0.25)`; c.fillRect(0, 30 + i * 14, W, 2); }
    for (let i = 0; i < 4; i++) { const x = 30 + i * 95, y = 24 + (i * 17) % 40; R(c, x, y, 50, 3, 'rgba(255,150,170,0.55)'); R(c, x + 8, y - 2, 30, 2, 'rgba(255,200,200,0.45)'); }
  } else if (tema === 'caverna') {
    brilho(90, 120, 90, 'rgba(80,220,255,0.18)'); brilho(300, 80, 80, 'rgba(255,80,220,0.16)');
    for (let i = 0; i < 90; i++) { const x = hash(i, 7) * W, y = hash(i, 8) * H; c.fillStyle = hash(i, 9) > 0.5 ? 'rgba(160,120,255,0.5)' : 'rgba(80,220,255,0.4)'; c.fillRect(x | 0, y | 0, 1, 1); }
  } else if (tema === 'cidade') {
    brilho(300, 34, 60, 'rgba(200,210,255,0.35)');
    c.fillStyle = '#f4f0d8'; c.beginPath(); c.arc(300, 34, 10, 0, 7); c.fill(); c.fillStyle = '#d8d0b0'; c.beginPath(); c.arc(297, 31, 2, 0, 7); c.arc(304, 38, 2.4, 0, 7); c.fill();
    brilho(W / 2, H + 20, 180, 'rgba(255,120,80,0.18)');
  } else if (tema === 'fabrica') {
    brilho(W / 2, H, 220, 'rgba(255,140,40,0.35)');
    for (let i = 0; i < 6; i++) { const x = hash(i, 3) * W, y = 20 + hash(i, 4) * 60; c.fillStyle = 'rgba(40,10,8,0.35)'; c.fillRect(x - 60, y, 140, 10); c.fillRect(x - 40, y - 6, 90, 8); }
  }
  return k;
}
function vinheta() {
  if (_vin.c !== null) return _vin.c;
  const k = novoCanvas(W, H); _vin.c = k; if (!k) return null;
  const c = k.getContext('2d'), g = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,20,0.42)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  return k;
}
// camada distante (atmosférica) — silhuetas claras
function camadaLonge(c, tema, camX, camY, t) {
  const py = Math.round(-camY * 0.03);
  const cor = { quintal: 'rgba(170,210,240,0.75)', praia: 'rgba(200,110,140,0.55)', caverna: 'rgba(60,30,100,0.7)', cidade: 'rgba(40,40,90,0.85)', fabrica: 'rgba(90,30,20,0.7)' }[tema];
  if (!cor) return;
  c.fillStyle = cor;
  for (let x = 0; x < W; x += 2) {
    const wx = x + camX * 0.06;
    let h;
    if (tema === 'cidade') h = 50 + hash(Math.floor(wx / 14), 11) * 50;
    else if (tema === 'fabrica') { const b = Math.floor(wx / 30); h = 40 + hash(b, 12) * 30 + (mod(wx, 30) < 6 && hash(b, 13) > 0.5 ? 50 : 0); }
    else h = 55 + Math.sin(wx * 0.012) * 22 + Math.sin(wx * 0.031) * 9;
    c.fillRect(x, H - 40 - h + py, 2, h + 60);
  }
  if (tema === 'cidade') for (let x = 0; x < W; x += 3) { const wx = Math.floor(x + camX * 0.06); if (hash(wx, Math.floor(wx / 14)) > 0.93) R(c, x, H - 40 - hash(wx, 5) * 40 + py, 1, 1, 'rgba(255,220,140,0.6)'); }
}
// partículas ambientes + glow + vinheta, desenhadas por cima do mundo (coords de tela)
export function desenhaAmbiente(c, tema, camX, camY, t) {
  const fx = (i, vel, larg) => mod(hash(i, 1) * (W + larg) - camX * (0.6 + hash(i, 2) * 0.6) + t * vel, W + larg) - larg / 2;
  c.save();
  if (tema === 'quintal') {
    for (let i = 0; i < 14; i++) { const x = fx(i, 14, 40), y = mod(hash(i, 3) * H + t * (10 + hash(i, 4) * 10), H + 20) - 10 + Math.sin(t * 2 + i) * 6; R(c, x | 0, y | 0, 2, 1, hash(i, 5) > 0.5 ? '#ffb0d0' : '#a8e060'); R(c, (x + 1) | 0, (y + 1) | 0, 1, 1, '#ffffff'); }
    for (let i = 0; i < 3; i++) { const x = mod(i * 140 + t * 12 - camX * 0.08, W + 60) - 30, y = 40 + i * 12 + Math.sin(t + i) * 4, a = Math.sin(t * 8 + i) > 0 ? 1 : 0; R(c, x, y, 2, 1, '#2a3a5a'); R(c, x - 2, y - a, 2, 1, '#2a3a5a'); R(c, x + 2, y - a, 2, 1, '#2a3a5a'); }
  } else if (tema === 'praia') {
    for (let i = 0; i < 4; i++) { const x = mod(i * 110 + t * 18 - camX * 0.1, W + 60) - 30, y = 30 + i * 14 + Math.sin(t * 1.5 + i) * 5, a = Math.sin(t * 6 + i) > 0 ? 1 : 0; R(c, x, y, 2, 1, '#fff'); R(c, x - 3, y - a, 3, 1, '#fff'); R(c, x + 2, y - a, 3, 1, '#fff'); }
    c.globalAlpha = 0.5; for (let i = 0; i < 10; i++) { const x = fx(i, 8, 20), y = mod(hash(i, 3) * H - t * 6, H); R(c, x | 0, y | 0, 1, 1, '#fff2c0'); }
  } else if (tema === 'caverna') {
    for (let i = 0; i < 22; i++) { const x = fx(i, Math.sin(i) * 6, 20) + Math.sin(t + i * 2) * 8, y = mod(hash(i, 3) * H - t * (3 + hash(i, 6) * 4) - camY * 0.5, H), a = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.5 + i * 1.7)), cor = hash(i, 5) > 0.5 ? '120,240,255' : '255,140,240';
      c.fillStyle = `rgba(${cor},${a * 0.25})`; c.beginPath(); c.arc(x, y, 3, 0, 6.3); c.fill(); c.fillStyle = `rgba(${cor},${a})`; c.beginPath(); c.arc(x, y, 0.9, 0, 6.3); c.fill(); }
  } else if (tema === 'cidade') {
    c.globalAlpha = 0.35; c.fillStyle = '#a8c0ff';
    for (let i = 0; i < 40; i++) { const x = mod(hash(i, 1) * W - camX * 0.9 - t * 40, W), y = mod(hash(i, 2) * H + t * 220, H + 10) - 10; c.fillRect(x | 0, y | 0, 1, 4); }
    c.globalAlpha = 1; const ct = (t * 0.35) % 4; if (ct < 0.6) { const k = ct / 0.6, sx = 60 + Math.floor(t * 0.35) % 5 * 60; for (let j = 0; j < 10; j++) { c.fillStyle = `rgba(255,255,255,${(1 - j / 10) * (1 - k)})`; c.fillRect(sx + k * 90 - j * 2, 14 + k * 30 - j, 1, 1); } }
  } else if (tema === 'fabrica') {
    for (let i = 0; i < 16; i++) { const vida = mod(t * (0.6 + hash(i, 4)) + hash(i, 3), 1), x = fx(i, 0, 20) + Math.sin(t * 3 + i) * 4, y = H - vida * (H + 10);
      c.fillStyle = `rgba(255,${160 + (hash(i, 6) * 80) | 0},60,${1 - vida})`; c.fillRect(x | 0, y | 0, 1, 1 + (i % 2)); }
    for (let i = 0; i < 5; i++) { const x = mod(hash(i, 1) * W + t * 6 - camX * 0.3, W + 80) - 40, y = 20 + hash(i, 2) * 80 + Math.sin(t * 0.5 + i) * 6; c.fillStyle = 'rgba(60,40,40,0.12)'; c.fillRect(x | 0, y | 0, 60, 10); c.fillRect((x + 10) | 0, (y - 5) | 0, 40, 6); }
  }
  c.restore();
  const v = vinheta(); if (v) c.drawImage(v, 0, 0, W, H);
}
export function brilhoItem(c, x, y, t, cor = '255,220,80') {
  const a = 0.35 + Math.sin(t * 4 + x * 0.1) * 0.15, cx = x + 8, cy = y + 8;
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, 13); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`);
  c.fillStyle = g; c.fillRect(cx - 13, cy - 13, 26, 26);
}

function silhueta(c, f, k, camX, base, cores, borda) {
  let topo = H; const pts = [];
  for (let x = -8; x <= W + 8; x += 3) { const y = base - f(x + camX * k); pts.push([x, y]); if (y < topo) topo = y; }
  const g = c.createLinearGradient(0, topo, 0, H); g.addColorStop(0, cores[0]); g.addColorStop(1, cores[1]); c.fillStyle = g;
  c.beginPath(); c.moveTo(-8, H + 10); for (const [x, y] of pts) c.lineTo(x, y); c.lineTo(W + 8, H + 10); c.fill();
  if (borda) { c.strokeStyle = borda; c.lineWidth = 1; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + 0.5) : c.moveTo(x, y + 0.5)); c.stroke(); }
}
function nuvem(c, x, y, s) {
  const g = c.createLinearGradient(0, y - 10 * s, 0, y + 6 * s); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d6e8fa'); c.fillStyle = g;
  c.beginPath(); for (const [dx, dy, r] of [[-12, 2, 6], [-4, -3, 8], [6, -1, 7], [13, 2, 5], [0, 3, 6]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); } c.fill();
}
function engrenagem(c, cx, cy, R1, R2, n, a) {
  const g = c.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, R1); g.addColorStop(0, '#8a7060'); g.addColorStop(1, '#4a3a32'); c.fillStyle = g;
  c.beginPath(); for (let i = 0; i < n * 2; i++) { const a0 = a + i * Math.PI / n, r = i % 2 ? R2 : R1; c.lineTo(cx + Math.cos(a0 - 0.12) * r, cy + Math.sin(a0 - 0.12) * r); c.lineTo(cx + Math.cos(a0 + 0.12) * r, cy + Math.sin(a0 + 0.12) * r); } c.closePath(); c.fill();
  c.fillStyle = '#2a1a14'; c.beginPath(); c.arc(cx, cy, 4, 0, 7); c.fill();
}
export function desenhaFundo(c, tema, camX, camY, t) {
  const p = pal(tema);
  const ck = ceuCache(tema);
  if (CEN.fundoArte(c, tema, camX, camY, t, () => { if (ck) c.drawImage(ck, 0, 0, W, H); else gradiente(c, p.ceuA, p.ceuB); camadaLonge(c, tema, camX, camY, t); })) return;
  if (ck) c.drawImage(ck, 0, 0, W, H); else gradiente(c, p.ceuA, p.ceuB);
  camadaLonge(c, tema, camX, camY, t);
  const py = k => Math.round(-camY * k * 0.3);
  if (tema === 'quintal' || tema === 'ceu') {
    for (let i = 0; i < 6; i++) { const x = mod(i * 97 - camX * 0.1 + t * 4, W + 80) - 40, y = 20 + (i * 37 % 50) + py(0.2); nuvem(c, x + 15, y + 4, 1 + (i % 3) * 0.25); }
    if (tema === 'ceu') return;
    silhueta(c, wx => 40 + Math.sin(wx * 0.02) * 16 + Math.sin(wx * 0.053) * 8, 0.25, camX, H - 50 + py(0.5), ['#a6e08c', '#6cbc5c'], 'rgba(255,255,220,.55)');
    // árvores redondas na colina do meio
    const offA = mod(camX * 0.38, 110);
    for (let x = -offA - 60; x < W + 60; x += 110) {
      const id = Math.floor((x + offA + camX * 0.38) / 110), s = 0.8 + hash(id, 21) * 0.5, by = H - 52 + py(0.65) - hash(id, 22) * 8;
      c.fillStyle = 'rgba(30,80,30,.25)'; c.beginPath(); c.ellipse(x, by + 2, 14 * s, 3, 0, 0, 7); c.fill();
      c.fillStyle = '#6a4424'; c.beginPath(); c.moveTo(x - 2.5 * s, by + 2); c.lineTo(x - 1.5 * s, by - 18 * s); c.lineTo(x + 1.5 * s, by - 18 * s); c.lineTo(x + 2.5 * s, by + 2); c.fill();
      for (const [dx, dy, r] of [[-8, -20, 10], [8, -21, 10], [0, -30, 12], [-3, -24, 9]]) {
        const cx = x + dx * s, cy = by + dy * s, rr = r * s, g = c.createRadialGradient(cx - rr * 0.4, cy - rr * 0.5, rr * 0.1, cx, cy, rr);
        g.addColorStop(0, '#9ee86a'); g.addColorStop(0.6, '#4fae3e'); g.addColorStop(1, '#2c7a2c'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.fill();
      }
    }
    silhueta(c, wx => 20 + Math.sin(wx * 0.035) * 10, 0.5, camX, H - 30 + py(0.8), ['#6cc85a', '#3c9a3c'], 'rgba(230,255,180,.6)');
    // flores na colina próxima
    for (let i = 0; i < 26; i++) { const x = mod(i * 41 - camX * 0.5, W + 20) - 10, wx = x + camX * 0.5, y = H - 30 + py(0.8) - (20 + Math.sin(wx * 0.035) * 10) + 6 + (i % 3) * 3;
      c.fillStyle = ['#ff7ab0', '#ffe04a', '#ffffff', '#c890ff'][i % 4]; for (let p = 0; p < 5; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.26) * 1.3, y + Math.sin(p * 1.26) * 1.3, 1, 0, 7); c.fill(); } c.fillStyle = '#ffb020'; c.beginPath(); c.arc(x, y, 0.7, 0, 7); c.fill(); }
    // cerca branca com sombra
    const off = mod(camX * 0.5, 24), fy = H - 40 + py(0.8);
    c.fillStyle = 'rgba(20,60,20,.25)'; c.fillRect(0, fy + 2, W, 2.5); c.fillRect(0, fy + 12, W, 2.5);
    c.fillStyle = '#f8f2e4'; c.fillRect(0, fy, W, 2.5); c.fillRect(0, fy + 10, W, 2.5);
    for (let x = -off; x < W; x += 24) {
      c.fillStyle = 'rgba(20,60,20,.3)'; c.fillRect(x + 4, fy - 4, 1.5, 26);
      const g = c.createLinearGradient(x, 0, x + 4, 0); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#d8ccb4'); c.fillStyle = g;
      c.beginPath(); c.moveTo(x, fy + 22); c.lineTo(x, fy - 4); c.lineTo(x + 2, fy - 7); c.lineTo(x + 4, fy - 4); c.lineTo(x + 4, fy + 22); c.fill();
    }
  } else if (tema === 'praia') {
    { // sol liso com halo
      const sx = 277 - mod(camX * 0.02, 40), sy = 80 + py(0.1);
      const gh = c.createRadialGradient(sx, sy, 6, sx, sy, 70); gh.addColorStop(0, 'rgba(255,230,150,.55)'); gh.addColorStop(1, 'rgba(255,160,120,0)');
      c.fillStyle = gh; c.fillRect(sx - 70, sy - 70, 140, 140);
      const gs = c.createRadialGradient(sx - 4, sy - 5, 2, sx, sy, 19); gs.addColorStop(0, '#fffbe0'); gs.addColorStop(0.6, '#ffe27a'); gs.addColorStop(1, '#ffb050');
      c.fillStyle = gs; c.beginPath(); c.arc(sx, sy, 18, 0, Math.PI * 2); c.fill();
    }
    const mar = 120 + py(0.3);
    { const gm = c.createLinearGradient(0, mar, 0, H); gm.addColorStop(0, '#e07a8a'); gm.addColorStop(0.25, '#5a6ab0'); gm.addColorStop(1, '#1a3a7a'); c.fillStyle = gm; c.fillRect(0, mar, W, H); R(c, 0, mar, W, 1, '#ffd0a0'); for (let k = 0; k < 14; k++) { const ww = 30 - k * 1.5 + Math.sin(t * 3 + k) * 4; c.globalAlpha = 0.85 - k * 0.05; c.fillStyle = k % 2 ? '#ffe090' : '#ffb070'; c.beginPath(); c.ellipse(277 - mod(camX * 0.02, 40), mar + 3 + k * 4, ww / 2, 1.2, 0, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; }
    for (let i = 0; i < 30; i++) { const x = mod(i * 53 - camX * 0.3 + Math.sin(t + i) * 4, W), y = mar + 8 + (i * 13 % 50); R(c, x, y, 8, 1, '#8ad8ff'); }
    const off = mod(camX * 0.55, 140);
    for (let x = -off - 40; x < W + 40; x += 140) {
      const by = H - 20 + py(0.7);
      // coqueiro liso: tronco curvo + folhas em arco balançando
      const tx = x + 14, ty = by - 80, bal = Math.sin(t * 1.3 + x * 0.01) * 2;
      c.strokeStyle = '#7a4a26'; c.lineCap = 'round'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(x, by + 4); c.quadraticCurveTo(x + 12, by - 40, tx + bal, ty); c.stroke();
      c.strokeStyle = 'rgba(255,200,150,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 1, by + 4); c.quadraticCurveTo(x + 10, by - 40, tx + bal - 2, ty); c.stroke();
      for (let f = 0; f < 6; f++) {
        const a = -Math.PI / 2 + (f - 2.5) * 0.62 + Math.sin(t * 1.6 + f) * 0.05, L = 26;
        const ex = tx + bal + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + 12;
        c.strokeStyle = f % 2 ? '#2f9a44' : '#3cb858'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(tx + bal, ty); c.quadraticCurveTo(tx + bal + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - 6, ex, ey); c.stroke();
      }
      c.fillStyle = '#5a3418'; c.beginPath(); c.arc(tx + bal - 2, ty + 3, 2.5, 0, 7); c.arc(tx + bal + 3, ty + 4, 2.5, 0, 7); c.fill();
    }
    R(c, 0, H - 22 + py(0.7), W, 30, '#f0d8a0');
  } else if (tema === 'caverna') {
    for (let i = 0; i < 40; i++) { const x = mod(i * 71 - camX * 0.05, W), y = mod(i * 47 - camY * 0.05, H), a = Math.max(0, Math.sin(t * 2 + i)); c.fillStyle = `rgba(200,170,255,${a * 0.8})`; c.beginPath(); c.arc(x, y, 0.6 + a * 0.5, 0, 7); c.fill(); }
    // estalactites curvas
    const off = mod(camX * 0.2, 48);
    for (let x = -off - 48; x < W + 48; x += 48) { const id = Math.floor((x + off + camX * 0.2) / 48), h = 26 + hash(id, 1) * 40, w = 12 + hash(id, 4) * 10, y0 = py(0.2) - 4;
      const g = c.createLinearGradient(x, 0, x + w * 2, 0); g.addColorStop(0, '#2a1848'); g.addColorStop(0.45, '#4a2c78'); g.addColorStop(1, '#1a0e30'); c.fillStyle = g;
      c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + w * 0.7, y0 + h * 0.5, x + w, y0 + h); c.quadraticCurveTo(x + w * 1.3, y0 + h * 0.5, x + w * 2, y0); c.fill();
      c.fillStyle = 'rgba(160,220,255,.7)'; c.beginPath(); c.arc(x + w, y0 + h + 2 + mod(t * 20 + id * 13, 30), 0.8, 0, 7); c.fill(); }
    // névoa roxa em camadas
    for (let k = 0; k < 3; k++) { const yy = H - 40 - k * 22 + py(0.3), dx = mod(t * (4 + k * 3) - camX * (0.1 + k * 0.1), W);
      for (const ox of [dx - W, dx]) { const g = c.createRadialGradient(ox + W / 2, yy, 10, ox + W / 2, yy, W * 0.6); g.addColorStop(0, `rgba(150,80,220,${0.16 - k * 0.03})`); g.addColorStop(1, 'rgba(150,80,220,0)'); c.fillStyle = g; c.fillRect(ox, yy - 50, W, 100); } }
    // rochas com cristais facetados
    const off2 = mod(camX * 0.45, 64);
    for (let x = -off2 - 64; x < W + 64; x += 64) {
      const hh = hash(Math.floor((x + off2 + camX * 0.45) / 64), 2), by = H - 10 + py(0.5), top = by - 40 - hh * 30;
      const gr = c.createLinearGradient(0, top, 0, by); gr.addColorStop(0, '#3e2668'); gr.addColorStop(1, '#1c1034'); c.fillStyle = gr;
      c.beginPath(); c.moveTo(x - 6, by + 20); c.quadraticCurveTo(x - 2, top, x + 15, top - 2); c.quadraticCurveTo(x + 32, top, x + 36, by + 20); c.fill();
      const cx = x + 15, cy = top - 2, cor = hh > 0.5 ? [64, 232, 255] : [255, 96, 208], pul = 0.5 + Math.sin(t * 3 + hh * 9) * 0.3;
      const gg = c.createRadialGradient(cx, cy - 6, 1, cx, cy - 6, 26); gg.addColorStop(0, `rgba(${cor},${0.45 * pul})`); gg.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = gg; c.fillRect(cx - 26, cy - 32, 52, 52);
      for (const [dx, hgt, wd, inc] of [[0, 18, 4, 0], [-6, 11, 3, -0.4], [6, 13, 3, 0.35]]) {
        const bx = cx + dx, tx = bx + inc * hgt, ty = cy - hgt;
        c.fillStyle = `rgb(${cor.map(v => v * 0.55 | 0)})`; c.beginPath(); c.moveTo(bx - wd, cy + 2); c.lineTo(tx - wd, ty + 3); c.lineTo(tx, ty - 1); c.lineTo(bx, cy + 2); c.fill();
        c.fillStyle = `rgb(${cor})`; c.beginPath(); c.moveTo(bx, cy + 2); c.lineTo(tx, ty - 1); c.lineTo(tx + wd, ty + 3); c.lineTo(bx + wd, cy + 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(bx + 0.5, cy); c.lineTo(tx + 0.3, ty + 1); c.lineTo(tx + 1.2, ty + 2); c.fill();
      }
      // fungos brilhantes
      if (hh > 0.3) for (let f = 0; f < 3; f++) { const fx = x + 30 + f * 6, fyy = by - 2 - f * 2, a = 0.6 + Math.sin(t * 2 + f + hh * 5) * 0.3;
        const gf = c.createRadialGradient(fx, fyy - 3, 0, fx, fyy - 3, 7); gf.addColorStop(0, `rgba(120,255,200,${a * 0.5})`); gf.addColorStop(1, 'rgba(120,255,200,0)'); c.fillStyle = gf; c.fillRect(fx - 7, fyy - 10, 14, 14);
        c.fillStyle = '#c8ffe8'; c.fillRect(fx - 0.5, fyy - 3, 1, 3); c.fillStyle = `rgba(90,255,190,${0.6 + a * 0.4})`; c.beginPath(); c.ellipse(fx, fyy - 3, 2.6, 1.6, 0, Math.PI, 0); c.fill(); }
    }
  } else if (tema === 'cidade') {
    for (let i = 0; i < 50; i++) { const x = mod(i * 67 - camX * 0.02, W), y = (i * 29) % 110, a = 0.4 + Math.max(0, Math.sin(t * 3 + i)) * 0.6; c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(x, y, 0.5 + a * 0.3, 0, 7); c.fill(); }
    const camada = (k, cor, corL, janela, base, larg, alt, sem, neon) => {
      const off = mod(camX * k, larg);
      for (let x = -off - larg; x < W + larg; x += larg) {
        const id = Math.floor((x + camX * k + off) / larg) + sem, hh = hash(id, sem);
        const h = alt * (0.5 + hh * 0.7), by = base + py(k), bw = larg - 6;
        const g = c.createLinearGradient(x, 0, x + bw, 0); g.addColorStop(0, corL); g.addColorStop(0.25, cor); g.addColorStop(1, cor); c.fillStyle = g; c.fillRect(x, by - h, bw, h + 80);
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, by - h, bw, 1);
        if (hh > 0.55) { c.fillStyle = cor; c.fillRect(x + bw * 0.3, by - h - 6, bw * 0.4, 6); c.strokeStyle = cor; c.lineWidth = 1; c.beginPath(); c.moveTo(x + bw / 2, by - h - 6); c.lineTo(x + bw / 2, by - h - 22); c.stroke();
          const pis = Math.sin(t * 3 + id) > 0.2; if (pis) { const gl = c.createRadialGradient(x + bw / 2, by - h - 22, 0, x + bw / 2, by - h - 22, 6); gl.addColorStop(0, 'rgba(255,60,60,.9)'); gl.addColorStop(1, 'rgba(255,60,60,0)'); c.fillStyle = gl; c.fillRect(x + bw / 2 - 6, by - h - 28, 12, 12); } }
        if (janela) for (let wy = by - h + 6; wy < by; wy += 10) for (let wx = x + 4; wx < x + larg - 12; wx += 8)
          if (hash(wx + id * 7, wy) > 0.45 && hash(wx, wy + Math.floor(t * 0.3)) > 0.08) { c.fillStyle = 'rgba(255,200,90,.18)'; c.fillRect(wx - 1.5, wy - 1.5, 7, 8); c.fillStyle = janela; c.fillRect(wx, wy, 4, 5); }
        if (neon && hh > 0.4) { const nc = ['#ff4ad8', '#40f0ff', '#ffe040'][id % 3 | 0] || '#ff4ad8', ny = by - h + 14, fl = Math.sin(t * 9 + id) > -0.8 ? 1 : 0.3;
          c.save(); c.globalAlpha = fl; c.shadowColor = nc; c.shadowBlur = 8; c.strokeStyle = nc; c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(x + 6, ny, bw - 16, 8, 3) : c.rect(x + 6, ny, bw - 16, 8); c.stroke(); c.restore(); }
      }
    };
    camada(0.08, '#2a2c64', '#3a3c7a', null, H - 30, 40, 120, 5, false);
    camada(0.15, '#1a1a44', '#2a2a5c', '#c8a040', H - 20, 50, 110, 3, false);
    camada(0.4, '#221e4a', '#3a3270', '#ffd860', H - 10, 70, 90, 7, true);
  } else if (tema === 'fabrica') {
    const off = mod(camX * 0.15, 90);
    for (let x = -off - 90; x < W + 90; x += 90) {
      const by = H + py(0.2);
      c.fillStyle = '#3a2418'; c.fillRect(x, by - 120, 60, 130); c.fillStyle = 'rgba(255,140,60,.12)'; c.fillRect(x, by - 120, 60, 2);
      const gch = c.createLinearGradient(x + 38, 0, x + 54, 0); gch.addColorStop(0, '#5a3424'); gch.addColorStop(1, '#2a1810'); c.fillStyle = gch;
      c.beginPath(); c.moveTo(x + 36, by - 110); c.lineTo(x + 40, by - 172); c.lineTo(x + 52, by - 172); c.lineTo(x + 56, by - 110); c.fill();
      c.fillStyle = '#c03020'; c.fillRect(x + 39.5, by - 160, 13, 3); c.fillRect(x + 39, by - 148, 14, 3);
      for (let k = 0; k < 7; k++) { const s = (t * 10 + k * 10) % 70, r = 5 + s / 4; c.fillStyle = `rgba(110,90,85,${Math.max(0, 0.45 - s / 160)})`; c.beginPath(); c.arc(x + 46 + Math.sin(k + t * 0.7) * 4 - s / 3, by - 176 - s, r, 0, 7); c.fill(); }
      for (let k = 0; k < 4; k++) { const on = Math.sin(t * 4 + k + x) > 0, wx = x + 8 + k * 12, wy = by - 100;
        if (on) { const gl = c.createRadialGradient(wx + 3, wy + 3, 0, wx + 3, wy + 3, 9); gl.addColorStop(0, 'rgba(255,160,50,.5)'); gl.addColorStop(1, 'rgba(255,160,50,0)'); c.fillStyle = gl; c.fillRect(wx - 6, wy - 6, 18, 18); }
        c.fillStyle = on ? '#ffb040' : '#7a3a10'; c.fillRect(wx, wy, 6, 6); }
    }
    const off2 = mod(camX * 0.45, 80);
    // cano horizontal
    { const yy = H - 96 + py(0.5); c.lineCap = 'butt'; c.strokeStyle = '#4a3a34'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); c.strokeStyle = 'rgba(255,190,140,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, yy - 2); c.lineTo(W, yy - 2); c.stroke(); }
    for (let x = -off2 - 80; x < W + 80; x += 80) {
      const by = H - 30 + py(0.5);
      c.fillStyle = '#4a3a34'; c.fillRect(x, by - 60, 8, 90); c.fillStyle = '#6a5448'; c.fillRect(x, by - 60, 2, 90);
      c.fillStyle = '#5a4a40'; c.fillRect(x, by - 62, 80, 8); c.fillStyle = '#8a7060'; c.fillRect(x, by - 62, 80, 1.5);
      c.fillStyle = '#3a2c26'; c.fillRect(x + 6, by - 72, 4, 10);
      const cx = x + 40, cy = by - 20, a = t * 1.5 * (hash(Math.round((x + off2 + camX * 0.45) / 80), 1) > 0.5 ? 1 : -1);
      engrenagem(c, cx, cy, 16, 12, 10, a);
      // luz de alerta
      const pa = 0.5 + Math.sin(t * 5 + x) * 0.5, lx = x + 8, ly = by - 74;
      const gl = c.createRadialGradient(lx, ly, 0, lx, ly, 10); gl.addColorStop(0, `rgba(255,70,30,${pa * 0.8})`); gl.addColorStop(1, 'rgba(255,70,30,0)'); c.fillStyle = gl; c.fillRect(lx - 10, ly - 10, 20, 20);
      c.fillStyle = `rgb(255,${80 + pa * 120 | 0},40)`; c.beginPath(); c.arc(lx, ly, 2.2, Math.PI, 0); c.fill();
    }
  } else {
    // tema desconhecido: céu simples
  }
}
