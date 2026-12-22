// main.js — fluxo: título → mapa-múndi → fase → mapa…
import { W, H, Input, iniciaMotor, trocaCena, texto, caixa, cenaAtual, FONTE } from './motor.js';
import { CAES, caoAtual, escolheCao, estaLiberado, liberaTodosCaes, checaLiberacoes } from './caes.js';
import { estado, salva, carrega, concluiFase, liberaTudo } from './estado.js';
import { criaCenaMapa } from './mapa.js';
import { criaCenaFase } from './fase.js';
import { FASES } from './fases.js';
import { SFX, tocaMusica } from './audio.js';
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

// ---------- título ----------
const cenaTitulo = {
  hd: true, t: 0, x: -30,
  entra() { this.t = 0; this.x = -30; try { tocaMusica('titulo'); } catch (_) {} },
  sai() {},
  atualiza(dt) {
    this.t += dt; this.x += 110 * dt; if (this.x > W + 40) this.x = -40;
    if (this.t > 0.4 && (Input.startP || Input.puloP)) {
      som('enter');
      if (!prologoVisto()) trocaCena(cenaHistoria, { cartoes: PROLOGO, aoAcabar: () => { marcaPrologo(); trocaCena(cenaEscolha, {}); } });
      else trocaCena(cenaEscolha, {});
    }
  },
  desenha(c) {
    const camX = this.t * 60;
    S.desenhaFundo(c, 'quintal', camX, 0, this.t);
    // chão
    const p = S.pal('quintal');
    const off = Math.floor(camX) % 16;
    for (let x = -off; x < W + 16; x += 16) for (let y = H - 32; y < H; y += 16) S.desenhaTile(c, '#', x, y, Math.floor((x + camX) / 16), y / 16, 'quintal', (tx, ty) => ty >= (H - 32) / 16, this.t, {});
    // título com sombra e balanço
    const by = 34 + Math.sin(this.t * 2) * 3;
    logo(c, W / 2, by + 20);
    // Caramelo correndo + osso voando
    const yChao = H - 32;
    S.desenhaCaramelo(c, this.x, yChao, { estado: 'correr', t: this.t, dir: 1, forma: Math.floor(this.t / 4) % 3, rapido: true, cao: caoAtual() });
    const sx = this.x + 40 + Math.sin(this.t * 3) * 6;
    S.desenhaOsso(c, sx, yChao - 36 + Math.sin(this.t * 6) * 8, this.t, true);
    if (Math.floor(this.t * 2) % 2) texto(c, 'APERTE START', W / 2, 128, { cor: '#ffe060', alinha: 'centro', escala: 2 });
    texto(c, 'SETAS: ANDAR   ESPACO/Z: PULAR   SHIFT/X: CORRER E LATIR   ENTER: PAUSA', W / 2, H - 12, { cor: '#fff', alinha: 'centro' });
    texto(c, 'PONTOS: ' + Math.floor(estado.pontos), W - 6, 4, { cor: '#fff', alinha: 'direita' });
    desenhaAvisoTudo(c);
  },
};

function logo(c, x, y) {
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = `900 46px ${FONTE}`;
  c.fillStyle = 'rgba(60,20,0,.45)'; c.fillText('CARAMELO', x + 2, y + 4);
  c.lineWidth = 7; c.strokeStyle = '#5a2a0a'; c.strokeText('CARAMELO', x, y);
  const g = c.createLinearGradient(0, y - 20, 0, y + 20);
  g.addColorStop(0, '#fff1a0'); g.addColorStop(0.45, '#ffb43a'); g.addColorStop(1, '#e0601a');
  c.fillStyle = g; c.fillText('CARAMELO', x, y);
  c.font = `800 15px ${FONTE}`; c.lineWidth = 4; c.strokeStyle = '#2a1a4a';
  c.strokeText('MUNDO AFORA', x, y + 30); c.fillStyle = '#fff'; c.fillText('MUNDO AFORA', x, y + 30);
  c.restore();
}

// ---------- história: prólogo e epílogo ----------
// Cartões com máquina de escrever. PULO completa o texto / avança; START pula tudo.
const CHAVE_PROLOGO = 'caramelo-mundo-prologo';
const prologoVisto = () => { try { return localStorage.getItem(CHAVE_PROLOGO) === '1'; } catch (_) { return true; } };
const marcaPrologo = () => { try { localStorage.setItem(CHAVE_PROLOGO, '1'); } catch (_) {} };
const caoId = id => CAES.find(k => k.id === id);
const AMIGOS = ['pacoca', 'pipoca', 'floquinho', 'trovao', 'nevasca'];

export const PROLOGO = [
  { tema: 'quintal', titulo: 'O QUINTAL DA VÓ', linhas: ['Todo fim de tarde, a Vó assava biscoito de osso', 'e o Caramelo era o primeiro da fila.'], caes: ['caramelo'] },
  { tema: 'quintal', titulo: 'A TURMA', linhas: ['Paçoca, Pipoca, Floquinho, Trovão e Nevasca:', 'a melhor turma de vira-latas e afins do bairro.'], caes: ['caramelo', ...AMIGOS] },
  { tema: 'fabrica', titulo: 'O SINAL', linhas: ['Até que a fábrica velha acordou com um zumbido.', 'O MECA-BIGODE, gato-robô inventor, ligou sua antena.'], noite: true },
  { tema: 'fabrica', titulo: 'HIPNOSE', linhas: ['Gambás, sapos, pombos e morcegos ficaram hipnotizados.', 'E os amigos do Caramelo foram levados pelos chefões!'], caes: AMIGOS.slice(2), silhueta: true, noite: true },
  { tema: 'quintal', titulo: 'CADÊ A VÓ?', linhas: ['Pior: levaram a Vó, pra fazer biscoito de sardinha', 'infinito para o exército de gatos do vilão.'], caes: ['caramelo'], susto: true },
  { tema: 'quintal', titulo: 'MUNDO AFORA', linhas: ['O Caramelo sacudiu as orelhas e latiu bem alto.', 'Hora de trazer a Vó e a turma de volta pra casa!'], caes: ['caramelo', 'pacoca', 'pipoca'], corre: true },
];
export const EPILOGO = [
  { tema: 'fabrica', titulo: 'SINAL DESLIGADO', linhas: ['O MECA-BIGODE soltou faísca e virou sucata.', 'A antena apagou, e os bichos acordaram confusos.'] },
  { tema: 'fabrica', titulo: 'A VÓ!', linhas: ['Na cozinha da fábrica, a Vó abriu os braços:', '"Eu sabia que você vinha, meu caramelinho!"'], caes: ['caramelo'] },
  { tema: 'quintal', titulo: 'DE VOLTA PRA CASA', linhas: ['Paçoca, Pipoca, Floquinho, Trovão e Nevasca', 'voltaram pro quintal, todos de rabo abanando.'], caes: ['caramelo', ...AMIGOS], corre: true },
  { tema: 'quintal', titulo: 'UM NOVO AMIGO', linhas: ['E o Parafuso, feito pra caçar cachorro,', 'ganhou coleira, nome e um cantinho no sofá.'], caes: ['parafuso', 'caramelo'] },
  { tema: 'quintal', titulo: 'FIM', linhas: ['O bairro voltou a ser feliz. E a Vó, claro,', 'assou biscoito de osso pra turma inteira. OBRIGADO!'], caes: ['caramelo', ...AMIGOS, 'parafuso'], corre: true },
];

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
    if (k.noite) { c.fillStyle = 'rgba(20,0,40,.45)'; c.fillRect(0, 0, W, H); }
    if (k.susto) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, W, H); }
    // chão simples
    c.fillStyle = 'rgba(10,8,24,.55)'; c.fillRect(0, 118, W, 2);
    const cs = (k.caes || []).map(caoId).filter(Boolean);
    cs.forEach((cao, n) => {
      const x = W / 2 + (n - (cs.length - 1) / 2) * 34 + (k.corre ? Math.sin(this.t * 2 + n) * 4 : 0);
      const pula = k.corre ? Math.abs(Math.sin(this.t * 5 + n)) * 6 : 0;
      c.save(); c.translate(Math.round(x), 116 - pula); c.scale(2, 2);
      S.desenhaCaramelo(c, 0, 0, { estado: k.corre ? 'correr' : (k.susto && cao.id === 'caramelo' ? 'latir' : 'parado'), t: this.t, dir: 1, forma: 0, cao, silhueta: !!k.silhueta });
      c.restore();
    });
    if (k.noite) { // antena pulsando
      const p = 0.5 + Math.sin(this.t * 6) * 0.5;
      c.fillStyle = '#3a3448'; c.fillRect(W - 60, 20, 4, 70);
      c.fillStyle = `rgba(255,60,200,${0.4 + p * 0.6})`; c.beginPath(); c.arc(W - 58, 18, 4 + p * 3, 0, 7); c.fill();
      for (let r = 0; r < 3; r++) { c.strokeStyle = `rgba(255,80,220,${0.5 - r * 0.15})`; c.beginPath(); c.arc(W - 58, 18, 10 + r * 9 + p * 4, 0, 7); c.stroke(); }
    }
    caixa(c, 20, 132, W - 40, 62);
    texto(c, k.titulo, 32, 140, { cor: '#f4c06a', escala: 1.4 });
    let resta = Math.floor(this.tc * 40);
    k.linhas.forEach((l, n) => { const p = l.slice(0, Math.max(0, resta)); resta -= l.length; if (p) texto(c, p, 32, 158 + n * 12, { cor: '#fff' }); });
    const pronto = this.tc * 40 >= this.total();
    if (pronto && Math.floor(this.t * 3) % 2) texto(c, '▶', W - 34, 182, { cor: '#ffe060' });
    texto(c, (this.i + 1) + '/' + this.d.cartoes.length + '   START: PULAR', W - 26, 200, { cor: '#aaa', alinha: 'direita' });
  },
};

// ---------- game over ----------
const cenaGameOver = {
  hd: true, t: 0,
  entra() { this.t = 0; try { tocaMusica('gameover'); } catch (_) {} },
  sai() {},
  atualiza(dt) {
    this.t += dt;
    if (this.t > 1.5 && (Input.startP || Input.puloP)) {
      estado.vidas = 5; estado.ossos = 0; estado.forma = 0; salva();
      trocaCena(cenaMapa, {});
    }
  },
  desenha(c) {
    c.fillStyle = '#0a0818'; c.fillRect(0, 0, W, H);
    texto(c, 'GAME OVER', W / 2, 70, { cor: '#ff5050', alinha: 'centro', escala: 4 });
    S.desenhaCaramelo(c, W / 2, 140, { estado: 'parado', t: this.t, dir: 1, forma: 0, piscando: true, sy: 0.9, cao: caoAtual() });
    texto(c, 'O CARAMELO VAI TIRAR UMA SONECA...', W / 2, 155, { cor: '#ccc', alinha: 'centro' });
    if (this.t > 1.5 && Math.floor(this.t * 2) % 2) texto(c, 'APERTE START PARA CONTINUAR', W / 2, 175, { cor: '#ffe060', alinha: 'centro' });
  },
};

// ---------- escolha de cão ----------
// dados: { novos?: [cão], id?, venceu?, voltaMapa? } — volta ao título com VOLTAR (ou ao mapa se veio do mapa)
const barra = (c, x, y, n, cor) => { for (let i = 0; i < 5; i++) { c.fillStyle = i < n ? cor : '#2a2440'; c.fillRect(x + i * 9, y, 7, 5); } };
export const cenaEscolha = {
  hd: true, t: 0, i: 0, dados: {},
  entra(d = {}) {
    this.t = 0; this.dados = d || {};
    this.i = Math.max(0, CAES.findIndex(c => c.id === (this.dados.novos?.[0]?.id || caoAtual().id)));
    if (this.dados.novos?.length) som('coin1up');
  },
  sai() {},
  atualiza(dt) {
    this.t += dt;
    if (Input.esqP) { this.i = (this.i + CAES.length - 1) % CAES.length; som('select'); }
    if (Input.dirP) { this.i = (this.i + 1) % CAES.length; som('select'); }
    if (this.t < 0.3) return;
    const cao = CAES[this.i], d = this.dados;
    const vaiMapa = () => trocaCena(cenaMapa, d.venceu ? { id: d.id, venceu: true } : {});
    if (Input.startP || Input.puloP) {
      if (escolheCao(cao.id)) { som('enter'); vaiMapa(); } else som('bump');
    } else if (Input.voltarP) { som('pause'); if (d.venceu || d.voltaMapa) vaiMapa(); else trocaCena(cenaTitulo, {}); }
  },
  desenha(c) {
    c.fillStyle = '#16122e'; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 40; k++) { c.fillStyle = k % 3 ? '#2a2450' : '#3a3470'; c.fillRect((k * 97 + this.t * 8 * (k % 4 + 1)) % W, (k * 53) % H, 2, 2); }
    const cao = CAES[this.i], ok = estaLiberado(cao.id);
    texto(c, 'ESCOLHA SEU CAO', W / 2, 8, { cor: '#ffe060', alinha: 'centro', escala: 2, sombra: '#5a2a0a' });
    // fila de miniaturas
    CAES.forEach((k, n) => {
      const x = W / 2 + (n - (CAES.length - 1) / 2) * 30, y = 52;
      if (n === this.i) { c.fillStyle = '#ffe060'; c.fillRect(x - 13, y - 22, 26, 26); c.fillStyle = '#16122e'; c.fillRect(x - 12, y - 21, 24, 24); }
      S.desenhaCaramelo(c, x, y, { estado: 'parado', t: this.t, dir: 1, forma: 0, cao: k, silhueta: !estaLiberado(k.id) });
      if (!estaLiberado(k.id)) texto(c, '?', x, y - 16, { cor: '#fff', alinha: 'centro' });
    });
    // destaque
    caixa(c, 24, 66, W - 48, 118);
    const est = ['parado', 'correr', 'pular', 'latir'][Math.floor(this.t / 1.5) % 4];
    c.save(); c.translate(80, 150); c.scale(3, 3);
    S.desenhaCaramelo(c, 0, 0, { estado: ok ? est : 'parado', t: this.t, dir: 1, forma: 0, rapido: true, cao, silhueta: !ok });
    c.restore();
    if (!ok) texto(c, '?', 80, 92, { cor: '#fff', alinha: 'centro', escala: 3 });
    const tx = 140;
    texto(c, ok ? cao.nome : '???', tx, 76, { cor: ok ? cao.cor : '#888', escala: 2, sombra: '#000' });
    texto(c, ok ? cao.raca : '?????', tx, 92, { cor: '#ccc' });
    const lab = ['VELOCIDADE', 'PULO', 'ESPECIAL'], cores = ['#5ae05a', '#4ab0ff', '#ff8a3a'];
    lab.forEach((l, n) => { texto(c, l, tx, 106 + n * 10, { cor: '#fff' }); barra(c, tx + 48, 106 + n * 10, ok ? cao.barras[n] : 0, cores[n]); });
    if (ok) texto(c, cao.poder, tx, 142, { cor: '#ffe060' });
    else texto(c, 'COMO LIBERAR: ' + cao.dica, tx, 142, { cor: '#ff9a9a' });
    if (ok && cao.id === caoAtual().id) texto(c, '(ESCOLHIDO)', tx, 156, { cor: '#7aff7a' });
    texto(c, '< >: ESCOLHER   PULO/START: CONFIRMAR   VOLTAR: SAIR', W / 2, H - 22, { cor: '#fff', alinha: 'centro' });
    const nv = this.dados.novos;
    if (nv?.length && this.t < 5 && Math.floor(this.t * 4) % 4) {
      caixa(c, W / 2 - 130, 186, 260, 14);
      texto(c, 'NOVO CAO LIBERADO: ' + nv.map(k => k.nome).join(', ') + '!', W / 2, 190, { cor: '#7aff7a', alinha: 'centro' });
    }
    desenhaAvisoTudo(c);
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

iniciaMotor(document.getElementById('tela'));

const faseParam = params.get('fase');
if (faseParam && FASES.some(f => f.id === faseParam)) trocaCena(cenaFase, { id: faseParam });
else if (params.has('mapa')) trocaCena(cenaMapa, {});
else trocaCena(cenaTitulo, {});

window.__caramelo = { estado, trocaCena, cenaFase, cenaMapa, cenaEscolha, liberaTudoCodigo, cenaHistoria, PROLOGO, EPILOGO };

// para o mapa: abrir a escolha de cão (ex.: tecla AÇÃO) → abreEscolhaCao()
export function abreEscolhaCao() { trocaCena(cenaEscolha, { voltaMapa: true }); }
window.__caramelo.abreEscolhaCao = abreEscolhaCao;
