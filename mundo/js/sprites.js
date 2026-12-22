// sprites.js — tudo desenhado com fillRect. Paletas fortes por tema.
import { W, H, TILE } from './motor.js';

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
const CA = '#d98a3a', CAE = '#a65a1e', CAC = '#f6c787', NAR = '#2a1610', OLH = '#140c08', LIN = '#ec5470';

// st: {estado:'parado'|'correr'|'pular'|'cair'|'parede'|'latir'|'nadar'|'morto', t, dir, forma, sx, sy, piscando}
export function desenhaCaramelo(c, x, y, st) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale((st.dir || 1) * (st.sx || 1), st.sy || 1);
  const t = st.t || 0, e = st.estado;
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
  // orelha caída
  R(c, 3, hy - 1 + Math.min(0, orelha), 3, 2, CAE);
  R(c, 2, hy + 1 + Math.min(0, orelha), 2, 4 + Math.max(0, orelha), CAE);
  c.restore();
}

// ---------------- inimigos ----------------
function olhos(c, x, y, cor = '#fff', pup = '#111') { R(c, x, y, 2, 2, cor); R(c, x + 1, y + 1, 1, 1, pup); }

export function desenhaInimigo(c, en, t) {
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

// Chefões (en.w/h grandes)
export function desenhaChefe(c, en, t) {
  const x = Math.round(en.x + en.w / 2), y = Math.round(en.y + en.h), d = en.dir || 1;
  c.save(); c.translate(x, y); c.scale(d, 1);
  if (en.pisca > 0 && Math.floor(t * 30) % 2) { c.globalAlpha = 0.4; }
  const f = Math.floor(t * 8) % 2;
  if (en.modelo === 'gato') {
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

// ---------------- itens ----------------
export function desenhaOsso(c, x, y, t, dourado = false) {
  const b = Math.round(Math.sin(t * 4 + x * 0.1) * 1.5);
  const cor = dourado ? '#ffd23a' : '#fff6e0', esc = dourado ? '#c08a10' : '#c8b89a';
  y += b;
  if (dourado) {
    const k = Math.floor(t * 6) % 4;
    R(c, x + 1 + k * 3, y + 1, 1, 1, '#fff');
    c.fillStyle = 'rgba(255,220,80,.25)'; c.fillRect(x - 1, y + 1, 18, 14);
  }
  R(c, x + 4, y + 7, 8, 3, cor); R(c, x + 4, y + 9, 8, 1, esc);
  R(c, x + 1, y + 5, 4, 3, cor); R(c, x + 1, y + 9, 4, 3, cor); R(c, x + 11, y + 5, 4, 3, cor); R(c, x + 11, y + 9, 4, 3, cor);
  R(c, x + 1, y + 11, 4, 1, esc); R(c, x + 11, y + 11, 4, 1, esc);
}
export function desenhaPernil(c, x, y) {
  R(c, x + 3, y + 4, 9, 8, '#b8562a'); R(c, x + 4, y + 5, 5, 3, '#e08048'); R(c, x + 10, y + 3, 4, 3, '#fff6e0'); R(c, x + 13, y + 2, 2, 2, '#fff6e0'); R(c, x + 3, y + 11, 9, 1, '#7a3018');
}
export function desenhaBola(c, x, y, r = 4) {
  R(c, x - r + 1, y - r, r * 2 - 2, r * 2, '#d8f040'); R(c, x - r, y - r + 1, r * 2, r * 2 - 2, '#d8f040');
  R(c, x - r + 1, y - 1, r * 2 - 2, 1, '#fff'); R(c, x - r + 2, y - r + 1, 2, 2, '#f8ffb0');
}
export function desenhaHidrante(c, x, y, ativo, t) {
  const cor = ativo ? '#ff3a3a' : '#8a3030';
  R(c, x + 4, y + 4, 8, 12, cor); R(c, x + 3, y + 2, 10, 3, cor); R(c, x + 6, y, 4, 2, cor); R(c, x + 2, y + 8, 12, 3, cor);
  R(c, x + 5, y + 5, 2, 10, ativo ? '#ff8a7a' : '#a84a4a');
  if (ativo) { const k = Math.floor(t * 8) % 3; R(c, x + 7, y - 3 - k, 2, 2, '#9ad8ff'); R(c, x + 3 - k, y - 1, 2, 2, '#9ad8ff'); R(c, x + 11 + k, y - 1, 2, 2, '#9ad8ff'); }
}
export function desenhaCasinha(c, x, y, t) {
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

export function desenhaFundo(c, tema, camX, camY, t) {
  const p = pal(tema);
  gradiente(c, p.ceuA, p.ceuB);
  const py = k => Math.round(-camY * k * 0.3);
  if (tema === 'quintal' || tema === 'ceu') {
    R(c, 320 - mod(camX * 0.02, 60), 26, 18, 18, '#fff7c0'); R(c, 318 - mod(camX * 0.02, 60), 28, 22, 14, '#fff7c0');
    for (let i = 0; i < 6; i++) { const x = mod(i * 97 - camX * 0.1 + t * 4, W + 80) - 40, y = 20 + (i * 37 % 50) + py(0.2); R(c, x, y, 30, 8, '#fff'); R(c, x + 6, y - 5, 16, 6, '#fff'); R(c, x + 2, y + 7, 26, 2, '#d8eeff'); }
    if (tema === 'ceu') return;
    for (let x = -8; x < W + 8; x += 4) { const wx = x + camX * 0.25; const h = 40 + Math.sin(wx * 0.02) * 16 + Math.sin(wx * 0.053) * 8; R(c, x, H - 50 - h + py(0.5), 4, h + 60, '#7ecf6a'); }
    for (let x = -8; x < W + 8; x += 4) { const wx = x + camX * 0.5; const h = 20 + Math.sin(wx * 0.035) * 10; R(c, x, H - 30 - h + py(0.8), 4, h + 60, '#4caa48'); }
    const off = mod(camX * 0.5, 24);
    for (let x = -off; x < W; x += 24) { R(c, x, H - 46 + py(0.8), 4, 30, '#f4e8d0'); R(c, x + 1, H - 48 + py(0.8), 2, 2, '#f4e8d0'); }
    R(c, 0, H - 40 + py(0.8), W, 3, '#e0d0b0'); R(c, 0, H - 30 + py(0.8), W, 3, '#e0d0b0');
  } else if (tema === 'praia') {
    R(c, 260 - mod(camX * 0.02, 40), 60 + py(0.1), 34, 34, '#fff0a0'); R(c, 256 - mod(camX * 0.02, 40), 64 + py(0.1), 42, 26, '#ffe070');
    const mar = 120 + py(0.3);
    R(c, 0, mar, W, H, '#2aa0d8'); R(c, 0, mar, W, 3, '#8ae0ff');
    for (let i = 0; i < 30; i++) { const x = mod(i * 53 - camX * 0.3 + Math.sin(t + i) * 4, W), y = mar + 8 + (i * 13 % 50); R(c, x, y, 8, 1, '#8ad8ff'); }
    const off = mod(camX * 0.55, 140);
    for (let x = -off - 40; x < W + 40; x += 140) {
      const by = H - 20 + py(0.7);
      for (let k = 0; k < 10; k++) R(c, x + Math.round(Math.sin(k * 0.3) * 4), by - k * 8, 5, 9, '#8a5a30');
      const ty = by - 80, tx = x + 5;
      R(c, tx - 20, ty, 20, 4, '#2a9a3a'); R(c, tx, ty, 22, 4, '#2a9a3a'); R(c, tx - 14, ty + 4, 6, 6, '#2a9a3a'); R(c, tx + 12, ty + 4, 6, 6, '#2a9a3a');
      R(c, tx - 4, ty - 8, 10, 8, '#3ab84a'); R(c, tx - 2, ty + 3, 4, 4, '#6a3a1a');
    }
    R(c, 0, H - 22 + py(0.7), W, 30, '#f0d8a0');
  } else if (tema === 'caverna') {
    for (let i = 0; i < 40; i++) { const x = mod(i * 71 - camX * 0.05, W), y = mod(i * 47 - camY * 0.05, H); if (Math.sin(t * 2 + i) > 0.6) R(c, x, y, 1, 1, '#c0a0ff'); }
    const off = mod(camX * 0.2, 48);
    for (let x = -off - 48; x < W + 48; x += 48) { const h = 20 + hash(Math.floor((x + camX * 0.2) / 48), 1) * 30; for (let k = 0; k < h; k += 4) R(c, x + k / 3, k + py(0.2), 24 - k * 0.6, 4, '#24143e'); }
    const off2 = mod(camX * 0.45, 64);
    for (let x = -off2 - 64; x < W + 64; x += 64) {
      const hh = hash(Math.floor((x + camX * 0.45) / 64), 2), by = H - 10 + py(0.5);
      R(c, x, by - 40 - hh * 30, 30, 80, '#301c52');
      const cy = by - 50 - hh * 30, cor = hh > 0.5 ? '#40e8ff' : '#ff60d0', glow = 0.25 + Math.sin(t * 3 + hh * 9) * 0.1;
      c.fillStyle = `rgba(255,255,255,${glow * 0.3})`; c.fillRect(x + 4, cy - 6, 22, 20);
      R(c, x + 10, cy - 4, 6, 14, cor); R(c, x + 6, cy + 2, 4, 8, cor); R(c, x + 17, cy + 4, 4, 6, cor); R(c, x + 12, cy - 2, 2, 8, '#fff');
    }
  } else if (tema === 'cidade') {
    for (let i = 0; i < 50; i++) { const x = mod(i * 67 - camX * 0.02, W), y = (i * 29) % 110; R(c, x, y, 1, 1, Math.sin(t * 3 + i) > 0.3 ? '#fff' : '#8888cc'); }
    R(c, 300 - mod(camX * 0.01, 30), 24, 20, 20, '#fff8d8'); R(c, 306 - mod(camX * 0.01, 30), 22, 18, 16, p.ceuA);
    const camada = (k, cor, janela, base, larg, alt, sem) => {
      const off = mod(camX * k, larg);
      for (let x = -off - larg; x < W + larg; x += larg) {
        const id = Math.floor((x + camX * k + off) / larg) + sem, hh = hash(id, sem);
        const h = alt * (0.5 + hh * 0.7), by = base + py(k);
        R(c, x, by - h, larg - 6, h + 80, cor);
        for (let wy = by - h + 6; wy < by; wy += 10) for (let wx = x + 4; wx < x + larg - 12; wx += 8)
          if (hash(wx + id * 7, wy) > 0.45) R(c, wx, wy, 4, 5, hash(wx, wy + Math.floor(t * 0.3)) > 0.08 ? janela : cor);
      }
    };
    camada(0.15, '#1a1a40', '#5a5a20', H - 20, 50, 110, 3);
    camada(0.4, '#262250', '#ffd860', H - 10, 70, 90, 7);
  } else if (tema === 'fabrica') {
    const off = mod(camX * 0.15, 90);
    for (let x = -off - 90; x < W + 90; x += 90) {
      const by = H + py(0.2);
      R(c, x, by - 120, 60, 130, '#3a2418'); R(c, x + 40, by - 170, 12, 60, '#3a2418'); R(c, x + 38, by - 172, 16, 4, '#5a3424');
      for (let k = 0; k < 5; k++) { const s = (t * 10 + k * 14) % 70; c.fillStyle = `rgba(120,100,90,${0.4 - s / 200})`; c.fillRect(x + 42 + Math.sin(k + t) * 4 - s / 6, by - 180 - s, 10 + s / 5, 8); }
      for (let k = 0; k < 4; k++) R(c, x + 8 + k * 12, by - 100, 6, 6, Math.sin(t * 4 + k + x) > 0 ? '#ff9a30' : '#7a3a10');
    }
    const off2 = mod(camX * 0.45, 80);
    for (let x = -off2 - 80; x < W + 80; x += 80) {
      const by = H - 30 + py(0.5);
      R(c, x, by - 60, 8, 90, '#4a3a34'); R(c, x, by - 62, 80, 8, '#5a4a40'); R(c, x + 2, by - 60, 76, 2, '#7a6458');
      const cx = x + 40, cy = by - 20, a = t * 1.5 * (hash(x, 1) > 0.5 ? 1 : -1);
      for (let k = 0; k < 8; k++) { const ang = a + k * Math.PI / 4; R(c, cx + Math.cos(ang) * 14 - 3, cy + Math.sin(ang) * 14 - 3, 6, 6, '#5a4a40'); }
      R(c, cx - 11, cy - 11, 22, 22, '#5a4a40'); R(c, cx - 4, cy - 4, 8, 8, '#2a1a14');
    }
  } else {
    // tema desconhecido: céu simples
  }
}
