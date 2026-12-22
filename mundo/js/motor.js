// motor.js — loop, input, cenas com fade, texto em fonte pixel 3x5.
import { audioOn, alternaMudo, atualizaMusica } from './audio.js';

export const W = 384, H = 216, TILE = 16;

const CAMPOS = ['esq', 'dir', 'cima', 'baixo', 'pulo', 'acao', 'start', 'voltar'];
export const Input = {};
for (const c of CAMPOS) { Input[c] = false; Input[c + 'P'] = false; }

const teclas = new Set();
const toque = {};
let anterior = {};

const MAPA_TECLAS = {
  esq: ['ArrowLeft', 'KeyA'], dir: ['ArrowRight', 'KeyD'], cima: ['ArrowUp', 'KeyW'], baixo: ['ArrowDown', 'KeyS'],
  pulo: ['Space', 'KeyZ', 'KeyK'], acao: ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyJ'],
  start: ['Enter', 'NumpadEnter'], voltar: ['Escape', 'Backspace'],
};
const BLOQUEIA = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Backspace', 'Enter']);

let destravado = false;
function destrava() { if (!destravado) { destravado = true; try { audioOn(); } catch (_) {} } }

function lePad() {
  const r = {};
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    const b = i => p.buttons[i] && p.buttons[i].pressed;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    r.esq = r.esq || ax < -0.4 || b(14); r.dir = r.dir || ax > 0.4 || b(15);
    r.cima = r.cima || ay < -0.5 || b(12); r.baixo = r.baixo || ay > 0.5 || b(13);
    r.pulo = r.pulo || b(0); r.acao = r.acao || b(1) || b(2) || b(3);
    r.start = r.start || b(9); r.voltar = r.voltar || b(8);
    if (r.pulo || r.start) destrava();
  }
  return r;
}

function atualizaInput() {
  const pad = lePad();
  for (const c of CAMPOS) {
    const v = MAPA_TECLAS[c].some(k => teclas.has(k)) || !!pad[c] || !!toque[c];
    Input[c] = v;
    Input[c + 'P'] = v && !anterior[c];
    anterior[c] = v;
  }
}

function telaCheia() {
  const el = document.documentElement;
  if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.();
}

function ligaTeclado() {
  addEventListener('keydown', e => {
    destrava();
    if (BLOQUEIA.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyM') alternaMudo();
    if (e.code === 'KeyF') telaCheia();
    teclas.add(e.code);
  });
  addEventListener('keyup', e => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());
}

// ---------------- controles de toque (mobile) ----------------
let editandoToque = false;
const CHAVE_TOQUE = 'caramelo-mundo-toque';
const TOQUE_PADRAO = {
  paisagem: { esq: { x: 9, y: 80, s: 1 }, dir: { x: 22, y: 80, s: 1 }, baixo: { x: 15.5, y: 58, s: .8 },
    acao: { x: 77, y: 82, s: 1 }, pulo: { x: 90, y: 66, s: 1.2 }, start: { x: 50, y: 92, s: 1 } },
  retrato: { esq: { x: 16, y: 72, s: 1.05 }, dir: { x: 42, y: 72, s: 1.05 }, baixo: { x: 29, y: 84, s: .85 },
    acao: { x: 64, y: 82, s: 1 }, pulo: { x: 84, y: 71, s: 1.3 }, start: { x: 50, y: 56, s: 1 } },
};
const clona = o => JSON.parse(JSON.stringify(o));

function ligaToque() {
  const box = document.getElementById('toque');
  if (!box) return;
  const ehToque = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!ehToque) { box.style.display = 'none'; return; }
  document.body.classList.add('toque');
  box.style.display = 'block';
  const cfg = document.getElementById('cfg'), org = document.getElementById('org');
  const tam = document.getElementById('orgTam'), opac = document.getElementById('orgOp');
  const botoes = {};
  for (const el of box.querySelectorAll('[data-b]')) botoes[el.dataset.b] = el;

  let salvo = {};
  try { salvo = JSON.parse(localStorage.getItem(CHAVE_TOQUE) || '{}') || {}; } catch (_) {}
  const layout = { paisagem: { ...clona(TOQUE_PADRAO.paisagem), ...(salvo.paisagem || {}) },
    retrato: { ...clona(TOQUE_PADRAO.retrato), ...(salvo.retrato || {}) }, op: salvo.op ?? 0.6 };
  const orient = () => (innerHeight > innerWidth ? 'retrato' : 'paisagem');
  const grava = () => { try { localStorage.setItem(CHAVE_TOQUE, JSON.stringify(layout)); } catch (_) {} };

  // posiciona em % da tela, respeitando a safe-area (área útil = tela - insets)

  function aplica() {
    const L = layout[orient()];
    const base = Math.max(58, Math.min(92, Math.min(innerWidth, innerHeight) * 0.19));
    box.style.setProperty('--op', layout.op);
    for (const [b, el] of Object.entries(botoes)) {
      const p = L[b];
      el.style.left = `calc(env(safe-area-inset-left) + (100% - env(safe-area-inset-left) - env(safe-area-inset-right)) * ${p.x / 100})`;
      el.style.top = `calc(env(safe-area-inset-top) + (100% - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * ${p.y / 100})`;
      el.style.setProperty('--s', p.s * (b === 'start' ? 1 : base / 76));
    }
  }
  aplica();
  addEventListener('resize', aplica);
  addEventListener('orientationchange', () => setTimeout(aplica, 200));

  // jogo: multitoque real; cada dedo aponta para um botão, e o direcional troca ao deslizar
  const dedos = new Map(); // pointerId -> nome do botão
  const DESLIZA = new Set(['esq', 'dir', 'baixo']);
  const recalcula = () => {
    for (const b of Object.keys(botoes)) {
      const v = [...dedos.values()].includes(b);
      toque[b] = v; botoes[b].classList.toggle('on', v);
    }
  };
  const vibra = () => { try { navigator.vibrate?.(8); } catch (_) {} };
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-b]'); if (!el) return;
    e.preventDefault();
    if (editandoToque) return comecaArraste(e, el);
    destrava();
    try { el.releasePointerCapture?.(e.pointerId); } catch (_) {}
    dedos.set(e.pointerId, el.dataset.b); vibra(); recalcula();
  });
  addEventListener('pointermove', e => {
    if (editandoToque || !dedos.has(e.pointerId)) return;
    const atual = dedos.get(e.pointerId);
    if (!DESLIZA.has(atual)) return;
    const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#toque [data-b]');
    const nb = alvo?.dataset.b;
    if (nb && nb !== atual && DESLIZA.has(nb)) { dedos.set(e.pointerId, nb); vibra(); recalcula(); }
  });
  const solta = e => { if (dedos.delete(e.pointerId)) recalcula(); };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('touchstart', e => { if (e.target.closest('[data-b]')) e.preventDefault(); }, { passive: false });
  addEventListener('blur', () => { dedos.clear(); recalcula(); });

  // modo ORGANIZAR BOTÕES
  cfg.style.display = 'block';
  let sel = 'pulo';
  const mostraSel = () => {
    for (const [b, el] of Object.entries(botoes)) el.classList.toggle('sel', b === sel);
    const s = Math.round(layout[orient()][sel].s * 100);
    tam.value = s; document.getElementById('orgTamV').textContent = s + '%';
    const o = Math.round(layout.op * 100);
    opac.value = o; document.getElementById('orgOpV').textContent = o + '%';
  };
  function comecaArraste(e, el) {
    sel = el.dataset.b; mostraSel();
    el.setPointerCapture?.(e.pointerId);
    const mover = ev => {
      const p = layout[orient()][sel];
      p.x = Math.max(3, Math.min(97, ev.clientX / innerWidth * 100));
      p.y = Math.max(3, Math.min(97, ev.clientY / innerHeight * 100));
      aplica();
    };
    const fim = () => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerup', fim); el.removeEventListener('pointercancel', fim); grava(); };
    el.addEventListener('pointermove', mover); el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  }
  const abre = () => {
    editandoToque = true; dedos.clear(); recalcula();
    for (const k of Object.keys(toque)) toque[k] = false;
    teclas.clear();
    document.body.classList.add('editando'); org.style.display = 'block'; cfg.style.display = 'none'; mostraSel();
  };
  const fecha = () => {
    editandoToque = false; grava();
    document.body.classList.remove('editando'); org.style.display = 'none'; cfg.style.display = 'block';
    for (const el of Object.values(botoes)) el.classList.remove('sel');
  };
  cfg.addEventListener('click', abre);
  document.getElementById('orgOk').addEventListener('click', fecha);
  document.getElementById('orgPad').addEventListener('click', () => {
    layout.paisagem = clona(TOQUE_PADRAO.paisagem); layout.retrato = clona(TOQUE_PADRAO.retrato); layout.op = 0.6;
    aplica(); mostraSel(); grava();
  });
  tam.addEventListener('input', () => { layout[orient()][sel].s = tam.value / 100; aplica(); mostraSel(); });
  opac.addEventListener('input', () => { layout.op = opac.value / 100; aplica(); mostraSel(); });
}

// ---------------- cenas ----------------
let cena = null, proxima = null, fade = 0, fadeDir = 0, ctx, canvas;
export function trocaCena(nova, dados) {
  if (!cena) { cena = nova; cena.entra?.(dados); fade = 1; fadeDir = -1; return; }
  proxima = { cena: nova, dados };
  fadeDir = 1;
}
export const cenaAtual = () => cena;

let tctx, buf, tw = W, th = H, SS = 1;   // tela real (alta resolução) + buffer pixel 384x216
function escala() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  const si = s >= 1 ? Math.floor(s) : s;
  const k = (s - si) / s < 0.12 ? si : s; // usa inteira se não perde muito
  const cw = Math.floor(W * k), ch = Math.floor(H * k);
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  tw = Math.max(W, Math.round(cw * dpr)); th = Math.max(H, Math.round(ch * dpr));
  canvas.width = tw; canvas.height = th;
  // buffer do jogo em resolução SS× (traço liso, texto nítido); coordenadas lógicas continuam W×H
  SS = Math.max(2, Math.min(4, Math.ceil(tw / W)));
  if (buf) { buf.width = W * SS; buf.height = H * SS; }
}

export function iniciaMotor(cv) {
  canvas = cv;
  tctx = canvas.getContext('2d');
  buf = document.createElement('canvas'); buf.width = W * SS; buf.height = H * SS;
  ctx = buf.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  escala(); addEventListener('resize', escala);
  buf.width = W * SS; buf.height = H * SS;
  window.__tela = () => ({ tw, th });
  ligaTeclado(); ligaToque();
  canvas.addEventListener('pointerdown', destrava);
  let ult = performance.now(), acc = 0;
  const DT = 1 / 60;
  function quadro(t) {
    acc += Math.min(0.1, (t - ult) / 1000); ult = t;
    let passos = 0;
    while (acc >= DT && passos < 4) {
      passoFixo(DT);
      acc -= DT; passos++;
    }
    if (passos >= 4) acc = 0;
    try { atualizaMusica(); } catch (_) {}
    desenhaTudo();
    requestAnimationFrame(quadro);
  }
  function passoFixo(DT) {
      if (editandoToque) { for (const c of CAMPOS) { Input[c] = false; Input[c + 'P'] = false; } return; }
      atualizaInput();
      if (fadeDir !== 0) {
        fade += fadeDir * DT / 0.3;
        if (fadeDir > 0 && fade >= 1) {
          fade = 1; fadeDir = -1;
          cena?.sai?.();
          cena = proxima.cena; const d = proxima.dados; proxima = null;
          cena.entra?.(d);
        } else if (fadeDir < 0 && fade <= 0) { fade = 0; fadeDir = 0; }
      }
      if (cena && !(fadeDir > 0)) cena.atualiza(DT);
  }
  function desenhaTudo() {
    // cena.hd = true: desenha direto na tela real, em coordenadas lógicas W×H (traço nítido)
    const hd = !!cena?.hd;
    const g = hd ? tctx : ctx;
    g.save();
    if (hd) { g.setTransform(tw / W, 0, 0, th / H, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; }
    else { g.setTransform(SS, 0, 0, SS, 0, 0); g.imageSmoothingEnabled = false; }
    if (cena) cena.desenha(g);
    g.restore();
    if (!hd) { tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.imageSmoothingEnabled = true; tctx.imageSmoothingQuality = 'high'; tctx.drawImage(buf, 0, 0, tw, th); }
    if (fade > 0) { tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`; tctx.fillRect(0, 0, tw, th); }
  }
  requestAnimationFrame(quadro);
  // depuração/testes automáticos: avança n quadros fixos sem depender do rAF
  window.__passo = (n = 1) => { for (let i = 0; i < n; i++) passoFixo(DT); desenhaTudo(); };
}

// ---------------- fonte pixel 3x5 ----------------
const F = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '!': '010010010000010',
  '?': '110001010000010', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100', "'": '010010000000000',
  '(': '001010010010001', ')': '100010010010100', '%': '101001010100101', '>': '100010001010100', '<': '001010100010001',
  '=': '000111000111000', '*': '000101010101000', '_': '000000000000111', '"': '101101000000000', '#': '101111101111101',
  '[': '110100100100110', ']': '011001001001011', '♥': '000101111111010', '@': '010111101111010',
};
const cacheNorm = new Map();
function norm(s) {
  let r = cacheNorm.get(s);
  if (r === undefined) {
    r = String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/×/g, 'X');
    if (cacheNorm.size > 500) cacheNorm.clear();
    cacheNorm.set(s, r);
  }
  return r;
}

export const FONTE = '"Tiny5",monospace';  // fonte pixel 5px (OFL), grade nativa 8px; ver arte/fontes/
export const FONTE_TITULO = '"Pixelify Sans","Tiny5",monospace'; // títulos grandes (OFL)
let mctx = null;
const NAT = 8;                     // tamanho nativo do Tiny5: 1 pixel da fonte = 1 px
const ASC = 8, ALT_M = 12;          // linha de base e altura da máscara nativa (acentos cabem acima)
// tamanho do pixel da fonte (inteiro, em px lógicos) a partir da escala antiga: grade sempre exata
export const pixelDe = e => Math.max(1, Math.round(e * 0.8));
function prepTexto(str) { return String(str).toUpperCase(); }
function mede(s) {
  if (!mctx) mctx = document.createElement('canvas').getContext('2d');
  mctx.font = `${NAT}px ${FONTE}`;
  return Math.ceil(mctx.measureText(s).width);
}
export function larguraTexto(str, escala = 1) {
  if (typeof document === 'undefined') return norm(str).length * 4 * escala - escala;
  return Math.round(mede(prepTexto(str)) * pixelDe(escala));
}
// máscara binária do texto em resolução nativa (sem antialias), colorida, com contorno+sombra em pixel
const cacheTx = new Map();
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', () => { cacheTx.clear(); mctx = null; });
function mascara(s, cor, sombra, grande) {
  const k = s + '\u0001' + cor + '\u0001' + sombra + (grande ? '\u0001g' : '');
  let cv = cacheTx.get(k);
  if (cv) return cv;
  const w = mede(s) + 4, h = ALT_M + 3;
  const base = document.createElement('canvas'); base.width = w; base.height = h;
  const g = base.getContext('2d');
  g.font = `${NAT}px ${FONTE}`; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  g.fillText(s, 1, ASC + 1);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
  g.putImageData(im, 0, 0);
  cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const o = cv.getContext('2d');
  if (sombra) {
    // contorno de 1 pixel (4 direções) + sombra projetada embaixo/direita
    // texto grande: só sombra de 1 pixel embaixo (contorno grosso embola as letras)
    const offs = grande ? [[0, 1], [1, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2], [1, 2]];
    for (const [dx, dy] of offs) o.drawImage(base, dx, dy);
    o.globalCompositeOperation = 'source-in'; o.fillStyle = sombra; o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = 'source-over';
  }
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const tg = t.getContext('2d'); tg.drawImage(base, 0, 0);
  tg.globalCompositeOperation = 'source-in'; tg.fillStyle = cor; tg.fillRect(0, 0, w, h);
  o.drawImage(t, 0, 0);
  cv.larg = w - 4;
  if (cacheTx.size > 400) cacheTx.clear();
  cacheTx.set(k, cv);
  return cv;
}
// Texto em pixel art (Tiny5, nítido, sem antialias). (x,y) = topo das maiúsculas.
export function texto(c, str, x, y, op = {}) {
  const p = pixelDe(op.escala || 1), cor = op.cor || '#fff';
  const s = prepTexto(str);
  if (!s.trim()) return 0;
  const sombra = op.sombra === false ? '' : (op.sombra || 'rgba(10,6,24,.85)');
  const m = mascara(s, cor, sombra, p >= 2), w = m.larg * p;
  let rx = op.alinha === 'centro' ? x - w / 2 : op.alinha === 'direita' ? x - w : x;
  rx = Math.round(rx - p); const ry = Math.round(y - (ASC - 5 + 1) * p);
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(m, rx, ry, m.width * p, m.height * p);
  c.restore();
  return w;
}

export function caixa(c, x, y, w, h) {
  c.fillStyle = 'rgba(12,10,30,.88)'; c.fillRect(x, y, w, h);
  c.fillStyle = '#f4c06a'; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h);
  c.fillStyle = '#8a4b1a'; c.fillRect(x + 1, y + h, w - 1, 1); c.fillRect(x + w, y + 1, 1, h);
}
