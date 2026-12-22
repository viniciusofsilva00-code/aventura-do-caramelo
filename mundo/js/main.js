// main.js — fluxo: título → mapa-múndi → fase → mapa…
import { introDoMapa } from './introMundo.js';
import { W, H, Input, iniciaMotor, trocaCena, texto, caixa, cenaAtual, FONTE, FONTE_TITULO, larguraTexto } from './motor.js';
import { CAES, caoAtual, escolheCao, estaLiberado, liberaTodosCaes, checaLiberacoes, resetaCaes } from './caes.js';
import { estado, salva, carrega, concluiFase, liberaTudo, reinicia } from './estado.js';
import { criaCenaMapa } from './mapa.js';
import { criaCenaFase } from './fase.js';
import { FASES, MUNDOS } from './fases.js';
import { SFX, tocaMusica, defineVolumes } from './audio.js';
import { opcoes, gravaOpcoes } from './opcoes.js';
import { artePronta, tingida } from './arte.js';
import * as S from './sprites.js';

const som = n => { try { SFX[n]?.(); } catch (_) {} };
const params = new URLSearchParams(location.search);

carrega();
if (params.get('mapa') === 'tudo') liberaTudo(true);

let cenaMapa, cenaFase;

function aoFim({ id, venceu, desistiu, dourados }) {
  if (venceu) {
    concluiFase(id, dourados);
    estado.checkpoint = null;
    estado.posMapa = id;
    salva();
    const segue = () => {
      const novos = checaLiberacoes(estado);
      if (novos.length) { trocaCena(cenaEscolha, { novos, id, venceu: true }); return; }
      trocaCena(cenaMapa, { id, venceu: true });
    };
    if (id === '5-C') { trocaCena(cenaHistoria, { cartoes: EPILOGO, aoAcabar: segue, musica: 'titulo' }); return; }
    segue();
    return;
  }
  if (!desistiu) estado.vidas--;
  estado.forma = 0;
  if (estado.vidas <= 0) { estado.checkpoint = null; salva(); trocaCena(cenaGameOver, { id }); return; }
  salva();
  trocaCena(cenaMapa, { id });
}

cenaFase = criaCenaFase({ aoFim });
cenaMapa = criaCenaMapa({
  aoEntrarFase(id) {
    if (estado.checkpoint && estado.checkpoint.id !== id) estado.checkpoint = null;
    trocaCena(cenaFase, { id });
  },
});

// ================= MENU (P6): logo → título vivo → menu principal · opções · créditos =================
// Tudo numa cena só (cenaTitulo), com sub-telas e transição em íris desenhada por cima (sem mexer no motor).
const ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const DUR_IRIS = 0.38;
// k: 0 = fechado (preto), 1 = aberto
function iris(c, k, cx = W / 2, cy = H / 2) {
  if (k >= 1) return;
  const r = Math.max(0, k) * Math.hypot(W, H) * 0.56;
  c.save();
  c.fillStyle = '#07040f'; c.beginPath(); c.rect(-4, -4, W + 8, H + 8); c.arc(cx, cy, r, 0, Math.PI * 2, true); c.fill('evenodd');
  if (r > 2) { c.strokeStyle = 'rgba(244,192,106,.75)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); }
  c.restore();
}
function irisFecha(cena, fn) { if (!cena.tr) { cena.tr = { t: 0, fn }; } }
function irisPasso(cena, dt) {
  if (cena.tr) { cena.tr.t += dt; if (cena.tr.t >= DUR_IRIS) { const f = cena.tr.fn; cena.tr = null; cena.ab = 0; f(); } return true; }
  cena.ab = (cena.ab || 0) + dt; return false;
}
function irisDesenha(c, cena) { iris(c, cena.tr ? 1 - ease(cena.tr.t / DUR_IRIS) : ease((cena.ab || 0) / DUR_IRIS)); }

// ---------- ponteiro (mouse / toque direto na tela) em coordenadas lógicas ----------
const ponteiro = { x: -99, y: -99, mov: false, clique: false };
function ligaPonteiro(cv) {
  const pos = e => { const r = cv.getBoundingClientRect(); ponteiro.x = (e.clientX - r.left) / r.width * W; ponteiro.y = (e.clientY - r.top) / r.height * H; };
  cv.addEventListener('pointermove', e => { pos(e); ponteiro.mov = true; });
  cv.addEventListener('pointerdown', e => { pos(e); ponteiro.mov = true; ponteiro.clique = true; });
}
const dentro = z => z && ponteiro.x >= z.x && ponteiro.x < z.x + z.w && ponteiro.y >= z.y && ponteiro.y < z.y + z.h;
function lePonteiro() { const p = { mov: ponteiro.mov, clique: ponteiro.clique }; ponteiro.mov = ponteiro.clique = false; return p; }
const confirma = () => Input.puloP || Input.startP;
const volta = () => Input.voltarP || Input.acaoP;

// ---------- opções ----------
function aplicaOpcoes() {
  try { defineVolumes(opcoes.musica, opcoes.efeitos); } catch (_) {}
  if (typeof document === 'undefined' || !document.body.classList.contains('toque')) return;
  const box = document.getElementById('toque'), cfg = document.getElementById('cfg');
  if (box) box.style.display = opcoes.toque ? 'block' : 'none';
  if (cfg) cfg.style.display = opcoes.toque ? 'block' : 'none';
}

// ---------- peças visuais ----------
function osso(c, x, y, ang = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  for (const [cor, o] of [['#4a1e06', 1.1], ['#fff1d0', 0]]) {
    c.fillStyle = cor; c.fillRect(-6, -1.7 - o, 12, 3.4 + 2 * o);
    for (const [dx, dy] of [[-6, -2], [-6, 2], [6, -2], [6, 2]]) { c.beginPath(); c.arc(dx, dy, 2.5 + o, 0, Math.PI * 2); c.fill(); }
  }
  c.fillStyle = '#fff'; c.fillRect(-4, -1.2, 6, 0.9);
  c.fillStyle = '#e0b878'; c.fillRect(-5, 1, 10, 0.8);
  c.restore();
}
function pata(c, x, y, s, cor) {
  c.fillStyle = cor;
  c.beginPath(); c.ellipse(x, y + 3 * s, 5 * s, 4 * s, 0, 0, Math.PI * 2); c.fill();
  for (const [dx, dy] of [[-5.5, -2.5], [-2, -5.5], [2, -5.5], [5.5, -2.5]]) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, 1.8 * s, 2.3 * s, 0, 0, Math.PI * 2); c.fill(); }
}
// painel com cantos arredondados, vidro escuro e filete dourado
function painel(c, x, y, w, h, a = 0.78) {
  c.save();
  const rr = (o, cor, f) => { c.beginPath(); c.roundRect ? c.roundRect(x - o, y - o, w + 2 * o, h + 2 * o, 6 + o) : c.rect(x - o, y - o, w + 2 * o, h + 2 * o); if (f) { c.fillStyle = cor; c.fill(); } else { c.strokeStyle = cor; c.stroke(); } };
  c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
  rr(0, `rgba(14,9,32,${a})`, true);
  c.shadowColor = 'transparent';
  c.lineWidth = 1; rr(0, 'rgba(244,192,106,.85)', false);
  c.lineWidth = 0.6; rr(-2, 'rgba(244,192,106,.25)', false);
  c.restore();
}

// logotipo: cache em alta resolução + faixa de brilho que passa (source-atop)
const LG = { k: 0.5, w: 300, h: 100, base: null, tmp: null };  // arte a 150×50 px, cada pixel = 2 px lógicos
function montaLogo() {
  if (typeof document === 'undefined') return;
  const W0 = LG.w * LG.k, H0 = LG.h * LG.k;
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0;
  const g = cv.getContext('2d');
  // máscara binária do título (sem antialias)
  const masc = (txt, font, x, y, al = 'center') => {
    const m = document.createElement('canvas'); m.width = W0; m.height = H0;
    const mg = m.getContext('2d'); mg.font = font; mg.textAlign = al; mg.textBaseline = 'alphabetic'; mg.fillStyle = '#fff';
    mg.fillText(txt, x, y);
    const d = mg.getImageData(0, 0, W0, H0).data, on = new Uint8Array(W0 * H0);
    for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
    return on;
  };
  const cx = W0 / 2, base = 24;
  const on = masc('CARAMELO', `700 20px ${FONTE_TITULO}`, cx, base);
  const at = (x, y) => x >= 0 && y >= 0 && x < W0 && y < H0 && on[y * W0 + x];
  const dil = (src, r) => { const o = new Uint8Array(src.length); for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { if (!src[y * W0 + x]) continue; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.abs(dx) + Math.abs(dy) > r) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W0 && Y < H0) o[Y * W0 + X] = 1; } } return o; };
  const o1 = dil(on, 1), o2 = dil(on, 2);
  const im = g.createImageData(W0, H0), D = im.data;
  const put = (i, hex, a = 255) => { D[i * 4] = parseInt(hex.slice(1, 3), 16); D[i * 4 + 1] = parseInt(hex.slice(3, 5), 16); D[i * 4 + 2] = parseInt(hex.slice(5, 7), 16); D[i * 4 + 3] = a; };
  let topo = H0, fundo = 0;
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (on[y * W0 + x]) { topo = Math.min(topo, y); fundo = Math.max(fundo, y); }
  const alt = fundo - topo + 1;
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
    const i = y * W0 + x;
    // sombra projetada (2 px abaixo), contorno em degraus: marrom-escuro por fora, ferrugem por dentro
    if (!o2[i] && y >= 2 && o2[(y - 2) * W0 + x]) put(i, '#1a0a14', 150);
    if (o2[i]) put(i, '#3a1404');
    if (o1[i]) put(i, '#8a3a0e');
    if (on[i]) {
      const f = (y - topo) / alt;
      put(i, f < 0.34 ? '#ffd860' : f < 0.67 ? '#ffaa30' : '#e0701c');
      if (!at(x, y - 1)) put(i, '#fff4c0');                 // brilho de 1 px no topo de cada traço
      else if (!at(x, y + 1)) put(i, '#b84c14');            // sombra de 1 px na base
    }
  }
  g.putImageData(im, 0, 0);
  // fita roxa "MUNDO AFORA" em pixel: letras creme espaçadas, contorno roxo-escuro de 1 px
  const rot = 'MUNDO AFORA', ESP = 1;
  g.font = `8px ${FONTE}`;
  const larg = [...rot].reduce((s0, ch) => s0 + Math.round(g.measureText(ch).width) + ESP, -ESP);
  const fw = larg + 14, fh = 13, fy = base + 5, fx = Math.round(cx - fw / 2);
  LG.fitaY = fy;
  // pontas recortadas (atrás)
  g.fillStyle = '#1e0c3a'; g.fillRect(fx - 9, fy + 2, 9, fh); g.fillRect(fx + fw, fy + 2, 9, fh);
  g.fillStyle = '#4a2490'; g.fillRect(fx - 8, fy + 3, 8, fh - 2); g.fillRect(fx + fw, fy + 3, 8, fh - 2);
  g.clearRect(fx - 9, fy + 6, 3, fh - 6); g.clearRect(fx + fw + 6, fy + 6, 3, fh - 6);
  g.fillStyle = '#1e0c3a'; g.fillRect(fx - 6, fy + 6, 1, fh - 6); g.fillRect(fx + fw + 5, fy + 6, 1, fh - 6);
  // corpo
  g.fillStyle = '#1e0c3a'; g.fillRect(fx - 1, fy - 1, fw + 2, fh + 2);
  g.fillStyle = '#6a34b8'; g.fillRect(fx, fy, fw, fh);
  g.fillStyle = '#8e56e0'; g.fillRect(fx, fy, fw, 1);
  g.fillStyle = '#4a2490'; g.fillRect(fx, fy + fh - 2, fw, 2);
  g.fillStyle = '#f4c06a'; g.fillRect(fx, fy + 1, fw, 1); g.fillRect(fx, fy + fh - 3, fw, 1);
  // letras: máscara em posição inteira, contorno 4 direções, depois o creme
  const mt = new Uint8Array(W0 * H0);
  let lx = fx + 7;
  const by = fy + 9;
  for (const ch of rot) {
    const m1 = masc(ch, `8px ${FONTE}`, lx, by, 'left');
    const wch = Math.round(g.measureText(ch).width);
    for (let i = 0; i < m1.length; i++) if (m1[i]) mt[i] = 1;
    lx += wch + ESP;
  }
  const it = g.getImageData(0, 0, W0, H0), T = it.data;
  const pinta = (i, r, gg, b) => { T[i * 4] = r; T[i * 4 + 1] = gg; T[i * 4 + 2] = b; T[i * 4 + 3] = 255; };
  for (let i = 0; i < mt.length; i++) if (mt[i]) for (const d of [-1, 1, -W0, W0, W0 + 1]) { const j = i + d; if (j >= 0 && j < mt.length && !mt[j]) pinta(j, 30, 12, 58); }
  for (let i = 0; i < mt.length; i++) if (mt[i]) pinta(i, 255, 240, 200);
  g.putImageData(it, 0, 0);
  // patinha em pixel no canto do título
  const PATA = ['.##.##.', '.##.##.', '#......', '##.###.', '.#####.', '.#####.', '..###..'];
  const px0 = Math.round(cx + 52), py0 = 2;
  PATA.forEach((l, y) => [...l].forEach((ch, x) => {
    if (ch !== '#') return;
    g.fillStyle = '#3a1404'; g.fillRect(px0 + x - 1, py0 + y, 3, 1); g.fillRect(px0 + x, py0 + y - 1, 1, 3);
  }));
  PATA.forEach((l, y) => [...l].forEach((ch, x) => { if (ch === '#') { g.fillStyle = y === 0 || (y === 3 && x < 3) ? '#fff0a8' : '#ffc848'; g.fillRect(px0 + x, py0 + y, 1, 1); } }));
  LG.base = cv; LG.tmp = document.createElement('canvas'); LG.tmp.width = cv.width; LG.tmp.height = cv.height;
}
function desenhaLogo(c, cx, cy, t, s = 1) {
  if (!LG.base) montaLogo();
  if (!LG.base) return;
  // brilho de fundo pulsando
  const pul = 0.75 + Math.sin(t * 2) * 0.25;
  const gl = c.createRadialGradient(cx, cy, 4, cx, cy, 120 * s);
  gl.addColorStop(0, `rgba(255,200,110,${0.32 * pul})`); gl.addColorStop(1, 'rgba(255,170,80,0)');
  c.fillStyle = gl; c.fillRect(cx - 130 * s, cy - 70 * s, 260 * s, 140 * s);
  const tg = LG.tmp.getContext('2d'), k = LG.k;
  tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, LG.tmp.width, LG.tmp.height); tg.drawImage(LG.base, 0, 0);
  const fase = (t * 0.45) % 4; // passa de vez em quando (~9 s)
  if (fase < 1) {
    const bx = (-40 + fase * (LG.w + 80)) * k;
    tg.globalCompositeOperation = 'source-atop';
    // faixa de brilho em degraus de pixel (diagonal, sem degradê)
    const bxi = Math.round(bx);
    tg.fillStyle = 'rgba(255,255,236,.6)';
    for (let yy = 0; yy < (LG.fitaY || LG.h * k) - 1; yy++) { const xx = bxi - Math.floor(yy / 2); tg.fillRect(xx, yy, 3, 1); tg.fillRect(xx + 5, yy, 1, 1); }
  }
  const w = LG.w * s, h = LG.h * s;
  c.save(); c.imageSmoothingEnabled = false;
  c.drawImage(LG.tmp, Math.round(cx - w / 2), Math.round(cy - h * 0.4), w, h);
  c.restore();
  // faíscas em volta
  for (let i = 0; i < 5; i++) {
    const a = (t * 0.7 + i * 0.21) % 1, x = cx + Math.sin(i * 7.3) * 120 * s, y = cy - 10 + Math.cos(i * 3.1) * 26 * s;
    const sz = Math.sin(a * Math.PI) * 2.2;
    c.fillStyle = `rgba(255,240,190,${Math.sin(a * Math.PI)})`;
    c.fillRect(x - sz, y - 0.4, sz * 2, 0.8); c.fillRect(x - 0.4, y - sz, 0.8, sz * 2);
  }
}

// ---------- o bairro ao entardecer (fundo vivo do título, do menu e da escolha de cão) ----------
const POR_DO_SOL = { morroL: { dh: -95, ds: 0.55, dl: -0.06, noite: 0.55 }, morroP: { dh: -80, ds: 0.6, dl: -0.16, noite: 0.75 }, casa: { dh: -40, ds: 0.45, dl: -0.2, noite: 0.85 } };
const modp = (a, n) => ((a % n) + n) % n;
function faixaImg(c, img, ox, y) { if (!img) return; const w = img.width, o = modp(Math.round(ox), w); for (let x = -o; x < W; x += w) c.drawImage(img, x, y); }
const CASAS = [{ k: 'house', x: 166, s: 0.5 }, { k: 'pine', x: 214, s: 0.6 }, { k: 'bigHouse', x: 262, s: 0.46 }, { k: 'tree', x: 318, s: 0.55 }, { k: 'woodenHouse', x: 362, s: 0.5 }, { k: 'house', x: 410, s: 0.46 }];
function desenhaBairro(c, t, o = {}) {
  const pan = Math.sin(t * 0.11) * 26;   // a câmera passeia devagar
  // céu
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#170d32'); g.addColorStop(0.3, '#4a2462'); g.addColorStop(0.55, '#b84a6e'); g.addColorStop(0.74, '#f38a5a'); g.addColorStop(0.9, '#ffc070');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 28; i++) { const a = 0.25 + 0.35 * Math.sin(t * 1.7 + i * 2.1); c.fillStyle = `rgba(255,240,255,${a * (1 - (i * 13 % 60) / 70)})`; c.fillRect(modp(i * 71.3 - pan * 0.02, W), (i * 37) % 60, 1, 1); }
  // sol baixo
  const sx = 236 - pan * 0.04, sy = 126;
  const gs = c.createRadialGradient(sx, sy, 6, sx, sy, 110); gs.addColorStop(0, 'rgba(255,230,160,.75)'); gs.addColorStop(1, 'rgba(255,170,90,0)');
  c.fillStyle = gs; c.fillRect(sx - 110, sy - 110, 220, 220);
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(sx, sy, 24, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(243,138,90,.9)'; for (let i = 0; i < 4; i++) c.fillRect(sx - 26, sy + 2 + i * 5, 52, 1 + i * 0.6);
  // nuvens rosadas
  for (let i = 0; i < 6; i++) {
    const x = modp(i * 113 + t * (2 + i % 3) - pan * 0.06, W + 160) - 80, y = 26 + (i * 23) % 64, s = 0.7 + (i % 3) * 0.3;
    c.fillStyle = 'rgba(120,50,110,.45)'; c.beginPath(); c.ellipse(x, y + 2, 34 * s, 5 * s, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,170,160,.55)'; c.beginPath(); c.ellipse(x - 6 * s, y, 24 * s, 4 * s, 0, 0, Math.PI * 2); c.ellipse(x + 12 * s, y - 2 * s, 14 * s, 4 * s, 0, 0, Math.PI * 2); c.fill();
  }
  c.save(); c.imageSmoothingEnabled = false;
  const arte = artePronta();
  if (arte) faixaImg(c, tingida('middle', POR_DO_SOL.morroL), pan * 0.12 + t * 1.5, H - 168);
  else { c.fillStyle = '#6a3a6a'; c.fillRect(0, H - 90, W, 90); }
  // a Fábrica Velha no horizonte e o Sinal violeta na chaminé
  const fx = 322 - pan * 0.14, fy = H - 92;
  c.fillStyle = '#2c1838';
  c.fillRect(fx - 34, fy - 16, 62, 30); c.fillRect(fx + 8, fy - 52, 8, 38); c.fillRect(fx - 20, fy - 36, 6, 22);
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(fx - 34 + i * 18, fy - 16); c.lineTo(fx - 25 + i * 18, fy - 24); c.lineTo(fx - 16 + i * 18, fy - 16); c.fill(); }
  const p = 0.5 + Math.sin(t * 3.2) * 0.5, chx = fx + 12, chy = fy - 54;
  const gv = c.createRadialGradient(chx, chy, 1, chx, chy, 46 + p * 10); gv.addColorStop(0, `rgba(200,90,255,${0.45 + p * 0.25})`); gv.addColorStop(1, 'rgba(160,60,255,0)');
  c.fillStyle = gv; c.fillRect(chx - 60, chy - 60, 120, 120);
  for (let r = 0; r < 3; r++) { const rr = 6 + ((t * 10 + r * 12) % 36); c.strokeStyle = `rgba(210,120,255,${0.6 * (1 - rr / 42)})`; c.lineWidth = 1; c.beginPath(); c.arc(chx, chy, rr, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = `rgba(240,190,255,${0.7 + p * 0.3})`; c.beginPath(); c.arc(chx, chy, 2 + p * 1.4, 0, Math.PI * 2); c.fill();
  if (arte) faixaImg(c, tingida('middle', POR_DO_SOL.morroP), pan * 0.25, H - 118);
  // casas do bairro (plano médio) com janelas acendendo
  if (arte) for (const k of CASAS) {
    const im = tingida(k.k, POR_DO_SOL.casa); if (!im) continue;
    const w = im.width * k.s, h = im.height * k.s, x = Math.round(k.x - pan * 0.45 - w / 2), y = Math.round(H - 30 - h);
    c.drawImage(im, x, y, w, h);
    if (k.k !== 'pine' && k.k !== 'tree') {
      c.fillStyle = 'rgba(255,200,100,.8)';
      for (let j = 0; j < 2; j++) if (Math.sin(t * 0.4 + k.x + j * 2) > -0.6) c.fillRect(x + w * (0.3 + j * 0.3), y + h * 0.52, 3, 4);
    }
  }
  c.restore();
  // poste com luz
  const px = 196 - pan * 0.8;
  const cone = c.createRadialGradient(px + 6, H - 70, 2, px + 6, H - 40, 52); cone.addColorStop(0, 'rgba(255,214,140,.45)'); cone.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = cone; c.fillRect(px - 50, H - 110, 110, 80);
  c.fillStyle = '#1e1428'; c.fillRect(px, H - 82, 2, 52); c.fillRect(px, H - 82, 8, 2);
  c.fillStyle = `rgba(255,226,160,${0.85 + Math.sin(t * 13) * 0.05})`; c.fillRect(px + 5, H - 80, 5, 2);
  // calçada e rua
  const by = H - 30;
  c.fillStyle = '#4a3a54'; c.fillRect(0, by, W, 12);
  c.fillStyle = '#7a6480'; c.fillRect(0, by, W, 1.5);
  c.fillStyle = 'rgba(30,20,40,.5)'; for (let x = modp(-pan, 22) - 22; x < W; x += 22) c.fillRect(x, by + 1, 1, 11);
  c.fillStyle = '#2a2034'; c.fillRect(0, by + 12, W, 18);
  c.fillStyle = '#5a4a5e'; c.fillRect(0, by + 12, W, 1.5);
  c.fillStyle = 'rgba(255,220,160,.35)'; for (let x = modp(-pan * 1.1, 40) - 40; x < W; x += 40) c.fillRect(x, by + 22, 18, 1.5);
  // padaria (primeiro plano) com marquise listrada
  const bx = 12 - pan;
  c.fillStyle = '#5a2e2e'; c.fillRect(bx, 58, 132, by - 58);
  c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 62; y < by; y += 6) for (let x = (y / 6) % 2 ? 0 : 8; x < 132; x += 16) c.fillRect(bx + x, y, 14, 1);
  c.fillStyle = '#3a1c22'; c.fillRect(bx - 4, 54, 140, 6);
  c.fillStyle = 'rgba(255,200,110,.85)'; c.fillRect(bx + 18, 66, 18, 14); c.fillRect(bx + 96, 66, 18, 14);
  c.fillStyle = '#3a1c22'; c.fillRect(bx + 26, 66, 2, 14); c.fillRect(bx + 104, 66, 2, 14);
  // letreiro em néon (uma letra falhando)
  c.fillStyle = '#20101a'; c.fillRect(bx + 38, 84, 56, 13);
  const falha = Math.sin(t * 23) > 0.6 && Math.sin(t * 1.3) > 0.4;
  c.save(); c.shadowColor = '#ffb050'; c.shadowBlur = 6;
  texto(c, 'PADARI', bx + 46, 87, { cor: '#ffd890', sombra: false });
  if (!falha) texto(c, 'A', bx + 46 + larguraTexto('PADARI'), 87, { cor: '#ffd890', sombra: false });
  c.restore();
  // vitrine acesa
  const vy = 122;
  const gv2 = c.createRadialGradient(bx + 50, vy + 20, 4, bx + 50, vy + 20, 70); gv2.addColorStop(0, 'rgba(255,200,110,.5)'); gv2.addColorStop(1, 'rgba(255,200,110,0)');
  c.fillStyle = gv2; c.fillRect(bx - 20, vy - 30, 150, 100);
  c.fillStyle = '#ffcf80'; c.fillRect(bx + 14, vy, 60, by - vy - 10);
  c.fillStyle = '#c87a3a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(bx + 22 + i * 11, by - 14, 4.5, 3, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#3a1c22'; c.fillRect(bx + 12, vy - 2, 64, 2); c.fillRect(bx + 43, vy, 2, by - vy - 10); c.fillRect(bx + 12, by - 10, 64, 10);
  c.fillStyle = '#2a1418'; c.fillRect(bx + 88, vy + 2, 22, by - vy - 2); c.fillStyle = '#d8a040'; c.fillRect(bx + 105, vy + 24, 2, 2);
  // marquise
  const my = 102, n = 9, lw = 150 / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? '#f2e4c8' : '#c63c3a';
    c.beginPath(); c.moveTo(bx - 8 + i * lw, my); c.lineTo(bx - 8 + (i + 1) * lw, my); c.lineTo(bx - 10 + (i + 1) * lw + 2, my + 12); c.lineTo(bx - 10 + i * lw + 2, my + 12); c.fill();
    c.beginPath(); c.arc(bx - 8 + i * lw + lw / 2, my + 12, lw / 2, 0, Math.PI); c.fill();
  }
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(bx - 8, my + 18, 150, 3);
  c.fillStyle = '#3a1c22'; c.fillRect(bx - 9, my - 2, 152, 2);
  // o Caramelo dormindo sob a marquise (ou acordado no menu)
  const cx = bx + 122;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(cx, by + 1, 14, 2.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5a8ac8'; c.fillRect(cx + 14, by - 4, 9, 4); c.fillStyle = '#2a4a78'; c.fillRect(cx + 15, by - 4, 7, 1); // pote vazio
  if (o.acordado) {
    S.desenhaCaramelo(c, cx, by, { estado: 'parado', t, dir: -1, forma: 0, cao: caoAtual(), sx: 1.5, sy: 1.5 });
  } else {
    const resp = 0.8 + Math.sin(t * 2.2) * 0.025;
    // caixa de papelão aberta como cama
    c.fillStyle = '#8a5a30'; c.fillRect(cx - 20, by - 7, 40, 7); c.fillStyle = '#b07a44'; c.fillRect(cx - 20, by - 7, 40, 1.5);
    c.fillStyle = '#6a4224'; c.beginPath(); c.moveTo(cx + 20, by - 7); c.lineTo(cx + 27, by - 13); c.lineTo(cx + 27, by - 6); c.lineTo(cx + 20, by); c.fill();
    S.desenhaCaramelo(c, cx, by - 3, { estado: 'parado', t: 0.01, dir: -1, forma: 0, cao: caoAtual(), sx: 1.5, sy: 1.5 * resp });
    // cobertor xadrez velho por cima das patas
    c.fillStyle = '#6a4a8a'; c.beginPath(); c.roundRect ? c.roundRect(cx - 18, by - 12, 34, 12, 4) : c.rect(cx - 18, by - 12, 34, 12); c.fill();
    c.fillStyle = 'rgba(255,220,160,.3)'; for (let i = 0; i < 5; i++) c.fillRect(cx - 15 + i * 7, by - 12, 1.5, 12); c.fillRect(cx - 18, by - 8, 34, 1.4);
    for (let i = 0; i < 3; i++) {
      const a = (t * 0.5 + i / 3) % 1;
      c.globalAlpha = Math.sin(a * Math.PI);
      texto(c, 'z', cx - 10 - a * 6 + Math.sin(a * 6) * 2, by - 24 - a * 22, { cor: '#fff3d6', escala: 0.9 + a * 0.8 });
      c.globalAlpha = 1;
    }
  }
  // vagalumes / poeira dourada
  for (let i = 0; i < 14; i++) {
    const x = modp(i * 53 + Math.sin(t * 0.5 + i) * 18 - pan * 0.6, W), y = 70 + (i * 29) % 110 + Math.sin(t * 0.8 + i * 1.7) * 8;
    const a = 0.35 + 0.35 * Math.sin(t * 2 + i);
    c.fillStyle = `rgba(255,220,140,${a * 0.35})`; c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = `rgba(255,240,190,${a})`; c.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
  }
  // vinheta
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.72); v.addColorStop(0, 'rgba(10,4,24,0)'); v.addColorStop(1, 'rgba(10,4,24,.6)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

// ---------- lista vertical com cursor de osso ----------
function atualizaLista(obj, n, p, dt, horiz = false) {
  if (horiz ? Input.esqP : Input.cimaP) { obj.sel = (obj.sel + n - 1) % n; som('select'); }
  if (horiz ? Input.dirP : Input.baixoP) { obj.sel = (obj.sel + 1) % n; som('select'); }
  let ok = -1;
  (obj.zonas || []).forEach((z, i) => { if (dentro(z)) { if (p.mov && obj.sel !== i) { obj.sel = i; som('select'); } if (p.clique) ok = i; } });
  if (confirma()) ok = obj.sel;
  obj.esc = Array.from({ length: n }, (_, i) => { const a = obj.esc?.[i] ?? 0; return a + ((i === obj.sel ? 1 : 0) - a) * Math.min(1, dt * 14); });
  return ok;
}
function desenhaLista(c, obj, itens, cx, y0, esp, t, { base = 1.25, cresce = 0.5, largura = 160 } = {}) {
  obj.zonas = [];
  itens.forEach((it, i) => {
    const k = obj.esc?.[i] ?? (i === obj.sel ? 1 : 0), sel = i === obj.sel, e = base + k * cresce, yc = y0 + i * esp;
    const w = larguraTexto(it, e);
    c.globalAlpha = sel ? 1 : 0.82;
    texto(c, it, cx, yc - e * 3.6, { cor: sel ? '#ffd040' : '#efe6ff', alinha: 'centro', escala: e, sombra: sel ? '#5a2a0a' : 'rgba(0,0,0,.8)' });
    c.globalAlpha = 1;
    if (sel) { osso(c, cx - w / 2 - 13 + Math.sin(t * 7) * 1.5, yc, Math.sin(t * 5) * 0.35); osso(c, cx + w / 2 + 13 - Math.sin(t * 7) * 1.5, yc, -Math.sin(t * 5) * 0.35); }
    obj.zonas[i] = { x: cx - largura / 2, y: yc - esp / 2, w: largura, h: esp };
  });
}

// ---------- dados do menu ----------
const CHAVE_SAVE = 'caramelo-mundo';
const temSave = () => { try { return !!localStorage.getItem(CHAVE_SAVE); } catch (_) { return false; } };
function apagaProgresso() {
  reinicia(); resetaCaes(); liberaTudo(false);
  try { localStorage.removeItem(CHAVE_INTROS); localStorage.removeItem(CHAVE_PROLOGO); } catch (_) {}
}
const ITENS_MENU = { continuar: 'CONTINUAR', novo: 'NOVO JOGO', caes: 'CÃES', opcoes: 'OPÇÕES', creditos: 'CRÉDITOS' };
const ehToque = () => typeof document !== 'undefined' && document.body.classList.contains('toque');

const CREDITOS = [
  ['logo'], ['e'],
  ['t', 'UM JOGO DE'], ['n', 'VINICIUS'], ['e'],
  ['t', 'HISTÓRIA, DIREÇÃO E GAME DESIGN'], ['n', 'VINICIUS'], ['e'],
  ['t', 'PROGRAMAÇÃO E ARTE EM CÓDIGO'], ['n', 'VINICIUS E CLAUDE (IA)'], ['e'],
  ['t', 'ARTE DE CENÁRIOS E PERSONAGENS-BASE'], ['n', 'SUNNY LAND, POR ANSIMUZ'], ['p', 'LICENÇA CC0 (DOMÍNIO PÚBLICO) · ANSIMUZ.ITCH.IO'], ['e'],
  ['t', 'MÚSICAS'], ['n', 'RANDOMMIND · NENE · TARUSH SINGHAL · CYNICMUSIC'], ['p', 'CC0, VIA OPENGAMEART'], ['e'], ['t', 'EFEITOS SONOROS'], ['n', 'KENNEY · ARTISTICDUDE · RUBBERDUCK · HAELDB'], ['p', 'CC0, VIA OPENGAMEART'], ['e'],
  ['t', 'ELENCO'], ['caes'], ['e'],
  ['t', 'AGRADECIMENTOS'], ['p', 'A TODO VIRA-LATA CARAMELO QUE DORME SOB UMA MARQUISE'], ['p', 'E A TODA VÓ QUE DEIXA UM POTE DE ÁGUA NO PORTÃO.'], ['e'], ['e'],
  ['f', 'LAR NÃO É ONDE VOCÊ NASCE.'], ['f', 'É QUEM ESPERA VOCÊ VOLTAR.'],
];
const ALT_CRED = { logo: 62, e: 12, t: 11, n: 15, p: 10, caes: 46, f: 14 };

// ---------- a cena do título/menu ----------
const cenaTitulo = {
  hd: true, t: 0, tela: 'logo', tl: 0, sel: 0, esc: null, zonas: [], ab: 0, tr: null, conf: 0, osel: 0, aviso: 0, cy: 0,
  itens() { return [...(temSave() ? ['continuar'] : []), 'novo', 'caes', 'opcoes', 'creditos']; },
  entra(d = {}) {
    this.tr = null; this.ab = 0; this.tl = 0; this.conf = 0;
    this.tela = d.tela || 'titulo';
    if (this.tela === 'menu') { const it = this.itens(); this.sel = Math.max(0, it.indexOf(d.item || 'continuar')); }
    else this.sel = 0;
    this.esc = null; lePonteiro();
    if (this.tela !== 'logo') try { tocaMusica('titulo'); } catch (_) {}
  },
  sai() {},
  vai(tela, extra) { irisFecha(this, () => { this.tela = tela; this.tl = 0; this.esc = null; this.zonas = []; this.sel = 0; Object.assign(this, extra || {}); if (tela === 'titulo' || tela === 'menu') try { tocaMusica('titulo'); } catch (_) {} }); },
  atualiza(dt) {
    this.t += dt; this.tl += dt; if (this.aviso > 0) this.aviso -= dt;
    const p = lePonteiro();
    if (irisPasso(this, dt)) return;
    const qualquer = confirma() || Input.acaoP || Input.voltarP || p.clique;
    switch (this.tela) {
      case 'logo':
        if (this.tl > 2.6 || (this.tl > 0.25 && qualquer)) this.vai('titulo');
        break;
      case 'titulo':
        if (this.tl > 0.4 && (confirma() || p.clique)) {
          som('enter'); this.tela = 'menu'; this.tl = 0; this.esc = null;
          const it = this.itens(); this.sel = Math.max(0, it.indexOf('continuar'));
          if (it[this.sel] !== 'continuar') this.sel = it.indexOf('novo');
        }
        break;
      case 'menu': {
        if (this.conf) return this.atualizaConfirma(dt, p);
        if (volta()) { som('pause'); this.tela = 'titulo'; this.tl = 0; return; }
        const it = this.itens(), ok = atualizaLista(this, it.length, p, dt);
        if (ok < 0) break;
        const id = it[ok];
        if (id === 'continuar') { som('enter'); irisFecha(this, () => trocaCena(cenaMapa, {})); }
        else if (id === 'novo') {
          if (temSave()) { som('pause'); this.conf = 1; this.osel = 0; this.oesc = null; this.ozonas = []; }
          else { som('enter'); this.comecaNovo(); }
        }
        else if (id === 'caes') { som('enter'); irisFecha(this, () => trocaCena(cenaEscolha, { doMenu: true })); }
        else if (id === 'opcoes') { som('enter'); this.vai('opcoes'); }
        else if (id === 'creditos') { som('enter'); this.vai('creditos', { cy: 0 }); }
        break;
      }
      case 'opcoes': this.atualizaOpcoes(dt, p); break;
      case 'creditos':
        this.cy += dt * (Input.pulo || Input.baixo ? 70 : 16);
        if (Input.cima) this.cy = Math.max(0, this.cy - dt * 70);
        if (volta() || Input.startP || p.clique || this.cy > this.alturaCreditos() + H) { som('pause'); this.vai('menu', { sel: this.itens().indexOf('creditos') }); }
        break;
    }
  },
  comecaNovo() {
    irisFecha(this, () => {
      apagaProgresso(); salva();
      if (!prologoVisto()) trocaCena(cenaHistoria, { cartoes: PROLOGO, aoAcabar: () => { marcaPrologo(); trocaCena(cenaEscolha, {}); } });
      else trocaCena(cenaEscolha, {});
    });
  },
  atualizaConfirma(dt, p) {
    const o = { sel: this.osel, esc: this.oesc, zonas: this.ozonas };
    if (volta()) { som('pause'); this.conf = 0; return; }
    const ok = atualizaLista(o, 2, p, dt, true);
    this.osel = o.sel; this.oesc = o.esc;
    if (ok === 0) { som('pause'); this.conf = 0; }
    else if (ok === 1) { som('crumble'); this.conf = 0; this.comecaNovo(); }
  },
  linhasOpcoes() {
    return [
      { id: 'musica', rot: 'MÚSICA', tipo: 'vol' }, { id: 'efeitos', rot: 'EFEITOS', tipo: 'vol' },
      { id: 'tremor', rot: 'TREMOR DE TELA', tipo: 'liga', on: 'LIGADO', off: 'DESLIGADO' },
      { id: 'toque', rot: 'BOTÕES DE TOQUE', tipo: 'liga', on: 'MOSTRAR', off: 'OCULTAR' },
      { id: 'organizar', rot: 'ORGANIZAR BOTÕES', tipo: 'acao' }, { id: 'voltar', rot: 'VOLTAR', tipo: 'acao' },
    ];
  },
  atualizaOpcoes(dt, p) {
    const L = this.linhasOpcoes();
    if (volta()) { som('pause'); gravaOpcoes(); this.vai('menu', { sel: this.itens().indexOf('opcoes') }); return; }
    if (Input.cimaP) { this.sel = (this.sel + L.length - 1) % L.length; som('select'); }
    if (Input.baixoP) { this.sel = (this.sel + 1) % L.length; som('select'); }
    (this.zonas || []).forEach((z, i) => { if (dentro(z) && p.mov && this.sel !== i) { this.sel = i; som('select'); } });
    const l = L[this.sel];
    const muda = (id, v) => { opcoes[id] = v; aplicaOpcoes(); gravaOpcoes(); };
    if (l.tipo === 'vol') {
      const d = (Input.dirP ? 0.1 : 0) - (Input.esqP ? 0.1 : 0);
      if (d) { muda(l.id, Math.round(Math.max(0, Math.min(1, opcoes[l.id] + d)) * 10) / 10); som('mapMove'); }
      if (this.trilho && (p.clique || (Input.pulo && dentro(this.trilho[this.sel]))) && this.trilho[this.sel] && dentro({ ...this.trilho[this.sel], y: this.trilho[this.sel].y - 6, h: 14 })) {
        const z = this.trilho[this.sel]; muda(l.id, Math.round(Math.max(0, Math.min(1, (ponteiro.x - z.x) / z.w)) * 20) / 20); som('mapMove');
      }
    } else if (l.tipo === 'liga') {
      if (Input.esqP || Input.dirP || confirma() || (p.clique && dentro(this.zonas[this.sel]))) { muda(l.id, !opcoes[l.id]); som('select'); }
    } else if (confirma() || (p.clique && dentro(this.zonas[this.sel]))) {
      if (l.id === 'voltar') { som('pause'); gravaOpcoes(); this.vai('menu', { sel: this.itens().indexOf('opcoes') }); }
      else if (l.id === 'organizar') {
        const cfg = document.getElementById('cfg');
        if (ehToque() && cfg) { som('enter'); if (!opcoes.toque) muda('toque', true); cfg.click(); }
        else { som('bump'); this.aviso = 2.2; }
      }
    }
  },
  alturaCreditos() { return CREDITOS.reduce((s, [k]) => s + ALT_CRED[k], 0); },
  desenha(c) {
    const t = this.t;
    if (this.tela === 'logo') { this.desenhaAbertura(c); irisDesenha(c, this); return; }
    desenhaBairro(c, t, { acordado: this.tela !== 'titulo' });
    if (this.tela === 'titulo') {
      desenhaLogo(c, W / 2, 50 + Math.sin(t * 1.6) * 2, t, 1);
      const a = 0.55 + 0.45 * Math.sin(t * 4);
      const msg = ehToque() ? 'TOQUE PARA COMEÇAR' : 'APERTE START', mw = larguraTexto(msg, 1.7) + 34;
      c.fillStyle = 'rgba(14,6,30,.55)'; c.beginPath(); c.roundRect ? c.roundRect(W / 2 - mw / 2, 122, mw, 19, 9.5) : c.rect(W / 2 - mw / 2, 122, mw, 19); c.fill();
      c.globalAlpha = a;
      osso(c, W / 2 - mw / 2 + 9, 131.5, Math.sin(t * 5) * 0.3, 0.7); osso(c, W / 2 + mw / 2 - 9, 131.5, -Math.sin(t * 5) * 0.3, 0.7);
      texto(c, msg, W / 2, 125, { cor: '#ffe9a8', alinha: 'centro', escala: 1.7, sombra: '#3a1404' });
      c.globalAlpha = 1;
      texto(c, '© 2026 VINICIUS', W - 6, H - 11, { cor: 'rgba(255,240,220,.7)', alinha: 'direita', escala: 0.8 });
      texto(c, 'M: SOM   F: TELA CHEIA', 6, H - 11, { cor: 'rgba(255,240,220,.7)', escala: 0.8 });
    } else if (this.tela === 'menu') {
      desenhaLogo(c, W / 2, 40, t, 0.8);
      const it = this.itens();
      painel(c, W / 2 - 84, 86, 168, it.length * 17 + 10, 0.62);
      desenhaLista(c, this, it.map(k => ITENS_MENU[k]), W / 2, 99, 17, t);
      this.rodape(c, '↑↓ ESCOLHER    PULO/ENTER: OK    ESC: VOLTAR');
      if (this.conf) this.desenhaConfirma(c);
    } else if (this.tela === 'opcoes') this.desenhaOpcoes(c);
    else if (this.tela === 'creditos') this.desenhaCreditos(c);
    desenhaAvisoTudo(c);
    irisDesenha(c, this);
  },
  rodape(c, s) {
    c.fillStyle = 'rgba(8,4,18,.55)'; c.fillRect(0, H - 14, W, 14);
    texto(c, s, W / 2, H - 11, { cor: 'rgba(255,240,220,.85)', alinha: 'centro', escala: 0.85 });
  },
  desenhaAbertura(c) {
    const tl = this.tl;
    c.fillStyle = '#07040f'; c.fillRect(0, 0, W, H);
    const a = Math.min(1, tl / 0.5) * Math.min(1, Math.max(0, (2.6 - tl) / 0.4));
    c.globalAlpha = a;
    const gl = c.createRadialGradient(W / 2, 92, 2, W / 2, 92, 90); gl.addColorStop(0, 'rgba(244,160,64,.22)'); gl.addColorStop(1, 'rgba(244,160,64,0)');
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    pata(c, W / 2, 62 - Math.max(0, 0.4 - tl) * 20, 2.2, '#f4c06a');
    texto(c, 'UM JOGO DE', W / 2, 92, { cor: '#b8a8c8', alinha: 'centro', escala: 1.1 });
    texto(c, 'VINICIUS', W / 2, 104, { cor: '#ffd36a', alinha: 'centro', escala: 3, sombra: '#5a2a0a' });
    c.globalAlpha = a * Math.min(1, Math.max(0, (tl - 0.8) / 0.4));
    texto(c, 'ARTE: SUNNY LAND, POR ANSIMUZ (CC0)', W / 2, 160, { cor: '#9a8aac', alinha: 'centro', escala: 0.9 });
    texto(c, 'MÚSICAS E SONS CC0', W / 2, 172, { cor: '#9a8aac', alinha: 'centro', escala: 0.9 });
    c.globalAlpha = 1;
  },
  desenhaConfirma(c) {
    c.fillStyle = 'rgba(6,2,14,.6)'; c.fillRect(0, 0, W, H);
    painel(c, W / 2 - 110, 70, 220, 78, 0.94);
    texto(c, 'APAGAR PROGRESSO?', W / 2, 80, { cor: '#ff9a7a', alinha: 'centro', escala: 1.8, sombra: '#3a0a0a' });
    texto(c, 'O SAVE ATUAL E OS CÃES LIBERADOS SERÃO PERDIDOS.', W / 2, 100, { cor: '#d8cce8', alinha: 'centro', escala: 0.85 });
    const o = { sel: this.osel, esc: this.oesc, zonas: [] };
    ['NÃO', 'SIM'].forEach((s, i) => {
      const x = W / 2 + (i ? 46 : -46), sel = i === this.osel, k = this.oesc?.[i] ?? (sel ? 1 : 0), e = 1.3 + k * 0.5;
      texto(c, s, x, 128 - e * 3.6, { cor: sel ? (i ? '#ff7a6a' : '#ffd040') : '#efe6ff', alinha: 'centro', escala: e, sombra: '#2a0a0a' });
      if (sel) osso(c, x - larguraTexto(s, e) / 2 - 12, 128, Math.sin(this.t * 5) * 0.35);
      o.zonas[i] = { x: x - 36, y: 118, w: 72, h: 20 };
    });
    this.ozonas = o.zonas;
  },
  desenhaOpcoes(c) {
    c.fillStyle = 'rgba(8,4,20,.45)'; c.fillRect(0, 0, W, H);
    painel(c, 56, 22, W - 112, 176, 0.88);
    texto(c, 'OPÇÕES', W / 2, 30, { cor: '#ffd36a', alinha: 'centro', escala: 2, sombra: '#5a2a0a' });
    const L = this.linhasOpcoes(); this.zonas = []; this.trilho = [];
    L.forEach((l, i) => {
      const y = 62 + i * 21, sel = i === this.sel, cor = sel ? '#ffd040' : '#efe6ff';
      if (sel) { c.fillStyle = 'rgba(255,208,64,.1)'; c.fillRect(64, y - 9, W - 128, 18); osso(c, 76 + Math.sin(this.t * 7) * 1.5, y, Math.sin(this.t * 5) * 0.35); }
      texto(c, l.rot, 90, y - 4.5, { cor, escala: 1.25 });
      this.zonas[i] = { x: 64, y: y - 9, w: W - 128, h: 18 };
      const vx = 206, vw = 92;
      if (l.tipo === 'vol') {
        const v = opcoes[l.id];
        c.fillStyle = '#2a2048'; c.fillRect(vx, y - 2, vw, 4);
        const gg = c.createLinearGradient(vx, 0, vx + vw, 0); gg.addColorStop(0, '#f39a2a'); gg.addColorStop(1, '#ffe08a');
        c.fillStyle = gg; c.fillRect(vx, y - 2, vw * v, 4);
        for (let k = 1; k < 10; k++) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(vx + vw * k / 10, y - 2, 0.6, 4); }
        pata(c, vx + vw * v, y - 1, 0.62, '#3a1404'); pata(c, vx + vw * v, y - 1.4, 0.52, sel ? '#ffd040' : '#fff1d0');
        texto(c, Math.round(v * 100) + '%', vx + vw + 22, y - 4, { cor, alinha: 'direita', escala: 0.95 });
        this.trilho[i] = { x: vx, y: y - 2, w: vw, h: 4 };
      } else if (l.tipo === 'liga') {
        const on = !!opcoes[l.id], s = on ? l.on : l.off;
        c.fillStyle = on ? '#3a8a4a' : '#5a2a3a'; c.beginPath(); c.roundRect ? c.roundRect(vx + 24, y - 6, 44, 12, 6) : c.rect(vx + 24, y - 6, 44, 12); c.fill();
        c.fillStyle = '#fff1d0'; c.beginPath(); c.arc(on ? vx + 62 : vx + 30, y, 4.5, 0, Math.PI * 2); c.fill();
        texto(c, s, vx + 46, y + 8, { cor: on ? '#9aff9a' : '#ffaaaa', alinha: 'centro', escala: 0.75 });
      }
    });
    if (this.aviso > 0) texto(c, 'ORGANIZAR BOTÕES SÓ EM TELA DE TOQUE', W / 2, 186, { cor: '#ffb08a', alinha: 'centro', escala: 0.9 });
    this.rodape(c, '↑↓ ESCOLHER    ←→ AJUSTAR    ESC: VOLTAR');
  },
  desenhaCreditos(c) {
    c.fillStyle = 'rgba(8,4,20,.72)'; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(0, 8, W, H - 22); c.clip();
    let y = H - this.cy;
    for (const [k, s] of CREDITOS) {
      const h = ALT_CRED[k];
      if (y > -70 && y < H + 10) {
        if (k === 'logo') desenhaLogo(c, W / 2, y + 22, this.t, 0.75);
        else if (k === 't') texto(c, s, W / 2, y, { cor: '#f4a04a', alinha: 'centro', escala: 0.95 });
        else if (k === 'n') texto(c, s, W / 2, y, { cor: '#fff3d6', alinha: 'centro', escala: 1.5, sombra: '#2a0a2a' });
        else if (k === 'p') texto(c, s, W / 2, y, { cor: '#b8a8d0', alinha: 'centro', escala: 0.85 });
        else if (k === 'f') texto(c, s, W / 2, y, { cor: '#ffd36a', alinha: 'centro', escala: 1.4, sombra: '#5a2a0a' });
        else if (k === 'caes') CAES.forEach((cao, n) => {
          const x = W / 2 + (n - 3) * 44;
          S.desenhaCaramelo(c, x, y + 30, { estado: 'correr', t: this.t + n * 0.13, dir: 1, forma: 0, cao });
          texto(c, ACENTO[cao.nome] || cao.nome, x, y + 34, { cor: cao.cor, alinha: 'centro', escala: 0.75 });
        });
      }
      y += h;
    }
    c.restore();
    const gt = c.createLinearGradient(0, 8, 0, 30); gt.addColorStop(0, 'rgba(8,4,20,1)'); gt.addColorStop(1, 'rgba(8,4,20,0)'); c.fillStyle = gt; c.fillRect(0, 8, W, 22);
    this.rodape(c, 'PULO: ACELERAR    ESC: VOLTAR');
  },
};

// ---------- história: prólogo e epílogo ----------
// Cartões com máquina de escrever. PULO completa o texto / avança; START pula tudo.
const CHAVE_PROLOGO = 'caramelo-mundo-prologo';
const prologoVisto = () => { try { return localStorage.getItem(CHAVE_PROLOGO) === '1'; } catch (_) { return true; } };
const marcaPrologo = () => { try { localStorage.setItem(CHAVE_PROLOGO, '1'); } catch (_) {} };
const caoId = id => CAES.find(k => k.id === id);

// Cenas (campo `cena`): 'rua' (padaria à noite), 'casa' (casa da Vó; luz: acesa|apagada), 'fabrica' (silhueta com o Sinal),
// 'coracao' (o Coração do Lar), 'osso' (Osso Dourado caindo), 'cidade' (cartaz), 'olhos' (olhos de lâmpada no escuro).
export const PROLOGO = [
  { tema: 'cidade', cena: 'rua', noite: true, titulo: 'SEM NOME', linhas: ['Ele não tinha nome. As crianças do bairro', 'começaram a chamá-lo de Caramelo.', 'Dormia sob a marquise da padaria.'], caes: ['caramelo'] },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', titulo: 'A VÓ CIDA', linhas: ['No fim da rua morava a Vó Cida. Toda noite,', 'um pote de água e um osso esperavam no portão.', 'Ele comia. E ia embora.'], caes: ['caramelo'] },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', titulo: 'O MEDO', linhas: ['Ela abriu o portão para ele mais de uma vez.', 'Ele nunca entrou. Gostar de alguém é bom.', 'Ser deixado de novo, não.'], caes: ['caramelo'] },
  { tema: 'quintal', titulo: 'PAÇOCA E PIPOCA', linhas: ['Seus únicos amigos: Paçoca, um salsicha medroso', 'que faz piada de tudo, e Pipoca, uma pug sábia', 'que manda em todo mundo.'], caes: ['pacoca', 'caramelo', 'pipoca'] },
  { tema: 'caverna', cena: 'coracao', titulo: 'O CORAÇÃO DO LAR', linhas: ['Pipoca contava a lenda das Cinco Terras,', 'ligadas pela Trilha dos Ossos. No centro batia', 'o Coração do Lar, a luz que guia o bicho perdido.'] },
  { tema: 'caverna', cena: 'coracao', apagado: true, titulo: 'A LENDA', linhas: ['"Quando o Coração brilha, nenhum animal', 'fica sozinho", dizia ela.', 'Mas fazia anos que ninguém o via brilhar.'] },
  { tema: 'fabrica', cena: 'fabrica', noite: true, titulo: 'O SINAL DO ESQUECIMENTO', linhas: ['Naquela noite, a chaminé da Fábrica Velha acendeu.', 'Uma luz roxa. Um zumbido baixo.', 'E, pelo bairro, todos começaram a esquecer.'] },
  { tema: 'quintal', cena: 'casa', luz: 'apagada', noite: true, titulo: 'O PORTÃO FECHADO', linhas: ['O pote ficou vazio. O portão, fechado.', 'A Vó olhou para ele como quem olha um estranho.', 'Ela tinha esquecido o Caramelo.'], caes: ['caramelo'], susto: true },
  { tema: 'quintal', cena: 'casa', luz: 'apagada', noite: true, titulo: 'QUERER', linhas: ['Pela primeira vez, doeu.', 'O Caramelo queria aquele lar.', 'E só percebeu quando perdeu.'], caes: ['caramelo'] },
  { tema: 'quintal', cena: 'osso', noite: true, titulo: 'O OSSO DOURADO', linhas: ['Então algo caiu do céu, brilhando: um Osso Dourado.', 'Ele pulsava como um coração.', 'O Caramelo latiu, e os três foram atrás.'], caes: ['pacoca', 'caramelo', 'pipoca'], corre: true },
];
export const EPILOGO = [
  { tema: 'fabrica', cena: 'coracao', titulo: 'O CORAÇÃO BATE', linhas: ['Os Ossos se juntaram, e o Coração do Lar', 'voltou a bater. Uma luz dourada correu', 'pela Trilha dos Ossos, pelas Cinco Terras.'] },
  { tema: 'fabrica', cena: 'fabrica', apagado: true, titulo: 'O SINAL SE APAGA', linhas: ['Na chaminé, a luz roxa tremeu e se apagou.', 'Pelo mundo todo, bichos e pessoas', 'lembraram de quem amavam.'] },
  { tema: 'fabrica', cena: 'coleira', titulo: 'A COLEIRA', linhas: ['Das ruínas, só restou uma coleira velha.', 'Na plaquinha gasta, um nome: BIGODE.', 'O Caramelo a guardou.'], caes: ['caramelo'] },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', titulo: 'A VÓ LEMBRA', linhas: ['No fim da rua, a Vó Cida acordou', 'com um nome na boca: "Caramelo?"', 'E correu até o portão.'] },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', titulo: 'O PORTÃO', linhas: ['O portão estava aberto. Como sempre esteve.', 'Desta vez, o Caramelo entrou.'], caes: ['caramelo'] },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', titulo: 'A FAMÍLIA', linhas: ['E não entrou sozinho: Paçoca, Pipoca, Floquinho,', 'Trovão, Nevasca e Parafuso vieram junto.'], caes: ['pacoca', 'pipoca', 'floquinho', 'caramelo', 'trovao', 'nevasca', 'parafuso'], corre: true },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', titulo: 'O LAR DOS SETE', linhas: ['A Vó pintou uma placa no portão: LAR DOS SETE.', 'Parafuso ganhou coleira de verdade.', 'Ninguém ficou de fora.'], caes: ['caramelo', 'parafuso'] },
  { tema: 'cidade', cena: 'cartaz', noite: true, titulo: 'LONGE DALI', linhas: ['Numa cidade distante, uma moça cola um cartaz:', '"PROCURA-SE: BIGODE. Gato rajado. Muito amado."', 'O nome dela é Lia.'] },
  { tema: 'cidade', cena: 'olhos', noite: true, titulo: 'NA ESQUINA', linhas: ['No escuro da esquina, um par de olhos', 'de lâmpada observa o cartaz.', 'E, desta vez, não vai embora.'] },
  { tema: 'quintal', cena: 'casa', luz: 'acesa', noite: true, titulo: 'FIM', linhas: ['Lar não é onde você nasce.', 'É quem espera você voltar.'], caes: ['caramelo'] },
];

// ---------- cenas ilustradas dos cartões ----------
function cenaCasa(c, t, luz) {
  const x = W / 2 + 70, y = 118;
  c.fillStyle = '#3a2a3a'; c.fillRect(x - 34, y - 40, 68, 40);           // parede
  c.fillStyle = '#5a2a2a'; c.beginPath(); c.moveTo(x - 42, y - 40); c.lineTo(x, y - 66); c.lineTo(x + 42, y - 40); c.fill(); // telhado
  c.fillStyle = '#2a1a22'; c.fillRect(x - 8, y - 22, 16, 22);            // porta
  const acesa = luz === 'acesa';
  c.fillStyle = acesa ? '#ffd870' : '#1a1a2a'; c.fillRect(x + 14, y - 32, 12, 10); c.fillRect(x - 26, y - 32, 12, 10);
  if (acesa) { const g = c.createRadialGradient(x + 20, y - 27, 2, x + 20, y - 27, 40); g.addColorStop(0, 'rgba(255,210,110,.35)'); g.addColorStop(1, 'rgba(255,210,110,0)'); c.fillStyle = g; c.fillRect(x - 30, y - 70, 100, 80); }
  // portão
  c.fillStyle = '#6a5a4a'; for (let i = 0; i < 7; i++) c.fillRect(x - 70 + i * 5, y - 18, 2, 18); c.fillRect(x - 71, y - 16, 34, 2);
  // pote
  c.fillStyle = '#5a8ac8'; c.fillRect(x - 64, y - 4, 8, 4);
}
function cenaFabrica(c, t, apagado) {
  const x = W - 90, y = 118;
  c.fillStyle = '#14101e';
  c.fillRect(x - 60, y - 40, 110, 40); c.fillRect(x + 20, y - 86, 14, 46);
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - 60 + i * 20, y - 40); c.lineTo(x - 50 + i * 20, y - 52); c.lineTo(x - 40 + i * 20, y - 40); c.fill(); }
  c.fillStyle = '#2a2236'; for (let i = 0; i < 5; i++) c.fillRect(x - 54 + i * 20, y - 30, 6, 8);
  if (apagado) { c.fillStyle = `rgba(120,120,140,${0.3 + Math.sin(t * 2) * 0.1})`; c.beginPath(); c.arc(x + 27, y - 96 - (t * 8) % 20, 8, 0, 7); c.fill(); return; }
  const p = 0.5 + Math.sin(t * 5) * 0.5;
  c.fillStyle = `rgba(200,80,255,${0.5 + p * 0.5})`; c.beginPath(); c.arc(x + 27, y - 90, 4 + p * 2, 0, 7); c.fill();
  for (let r = 0; r < 4; r++) { c.strokeStyle = `rgba(190,90,255,${0.55 - r * 0.12})`; c.lineWidth = 1; c.beginPath(); c.arc(x + 27, y - 90, 10 + r * 14 + ((t * 18) % 14), 0, 7); c.stroke(); }
}
function cenaCoracao(c, t, apagado) {
  const x = W / 2, y = 70, b = apagado ? 0.25 : 0.7 + Math.sin(t * 4) * 0.3;
  const g = c.createRadialGradient(x, y, 2, x, y, 60); g.addColorStop(0, `rgba(255,220,120,${0.7 * b})`); g.addColorStop(1, 'rgba(255,200,80,0)');
  c.fillStyle = g; c.fillRect(x - 70, y - 70, 140, 140);
  c.fillStyle = apagado ? '#6a5a3a' : '#ffd040';
  c.beginPath(); c.arc(x - 8, y - 4, 9, 0, 7); c.arc(x + 8, y - 4, 9, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x - 17, y - 1); c.lineTo(x, y + 20); c.lineTo(x + 17, y - 1); c.fill();
  for (let i = 0; i < 5; i++) { const a = t * 0.6 + i * 1.256, r = 44; S.desenhaOsso(c, x + Math.cos(a) * r - 6, y + Math.sin(a) * r * 0.5 - 4, t, !apagado); }
}
function cenaRua(c, t) {
  c.fillStyle = '#1e1830'; c.fillRect(20, 52, 120, 66);
  c.fillStyle = '#8a3a3a'; for (let i = 0; i < 8; i++) c.fillRect(14 + i * 17, 48, 15, 8); // marquise listrada
  c.fillStyle = '#e8e0d0'; for (let i = 0; i < 8; i += 2) c.fillRect(14 + i * 17, 48, 15, 8);
  c.fillStyle = 'rgba(255,210,120,.8)'; c.fillRect(34, 66, 36, 26);
  texto(c, 'PADARIA', 80, 40, { cor: '#ffd870', alinha: 'centro' });
  c.fillStyle = '#3a3448'; c.fillRect(W - 50, 40, 3, 78); c.fillStyle = `rgba(255,220,140,${0.8 + Math.sin(t * 9) * 0.1})`; c.fillRect(W - 54, 38, 11, 4);
}
function cenaCartaz(c, t) {
  c.fillStyle = '#3a3448'; c.fillRect(W / 2 + 60, 30, 5, 88);
  c.fillStyle = '#f0e6c8'; c.fillRect(W / 2 + 33, 48, 58, 54);
  texto(c, 'PROCURA-SE', W / 2 + 62, 51, { cor: '#8a2a2a', alinha: 'centro' });
  c.fillStyle = '#8a8f98'; c.fillRect(W / 2 + 50, 64, 24, 16); c.fillStyle = '#555a64'; for (let i = 0; i < 4; i++) c.fillRect(W / 2 + 52 + i * 6, 64, 2, 16);
  texto(c, 'BIGODE', W / 2 + 62, 86, { cor: '#2a1a1a', alinha: 'centro' });
  // a moça (silhueta)
  c.fillStyle = '#20182e'; c.fillRect(W / 2 + 8, 82, 14, 36); c.beginPath(); c.arc(W / 2 + 15, 76, 7, 0, 7); c.fill(); c.fillRect(W / 2 + 20, 86, 22, 4);
}
function cenaOlhos(c, t) {
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, W, 132);
  const pisca = (t % 3.2) > 3.05;
  if (!pisca) for (const dx of [-9, 9]) {
    const g = c.createRadialGradient(W / 2 + dx, 76, 1, W / 2 + dx, 76, 12); g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = g; c.fillRect(W / 2 + dx - 12, 64, 24, 24); c.fillStyle = '#fff8d8'; c.fillRect(W / 2 + dx - 2, 74, 4, 4);
  }
}
function cenaColeira(c, t) {
  const x = W / 2 + 60, y = 108;
  c.strokeStyle = '#8a2a2a'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, 22, 7, 0, 0, 7); c.stroke(); c.lineWidth = 1;
  c.fillStyle = '#d8b040'; c.beginPath(); c.arc(x, y + 9, 6, 0, 7); c.fill();
  texto(c, 'BIGODE', x, y + 18, { cor: '#f4c06a', alinha: 'centro' });
  c.fillStyle = `rgba(120,120,140,${0.25 + Math.sin(t) * 0.08})`; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(40 + i * 60, 100 - ((t * 10 + i * 20) % 60), 14, 0, 7); c.fill(); }
}
function cenaOsso(c, t) {
  const y = 20 + ((t * 40) % 70), x = W / 2 + 70;
  const g = c.createRadialGradient(x + 6, y + 4, 1, x + 6, y + 4, 26); g.addColorStop(0, 'rgba(255,220,100,.6)'); g.addColorStop(1, 'rgba(255,220,100,0)');
  c.fillStyle = g; c.fillRect(x - 24, y - 24, 60, 60);
  S.desenhaOsso(c, x, y, t, true);
}
const CENAS = { casa: (c, t, k) => cenaCasa(c, t, k.luz), fabrica: (c, t, k) => cenaFabrica(c, t, k.apagado), coracao: (c, t, k) => cenaCoracao(c, t, k.apagado), rua: cenaRua, cartaz: cenaCartaz, olhos: cenaOlhos, coleira: cenaColeira, osso: cenaOsso };

const cenaHistoria = {
  hd: true, t: 0, i: 0, tc: 0, d: {},
  entra(d = {}) { this.d = d; this.t = 0; this.i = 0; this.tc = 0; if (d.musica) try { tocaMusica(d.musica); } catch (_) {} },
  sai() {},
  total() { return this.d.cartoes[this.i].linhas.join('').length; },
  atualiza(dt) {
    this.t += dt; this.tc += dt;
    if (this.t < 0.3) return;
    const acaba = () => { const f = this.d.aoAcabar; this.d.aoAcabar = null; f?.(); };
    if (Input.startP) { som('enter'); acaba(); return; }
    if (Input.puloP || Input.acaoP) {
      if (this.tc * 40 < this.total()) { this.tc = 99; return; }
      som('select');
      if (++this.i >= this.d.cartoes.length) { this.i--; acaba(); return; }
      this.tc = 0;
    }
  },
  desenha(c) {
    const k = this.d.cartoes[this.i];
    S.desenhaFundo(c, k.tema, this.t * 12, 0, this.t);
    if (k.noite) { c.fillStyle = 'rgba(14,6,34,.55)'; c.fillRect(0, 0, W, H); }
    if (k.susto) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, W, H); }
    CENAS[k.cena]?.(c, this.t, k);
    // chão simples
    c.fillStyle = 'rgba(10,8,24,.55)'; c.fillRect(0, 118, W, 2);
    const cs = (k.caes || []).map(caoId).filter(Boolean);
    const lado = k.cena === 'casa' || k.cena === 'osso' || k.cena === 'coleira' ? -60 : 0;
    cs.forEach((cao, n) => {
      const x = W / 2 + lado + (n - (cs.length - 1) / 2) * 30 + (k.corre ? Math.sin(this.t * 2 + n) * 4 : 0);
      const pula = k.corre ? Math.abs(Math.sin(this.t * 5 + n)) * 6 : 0;
      c.save(); c.translate(Math.round(x), 116 - pula); c.scale(2, 2);
      S.desenhaCaramelo(c, 0, 0, { estado: k.corre ? 'correr' : (k.susto && cao.id === 'caramelo' ? 'latir' : 'parado'), t: this.t, dir: 1, forma: 0, cao, silhueta: !!k.silhueta });
      c.restore();
    });
    // vinheta
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    caixa(c, 16, 126, W - 32, 76);
    texto(c, k.titulo, 28, 132, { cor: '#f4c06a', escala: 1.4 });
    let resta = Math.floor(this.tc * 40);
    k.linhas.forEach((l, n) => { const p = l.slice(0, Math.max(0, resta)); resta -= l.length; if (p) texto(c, p, 28, 152 + n * 12, { cor: '#fff' }); });
    const pronto = this.tc * 40 >= this.total();
    if (pronto && Math.floor(this.t * 3) % 2) texto(c, '▶', W - 30, 188, { cor: '#ffe060' });
    texto(c, (this.i + 1) + '/' + this.d.cartoes.length + '   START: PULAR', W - 18, 205, { cor: '#aaa', alinha: 'direita' });
  },
};

// ---------- intro de cada mundo no mapa (o mistério daquele mundo) ----------
// Na primeira chegada a um mundo, uma faixa elegante desce sobre o mapa. Mundos vistos: localStorage 'caramelo-mundo-intros'.
const CHAVE_INTROS = 'caramelo-mundo-intros';
const introsVistas = () => { try { return JSON.parse(localStorage.getItem(CHAVE_INTROS) || '[]'); } catch (_) { return []; } };
const marcaIntro = n => { try { const v = introsVistas(); if (!v.includes(n)) localStorage.setItem(CHAVE_INTROS, JSON.stringify([...v, n])); } catch (_) {} };
let introMundo = null; // { m, t }
function instalaIntroMundo(cena) {
  const entra = cena.entra, atualiza = cena.atualiza, desenha = cena.desenha;
  cena.entra = function (d = {}) {
    const r = entra.call(this, d);
    const r0 = introDoMapa({ d, posMapa: estado.posMapa, fases: FASES, vistos: introsVistas() });
    try { localStorage.setItem(CHAVE_INTROS, JSON.stringify(r0.vistos)); } catch (_) {}
    const m = r0.mostrar && MUNDOS.find(x => x.n === r0.mostrar);
    introMundo = m ? { m, t: 0 } : null;
    return r;
  };
  cena.atualiza = function (dt) {
    if (introMundo) {
      introMundo.t += dt;
      if (introMundo.t > 0.8 && (Input.puloP || Input.startP || Input.acaoP)) { som('select'); marcaIntro(introMundo.m.n); introMundo = null; Input.puloP = Input.startP = Input.acaoP = false; }
      return;
    }
    return atualiza.call(this, dt);
  };
  cena.desenha = function (c) {
    desenha.call(this, c);
    if (introMundo) desenhaIntroMundo(c, introMundo);
  };
}
function desenhaIntroMundo(c, { m, t }) {
  const a = Math.min(1, t * 3);
  c.fillStyle = `rgba(4,2,12,${0.55 * a})`; c.fillRect(0, 0, W, H);
  const h = 84, y = H / 2 - h / 2 + (1 - a) * 20;
  c.fillStyle = `rgba(12,10,30,${0.92 * a})`; c.fillRect(0, y, W, h);
  c.fillStyle = '#f4c06a'; c.fillRect(0, y, W, 1); c.fillRect(0, y + h - 1, W, 1);
  c.fillStyle = '#8a4b1a'; c.fillRect(0, y + 2, W, 1); c.fillRect(0, y + h - 3, W, 1);
  c.globalAlpha = a;
  texto(c, 'MUNDO ' + m.n, W / 2, y + 8, { cor: m.cor || '#f4c06a', alinha: 'centro' });
  texto(c, m.nome, W / 2, y + 20, { cor: '#fff', alinha: 'centro', escala: 2, sombra: '#000' });
  const txt = m.intro.slice(0, Math.max(0, Math.floor((t - 0.4) * 40)));
  texto(c, txt, Math.round(W / 2 - larguraTexto(m.intro) / 2), y + 46, { cor: '#ffe9b8' });
  texto(c, 'AMEAÇA: ' + m.vilao, W / 2, y + 62, { cor: '#ff8a7a', alinha: 'centro' });
  if (t > 0.8 && Math.floor(t * 3) % 2) texto(c, '▶', W - 16, y + h - 14, { cor: '#ffe060' });
  c.globalAlpha = 1;
}
instalaIntroMundo(cenaMapa);

// ---------- game over ----------
const cenaGameOver = {
  hd: true, t: 0, sel: 0, esc: null, zonas: [], ab: 0, tr: null,
  entra() { this.t = 0; this.sel = 0; this.esc = null; this.tr = null; this.ab = 0; lePonteiro(); try { tocaMusica('gameover'); } catch (_) {} },
  sai() {},
  atualiza(dt) {
    this.t += dt;
    const p = lePonteiro();
    if (irisPasso(this, dt)) return;
    if (this.t < 1.2) return;
    const ok = atualizaLista(this, 2, p, dt);
    if (ok < 0) return;
    som('enter');
    estado.vidas = 5; estado.ossos = 0; estado.forma = 0; salva();
    irisFecha(this, () => ok === 0 ? trocaCena(cenaMapa, {}) : trocaCena(cenaTitulo, { tela: 'menu' }));
  },
  desenha(c) {
    const t = this.t;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07040f'); g.addColorStop(1, '#1e0c2a');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // chuva fina
    c.fillStyle = 'rgba(150,140,200,.25)';
    for (let i = 0; i < 50; i++) { const x = (i * 47.3 + t * 30) % W, y = (i * 31 + t * 180) % H; c.fillRect(x, y, 0.7, 5); }
    const gl = c.createRadialGradient(W / 2, 140, 4, W / 2, 140, 70); gl.addColorStop(0, 'rgba(255,200,120,.18)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = gl; c.fillRect(0, 60, W, 140);
    const a = Math.min(1, t / 0.8);
    c.globalAlpha = a;
    texto(c, 'GAME OVER', W / 2, 34 + (1 - a) * 10, { cor: '#ff6a5a', alinha: 'centro', escala: 3.6, sombra: '#3a0a0a' });
    c.globalAlpha = 1;
    c.save(); c.translate(W / 2, 124); c.scale(2, 2);
    S.desenhaCaramelo(c, 0, 0, { estado: 'parado', t: 0.01, dir: 1, forma: 0, sy: 0.82 + Math.sin(t * 2) * 0.02, sx: 1.05, cao: caoAtual() });
    c.restore();
    texto(c, 'ATÉ O MAIS FORTE DOS VIRA-LATAS PRECISA DE UMA SONECA...', W / 2, 132, { cor: '#c8bcd8', alinha: 'centro', escala: 0.9 });
    if (t > 1.2) { painel(c, W / 2 - 80, 148, 160, 44, 0.7); desenhaLista(c, this, ['TENTAR DE NOVO', 'MENU PRINCIPAL'], W / 2, 160, 18, t, { base: 1.15, cresce: 0.4, largura: 150 }); }
    irisDesenha(c, this);
  },
};

// ---------- escolha de cão: carrossel com pedestal ----------
// dados: { novos?: [cão], id?, venceu?, voltaMapa?, doMenu? }
const ACENTO = { PACOCA: 'PAÇOCA', TROVAO: 'TROVÃO', 'CAO-ROBO': 'CÃO-ROBÔ' };
const NOME_PODER = { planador: 'ORELHAS-PLANADOR', cavar: 'CAVAR', bola: 'PUG-BOLA', nuvem: 'POMPONS-NUVEM', trovao: 'LATIDO-TROVÃO', arranque: 'ARRANQUE DE NEVE', mola: 'PERNAS-MOLA' };
const DESC_PODER = {
  planador: 'SEGURE PULO NA QUEDA: AS ORELHAS ABREM E ELE PLANA. O VENTO O LEVA PARA CIMA.',
  cavar: 'SEGURE AÇÃO CONTRA A TERRA FOFA PARA CAVAR. TÃO BAIXINHO QUE CABE EM FRESTAS.',
  bola: 'BAIXO CORRENDO: VIRA BOLA. ROLA RÁPIDO, DERRUBA INIMIGOS E QUEBRA PAREDE RACHADA.',
  nuvem: 'ATÉ 2 PULOS NO AR. CADA UM SOLTA UMA NUVEM DE PELO QUE VIRA DEGRAU.',
  trovao: 'SEGURE AÇÃO E SOLTE: A ONDA QUEBRA PAREDES, TOCA SINOS DE LONGE E ATORDOA CHEFES.',
  arranque: 'AÇÃO DÁ UMA ARRANCADA QUE CONGELA A ÁGUA. NÃO ESCORREGA NO GELO.',
  mola: 'SEGURE BAIXO PARA CARREGAR E PULE: SUPER PULO. PESADO, ANDA NO FUNDO DA ÁGUA.',
};
function quebra(s, larg, e = 1) {
  const out = []; let l = '';
  for (const p of String(s).split(' ')) { const n = l ? l + ' ' + p : p; if (larguraTexto(n, e) > larg && l) { out.push(l); l = p; } else l = n; }
  if (l) out.push(l); return out;
}
const barra = (c, x, y, n, cor) => { for (let i = 0; i < 5; i++) { c.fillStyle = i < n ? cor : '#2a2440'; c.beginPath(); c.roundRect ? c.roundRect(x + i * 10, y, 8, 5, 2) : c.rect(x + i * 10, y, 8, 5); c.fill(); } };
export const cenaEscolha = {
  hd: true, t: 0, i: 0, pos: 0, dados: {}, ab: 0, tr: null, zonas: {},
  entra(d = {}) {
    this.t = 0; this.dados = d || {}; this.tr = null; this.ab = 0; lePonteiro();
    this.i = Math.max(0, CAES.findIndex(c => c.id === (this.dados.novos?.[0]?.id || caoAtual().id))); this.pos = this.i;
    if (this.dados.novos?.length) som('coin1up');
  },
  sai() {},
  sel() { return modp(this.i, CAES.length); },
  atualiza(dt) {
    this.t += dt;
    this.pos += (this.i - this.pos) * Math.min(1, dt * 12);
    const p = lePonteiro();
    if (irisPasso(this, dt)) return;
    const z = this.zonas;
    if (Input.esqP || (p.clique && dentro(z.esq))) { this.i--; som('select'); }
    if (Input.dirP || (p.clique && dentro(z.dir))) { this.i++; som('select'); }
    if (this.t < 0.3) return;
    const cao = CAES[this.sel()], d = this.dados;
    const vaiMapa = () => irisFecha(this, () => trocaCena(cenaMapa, d.venceu ? { id: d.id, venceu: true } : {}));
    if (confirma() || (p.clique && dentro(z.centro))) {
      if (escolheCao(cao.id)) { som('enter'); if (d.doMenu) irisFecha(this, () => trocaCena(cenaTitulo, { tela: 'menu', item: 'caes' })); else vaiMapa(); }
      else som('bump');
    } else if (volta() || (p.clique && dentro(z.voltar))) {
      som('pause');
      if (d.venceu || d.voltaMapa) vaiMapa();
      else irisFecha(this, () => trocaCena(cenaTitulo, { tela: 'menu', item: d.doMenu ? 'caes' : 'novo' }));
    }
  },
  desenha(c) {
    const t = this.t, N = CAES.length, cao = CAES[this.sel()], ok = estaLiberado(cao.id);
    desenhaBairro(c, t * 0.5, { acordado: true });
    c.fillStyle = 'rgba(10,6,26,.78)'; c.fillRect(0, 0, W, H);
    // holofote sobre o pedestal
    const px = W / 2, py = 104;
    c.save(); c.globalCompositeOperation = 'lighter';
    const hg = c.createLinearGradient(0, 0, 0, py + 10); hg.addColorStop(0, 'rgba(255,220,150,0)'); hg.addColorStop(1, `rgba(255,214,140,${ok ? 0.2 : 0.08})`);
    c.fillStyle = hg; c.beginPath(); c.moveTo(px - 16, 0); c.lineTo(px + 16, 0); c.lineTo(px + 52, py + 8); c.lineTo(px - 52, py + 8); c.fill();
    c.restore();
    texto(c, 'ESCOLHA SEU CÃO', W / 2, 6, { cor: '#ffd36a', alinha: 'centro', escala: 1.8, sombra: '#5a2a0a' });
    // pontinhos
    CAES.forEach((k, n) => { c.fillStyle = n === this.sel() ? '#ffd040' : estaLiberado(k.id) ? '#8a7aa8' : '#3a3058'; c.beginPath(); c.arc(W / 2 + (n - (N - 1) / 2) * 8, 24, n === this.sel() ? 2.4 : 1.6, 0, Math.PI * 2); c.fill(); });
    // carrossel: vizinhos atrás, o escolhido por último
    const ordem = [];
    for (let n = 0; n < N; n++) { const d = modp(n - this.pos + N / 2, N) - N / 2; if (Math.abs(d) < 2.6) ordem.push([n, d]); }
    ordem.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    for (const [n, d] of ordem) {
      const k = CAES[n], lib = estaLiberado(k.id), ad = Math.abs(d);
      const x = px + d * 84, s = 3 - Math.min(ad, 1) - Math.max(0, Math.min(ad, 2) - 1) * 0.5, yb = py - Math.min(ad, 2) * 8;
      // pedestal
      c.globalAlpha = Math.max(0, 1 - ad * 0.38);
      const pw = 30 * s / 3 + 8;
      c.fillStyle = '#2a1e40'; c.beginPath(); c.ellipse(x, yb + 6, pw, 7 * s / 3, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4a3a6a'; c.fillRect(x - pw, yb, pw * 2, 6);
      c.fillStyle = '#6a5890'; c.beginPath(); c.ellipse(x, yb, pw, 5 * s / 3, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = ad < 0.5 ? '#f4c06a' : 'rgba(244,192,106,.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, yb, pw, 5 * s / 3, 0, 0, Math.PI * 2); c.stroke();
      if (ad < 0.5 && lib) { const gg = c.createRadialGradient(x, yb, 2, x, yb, pw + 10); gg.addColorStop(0, 'rgba(255,210,120,.35)'); gg.addColorStop(1, 'rgba(255,210,120,0)'); c.fillStyle = gg; c.fillRect(x - pw - 10, yb - 20, pw * 2 + 20, 34); }
      const est = ad < 0.5 && lib ? ['parado', 'correr', 'pular', 'latir'][Math.floor(t / 1.6) % 4] : 'parado';
      c.save(); c.translate(Math.round(x), yb + 1 - (est === 'pular' ? Math.abs(Math.sin(t * 4)) * 6 : 0)); c.scale(s, s);
      S.desenhaCaramelo(c, 0, 0, { estado: est, t: t + n * 0.3 + 0.01, dir: 1, forma: 0, rapido: true, cao: k, silhueta: !lib });
      c.restore();
      if (!lib) { c.fillStyle = 'rgba(80,70,120,.35)'; texto(c, '?', x, yb - 40 * s / 3, { cor: '#c8b8ff', alinha: 'centro', escala: 1.4 * s / 3 + 0.6 }); }
      c.globalAlpha = 1;
    }
    this.zonas = { centro: { x: px - 40, y: 34, w: 80, h: 84 }, esq: { x: px - 190, y: 30, w: 100, h: 90 }, dir: { x: px + 90, y: 30, w: 100, h: 90 }, voltar: { x: 0, y: H - 14, w: 80, h: 14 } };
    const bal = Math.sin(t * 5) * 2;
    texto(c, '◀', px - 170 - bal, 64, { cor: '#ffd040', escala: 2, sombra: '#3a1404' });
    texto(c, '▶', px + 160 + bal, 64, { cor: '#ffd040', escala: 2, sombra: '#3a1404' });
    // ficha do cão
    painel(c, 16, 124, W - 32, 74, 0.9);
    const nome = ok ? (ACENTO[cao.nome] || cao.nome) : '???', cor = ok ? cao.cor : '#8a80a0';
    texto(c, nome, 28, 131, { cor, escala: 2.1, sombra: '#000' });
    texto(c, ok ? (ACENTO[cao.raca] || cao.raca) : 'RAÇA DESCONHECIDA', 28, 150, { cor: '#c8bcd8', escala: 0.9 });
    const lab = ['VELOCIDADE', 'PULO', 'ESPECIAL'], cores = ['#5ae05a', '#4ab0ff', '#ff8a3a'];
    lab.forEach((l, n) => { texto(c, l, 28, 162 + n * 10, { cor: '#efe6ff', escala: 0.8 }); barra(c, 78, 163 + n * 10, ok ? cao.barras[n] : 0, cores[n]); });
    c.fillStyle = 'rgba(244,192,106,.35)'; c.fillRect(140, 132, 1, 58);
    const pid = cao.mods?.poder, tx = 150, larg = W - 32 - (tx - 16) - 12;
    if (ok) {
      texto(c, 'PODER', tx, 131, { cor: '#f4a04a', escala: 0.85 });
      texto(c, NOME_PODER[pid] || 'LATIDO', tx, 141, { cor: '#ffd040', escala: 1.45, sombra: '#3a1404' });
      quebra(DESC_PODER[pid] || cao.poder, larg, 0.9).slice(0, 3).forEach((l, n) => texto(c, l, tx, 159 + n * 10, { cor: '#fff3d6', escala: 0.9 }));
      if (cao.id === caoAtual().id) texto(c, '✔ ESCOLHIDO', W - 26, 131, { cor: '#7aff7a', alinha: 'direita', escala: 0.85 });
    } else {
      texto(c, 'BLOQUEADO', tx, 131, { cor: '#ff8a8a', escala: 0.85 });
      texto(c, 'COMO LIBERAR', tx, 141, { cor: '#ffd040', escala: 1.45, sombra: '#3a1404' });
      quebra(cao.dica || '???', larg, 0.95).slice(0, 3).forEach((l, n) => texto(c, l, tx, 159 + n * 10, { cor: '#ffc8c8', escala: 0.95 }));
    }
    c.fillStyle = 'rgba(8,4,18,.6)'; c.fillRect(0, H - 14, W, 14);
    texto(c, '◀ ▶ ESCOLHER    PULO/ENTER: CONFIRMAR    ESC: VOLTAR', W / 2, H - 11, { cor: 'rgba(255,240,220,.85)', alinha: 'centro', escala: 0.85 });
    const nv = this.dados.novos;
    if (nv?.length && t < 5) {
      const a = Math.min(1, t * 3) * Math.min(1, (5 - t) * 2);
      c.globalAlpha = a; painel(c, W / 2 - 120, 32, 240, 16, 0.92);
      texto(c, 'NOVO CÃO LIBERADO: ' + nv.map(k => k.nome).join(', ') + '!', W / 2, 36, { cor: '#7aff7a', alinha: 'centro', escala: 0.95 });
      c.globalAlpha = 1;
    }
    desenhaAvisoTudo(c);
    irisDesenha(c, this);
  },
};

// ---------- código de liberar tudo ----------
// teclado: LIBERATUDO ou Konami (↑↑↓↓←→←→BA); toque: ◀◀▶▶◀▶◀▶. Só no título e na escolha de cão.
let avisoTudo = 0;
function desenhaAvisoTudo(c) {
  if (avisoTudo <= 0) return;
  avisoTudo -= 1 / 60;
  const y = 92 + Math.sin(avisoTudo * 10) * 2;
  caixa(c, W / 2 - 120, y - 8, 240, 34);
  texto(c, 'TUDO LIBERADO!', W / 2, y, { cor: Math.floor(avisoTudo * 8) % 2 ? '#ffe060' : '#ff8a3a', alinha: 'centro', escala: 3, sombra: '#000' });
}
export function liberaTudoCodigo() {
  liberaTodosCaes(); liberaTudo(true); salva();
  som('coin1up'); setTimeout(() => som('power'), 500);
  avisoTudo = 3;
}
const codigoAtivo = () => { const a = cenaAtual(); return a === cenaTitulo || a === cenaEscolha; };
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let teclas = [], letras = '';
addEventListener('keydown', e => {
  if (!codigoAtivo()) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  teclas = [...teclas, k].slice(-KONAMI.length);
  if (e.key.length === 1) letras = (letras + e.key.toUpperCase()).slice(-10);
  if (letras === 'LIBERATUDO' || teclas.join() === KONAMI.join()) { letras = ''; teclas = []; liberaTudoCodigo(); }
});
// toque / setas do Input: ◀◀▶▶◀▶◀▶
const TOQUE = 'EEDDEDED';
let seqToque = '';
function checaToque() {
  if (!codigoAtivo()) { seqToque = ''; return; }
  if (Input.esqP) seqToque += 'E'; else if (Input.dirP) seqToque += 'D'; else return;
  seqToque = seqToque.slice(-TOQUE.length);
  if (seqToque === TOQUE) { seqToque = ''; liberaTudoCodigo(); }
}
for (const cena of [cenaTitulo, cenaEscolha]) { const at = cena.atualiza; cena.atualiza = function (dt) { checaToque(); return at.call(this, dt); }; }

// fontes pixel antes da primeira tela (máscaras do texto ficam em cache)
try { await Promise.race([Promise.all([document.fonts.load('8px "Tiny5"'), document.fonts.load('16px "Pixelify Sans"')]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
iniciaMotor(document.getElementById('tela'));
ligaPonteiro(document.getElementById('tela'));
aplicaOpcoes();

const faseParam = params.get('fase');
if (faseParam && FASES.some(f => f.id === faseParam)) trocaCena(cenaFase, { id: faseParam });
else if (params.has('mapa')) trocaCena(cenaMapa, {});
else trocaCena(cenaTitulo, { tela: params.has('menu') ? 'menu' : 'logo' });

window.__caramelo = { estado, trocaCena, cenaTitulo, cenaGameOver, cenaFase, cenaMapa, cenaEscolha, opcoes, liberaTudoCodigo, cenaHistoria, PROLOGO, EPILOGO };

// para o mapa: abrir a escolha de cão (ex.: tecla AÇÃO) → abreEscolhaCao()
export function abreEscolhaCao() { trocaCena(cenaEscolha, { voltaMapa: true }); }
window.__caramelo.abreEscolhaCao = abreEscolhaCao;
