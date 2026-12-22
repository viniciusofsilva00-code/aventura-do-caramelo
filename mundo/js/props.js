// props.js — objetos de história (fase.props) e plaquinhas de segredo (fase.segredos), em pixel art
// no estilo Sunny Land: contorno escuro de 1 px, 3 tons por material, luz de cima à esquerda.
// Só desenho: nada aqui mexe em física. Chamado por fase.js na camada de decoração, antes das entidades.
import { TILE, texto, larguraTexto } from './motor.js';
import { cao as caoPorId } from './caes.js';

const CT = '#20142a'; // contorno
const r = Math.round;
const px = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(r(x), r(y), w, h); };
// caixa com contorno + 3 tons: [escuro, médio, claro]
function bloco(c, x, y, w, h, [esc, med, cla], op = {}) {
  px(c, x, y, w, h, CT);
  px(c, x + 1, y + 1, w - 2, h - 2, med);
  px(c, x + 1, y + 1, w - 2, 1, cla); px(c, x + 1, y + 1, 1, h - 2, cla);
  if (!op.semSombra) { px(c, x + 1, y + h - 2, w - 2, 1, esc); px(c, x + w - 2, y + 2, 1, h - 3, esc); }
}
const MADEIRA = ['#6a3a1e', '#a0622e', '#d0904a'];
const PAPEL = ['#b8a27a', '#e8dcb8', '#fff6dc'];
const METAL = ['#3e4656', '#6a7486', '#a8b2c2'];
const FERRUGEM = ['#5a2c1a', '#9a4e26', '#d07a3a'];
const VIOLETA = '160,90,255';

// pegada (4 dedos + almofada) centrada em (x,y)
function pegada(c, x, y, cor, contorno = CT) {
  const p = [[-3, -3, 2, 2], [-1, -4, 2, 2], [1, -4, 2, 2], [3, -3, 2, 2], [-2, 0, 5, 3]];
  c.fillStyle = contorno; for (const [a, b, w, h] of p) c.fillRect(r(x + a - 1), r(y + b - 1), w + 2, h + 2);
  c.fillStyle = cor; for (const [a, b, w, h] of p) c.fillRect(r(x + a), r(y + b), w, h);
}
function pegadaMini(c, x, y, cor, sombra) { // pegada sem contorno (8×7), com sombra de 1 px
  const p = [[-3, -3, 2, 2], [-1, -4, 2, 2], [1, -4, 2, 2], [3, -3, 2, 2], [-2, 0, 5, 3]];
  c.fillStyle = sombra; for (const [a, b, w, h] of p) c.fillRect(r(x + a), r(y + b + 1), w, h);
  c.fillStyle = cor; for (const [a, b, w, h] of p) c.fillRect(r(x + a), r(y + b), w, h);
}
function balao(c, cx, y, txt, cor = '#fff') {
  c.save(); c.globalAlpha = 0; const tw = texto(c, txt, 0, 0, { sombra: false }); c.restore();
  const w = Math.ceil(Math.max(tw, larguraTexto(txt))) + 8, h = 13, x = r(cx - w / 2);
  px(c, x - 1, y - 1, w + 2, h + 2, CT); px(c, x, y, w, h, '#fff6dc');
  px(c, r(cx) - 2, y + h + 1, 5, 1, CT); px(c, r(cx) - 1, y + h, 3, 2, '#fff6dc'); px(c, r(cx), y + h + 2, 1, 1, CT);
  texto(c, txt, r(cx), y + 3, { cor: '#3a2030', alinha: 'centro', sombra: false });
}
function brilho(c, x, y, raio, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, raio);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - raio, y - raio, raio * 2, raio * 2);
}

// ---------- props (x = esquerda do tile, b = chão / base do tile) ----------
const ARTE = {
  pote(c, x, b) { // pote de água vazio
    px(c, x + 2, b - 6, 12, 6, CT); px(c, x + 3, b - 5, 10, 4, '#3a7ad0'); px(c, x + 3, b - 5, 10, 1, '#7ab0f0'); px(c, x + 3, b - 2, 10, 1, '#244e90');
    px(c, x + 4, b - 5, 8, 1, '#2a2030'); // fundo seco, só uma gota
    px(c, x + 9, b - 4, 1, 1, '#a0d8ff');
    px(c, x + 5, b - 3, 6, 1, '#fff6dc'); // nome no pote
  },
  'cartaz-viu-este-cao'(c, x, b, t, o) { cartaz(c, x, b, t, o, 'VIU ESTE CÃO?', '#d98a3a', true); },
  'cartaz-procura-bigode'(c, x, b, t, o) { cartaz(c, x, b, t, o, 'PROCURA-SE', '#4a4a52', false, true); },
  'casa-vo-apagada'(c, x, b) { // casa da Vó, janela escura e porta fechada
    const X = x - 16, Y = b - 34;
    for (let i = 0; i < 12; i++) px(c, X + 18 - i * 2 - 1, Y + i, i * 4 + 2 + 2, 1, i === 0 ? CT : CT);
    for (let i = 1; i < 12; i++) { px(c, X + 18 - i * 2, Y + i, i * 4, 1, i < 4 ? '#d05a4a' : '#a83a32'); px(c, X + 18 - i * 2, Y + i, 2, 1, '#f08a6a'); }
    bloco(c, X + 1, Y + 12, 38, 22, ['#a08a6a', '#d8c4a0', '#f4e6c8']);
    bloco(c, X + 6, Y + 16, 10, 9, ['#1a1428', '#2a2440', '#3a3456']); px(c, X + 10, Y + 17, 2, 7, CT); px(c, X + 7, Y + 20, 8, 1, CT); // janela apagada
    bloco(c, X + 23, Y + 18, 10, 16, MADEIRA); px(c, X + 31, Y + 26, 1, 1, '#ffd860');
    px(c, X + 4, b - 1, 32, 1, '#6a5a40');
  },
  'garrafa-bilhete'(c, x, b, t) {
    const bob = Math.sin(t * 2 + x) > 0.6 ? 1 : 0;
    c.save(); c.translate(x + 8, b - 3 + bob); c.rotate(-0.35);
    px(c, -7, -3, 12, 6, CT); px(c, -6, -2, 10, 4, '#4ab08a'); px(c, -6, -2, 10, 1, '#9af0c8'); px(c, 5, -2, 3, 4, CT); px(c, 5, -1, 2, 2, '#a0622e');
    px(c, -4, -1, 6, 2, '#fff6dc'); px(c, -3, -1, 1, 1, '#b8a27a');
    c.restore();
  },
  'conchas-castelo'(c, x, b) { // conchas empilhadas: o "castelo" do Rei Caranguejo
    const sh = (cx, cy, cor) => { px(c, cx - 3, cy - 3, 7, 5, CT); px(c, cx - 2, cy - 2, 5, 3, cor); px(c, cx - 2, cy - 2, 2, 1, '#fff'); px(c, cx, cy - 2, 1, 3, '#c8706a'); };
    px(c, x - 3, b - 2, 22, 2, '#c8a060');
    sh(x, b - 2, '#f4b8a0'); sh(x + 6, b - 2, '#f8e0c0'); sh(x + 12, b - 2, '#f4c0d8');
    sh(x + 3, b - 6, '#f8e0c0'); sh(x + 9, b - 6, '#f4b8a0'); sh(x + 6, b - 10, '#ffd8e8');
    px(c, x + 6, b - 17, 1, 5, CT); px(c, x + 7, b - 17, 4, 3, '#d04a3a');
  },
  'cristal-memoria'(c, x, b, t, o) {
    const perto = o.perto, pulso = perto ? 0.5 + 0.5 * Math.sin(t * 9) : 0.3 + 0.2 * Math.sin(t * 2 + x);
    brilho(c, x + 8, b - 12, perto ? 26 : 14, '120,220,255', 0.35 * pulso + (perto ? 0.2 : 0));
    const pts = [[8, 22], [3, 14], [4, 4], [8, 0], [12, 4], [13, 14]];
    c.beginPath(); for (const [a, h] of pts) c.lineTo(x + a, b - h); c.closePath();
    c.fillStyle = CT; c.fill(); c.lineWidth = 2; c.strokeStyle = CT; c.stroke();
    c.beginPath(); for (const [a, h] of pts) c.lineTo(x + a + (a < 8 ? 1 : a > 8 ? -1 : 0), b - h + (h > 15 ? -1 : 1)); c.closePath();
    c.fillStyle = perto && pulso > 0.6 ? '#c8f4ff' : '#5ac8f0'; c.fill();
    px(c, x + 6, b - 18, 2, 10, '#e8fcff'); px(c, x + 9, b - 14, 2, 10, '#2a88c0');
    px(c, x + 2, b - 4, 12, 4, CT); px(c, x + 3, b - 3, 10, 3, '#6a5a6a');
    if (perto) { // memória: silhueta de Bigode (gato) no colo de Lia (menina)
      c.globalAlpha = 0.55 + 0.4 * pulso;
      const X = x + 4, Y = b - 34;
      px(c, X + 2, Y, 4, 4, '#1a3a5a'); px(c, X + 1, Y + 1, 1, 3, '#1a3a5a'); px(c, X + 6, Y + 1, 1, 3, '#1a3a5a'); // cabeça + cabelo
      px(c, X + 1, Y + 4, 6, 7, '#1a3a5a'); // vestido
      px(c, X + 6, Y + 6, 5, 3, '#1a3a5a'); px(c, X + 7, Y + 5, 1, 1, '#1a3a5a'); px(c, X + 10, Y + 5, 1, 1, '#1a3a5a'); px(c, X + 11, Y + 3, 1, 4, '#1a3a5a'); // Bigode
      px(c, X + 9, Y + 7, 1, 1, '#ffe060');
      c.globalAlpha = 1;
    }
  },
  'carrinho-sucata'(c, x, b) {
    px(c, x - 6, b - 2, 28, 2, '#4a3a30'); px(c, x - 6, b - 2, 28, 1, '#8a7a6a');
    bloco(c, x - 3, b - 13, 22, 9, FERRUGEM);
    px(c, x - 1, b - 16, 4, 4, '#6a7486'); px(c, x + 4, b - 17, 6, 5, '#a8b2c2'); px(c, x + 11, b - 15, 5, 3, '#5a4a3a'); px(c, x + 6, b - 17, 2, 1, CT);
    for (const wx of [x + 1, x + 13]) { px(c, wx, b - 5, 5, 5, CT); px(c, wx + 1, b - 4, 3, 3, '#6a7486'); px(c, wx + 2, b - 3, 1, 1, CT); }
  },
  'janela-gato-pelucia'(c, x, b) { // janela de casa vazia, gato de pelúcia esperando
    const X = x - 4, Y = b - 26;
    bloco(c, X, Y, 24, 22, MADEIRA);
    px(c, X + 3, Y + 3, 18, 14, CT); px(c, X + 4, Y + 4, 16, 12, '#2a3050'); px(c, X + 4, Y + 4, 16, 1, '#4a5078');
    px(c, X + 7, Y + 9, 7, 7, '#e8a040'); px(c, X + 7, Y + 7, 2, 2, '#e8a040'); px(c, X + 12, Y + 7, 2, 2, '#e8a040'); // gato
    px(c, X + 8, Y + 11, 1, 1, CT); px(c, X + 12, Y + 11, 1, 1, CT); px(c, X + 10, Y + 13, 1, 1, '#d04a5a'); px(c, X + 8, Y + 15, 5, 1, '#c07a20');
    px(c, X + 15, Y + 4, 1, 12, '#6a3a1e'); px(c, X + 4, Y + 10, 3, 1, '#6a3a1e');
    bloco(c, X - 2, Y + 17, 28, 4, MADEIRA);
    px(c, X + 17, Y + 5, 2, 3, '#4a5078'); // reflexo
  },
  'antena-sinal'(c, x, b, t) {
    for (let k = 0; k < 3; k++) { // anéis violeta do Sinal
      const f = ((t * 0.7 + k / 3) % 1), rad = 4 + f * 34;
      c.strokeStyle = `rgba(${VIOLETA},${(1 - f) * 0.7})`; c.lineWidth = 2;
      c.beginPath(); c.arc(x + 8, b - 30, rad, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    }
    px(c, x + 2, b - 3, 12, 3, CT); px(c, x + 3, b - 2, 10, 2, '#6a7486');
    px(c, x + 6, b - 28, 4, 26, CT); px(c, x + 7, b - 27, 2, 25, '#a8b2c2'); px(c, x + 8, b - 27, 1, 25, '#6a7486');
    for (let i = 0; i < 3; i++) { const w = 12 - i * 3; px(c, x + 8 - w / 2 - 1, b - 23 + i * 6 - 1 - 2, w + 2, 3, CT); px(c, x + 8 - w / 2, b - 24 + i * 6, w, 1, '#a8b2c2'); }
    const on = Math.floor(t * 3) % 2;
    px(c, x + 6, b - 32, 4, 4, CT); px(c, x + 7, b - 31, 2, 2, on ? '#e0a0ff' : '#8a4ad0');
    if (on) brilho(c, x + 8, b - 30, 8, VIOLETA, 0.6);
  },
  'foto-lia-bigode'(c, x, b, t, o) { // polaroid presa num prego
    const ang = Math.sin(t * 1.3 + x) * 0.05;
    c.save(); c.translate(x + 8, b - 24); c.rotate(ang);
    px(c, -1, -1, 2, 2, '#a8b2c2');
    px(c, -8, 1, 16, 18, CT); px(c, -7, 2, 14, 16, '#fff6dc'); px(c, -6, 3, 12, 10, '#7aa0c8'); px(c, -6, 10, 12, 3, '#5a8a4a');
    px(c, -4, 5, 3, 3, '#6a3a1e'); px(c, -5, 8, 5, 5, '#e85a7a'); // Lia
    px(c, 1, 9, 4, 3, '#4a4a52'); px(c, 1, 8, 1, 1, '#4a4a52'); px(c, 4, 8, 1, 1, '#4a4a52'); px(c, 5, 7, 1, 3, '#4a4a52'); // Bigode
    px(c, -5, 15, 10, 1, '#b8a27a');
    c.restore();
    px(c, x + 7, b - 2, 3, 2, '#6a5a40');
  },
  'esteira-coleiras'(c, x, b, t) { // esteira levando coleiras para a fornalha (à direita)
    const X = x - 8, w = 40;
    const brasa = 0.6 + 0.4 * Math.sin(t * 6);
    bloco(c, X + w, b - 20, 14, 20, ['#2a2028', '#4a3a40', '#6a5a60']);
    px(c, X + w + 3, b - 14, 8, 8, CT); px(c, X + w + 4, b - 13, 6, 7, `rgb(${r(200 + 55 * brasa)},${r(80 * brasa + 40)},20)`);
    brilho(c, X + w + 7, b - 10, 14, '255,120,30', 0.3 * brasa);
    px(c, X, b - 8, w, 6, CT); px(c, X + 1, b - 7, w - 2, 4, '#4a4a52'); px(c, X + 1, b - 7, w - 2, 1, '#8a8a92');
    const of = (t * 12) % 6;
    for (let i = 0; i < 7; i++) px(c, X + 2 + ((i * 6 + of) % (w - 4)), b - 5, 2, 1, '#2a2a32');
    for (const wx of [X + 2, X + w - 6]) { px(c, wx, b - 3, 4, 3, CT); px(c, wx + 1, b - 2, 2, 1, '#8a8a92'); }
    const cores = ['#d04a3a', '#3a7ad0', '#e8c040'];
    for (let i = 0; i < 3; i++) { // coleiras andando
      const cx = X + 2 + ((t * 12 + i * 13) % (w - 6));
      px(c, cx, b - 11, 6, 3, CT); px(c, cx + 1, b - 10, 4, 1, cores[i]); px(c, cx + 2, b - 9, 2, 1, '#e8c040');
    }
  },
  'engrenagem-coracao'(c, x, b, t) { // coração de engrenagens: bate e gira
    const bat = Math.max(0, Math.sin(t * 5)) ** 4, cx = x + 8, cy = b - 20, s = 1 + bat * 0.08;
    brilho(c, cx, cy, 26, '255,80,60', 0.25 + 0.25 * bat);
    c.save(); c.translate(cx, cy); c.scale(s, s);
    const eng = (ex, ey, R, ang, cor) => {
      c.save(); c.translate(ex, ey); c.rotate(ang);
      c.fillStyle = CT; for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.fillRect(-2, -R - 3, 4, 5); }
      c.beginPath(); c.arc(0, 0, R + 1, 0, 7); c.fill();
      c.fillStyle = cor; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      c.fillStyle = CT; c.fillRect(-1, -1, 3, 3); c.restore();
    };
    eng(-5, -3, 6, t * 1.2, '#9a4e26'); eng(5, -3, 6, -t * 1.2, '#d07a3a');
    c.fillStyle = CT; c.beginPath(); c.moveTo(-11, 0); c.lineTo(0, 13); c.lineTo(11, 0); c.fill();
    c.fillStyle = '#b5422d'; c.beginPath(); c.moveTo(-9, 1); c.lineTo(0, 11); c.lineTo(9, 1); c.fill();
    px(c, -5, -6, 2, 2, '#ffd0a0');
    c.restore();
    px(c, x + 6, b - 7, 4, 7, CT); px(c, x + 7, b - 7, 2, 7, '#6a7486'); px(c, x + 2, b - 2, 12, 2, CT);
  },
  frigorifico(c, x, b, t) { // câmara fria: porta de metal com geada
    const X = x - 4;
    bloco(c, X, b - 26, 24, 26, METAL);
    px(c, X + 3, b - 23, 18, 21, CT); px(c, X + 4, b - 22, 16, 19, '#8a96aa'); px(c, X + 4, b - 22, 16, 1, '#c8d4e4');
    px(c, X + 16, b - 15, 2, 6, CT); px(c, X + 6, b - 20, 8, 3, '#e8f4ff'); px(c, X + 7, b - 19, 2, 1, '#3a7ad0'); px(c, X + 10, b - 19, 3, 1, '#3a7ad0');
    px(c, X, b - 27, 24, 2, '#e8f8ff'); // geada no topo
    for (let i = 0; i < 5; i++) { const h = 2 + ((i * 7 + x) % 4); px(c, X + 2 + i * 5, b - 25, 2, h, '#c8ecff'); px(c, X + 2 + i * 5, b - 25 + h, 1, 1, '#ffffff'); }
    if (Math.floor(t * 2 + x) % 3 === 0) px(c, X + 18, b - 18, 1, 1, '#ffffff');
    px(c, X - 2, b - 1, 28, 1, '#c8ecff');
  },
  // ---- extras de cenário ----
  'bicho-espiral'(c, x, b, t) { // bicho escondido na moita, olhos com a espiral do Sinal
    c.fillStyle = CT; c.beginPath(); c.ellipse(x + 8, b - 5, 10, 7, 0, Math.PI, 0); c.fill(); c.fillRect(x - 2, b - 5, 20, 5);
    c.fillStyle = '#2f6a3a'; c.beginPath(); c.ellipse(x + 8, b - 5, 9, 6, 0, Math.PI, 0); c.fill(); c.fillRect(x - 1, b - 5, 18, 5);
    px(c, x + 1, b - 9, 4, 1, '#5aa04a'); px(c, x + 9, b - 11, 4, 1, '#5aa04a'); px(c, x + 2, b - 2, 12, 1, '#1e4a2a');
    olhoEspiral(c, x + 5, b - 6, t, 2); olhoEspiral(c, x + 11, b - 6, t, 2);
  },
  'espantalho-espiral'(c, x, b, t) {
    px(c, x + 7, b - 26, 2, 26, CT); px(c, x + 1, b - 20, 14, 2, CT);
    bloco(c, x + 3, b - 20, 10, 10, ['#7a5a20', '#b89a40', '#e0c870']);
    bloco(c, x + 4, b - 30, 8, 8, PAPEL); olhoEspiral(c, x + 6, b - 27, t, 2); olhoEspiral(c, x + 10, b - 27, t, 2);
    px(c, x + 2, b - 31, 12, 2, CT); px(c, x + 4, b - 34, 8, 3, '#6a3a1e');
  },
  coleira(c, x, b) { px(c, x + 2, b - 3, 12, 3, CT); px(c, x + 3, b - 2, 10, 1, '#d04a3a'); px(c, x + 7, b - 3, 3, 3, '#e8c040'); px(c, x + 8, b - 2, 1, 1, '#fff6dc'); },
  conchas(c, x, b) { for (const [a, cor] of [[2, '#f4b8a0'], [9, '#f8e0c0']]) { px(c, x + a - 1, b - 5, 7, 5, CT); px(c, x + a, b - 4, 5, 4, cor); px(c, x + a, b - 4, 2, 1, '#fff'); } },
  'varal-roupas'(c, x, b, t) {
    px(c, x - 8, b - 28, 2, 28, CT); px(c, x + 22, b - 28, 2, 28, CT);
    c.strokeStyle = '#e8dcb8'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 6, b - 26); c.quadraticCurveTo(x + 8, b - 22, x + 22, b - 26); c.stroke();
    const bal = Math.sin(t * 2) * 1;
    bloco(c, x - 2 + bal, b - 24, 8, 9, ['#2a5aa0', '#3a7ad0', '#7ab0f0']); bloco(c, x + 10 + bal, b - 24, 7, 7, ['#a83a5a', '#e85a7a', '#ff9ab0']);
  },
  ancora(c, x, b) { px(c, x + 7, b - 16, 3, 14, CT); px(c, x + 8, b - 15, 1, 13, '#6a7486'); px(c, x + 5, b - 18, 7, 3, CT); px(c, x + 2, b - 4, 13, 3, CT); px(c, x + 3, b - 3, 11, 1, '#6a7486'); px(c, x + 1, b - 7, 3, 4, CT); px(c, x + 13, b - 7, 3, 4, CT); },
  'sino-barco'(c, x, b, t) { const s = r(Math.sin(t * 2) * 1.5); px(c, x + 7, b - 22, 2, 22, CT); px(c, x + 3 + s, b - 20, 10, 9, CT); px(c, x + 4 + s, b - 19, 8, 7, '#e8c040'); px(c, x + 4 + s, b - 19, 2, 7, '#fff0a0'); },
  pipa(c, x, b, t) { const y = b - 30 + Math.sin(t * 1.5) * 3; c.strokeStyle = '#e8dcb8'; c.beginPath(); c.moveTo(x + 8, b); c.lineTo(x + 8, y + 10); c.stroke(); c.fillStyle = CT; c.beginPath(); c.moveTo(x + 8, y - 1); c.lineTo(x + 15, y + 5); c.lineTo(x + 8, y + 12); c.lineTo(x + 1, y + 5); c.fill(); c.fillStyle = '#e85a3a'; c.beginPath(); c.moveTo(x + 8, y + 1); c.lineTo(x + 13, y + 5); c.lineTo(x + 8, y + 10); c.lineTo(x + 3, y + 5); c.fill(); },
  lampiao(c, x, b, t) { px(c, x + 7, b - 22, 2, 22, CT); bloco(c, x + 4, b - 28, 8, 8, METAL); px(c, x + 5, b - 27, 6, 6, '#ffd860'); brilho(c, x + 8, b - 24, 16, '255,210,90', 0.35 + 0.1 * Math.sin(t * 7)); },
  regador(c, x, b) { bloco(c, x + 2, b - 9, 10, 9, ['#2a7a4a', '#3ab06a', '#8af0a8']); px(c, x + 12, b - 9, 4, 2, CT); px(c, x - 1, b - 7, 3, 4, CT); },
  trilho(c, x, b) { px(c, x - 8, b - 2, 32, 2, '#4a3a30'); px(c, x - 8, b - 2, 32, 1, '#a8b2c2'); for (let i = 0; i < 5; i++) px(c, x - 7 + i * 7, b - 1, 4, 1, '#6a3a1e'); },
  'igreja-sino'(c, x, b, t) { bloco(c, x, b - 30, 16, 30, PAPEL); px(c, x + 3, b - 36, 10, 6, CT); px(c, x + 4, b - 35, 8, 5, '#a83a32'); const s = r(Math.sin(t * 2)); px(c, x + 5 + s, b - 26, 6, 6, '#e8c040'); px(c, x + 5, b - 12, 6, 12, MADEIRA[0]); },
};
function olhoEspiral(c, x, y, t, R = 3) { // olhos com a espiral do Sinal
  px(c, x - R, y - R, R * 2 + 1, R * 2 + 1, '#fff6dc');
  c.strokeStyle = `rgb(${VIOLETA})`; c.lineWidth = 1; c.beginPath();
  for (let a = 0; a < 9; a += 0.4) { const rr = a / 9 * R; c.lineTo(x + 0.5 + Math.cos(a + t * 4) * rr, y + 0.5 + Math.sin(a + t * 4) * rr); }
  c.stroke();
}
function cartaz(c, x, b, t, o, titulo, corCao, rasgado, desbotado) {
  px(c, x + 7, b - 26, 2, 26, CT); px(c, x + 7, b - 26, 1, 26, '#6a3a1e'); // poste
  const ang = Math.sin(t * 1.6 + x * 0.1) * 0.06 + (o.perto ? Math.sin(t * 6) * 0.05 : 0);
  c.save(); c.translate(x + 8, b - 27); c.rotate(ang);
  c.globalAlpha = desbotado ? 0.8 : 1;
  px(c, -10, 0, 20, 22, CT); px(c, -9, 1, 18, 20, PAPEL[1]); px(c, -9, 1, 18, 1, PAPEL[2]); px(c, -9, 20, 18, 1, PAPEL[0]);
  px(c, -6, 6, 12, 9, desbotado ? '#b8b0a8' : '#c8d8e8'); // foto
  if (desbotado) { px(c, -3, 9, 6, 5, corCao); px(c, -3, 8, 1, 1, corCao); px(c, 2, 8, 1, 1, corCao); px(c, -2, 10, 1, 1, '#ffe060'); px(c, 1, 10, 1, 1, '#ffe060'); }
  else { px(c, -4, 9, 7, 5, corCao); px(c, -5, 8, 3, 3, corCao); px(c, -5, 9, 1, 3, '#a85e22'); px(c, -4, 9, 1, 1, CT); }
  px(c, -7, 2, 14, 3, '#a83a32'); px(c, -7, 2, 14, 1, '#d05a4a'); for (let i = 0; i < 4; i++) px(c, -6 + i * 4, 3, 2, 1, PAPEL[2]); // título
  px(c, -7, 17, 14, 1, '#b8a27a');
  if (rasgado) { for (let i = 0; i < 4; i++) { px(c, 9 - i, 17 + i, i + 1, 1, PAPEL[0]); px(c, 8 - i, 17 + i, 1, 1, CT); } px(c, -9, 12, 3, 1, PAPEL[0]); }
  c.globalAlpha = 1;
  px(c, -1, 0, 2, 2, '#d04a3a'); // tachinha
  c.restore();
}
function lore(c, x, b, t, o, id) { // pegada brilhando no chão, na cor do cão
  const cd = caoPorId(id); if (!cd) return;
  const p = 0.5 + 0.5 * Math.sin(t * 3 + x * 0.3);
  brilho(c, x + 8, b - 3, 12 + (o.perto ? 6 : 0), '255,230,140', 0.25 + 0.3 * p);
  pegada(c, x + 8, b - 3, cd.cor, cd.cor2);
  if (p > 0.85) px(c, x + 12, b - 10 + r(p * 2), 1, 1, '#fff6dc');
}

// ---------- plaquinha de segredo ----------
const VERBO = { caramelo: 'PLANA', pacoca: 'CAVA', pipoca: 'QUEBRA', floquinho: 'SOBE', trovao: 'ABRE', nevasca: 'CONGELA', parafuso: 'SALTA' };
const NOME = { caramelo: 'O CARAMELO', pacoca: 'A PAÇOCA', pipoca: 'A PIPOCA', floquinho: 'O FLOQUINHO', trovao: 'O TROVÃO', nevasca: 'A NEVASCA', parafuso: 'O PARAFUSO' };
function placaSegredo(c, s, t, jog, caoAtualId) {
  const cd = caoPorId(s.cao); if (!cd) return;
  const x = s.x * TILE, b = (s.y + 1) * TILE, cx = x + 8;
  const perto = jog && Math.abs(jog.x + jog.w / 2 - cx) < 36 && Math.abs(jog.y + jog.h - b) < 40;
  const certo = caoAtualId === s.cao;
  if (certo) brilho(c, cx, b - 14, perto ? 22 : 14, '255,220,90', perto ? 0.45 + 0.2 * Math.sin(t * 8) : 0.18);
  px(c, cx - 1, b - 8, 3, 8, CT); px(c, cx, b - 8, 1, 8, MADEIRA[1]); // estaca
  bloco(c, cx - 8, b - 20, 16, 13, MADEIRA);
  px(c, cx - 6, b - 17, 1, 1, '#4a2a14'); px(c, cx + 5, b - 17, 1, 1, '#4a2a14'); // pregos
  px(c, cx - 6, b - 19, 12, 11, '#4a2a14'); px(c, cx - 5, b - 18, 10, 9, '#f4e6c8'); px(c, cx - 5, b - 18, 10, 1, '#fff6dc'); // medalhão claro
  const claro = parseInt(cd.cor.slice(1, 3), 16) + parseInt(cd.cor.slice(3, 5), 16) + parseInt(cd.cor.slice(5, 7), 16) > 560;
  pegadaMini(c, cx, b - 12, claro ? cd.cor2 : cd.cor, claro ? '#6a5a50' : cd.cor2); // cão claro: pegada no tom escuro
  if (certo && perto) { // "!" quicando
    const dy = r(Math.abs(Math.sin(t * 6)) * -3);
    px(c, cx - 2, b - 34 + dy, 5, 9, CT); px(c, cx - 1, b - 33 + dy, 3, 6, '#ffe060');
    px(c, cx - 2, b - 24 + dy, 5, 4, CT); px(c, cx - 1, b - 23 + dy, 3, 2, '#ffe060');
  } else if (perto && !certo) balao(c, cx, Math.min(b - 38, r(jog.y) - 20), `SÓ ${NOME[s.cao] || cd.nome} ${VERBO[s.cao] || 'PASSA'} AQUI`);
}

// apoia o prop no primeiro chão sólido abaixo da célula (até 6 tiles); devolve a linha do chão em tiles
function chao(fase, tx, ty) {
  const sol = fase.mundo?.solido; if (!sol) return ty + 1;
  const ow = fase.mundo.oneway;
  for (let k = 1; k <= 6; k++) if (sol(tx, ty + k) || ow?.(tx, ty + k)) return ty + k;
  return ty + 1;
}
// Desenha props e plaquinhas visíveis. fase = estado F de fase.js; cam = {x,y,w,h} em px de mundo.
export function desenhaProps(c, fase, cam, t, jogador) {
  const def = fase.def || fase, caoId = fase.cao?.id || 'caramelo';
  const vis = (x) => x > cam.x - 64 && x < cam.x + cam.w + 64;
  const jc = jogador ? jogador.x + jogador.w / 2 : -1e9;
  for (const p of def.props || []) {
    const x = p.x * TILE;
    if (!vis(x)) continue;
    const b = chao(fase, p.x, p.y) * TILE;
    const o = { perto: jogador && Math.abs(jc - (x + 8)) < 44 && Math.abs(jogador.y + jogador.h - b) < 48 };
    if (p.tipo.startsWith('lore-')) { lore(c, x, b, t, o, p.tipo.slice(5)); continue; }
    const f = ARTE[p.tipo];
    if (f) { c.save(); f(c, x, b, t, o); c.restore(); }
  }
  for (const s of def.segredos || []) if (vis(s.x * TILE)) { c.save(); placaSegredo(c, s, t, jogador, caoId); c.restore(); }
}
export const TIPOS_PROPS = Object.keys(ARTE);
