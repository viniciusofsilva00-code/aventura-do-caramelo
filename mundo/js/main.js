// main.js — fluxo: título → mapa-múndi → fase → mapa…
import { W, H, Input, iniciaMotor, trocaCena, texto, caixa } from './motor.js';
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
    trocaCena(cenaMapa, { id, venceu: true });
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
  t: 0, x: -30,
  entra() { this.t = 0; this.x = -30; try { tocaMusica('titulo'); } catch (_) {} },
  sai() {},
  atualiza(dt) {
    this.t += dt; this.x += 110 * dt; if (this.x > W + 40) this.x = -40;
    if (this.t > 0.4 && (Input.startP || Input.puloP)) { som('enter'); trocaCena(cenaMapa, {}); }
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
    caixa(c, W / 2 - 150, by - 10, 300, 62);
    texto(c, 'CARAMELO', W / 2, by, { cor: '#f4a040', alinha: 'centro', escala: 5, sombra: '#5a2a0a' });
    texto(c, 'MUNDO AFORA', W / 2, by + 32, { cor: '#fff', alinha: 'centro', escala: 3, sombra: '#2a1a4a' });
    // Caramelo correndo + osso voando
    const yChao = H - 32;
    S.desenhaCaramelo(c, this.x, yChao, { estado: 'correr', t: this.t, dir: 1, forma: Math.floor(this.t / 4) % 3, rapido: true });
    const sx = this.x + 40 + Math.sin(this.t * 3) * 6;
    S.desenhaOsso(c, sx, yChao - 36 + Math.sin(this.t * 6) * 8, this.t, true);
    if (Math.floor(this.t * 2) % 2) texto(c, 'APERTE START', W / 2, 128, { cor: '#ffe060', alinha: 'centro', escala: 2 });
    texto(c, 'SETAS: ANDAR   ESPACO/Z: PULAR   SHIFT/X: CORRER E LATIR   ENTER: PAUSA', W / 2, H - 12, { cor: '#fff', alinha: 'centro' });
    texto(c, 'PONTOS: ' + Math.floor(estado.pontos), W - 6, 4, { cor: '#fff', alinha: 'direita' });
  },
};

// ---------- game over ----------
const cenaGameOver = {
  t: 0,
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
    S.desenhaCaramelo(c, W / 2, 140, { estado: 'parado', t: this.t, dir: 1, forma: 0, piscando: true, sy: 0.9 });
    texto(c, 'O CARAMELO VAI TIRAR UMA SONECA...', W / 2, 155, { cor: '#ccc', alinha: 'centro' });
    if (this.t > 1.5 && Math.floor(this.t * 2) % 2) texto(c, 'APERTE START PARA CONTINUAR', W / 2, 175, { cor: '#ffe060', alinha: 'centro' });
  },
};

iniciaMotor(document.getElementById('tela'));

const faseParam = params.get('fase');
if (faseParam && FASES.some(f => f.id === faseParam)) trocaCena(cenaFase, { id: faseParam });
else if (params.has('mapa')) trocaCena(cenaMapa, {});
else trocaCena(cenaTitulo, {});

window.__caramelo = { estado, trocaCena, cenaFase, cenaMapa };
