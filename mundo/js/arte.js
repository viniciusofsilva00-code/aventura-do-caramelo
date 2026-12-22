// Arte em sprite sheets (pacote Sunny Land, CC0 — veja arte/CREDITOS.md).
// Carrega as imagens uma vez, gera variações de cor em cache (paleta por cão, tom por mundo)
// e expõe utilitários de desenho. Tudo cai para a arte desenhada em código enquanto não carregou.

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

// Paletas dos cães (sobre a raposa). Ajuste fino à vontade.
export const PALETA_CAO = {
  caramelo: { h: 28, s: 1.0, lm: 1.05, h2: 40, s2: 0.6, lm2: 1.0 },
  pacoca: { h: 20, s: 0.75, lm: 0.7, h2: 30, s2: 0.6, lm2: 0.95 },
  pipoca: { h: 38, s: 0.55, lm: 1.25, h2: 40, s2: 0.3, lm2: 1.0 },
  floquinho: { h: 40, s: 0.08, lm: 1.75, h2: 40, s2: 0.05, lm2: 1.05 },
  trovao: { h: 25, s: 0.5, lm: 0.45, h2: 30, s2: 0.8, lm2: 0.8 },
  nevasca: { h: 210, s: 0.12, lm: 1.15, h2: 210, s2: 0.1, lm2: 1.05 },
  parafuso: { h: 205, s: 0.35, lm: 1.05, h2: 190, s2: 0.6, lm2: 1.0 },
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
// Paleta de cão + retoques de "cachorro": ponta do rabo sem branco (o branco fica só no focinho/peito).
export function caoSprite(id) {
  const p = PALETA_CAO[id] || PALETA_CAO.caramelo;
  return recolorida('foxy', p);
}
