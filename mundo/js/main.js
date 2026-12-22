// main.js — fluxo: título → mapa-múndi → fase → mapa…
import { W, H, Input, iniciaMotor, trocaCena, texto, caixa, cenaAtual, FONTE, larguraTexto } from './motor.js';
import { CAES, caoAtual, escolheCao, estaLiberado, liberaTodosCaes, checaLiberacoes } from './caes.js';
import { estado, salva, carrega, concluiFase, liberaTudo } from './estado.js';
import { criaCenaMapa } from './mapa.js';
import { criaCenaFase } from './fase.js';
import { FASES, MUNDOS } from './fases.js';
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
function mundoDaChegada(d = {}) {
  const f = FASES.find(x => x.id === d.id);
  if (!f) return 1;
  if (d.venceu && f.chefe) return f.mundo + 1;   // venceu o chefe: chegou ao próximo mundo
  return f.mundo;
}
function instalaIntroMundo(cena) {
  const entra = cena.entra, atualiza = cena.atualiza, desenha = cena.desenha;
  cena.entra = function (d = {}) {
    const r = entra.call(this, d);
    const n = mundoDaChegada(d), m = MUNDOS.find(x => x.n === n);
    introMundo = m && !introsVistas().includes(n) ? { m, t: 0 } : null;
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
