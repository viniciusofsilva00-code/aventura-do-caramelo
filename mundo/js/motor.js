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

function ligaToque() {
  const ehToque = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const box = document.getElementById('toque');
  if (!box) return;
  if (!ehToque) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  for (const el of box.querySelectorAll('[data-b]')) {
    const b = el.dataset.b;
    const on = e => { e.preventDefault(); destrava(); toque[b] = true; el.classList.add('on'); };
    const off = e => { e.preventDefault(); toque[b] = false; el.classList.remove('on'); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('touchcancel', off, { passive: false });
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off);
  }
}

// ---------------- cenas ----------------
let cena = null, proxima = null, fade = 0, fadeDir = 0, ctx, canvas;
export function trocaCena(nova, dados) {
  if (!cena) { cena = nova; cena.entra?.(dados); fade = 1; fadeDir = -1; return; }
  proxima = { cena: nova, dados };
  fadeDir = 1;
}
export const cenaAtual = () => cena;

let tctx, buf, tw = W, th = H;   // tela real (alta resolução) + buffer pixel 384x216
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
}

export function iniciaMotor(cv) {
  canvas = cv;
  tctx = canvas.getContext('2d');
  buf = document.createElement('canvas'); buf.width = W; buf.height = H;
  ctx = buf.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  escala(); addEventListener('resize', escala);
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
    else g.imageSmoothingEnabled = false;
    if (cena) cena.desenha(g);
    g.restore();
    if (!hd) { tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.imageSmoothingEnabled = false; tctx.drawImage(buf, 0, 0, tw, th); }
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
export function larguraTexto(str, escala = 1) { return norm(str).length * 4 * escala - escala; }

export function texto(c, str, x, y, op = {}) {
  const e = op.escala || 1, cor = op.cor || '#fff';
  const s = norm(str);
  const w = s.length * 4 * e - e;
  let x0 = Math.round(op.alinha === 'centro' ? x - w / 2 : op.alinha === 'direita' ? x - w : x);
  y = Math.round(y);
  const pinta = (dx, dy, col) => {
    c.fillStyle = col;
    for (let i = 0; i < s.length; i++) {
      const g = F[s[i]]; if (!g) continue;
      const gx = x0 + i * 4 * e + dx;
      for (let k = 0; k < 15; k++) if (g.charCodeAt(k) === 49) c.fillRect(gx + (k % 3) * e, y + dy + ((k / 3) | 0) * e, e, e);
    }
  };
  if (op.sombra !== false) pinta(e > 1 ? e : 1, e > 1 ? e : 1, op.sombra || 'rgba(0,0,0,.75)');
  pinta(0, 0, cor);
  return w;
}

export function caixa(c, x, y, w, h) {
  c.fillStyle = 'rgba(12,10,30,.88)'; c.fillRect(x, y, w, h);
  c.fillStyle = '#f4c06a'; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h);
  c.fillStyle = '#8a4b1a'; c.fillRect(x + 1, y + h, w - 1, 1); c.fillRect(x + w, y + 1, 1, h);
}
