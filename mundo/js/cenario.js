// cenario.js — tiles (autotile) e fundos em pixel art do pacote Sunny Land (CC0, ansimuz).
// Usado por sprites.js quando artePronta(); se a arte não carregou, sprites.js cai no desenho em código.
import { W, H } from './motor.js';
import { IMG, artePronta, tingida, TOM } from './arte.js';

const T = 16;
const mod = (a, n) => ((a % n) + n) % n;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const tom = tema => TOM[tema] || null;
const ts = tema => tingida('tileset', tom(tema));
const r = Math.round;

// meio-tile: copia a metade (lado 0 = esquerda, 1 = direita) do tile (cx,cy) do tileset
function meia(c, img, cx, cy, lado, x, y) {
  c.drawImage(img, cx * T + lado * 8, cy * T, 8, T, x + lado * 8, y, 8, T);
}
function tile(c, img, cx, cy, x, y) { c.drawImage(img, cx * T, cy * T, T, T, x, y, T, T); }

// conjuntos de autotile: [esquerda, direita] por linha (topo, meio, base, flutuante)
const LINHA = { topo: [[1, 1], [5, 1]], meio: [[1, 3], [5, 3]], base: [[1, 5], [5, 5]], solta: [[15, 14], [19, 14]] };

// Desenha o tile; retorna true se desenhou com a arte (senão sprites.js usa o fallback).
export function tileArte(c, ch, x, y, tx, ty, tema, vizinho, t, extra) {
  if (NOVOS.has(ch) && tileNovo(c, ch, r(x), r(y), tx, ty, tema, t, extra)) return true;
  if (!artePronta()) return false;
  c.imageSmoothingEnabled = false;
  x = r(x); y = r(y);
  const img = ts(tema), h = hash(tx, ty), qual = extra && extra.ch ? extra.ch : null;
  switch (ch) {
    case '#': {
      const cima = vizinho(tx, ty - 1), baixo = vizinho(tx, ty + 1) || (extra && extra.alt && ty + 1 >= extra.alt), esq = vizinho(tx - 1, ty), dir = vizinho(tx + 1, ty);
      if (tema === 'cidade' || tema === 'fabrica') { // telhados/estrutura: moldura de madeira (cidade) ou chapas (fábrica)
        const cx = esq ? (dir ? 17 : 19) : (dir ? 15 : 17), cy = !cima ? 7 : !baixo ? 11 : 9;
        if (cy === 9 && esq && dir) tile(c, img, 17, 9, x, y);
        else if (!esq && !dir) { meia(c, img, 15, cy, 0, x, y); meia(c, img, 19, cy, 1, x, y); }
        else tile(c, img, cx, cy, x, y);
        if (tema === 'cidade' && cima && esq && dir && vizinho(tx, ty + 1) && h < 0.22) { // janelinha acesa
          const on = Math.floor(t * 0.5 + h * 9) % 6 !== 0;
          c.fillStyle = '#20142a'; c.fillRect(x + 4, y + 4, 8, 8);
          c.fillStyle = on ? '#ffd860' : '#7a5a30'; c.fillRect(x + 5, y + 5, 6, 6);
          c.fillStyle = '#20142a'; c.fillRect(x + 7, y + 5, 2, 6); c.fillRect(x + 5, y + 7, 6, 2);
        }
        return true;
      }
      let L;
      if (!cima && !baixo) L = LINHA.solta;
      else if (!cima) L = LINHA.topo;
      else if (!baixo) L = LINHA.base;
      else L = LINHA.meio;
      // interior profundo: terra escura com pedrinhas
      if (L === LINHA.meio && esq && dir && vizinho(tx - 1, ty - 1) && vizinho(tx + 1, ty - 1)) {
        if (vizinho(tx, ty - 2)) {
          if (h < 0.1) tile(c, img, 5, 7, x, y); else if (h < 0.18) tile(c, img, 7, 7, x, y); else tile(c, img, 3, 3, x, y);
        } else if (h < 0.5) tile(c, img, 7, 1, x, y);
        else tile(c, img, 7, 3, x, y);
        return true;
      }
      // cada metade escolhe a borda: lado aberto usa o tile de borda daquele lado, fechado usa o do lado oposto (sem contorno)
      const fonteE = esq ? L[1] : L[0], fonteD = dir ? L[0] : L[1];
      meia(c, img, fonteE[0], fonteE[1], 0, x, y);
      meia(c, img, fonteD[0], fonteD[1], 1, x, y);
      // decoração rente ao chão (atrás dos personagens), só sobre chão plano e com espaço livre acima
      if (!cima && qual && qual(tx, ty - 1) === '.') decoChao(c, img, x, y, tx, ty, tema, h, qual, vizinho);
      return true;
    }
    case 'B': {
      const b = tingida('block', tom(tema)); c.drawImage(b, x, y); return true;
    }
    case '=': {
      const b = tingida('crate', tom(tema)); c.drawImage(b, x, y); return true;
    }
    case 'u': {
      const b = tingida('block', { dh: 0, ds: 0.4, dl: -0.12 }); c.drawImage(b, x, y); return true;
    }
    case '?': case '!': {
      const b = ch === '?' ? tingida('crate', { dh: 12, ds: 1.25, dl: 0.1 }) : tingida('block', { dh: 170, ds: 1.6, dl: 0.08 });
      c.drawImage(b, x, y);
      const pulso = Math.floor(t * 4 + tx) % 4 === 0;
      const cor = pulso ? '#ffffff' : (ch === '?' ? '#ffe9a0' : '#c8f6ff'), sombra = '#2b1a2e';
      const px = (dx, dy, w, hh) => { c.fillStyle = sombra; c.fillRect(x + dx + 1, y + dy + 1, w, hh); };
      const pc = (dx, dy, w, hh) => { c.fillStyle = cor; c.fillRect(x + dx, y + dy, w, hh); };
      const glifo = ch === '?' ? [[6, 3, 4, 1], [5, 4, 1, 2], [10, 4, 1, 3], [8, 7, 2, 1], [7, 8, 2, 2], [7, 11, 2, 2]] : [[7, 3, 2, 7], [7, 11, 2, 2]];
      for (const g of glifo) px(...g);
      for (const g of glifo) pc(...g);
      return true;
    }
    case '-': {
      const pl = IMG.platformLong, e = qual && qual(tx - 1, ty) === '-', d = qual && qual(tx + 1, ty) === '-';
      const im = tingida('platformLong', tom(tema)) || pl;
      if (!e && !d) { c.drawImage(im, 0, 0, 8, T, x, y, 8, T); c.drawImage(im, 24, 0, 8, T, x + 8, y, 8, T); }
      else if (!e) c.drawImage(im, 0, 0, T, T, x, y, T, T);
      else if (!d) c.drawImage(im, 16, 0, T, T, x, y, T, T);
      else c.drawImage(im, 8, 0, T, T, x, y, T, T);
      return true;
    }
    case '^': {
      const sp = tingida('spikes', tom(tema));
      c.drawImage(sp, x, y + 6); c.drawImage(sp, 0, 0, 1, 10, x + 15, y + 6, 1, 10);
      return true;
    }
  }
  return false;
}

// tufos de grama, cogumelos, pedrinhas e arbustos rentes ao chão
function decoChao(c, img, x, y, tx, ty, tema, h, qual, vizinho) {
  const plano = vizinho(tx - 1, ty) && vizinho(tx + 1, ty) && !vizinho(tx - 1, ty - 1) && !vizinho(tx + 1, ty - 1);
  const k = hash(tx * 7 + 3, ty * 13);
  if (tema === 'cidade' || tema === 'fabrica') return;
  if (k < 0.16) tile(c, img, k < 0.08 ? 1 : 3, 7, x, y - T);          // tufo de grama
  else if (k < 0.2 && IMG.shrooms) c.drawImage(tingida('shrooms', tom(tema)), x, y - 15);
  else if (k < 0.24 && IMG.rock) c.drawImage(tingida('rock', tom(tema)), x - 6, y - 15);
  else if (k < 0.3 && plano && IMG.bush && tema !== 'caverna' && qual(tx - 1, ty - 1) === '.' && qual(tx + 1, ty - 1) === '.') c.drawImage(tingida('bush', tom(tema)), x - 15, y - 28);
  else if (k < 0.33 && tema === 'caverna' && IMG.skulls) c.drawImage(IMG.skulls, x, y - 10);
}

export function plataformaArte(c, pl, tema, t) {
  if (!artePronta()) return false;
  c.imageSmoothingEnabled = false;
  const im = tingida('platformLong', tom(tema)), x = r(pl.x), y = r(pl.y);
  const w = Math.max(16, pl.w || 16);
  const tremor = pl.tipo === 'F' && pl.timer > 0 ? Math.round(Math.sin(t * 80)) : 0;
  c.drawImage(im, 0, 0, 8, T, x + tremor, y, 8, T);
  for (let i = 8; i < w - 8; i += 16) { const ww = Math.min(16, w - 8 - i); c.drawImage(im, 8, 0, ww, T, x + i + tremor, y, ww, T); }
  c.drawImage(im, 24, 0, 8, T, x + w - 8 + tremor, y, 8, T);
  return true;
}

export function casaArte(c, x, y, t) {
  if (!artePronta() || !IMG.house) return false;
  c.imageSmoothingEnabled = false;
  const im = IMG.house, bx = r(x + 8 - im.width / 2), by = r(y + 16 - im.height);
  c.drawImage(im, bx, by);
  // luz quente na janela
  const a = 0.25 + Math.sin(t * 2) * 0.1;
  c.fillStyle = `rgba(255,210,110,${a})`; c.fillRect(bx + 27, by + 30, 16, 20);
  return true;
}

// ---------------- fundos ----------------
// cada mundo: céu (back.png tingido ou céu em código), colinas (middle.png) em 2 profundidades, e props em parallax
const FUNDO = {
  quintal: { ceu: null, morroL: { dh: 60, ds: 0.45, dl: 0.24 }, morroP: { dh: 20, ds: 0.9, dl: 0.04 }, props: ['tree', 'bush', 'pine', 'tree', 'bush'], tomP: { dl: -0.02 } },
  praia: { ceu: null, morroL: null, morroP: { dh: 25, ds: 0.8, dl: 0.12 }, props: ['palm', 'bush', 'palm', 'rock2'], tomP: null, mar: true },
  caverna: { ceu: 'code', morroL: { dh: 90, ds: 0.4, dl: -0.25, noite: 1 }, morroP: { dh: 80, ds: 0.5, dl: -0.2, noite: 0.8 }, props: ['rock1', 'rock2', 'rock1'], tomP: { dh: 230, ds: 0.6, dl: -0.12, noite: 0.5 } },
  cidade: { ceu: 'code', morroL: { dh: 40, ds: 0.5, dl: -0.05, noite: 0.9 }, morroP: null, props: ['house', 'bigHouse', 'woodenHouse', 'pine', 'strawHouse'], tomP: { dh: -10, ds: 0.5, dl: -0.06, noite: 0.75 }, janelas: true },
  fabrica: { ceu: 'code', morroL: { dh: -165, ds: 0.3, dl: -0.3, noite: 0.5 }, morroP: null, props: ['woodenHouse', 'rock2', 'crankUp', 'rock1'], tomP: { dh: -15, ds: 0.5, dl: -0.14, noite: 0.3 } },
};

function faixa(c, img, k, camX, y) {
  if (!img) return;
  const w = img.width, o = mod(r(camX * k), w);
  for (let x = -o; x < W; x += w) c.drawImage(img, x, r(y));
}

// retorna true se desenhou o fundo com a arte. ceuCode: função que desenha o céu em código (cidade/caverna/fábrica)
export function fundoArte(c, tema, camX, camY, t, ceuCode) {
  if (!artePronta()) return false;
  // caverna e fábrica: o middle.png (selva com palmeiras) não combina; usa os fundos temáticos em código
  if (tema === 'caverna' || tema === 'fabrica') return false;
  const f = FUNDO[tema]; if (!f) return false;
  c.imageSmoothingEnabled = false;
  const py = k => -Math.round(camY * k);
  // céu
  if (f.ceu === 'code') ceuCode();
  else {
    const b = IMG.back, o = mod(r(camX * 0.03 + t * 2), b.width), yb = -20 + py(0.02);
    for (let x = -o; x < W; x += b.width) c.drawImage(b, x, yb);
  }
  // colinas
  if (f.morroL) faixa(c, tingida('middle', f.morroL), 0.12, camX + 60, H - 150 + py(0.04));
  if (f.morroP) faixa(c, tingida('middle', f.morroP), 0.25, camX, H - 120 + py(0.08));
  // props em parallax (plano médio), espaçados por hash determinístico
  const k = 0.45, slot = 96, base = H - 18 + py(0.15);
  const ox = camX * k, i0 = Math.floor((ox - 140) / slot), i1 = Math.floor((ox + W + 140) / slot);
  for (let i = i0; i <= i1; i++) {
    const hh = hash(i, 77); if (hh < 0.25) continue;
    const chave = f.props[Math.floor(hash(i, 78) * f.props.length)], im = tingida(chave, f.tomP);
    if (!im) continue;
    const x = r(i * slot + hash(i, 79) * 40 - ox - im.width / 2);
    c.drawImage(im, x, r(base - im.height));
    if (f.janelas && chave !== 'pine') { // janelas acesas nas casas à noite
      c.fillStyle = 'rgba(255,200,90,0.55)';
      for (let j = 0; j < 3; j++) if (hash(i, 80 + j + Math.floor(t * 0.2)) > 0.35) c.fillRect(x + r(im.width * (0.25 + j * 0.22)), r(base - im.height * 0.42), 4, 5);
    }
  }
  // névoa de profundidade na base, para separar fundo e jogo
  const g = c.createLinearGradient(0, H - 60, 0, H);
  const nev = { quintal: '120,180,120', praia: '255,220,170', caverna: '40,10,60', cidade: '20,20,50', fabrica: '60,25,15' }[tema];
  g.addColorStop(0, `rgba(${nev},0)`); g.addColorStop(1, `rgba(${nev},0.35)`); c.fillStyle = g; c.fillRect(0, H - 60, W, 60);
  return true;
}

// ---------- tiles dos poderes (P4): desenhados em código, no estilo Sunny Land ----------
// d terra fofa · X parede rachada · t fresta (teto baixo) · i gelo · S sino · | portão (só se extra.portao) · v vento
const NOVOS = new Set(['d', 'X', 't', 'i', 'S', '|', 'v']);
const OUT = '#2b1a2e'; // contorno escuro da paleta Sunny Land
function px(c, cor, x, y, w, h) { c.fillStyle = cor; c.fillRect(x, y, w, h); }
const mesmo = (extra, tx, ty, ch) => !!(extra && extra.ch && extra.ch(tx, ty) === ch);

export function tileNovo(c, ch, x, y, tx, ty, tema, t, extra) {
  const h = hash(tx, ty);
  switch (ch) {
    case 'd': { // terra fofa: marrom granulado, solta, com torrões e minhocas de luz
      const cima = mesmo(extra, tx, ty - 1, 'd'), esq = mesmo(extra, tx - 1, ty, 'd'), dir = mesmo(extra, tx + 1, ty, 'd'), baixo = mesmo(extra, tx, ty + 1, 'd');
      px(c, '#7a4a2a', x, y, 16, 16);
      for (let i = 0; i < 22; i++) { // grãos
        const a = hash(tx * 31 + i, ty * 17 - i), b = hash(tx * 7 - i, ty * 13 + i * 3);
        px(c, a < 0.45 ? '#5a3220' : a < 0.8 ? '#9a643a' : '#b8804a', x + ((a * 97) | 0) % 15, y + ((b * 89) | 0) % 15, 1 + (a > 0.9), 1);
      }
      if (h > 0.55) { px(c, '#5a3220', x + 4 + (h * 6 | 0), y + 9, 4, 3); px(c, '#9a643a', x + 4 + (h * 6 | 0), y + 9, 3, 1); }
      if (!cima) { // topo afofado, com ondinhas de terra
        px(c, OUT, x, y, 16, 1);
        for (let i = 0; i < 16; i += 4) { px(c, '#b8804a', x + i, y + 1, 3, 1); px(c, '#9a643a', x + i + 1, y + 2, 3, 1); }
      }
      if (!esq) px(c, OUT, x, y, 1, 16);
      if (!dir) px(c, OUT, x + 15, y, 1, 16);
      if (!baixo) px(c, '#4a2818', x, y + 15, 16, 1);
      return true;
    }
    case 'X': { // pedra com rachaduras (convida a quebrar)
      px(c, OUT, x, y, 16, 16);
      px(c, '#8a8494', x + 1, y + 1, 14, 14);
      px(c, '#a8a2b2', x + 1, y + 1, 14, 2); px(c, '#a8a2b2', x + 1, y + 1, 2, 13);
      px(c, '#6a6474', x + 1, y + 13, 14, 2); px(c, '#6a6474', x + 13, y + 1, 2, 14);
      // rachaduras em zigue-zague (variam por tile)
      const k = (h * 4) | 0, cr = '#3a3040';
      const zig = [[7, 1], [6, 3], [8, 5], [7, 7], [5, 9], [6, 11], [4, 13]];
      for (const [zx, zy] of zig) px(c, cr, x + ((zx + k) % 12) + 1, y + zy, 1, 2);
      px(c, cr, x + 9, y + 6, 4, 1); px(c, cr, x + 12, y + 7, 1, 2); px(c, cr, x + 3, y + 4, 3, 1);
      px(c, '#d0cada', x + 10, y + 5, 2, 1); // lascas claras
      if (Math.floor(t * 1.5 + h * 7) % 5 === 0) px(c, '#fff0c0', x + ((k + 7) % 12) + 2, y + 7, 1, 1); // poeirinha caindo
      return true;
    }
    case 't': { // fresta: laje de teto baixo com franja de raízes; embaixo, vão escuro onde só cão baixinho passa
      px(c, 'rgba(20,10,30,0.35)', x, y + 7, 16, 9);
      px(c, OUT, x, y, 16, 7);
      px(c, '#6a4a3a', x, y, 16, 5); px(c, '#8a6448', x, y, 16, 2);
      for (let i = 0; i < 4; i++) px(c, '#4a3228', x + 2 + i * 4 + ((h * 3) | 0) % 2, y + 3, 2, 1);
      for (let i = 0; i < 8; i++) { // franja balançando
        const l = 2 + ((hash(tx * 8 + i, ty) * 4) | 0), bal = Math.round(Math.sin(t * 2 + i + tx) * 0.6);
        px(c, i % 3 ? '#3f8a3a' : '#a86a3a', x + i * 2 + bal, y + 7, 1, l);
      }
      return true;
    }
    case 'i': { // gelo azul-claro com brilho correndo
      const resta = extra && extra.gelo ? extra.gelo(tx, ty) : null;
      const pisca = resta != null && resta < 0.8 && Math.floor(t * 12) % 2;
      px(c, '#3a6a9a', x, y, 16, 16);
      px(c, pisca ? '#e0f6ff' : '#9ad8f4', x + 1, y + 1, 14, 14);
      px(c, '#c8f0ff', x + 1, y + 1, 14, 3); px(c, '#6ab0dc', x + 1, y + 12, 14, 3);
      px(c, '#ffffff', x + 2, y + 1, 5, 1);
      px(c, '#6ab0dc', x + 4 + ((h * 5) | 0), y + 6, 5, 1); px(c, '#6ab0dc', x + 9, y + 7, 1, 3);
      const fase = (t * 0.8 + tx * 0.13) % 2; // brilho diagonal que atravessa
      if (fase < 1) { const bx = Math.round(fase * 20) - 2; for (let i = 0; i < 3; i++) if (bx + i >= 1 && bx + i < 14) px(c, '#ffffff', x + bx + i, y + 10 - i * 3, 1, 3); }
      if (resta != null && resta < 1.2) { px(c, '#3a6a9a', x + 5, y + 4, 1, 6); px(c, '#3a6a9a', x + 6, y + 9, 4, 1); }
      return true;
    }
    case 'S': { // sino dourado num suporte de madeira; balança quando toca
      const bal = extra && extra.sino ? extra.sino(tx, ty) : 0;
      px(c, OUT, x, y, 16, 3); px(c, '#8a5a32', x + 1, y, 14, 2);
      c.save(); c.translate(x + 8, y + 2); c.rotate(Math.sin(bal * 18) * 0.5 * bal);
      px(c, OUT, -1, 0, 2, 2);
      px(c, OUT, -5, 2, 10, 10); px(c, OUT, -7, 10, 14, 3);
      px(c, '#e0a020', -4, 2, 8, 9); px(c, '#e0a020', -6, 10, 12, 2);
      px(c, '#ffd84a', -3, 3, 3, 7); px(c, '#fff4b0', -2, 3, 1, 4);
      px(c, '#a86a10', 3, 4, 1, 7);
      px(c, OUT, -1, 12, 3, 2); px(c, '#c88a20', 0, 12, 1, 1); // badalo
      c.restore();
      if (Math.floor(t * 2 + h * 5) % 6 === 0) px(c, '#ffffff', x + 5, y + 6, 1, 1);
      return true;
    }
    case '|': { // portão levadiço de grade (só nas fases com sino): recolhe para cima, como uma única peça
      const P = extra && extra.portao; if (!P) return false;
      let idx = 0, n = 1;
      while (mesmo(extra, tx, ty - idx - 1, '|')) idx++;
      while (mesmo(extra, tx, ty + n - idx, '|')) n++;
      const vis = Math.max(0, Math.min(16, Math.round(n * 16 * (1 - (P.abertura || 0))) - idx * 16));
      if (idx === 0) { px(c, OUT, x - 1, y - 3, 18, 4); px(c, '#6a6474', x, y - 2, 16, 2); px(c, '#a8a2b2', x, y - 2, 16, 1); }
      if (vis > 0) {
        for (let i = 0; i < 4; i++) { px(c, OUT, x + 1 + i * 4, y, 3, vis); px(c, '#5a6274', x + 2 + i * 4, y, 1, vis); }
        for (const cy of [5, 13]) if (cy + 2 <= vis) { px(c, OUT, x, y + cy - 1, 16, 3); px(c, '#7a8294', x, y + cy, 16, 1); }
        const fim = idx * 16 + vis >= n * 16 || vis < 16;
        if (fim) for (let i = 0; i < 4; i++) { px(c, OUT, x + 1 + i * 4, y + vis - 1, 3, 2); px(c, '#c8ccd8', x + 2 + i * 4, y + vis - 1, 1, 2); } // pontas
      }
      if (P.aviso && idx === 0) px(c, Math.floor(t * 8) % 2 ? '#ffd040' : '#ff6040', x + 7, y - 2, 2, 2);
      return true;
    }
    case 'v': { // corrente de vento: coluna clara com riscos e fiapos subindo
      c.fillStyle = 'rgba(210,245,255,0.16)'; c.fillRect(x, y, 16, 16);
      for (let i = 0; i < 4; i++) {
        const sx = x + 1 + ((hash(tx * 4 + i, 7) * 13) | 0), off = (t * 80 + hash(ty, i) * 16 + i * 4) % 16;
        const yy = y + 16 - off, ond = Math.round(Math.sin(t * 5 + i + ty) * 1.2);
        c.fillStyle = `rgba(245,252,255,${0.55 + 0.3 * Math.sin(t * 3 + i)})`;
        c.fillRect(sx + ond, yy, 1, Math.min(5, y + 16 - yy));
      }
      if (h > 0.55) { const off = (t * 45 + h * 30) % 16; c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(x + 7 + Math.round(Math.sin(t * 3 + h * 9) * 4), y + 15 - off, 2, 1); } // folhinha
      if (!mesmo(extra, tx, ty - 1, 'v')) { // boca da corrente: setinha subindo
        const k = (t * 2) % 1, yy = y + 4 - Math.round(k * 6); c.fillStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
        c.fillRect(x + 7, yy, 2, 1); c.fillRect(x + 6, yy + 1, 1, 1); c.fillRect(x + 9, yy + 1, 1, 1);
      }
      return true;
    }
  }
  return false;
}
