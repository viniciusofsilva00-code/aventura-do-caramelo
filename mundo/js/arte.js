// Arte em sprite sheets (pacote Sunny Land, CC0 — veja arte/CREDITOS.md).
// Carrega as imagens uma vez, gera variações de cor em cache (paleta por cão, tom por mundo)
// e expõe utilitários de desenho. Tudo cai para a arte desenhada em código enquanto não carregou.

import { folhaCanvas, metaCao } from './caesPixel.js';

const BASE = new URL('../arte/sunnyland/', import.meta.url);
export const ARQS = {
  tileset: 'Layers/tileset.png', back: 'Layers/back.png', middle: 'Layers/middle.png',
  foxy: 'Actors/foxy.png', opossum: 'Actors/opossum.png', frog: 'Actors/frog.png', eagle: 'Actors/eagle-attack.png',
  morte: 'FX/enemy-deadth.png', brilho: 'FX/item-feedback.png', gem: 'Items/gem.png', cherry: 'Items/cherry.png',
  bush: 'Props/bush.png', tree: 'Props/tree.png', pine: 'Props/pine.png', palm: 'Props/palm.png', house: 'Props/house.png',
  rock: 'Props/rock.png', rock1: 'Props/rock-1.png', rock2: 'Props/rock-2.png', shrooms: 'Props/shrooms.png',
  sign: 'Props/sign.png', crate: 'Props/crate.png', bigCrate: 'Props/big-crate.png', block: 'Props/block.png',
  blockBig: 'Props/block-big.png', faceBlock: 'Props/face-block.png', platformLong: 'Props/platform-long.png',
  smallPlatform: 'Props/small-platform.png', spikes: 'Props/spikes.png', spikesTop: 'Props/spikes-top.png',
  skulls: 'Props/skulls.png', door: 'Props/door.png', doorOpen: 'Props/door-opened.png', crankUp: 'Props/crank-up.png',
  crankDown: 'Props/crank-down.png', woodenHouse: 'Props/wooden-house.png', strawHouse: 'Props/straw-house.png',
  treeHouse: 'Props/tree-house.png', bigHouse: 'Props/big-house.png', plantHouse: 'Props/plant-house.png',
};

export const IMG = {};
let _pronto = false;
export const artePronta = () => _pronto;

export function carregaArte() {
  if (typeof Image === 'undefined') return Promise.resolve(false);
  const ps = Object.entries(ARQS).map(([k, p]) => new Promise(res => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; res(true); };
    im.onerror = () => res(false);
    im.src = new URL(p, BASE).href;
  }));
  return Promise.all(ps).then(r => { _pronto = r.every(Boolean); return _pronto; });
}
if (typeof Image !== 'undefined') carregaArte();

// ---------------- cor ----------------
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

function processa(img, fn) {
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] === 0) continue;
    const r = fn(a[i], a[i + 1], a[i + 2]);
    if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; }
  }
  g.putImageData(d, 0, 0);
  return cv;
}

const cache = new Map();
// Tom geral (mundo): desloca matiz/saturação/luz de todos os pixels. t = {dh, ds (mult), dl (soma), noite (0..1)}
export function tingida(chave, t) {
  const img = IMG[chave]; if (!img) return null;
  const k = chave + '|t|' + JSON.stringify(t);
  if (!cache.has(k)) cache.set(k, (!t || (!t.dh && !t.ds && !t.dl && !t.noite)) ? img : processa(img, (r, g, b) => {
    let [h, s, l] = rgb2hsl(r, g, b);
    h += t.dh || 0; s = clamp01(s * (t.ds ?? 1)); l = clamp01(l + (t.dl || 0));
    let o = hsl2rgb(h, s, l);
    if (t.noite) o = [o[0] * (1 - t.noite * 0.55), o[1] * (1 - t.noite * 0.45), o[2] * (1 - t.noite * 0.15)].map(Math.round);
    return o;
  }));
  return cache.get(k);
}

// Paleta de cão: troca os tons laranja/marrons da raposa por (h, s, lm) do cão; o creme da barriga por (h2, s2, lm2).
// p = {h, s, lm, h2, s2, lm2}
export function recolorida(chave, p) {
  const img = IMG[chave]; if (!img) return null;
  const k = chave + '|p|' + JSON.stringify(p);
  if (!cache.has(k)) cache.set(k, !p ? img : processa(img, (r, g, b) => {
    const [h, s, l] = rgb2hsl(r, g, b);
    if (s > 0.3 && (h < 45 || h > 340) && l > 0.18) {          // pelo laranja/marrom
      return hsl2rgb(p.h, clamp01(s * p.s), clamp01(l * p.lm));
    }
    if (p.h2 !== undefined && l > 0.62 && (h < 60 || s < 0.25)) { // creme/branco (barriga, focinho)
      return hsl2rgb(p.h2, clamp01(s * p.s2), clamp01(l * p.lm2));
    }
    return null;
  }));
  return cache.get(k);
}

// Desenha o quadro (fx, fy) de uma folha com quadros de fw×fh; (x,y) = canto superior esquerdo; espelha se dir < 0.
export function quadro(c, img, fx, fy, fw, fh, x, y, dir = 1) {
  if (!img) return;
  if (dir < 0) {
    c.save(); c.translate(Math.round(x) + fw, Math.round(y)); c.scale(-1, 1);
    c.drawImage(img, fx * fw, fy * fh, fw, fh, 0, 0, fw, fh); c.restore();
  } else c.drawImage(img, fx * fw, fy * fh, fw, fh, Math.round(x), Math.round(y), fw, fh);
}
// Recorta um retângulo arbitrário (sx,sy,sw,sh) da imagem para (x,y).
export function recorte(c, img, sx, sy, sw, sh, x, y, w = sw, h = sh) {
  if (!img) return; c.drawImage(img, sx, sy, sw, sh, Math.round(x), Math.round(y), w, h);
}

// Tons por mundo (ponto de partida; ajuste à vontade).
export const TOM = {
  quintal: null,
  praia: { dh: 22, ds: 0.75, dl: 0.16 },
  caverna: { dh: -105, ds: 0.75, dl: -0.06 },
  cidade: { dh: -10, ds: 0.6, dl: -0.02, noite: 0.55 },
  fabrica: { dh: 190, ds: 0.25, dl: -0.04 },
};

// Paletas dos cães: mapeamento por COR EXATA da foxy.png (6 cores) →
// [0 contorno, 1 sombra da barriga, 2 pelo, 3 luz do pelo, 4 barriga/focinho, 5 olho/bochecha]
// + sombra (cor do rabo escurecida), orelha ('caida'|'pe'), extras por raça.
export const FOXY_PAL = ['#322c43', '#a36f4e', '#b5422d', '#e87838', '#f0b989', '#ffffff'];
export const PALETA_CAO = {
  caramelo: { cores: ['#3a2216', '#d6a46a', '#cf7f2a', '#f0a848', '#fbe2b0', '#ffffff'], rabo: ['#b0661f', '#7e4416'], orelha: 'caida', orelhaCor: '#a85e22' },
  pacoca: { cores: ['#24120a', '#a8683c', '#74391a', '#9a5328', '#c98a58', '#ffe8d0'], rabo: ['#5e2c12', '#3e1a0a'], orelha: 'caida', orelhaCor: '#4e2410' },
  pipoca: { cores: ['#33241c', '#c8a874', '#d6b882', '#ecd4a2', '#f6e8c6', '#ffffff'], rabo: ['#bc9c66', '#8e7048'], orelha: 'pe', mascara: ['#3a2a22', '#5e4636'] },
  floquinho: { cores: ['#4e3e64', '#cabde0', '#e6def2', '#ffffff', '#faf6ff', '#e6def2'], rabo: ['#d4c8e6', '#b0a2ca'], orelha: 'pe' },
  trovao: { cores: ['#120c0a', '#a8682e', '#2a221e', '#4a3c34', '#d8963e', '#ffffff'], rabo: ['#3a302a', '#1a1412'], orelha: 'pe' },
  nevasca: { cores: ['#242a3a', '#c2cee0', '#72829a', '#98a8c0', '#f6f9ff', '#8adcff'], rabo: ['#5e6c84', '#465266'], orelha: 'pe' },
  parafuso: { cores: ['#1a2230', '#5e6e86', '#8494ac', '#c4d0e0', '#a8b6c8', '#40e8ff'], rabo: ['#6a7a92', '#4a586e'], orelha: 'pe', antena: ['#1a2230', '#40e8ff'] },
};

// Versão de cor sólida (silhueta) de uma folha: todos os pixels opacos viram `cor`.
export function solida(chave, cor = '#000') {
  const img = IMG[chave]; if (!img) return null;
  const k = chave + '|s|' + cor;
  if (!cache.has(k)) {
    const v = [parseInt(cor.slice(1, 3), 16), parseInt(cor.slice(3, 5), 16), parseInt(cor.slice(5, 7), 16)];
    cache.set(k, processa(img, () => v));
  }
  return cache.get(k);
}
// Cão pronto: troca exata de cores + retoques de "cachorro" quadro a quadro (folha 33×32), em cache por cão.
// - rabo: pixels creme/sombra à esquerda do primeiro pixel de pelo da linha → cor do corpo (sem ponta branca)
// - orelha caída: apaga as 2 linhas de cima das orelhas, fecha o topo com contorno e pendura 2×3 px para os lados
// - máscara (pug): focinho e orelhas escuros · antena (robô): 1×2 px + ponta ciano sobre a cabeça
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
// Folha da raça em pixel art própria (caesPixel.js); se falhar, cai para a raposa recolorida.
export function caoSprite(id) {
  try { const f = folhaCanvas(id); if (f) return f; } catch (e) { /* fallback abaixo */ }
  return caoSpriteFoxy(id);
}
// Silhueta sólida da folha da raça (cães bloqueados na escolha).
export function caoSolida(id, cor = '#000000') {
  try { const f = folhaCanvas(id, cor); if (f) return f; } catch (e) { /* fallback abaixo */ }
  return solida('foxy', cor);
}
export const caoMeta = id => { try { return metaCao(id); } catch (e) { return null; } };
function caoSpriteFoxy(id) {
  const img = IMG.foxy; if (!img) return null;
  const p = PALETA_CAO[id] || PALETA_CAO.caramelo, k = 'cao|' + id;
  if (cache.has(k)) return cache.get(k);
  const W = img.width, H = img.height, FW = 33, FH = 32;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, W, H), a = d.data;
  const src = FOXY_PAL.map(c => hex(c).join(','));
  // índice (0..5) de cada pixel, -1 = transparente
  const idx = new Int8Array(W * H).fill(-1);
  for (let i = 0; i < W * H; i++) if (a[i * 4 + 3] > 0) idx[i] = src.indexOf(a[i * 4] + ',' + a[i * 4 + 1] + ',' + a[i * 4 + 2]);
  const out = new Array(W * H).fill(null); // cor final (hex) ou null = manter índice
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : idx[y * W + x];
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) { out[y * W + x] = c; if (c === '') idx[y * W + x] = -1; else if (idx[y * W + x] < 0) idx[y * W + x] = 9; } };
  for (let fy = 0; fy * FH < H; fy++) for (let fx = 0; fx * FW < W; fx++) {
    const x0 = fx * FW, y0 = fy * FH;
    let T = -1, minX = 99, maxX = -1;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (at(x0 + x, y0 + y) >= 0) { if (T < 0) T = y; minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
    if (T < 0) continue;
    // rabo
    for (let y = 0; y < FH; y++) {
      let x2 = -1; for (let x = 0; x < FW; x++) if (at(x0 + x, y0 + y) === 2) { x2 = x; break; }
      if (x2 < 0) continue;
      for (let x = 0; x < x2; x++) { const v = at(x0 + x, y0 + y); if (v === 4 || v === 5) put(x0 + x, y0 + y, p.rabo[0]); else if (v === 1) put(x0 + x, y0 + y, p.rabo[1]); }
    }
    // orelhas: segmentos opacos na linha T+2 que tocam a linha T (pontas)
    const ear = [];
    for (let x = 0; x < FW; x++) if (at(x0 + x, y0 + T) >= 0 || at(x0 + x, y0 + T + 1) >= 0) ear.push(x);
    const grupos = [];
    for (const x of ear) { const gg = grupos[grupos.length - 1]; if (gg && x - gg[1] <= 1) gg[1] = x; else grupos.push([x, x]); }
    if (p.mascara) {
      for (const [ga, gb] of grupos) for (let y = T; y < T + 4; y++) for (let x = ga; x <= gb; x++) { const v = at(x0 + x, y0 + y); if (v === 2 || v === 3 || v === 1) put(x0 + x, y0 + y, v === 3 ? p.mascara[1] : p.mascara[0]); }
      for (let y = T; y < Math.min(FH, T + 13); y++) for (let x = maxX - 6; x <= maxX; x++) { const v = at(x0 + x, y0 + y); if (v === 4 || v === 1) put(x0 + x, y0 + y, v === 4 ? p.mascara[1] : p.mascara[0]); if (v === 5) put(x0 + x, y0 + y, p.mascara[1]); }
    }
    if (p.orelha === 'caida' && grupos.length) {
      for (let y = T; y < T + 2; y++) for (let x = 0; x < FW; x++) if (at(x0 + x, y0 + y) >= 0) put(x0 + x, y0 + y, '');
      for (const [ga, gb] of grupos) for (let x = ga; x <= gb; x++) if (at(x0 + x, y0 + T + 2) >= 0) put(x0 + x, y0 + T + 2, p.cores[0]);
      // pendura: orelha de trás para a esquerda, da frente para a direita
      grupos.slice(0, 2).forEach(([ga, gb], i) => {
        const ex = i === 0 ? ga - 1 : gb, ey = T + 3;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) put(x0 + ex + x, y0 + ey + y, p.orelhaCor);
        put(x0 + ex + (i === 0 ? -1 : 2), y0 + ey, p.cores[0]); put(x0 + ex + (i === 0 ? -1 : 2), y0 + ey + 1, p.cores[0]);
        put(x0 + ex, y0 + ey + 3, p.cores[0]); put(x0 + ex + 1, y0 + ey + 3, p.cores[0]);
      });
    }
    if (p.antena && grupos.length) {
      const gs = grupos[grupos.length - 1], ax = Math.max(0, gs[0] - 4);
      let ty = T; for (let y = 0; y < FH; y++) if (at(x0 + ax, y0 + y) >= 0) { ty = y; break; }
      put(x0 + ax, y0 + ty - 1, p.antena[0]); put(x0 + ax, y0 + ty - 2, p.antena[0]); put(x0 + ax, y0 + ty - 3, p.antena[1]);
    }
  }
  const cor = p.cores.map(hex), memo = {};
  for (let i = 0; i < W * H; i++) {
    const o = out[i];
    if (o === '') { a[i * 4 + 3] = 0; continue; }
    let v = null;
    if (o) v = memo[o] || (memo[o] = hex(o)); else if (idx[i] >= 0 && idx[i] < 6) v = cor[idx[i]];
    if (v) { a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = 255; }
  }
  g.putImageData(d, 0, 0);
  cache.set(k, cv);
  return cv;
}
