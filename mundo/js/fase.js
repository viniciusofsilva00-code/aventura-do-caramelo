// fase.js — cena de fase: física do Caramelo, tiles, inimigos, itens, câmera, juice, HUD, pausa.
import { W, H, TILE, Input, texto, caixa, larguraTexto } from './motor.js';
import { criaJogador, atualizaJogador, mundoDeMapa, moveCorpo, quicaPisao, sobrepoe } from './fisica.js';
import { FASES, MUNDOS } from './fases.js';
import { estado, salva } from './estado.js';
import { SFX, tocaMusica } from './audio.js';
import * as S from './sprites.js';
import { mods as modsCao, caoAtual, CAES as caesLista } from './caes.js';
import { criaInimigo, atualizaInimigo, derruba, criaItem, atualizaItem, criaBolinha, atualizaProjetil, criaChefe, atualizaChefe } from './entidades.js';

const INIMIGOS = new Set(['g', 'r', 'p', 's', 'a', 'e', 'c', 'b']);
const som = (n) => { try { SFX[n]?.(); } catch (_) {} };

export function criaCenaFase({ aoFim } = {}) {
  let F; // estado da fase corrente

  function carregaFase(id) {
    const def = FASES.find(f => f.id === id) || FASES[0];
    const grid = def.mapa.map(l => l.split(''));
    const altura = grid.length, largura = Math.max(...grid.map(l => l.length));
    for (const l of grid) while (l.length < largura) l.push('.');
    const f = {
      def, id: def.id, tema: def.tema || 'quintal', grid, largura, altura,
      larguraPx: largura * TILE, alturaPx: altura * TILE,
      inimigos: [], itens: [], projeteis: [], particulas: [], popups: [], plataformas: [], checkpoints: [],
      dourados: [false, false, false], douradoPos: [], blocosAnim: new Map(), molas: new Map(),
      chefe: null, goal: null, goalVisivel: true, tempo: def.tempo || 300, t: 0,
      camX: 0, camY: 0, la: 0, shake: 0, hitstop: 0, combo: 0, invuln: 0, latido: 0, latidoCd: 0,
      fim: null, fimT: 0, pausa: false, pausaSel: 0, morto: false, festa: false,
      j: null, sx: 1, sy: 1, ultimoNaAgua: false, anim: 0, piscar: 3, bossDerrotado: 0,
    };
    let inicio = { x: 2, y: altura - 3 };
    // plataformas H/V agrupadas
    for (let ty = 0; ty < altura; ty++) {
      for (let tx = 0; tx < largura; tx++) {
        const ch = grid[ty][tx];
        if (ch === 'P') { inicio = { x: tx, y: ty }; grid[ty][tx] = '.'; }
        else if (ch === 'G') { f.goal = { tx, ty }; grid[ty][tx] = '.'; }
        else if (ch === 'C') { f.checkpoints.push({ tx, ty, ativo: false }); grid[ty][tx] = '.'; }
        else if (ch === 'K') { f.chefe = criaChefe(tx, ty, f.tema); grid[ty][tx] = '.'; }
        else if (INIMIGOS.has(ch)) { f.inimigos.push(criaInimigo(ch, tx, ty, f.tema)); grid[ty][tx] = '.'; }
        else if (ch === 'F') { f.plataformas.push({ tipo: 'F', x: tx * TILE, y: ty * TILE, w: 16, h: 6, x0: tx * TILE, y0: ty * TILE, dx: 0, dy: 0, timer: 0, vy: 0, caiu: false, volta: 0 }); grid[ty][tx] = '.'; }
        else if (ch === 'H' || ch === 'V') {
          let n = 1; while (grid[ty][tx + n] === ch) { grid[ty][tx + n] = '.'; n++; }
          const w = Math.max(2, n) * TILE;
          f.plataformas.push({ tipo: ch, x: tx * TILE, y: ty * TILE, w, h: 6, x0: tx * TILE, y0: ty * TILE, dx: 0, dy: 0, fase: (tx * 0.37) % 6 });
          grid[ty][tx] = '.';
        } else if (ch === '*') f.douradoPos.push({ tx, ty });
      }
    }
    f.douradoPos.sort((a, b) => a.tx - b.tx || a.ty - b.ty);
    if (f.chefe) f.goalVisivel = false;
    f.mundo = mundoDeMapa(grid, { plataformas: f.plataformas });
    // checkpoint salvo
    const cp = estado.checkpoint;
    if (cp && cp.id === f.id) {
      inicio = { x: cp.tx, y: cp.ty };
      for (const c of f.checkpoints) if (c.tx <= cp.tx) c.ativo = true;
    }
    f.j = criaJogador(inicio.x * TILE + 2, (inicio.y + 1) * TILE - 13);
    f.j.mods = modsCao(); f.cao = caoAtual();
    f.camX = clamp(f.j.x - W / 2, 0, Math.max(0, f.larguraPx - W));
    f.camY = camYMax(f, f.j.y - H * 0.55);
    return f;
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const camYMax = (f, v) => f.alturaPx <= H ? f.alturaPx - H : clamp(v, 0, f.alturaPx - H);
  const tileEm = (tx, ty) => (ty < 0 || ty >= F.altura || tx < 0 || tx >= F.largura) ? '.' : F.grid[ty][tx];

  // ---------- juice ----------
  function particulas(x, y, n, cor, op = {}) {
    for (let i = 0; i < n; i++) {
      const a = op.ang != null ? op.ang + (Math.random() - 0.5) * (op.abre || 1) : Math.random() * Math.PI * 2;
      const v = (op.vel || 80) * (0.4 + Math.random() * 0.8);
      F.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: op.vida || 0.5, max: op.vida || 0.5, cor, tam: op.tam || 2, g: op.g ?? 300 });
    }
  }
  function poeira(x, y, n = 6) { particulas(x, y, n, '#e8dcc0', { ang: -Math.PI / 2, abre: 2.6, vel: 50, vida: 0.35, g: -20, tam: 2 }); }
  function popup(x, y, txt, cor = '#fff') { F.popups.push({ x, y, txt: String(txt), vida: 0.9, cor }); }
  function shake(n) { F.shake = Math.max(F.shake, n); }
  function pontos(n, x, y) { estado.pontos += n; if (x != null) popup(x, y, n >= 1000 ? (n === 1000 ? '1UP?' : n) : n); }
  function ganhaOsso(n = 1) {
    estado.ossos += n;
    while (estado.ossos >= 100) { estado.ossos -= 100; estado.vidas++; som('life'); popup(F.j.x, F.j.y - 10, '1UP!', '#7aff7a'); }
  }

  const ctxF = () => ({
    mundo: F.mundo, j: F.j, alturaPx: F.alturaPx, camX: F.camX, camY: F.camY,
    sfx: (n, en, so) => { if (!en || Math.abs(en.x - F.j.x) < 220) som(n); },
    particulas: (x, y, n, cor) => particulas(x, y, n, cor),
    shake, addProjetil: p => F.projeteis.push(p),
    chefeAcordou: (b) => {
      som('pause'); F.chefeBarra = 1;
      // diálogo antes do chefe (fases.js: dialogo); sem diálogo, mostra só o grito do chefe
      if (F.def.dialogo?.length && !F.dlgVisto) { F.dlgVisto = true; abreDialogo(F.def.dialogo); }
      else if (b?.fala) popup(b.x - 40, b.y - 20, b.fala, '#ffd040');
    },
    tocaBloco: (p, dir) => {
      const tx = Math.floor((dir > 0 ? p.x + p.w + 1 : p.x - 1) / TILE), ty = Math.floor((p.y + p.h / 2) / TILE);
      if (tileEm(tx, ty) === '=') quebra(tx, ty);
    },
  });

  // ---------- blocos ----------
  function quebra(tx, ty) {
    F.grid[ty][tx] = '.';
    som('crumble'); shake(2);
    const p = S.pal(F.tema);
    for (let i = 0; i < 4; i++) F.particulas.push({ x: tx * TILE + 4 + (i % 2) * 8, y: ty * TILE + 4 + (i >> 1) * 8, vx: (i % 2 ? 60 : -60), vy: -200 + (i >> 1) * 80, vida: 1, max: 1, cor: p.tij, tam: 5, g: 900 });
    pontos(50);
  }
  function batida(tx, ty) {
    const ch = tileEm(tx, ty);
    F.blocosAnim.set(tx + ',' + ty, 0.18);
    // derruba inimigos em cima
    for (const en of F.inimigos) if (en.vivo && Math.abs(en.y + en.h - ty * TILE) < 3 && en.x + en.w > tx * TILE && en.x < tx * TILE + 16) { derruba(en, 0); pontos(en.pontos, en.x, en.y); som('stomp'); }
    if (ch === '?') {
      F.grid[ty][tx] = 'u'; ganhaOsso(); som('bone'); pontos(50);
      F.itens.push({ tipo: 'ossopop', x: tx * TILE, y: ty * TILE - 16, vy: -220, t: 0 });
    } else if (ch === '!') {
      F.grid[ty][tx] = 'u'; som('sprout');
      F.itens.push(criaItem(estado.forma >= 1 ? 'bola' : 'pernil', tx * TILE + 1, ty * TILE));
      F.itens[F.itens.length - 1].dir = F.j.dir;
    } else if (ch === '=') {
      if (estado.forma >= 1) quebra(tx, ty); else som('bump');
    } else som('bump');
  }

  // ---------- dano / morte ----------
  function dano(origemX) {
    if (F.invuln > 0 || F.morto || F.festa) return;
    if (estado.forma > 0) {
      estado.forma--; F.invuln = 1.6; som('hurt'); shake(4); F.hitstop = 0.08;
      F.j.vx = (F.j.x < origemX ? -1 : 1) * 120; F.j.vy = -160;
      particulas(F.j.x + 6, F.j.y + 6, 10, '#ffffff', { vel: 90 });
    } else morre();
  }
  function morre() {
    if (F.morto) return;
    F.morto = true; F.fimT = 0; estado.forma = 0; som('die'); shake(6); F.hitstop = 0.25;
    F.j.vy = -300; F.j.vx = 0;
  }
  // ---------- diálogo estilo RPG (antes/depois do chefe) ----------
  // A fase congela; PULO/AÇÃO completa o texto ou avança; START pula o diálogo inteiro.
  function abreDialogo(falas, aoFim) { F.dlg = { falas, i: 0, tc: 0, t: 0, aoFim }; Input.puloP = false; }
  const VEL_DLG = 45;
  function atualizaDialogo(dt) {
    const d = F.dlg; d.t += dt; d.tc += dt; F.t += dt; F.anim += dt;
    for (const p of F.particulas) { p.vida -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    F.particulas = F.particulas.filter(p => p.vida > 0);
    if (d.t < 0.35) return;
    const fecha = () => { F.dlg = null; Input.puloP = false; Input.startP = false; Input.acaoP = false; d.aoFim?.(); };
    if (Input.startP) { som('enter'); fecha(); return; }
    if (Input.puloP || Input.acaoP) {
      if (d.tc * VEL_DLG < d.falas[d.i].txt.length) { d.tc = 99; Input.puloP = false; return; }
      som('select');
      if (++d.i >= d.falas.length) { fecha(); return; }
      d.tc = 0; Input.puloP = false; Input.acaoP = false;
    }
  }
  const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  function quebraLinhas(txt, larg) {
    const linhas = []; let atual = '';
    for (const p of txt.split(' ')) {
      const tenta = atual ? atual + ' ' + p : p;
      if (atual && larguraTexto(tenta) > larg) { linhas.push(atual); atual = p; } else atual = tenta;
    }
    if (atual) linhas.push(atual);
    return linhas;
  }
  function desenhaDialogo(c) {
    const d = F.dlg, fala = d.falas[d.i];
    const a = Math.min(1, d.t * 5);
    c.fillStyle = `rgba(6,4,16,${0.45 * a})`; c.fillRect(0, 0, W, H);
    // faixas de cinema
    const fx = Math.round(14 * a); c.fillStyle = '#000'; c.fillRect(0, 0, W, fx); c.fillRect(0, H - fx, W, fx);
    const bx = 10, bh = 66, by = H - bh - 16, bw = W - 20;
    caixa(c, bx, by, bw, bh);
    const quem = fala.quem || '';
    const cao = quem && caesLista.find(k => semAcento(k.nome) === semAcento(quem));
    const ehChefe = quem && F.chefe && semAcento(F.chefe.nome || '').replace(/-/g, ' ') === semAcento(quem).replace(/-/g, ' ');
    let tx = bx + 10;
    if (cao || ehChefe) {
      const px = bx + 6, py = by + 6, ps = bh - 12;
      c.fillStyle = ehChefe ? '#2a0e18' : '#1a2440'; c.fillRect(px, py, ps, ps);
      c.fillStyle = '#f4c06a'; c.fillRect(px, py, ps, 1); c.fillRect(px, py + ps - 1, ps, 1); c.fillRect(px, py, 1, ps); c.fillRect(px + ps - 1, py, 1, ps);
      c.save(); c.beginPath(); c.rect(px + 1, py + 1, ps - 2, ps - 2); c.clip();
      if (cao) {
        c.translate(px + ps / 2, py + ps - 4); c.scale(2, 2);
        S.desenhaCaramelo(c, 0, 0, { estado: d.tc * VEL_DLG < fala.txt.length ? 'latir' : 'parado', t: F.t, dir: 1, forma: 0, cao });
      } else {
        const b = F.chefe, esc = Math.min(1, (ps - 6) / (Math.max(b.w, b.h) * 2)); // a arte do chefe passa do tamanho do corpo
        c.translate(px + ps / 2, py + ps - 3); c.scale(esc, esc);
        S.desenhaChefe(c, { ...b, x: -b.w / 2, y: -b.h, dir: -1, pisca: 0, vivo: true }, F.t);
      }
      c.restore();
      tx = px + ps + 8;
    }
    const larg = bx + bw - 12 - tx;
    if (quem) texto(c, quem, tx, by + 6, { cor: ehChefe ? '#ff8a7a' : '#f4c06a', escala: 1.4 });
    const linhas = quebraLinhas(fala.txt, larg);
    let resta = Math.floor(d.tc * VEL_DLG);
    linhas.forEach((l, n) => {
      const p = l.slice(0, Math.max(0, resta)); resta -= l.length + 1;
      if (p) texto(c, p, tx, by + (quem ? 24 : 12) + n * 11, { cor: quem ? '#fff' : '#ffe9b8' });
    });
    const pronto = d.tc * VEL_DLG >= fala.txt.length;
    if (pronto && Math.floor(F.t * 3) % 2) texto(c, '▶', bx + bw - 14, by + bh - 13, { cor: '#ffe060' });
    texto(c, (d.i + 1) + '/' + d.falas.length + '  PULO: AVANÇAR  START: PULAR', bx + bw - 4, by + bh + 4, { cor: '#aaa', alinha: 'direita' });
  }

  function vence() {
    if (F.festa) return;
    F.festa = true; F.fimT = 0; F.tempo = Math.ceil(F.tempo); som('clear'); try { tocaMusica('vitoria'); } catch (_) {}
    F.j.vx = 0;
    for (let i = 0; i < 40; i++) particulas(F.j.x, F.j.y, 1, ['#ff5a5a', '#ffd040', '#5ad0ff', '#7aff7a', '#ff8ae0'][i % 5], { ang: -Math.PI / 2, abre: 2, vel: 220, vida: 1.4, g: 300, tam: 3 });
  }

  // ---------- atualização ----------
  function atualizaPlataformas(dt) {
    for (const p of F.plataformas) {
      const ox = p.x, oy = p.y;
      if (p.tipo === 'H') p.x = p.x0 + (1 - Math.cos(F.t * 1.3 + p.fase)) / 2 * 64;
      else if (p.tipo === 'V') p.y = p.y0 - (1 - Math.cos(F.t * 1.3 + p.fase)) / 2 * 64;
      else if (p.tipo === 'F') {
        if (p.caiu) {
          p.vy += 700 * dt; p.y += p.vy * dt;
          if (p.y > F.alturaPx + 40) { p.inativa = true; p.volta -= dt; if (p.volta <= 0) { p.caiu = false; p.inativa = false; p.y = p.y0; p.vy = 0; p.timer = 0; particulas(p.x + 8, p.y + 3, 6, '#fff', { vel: 40 }); } }
          else p.volta = 3;
        } else if (p.timer > 0) { p.timer += dt; if (p.timer > 0.5) { p.caiu = true; p.vy = 0; som('crumble'); } }
      }
      p.dx = p.x - ox; p.dy = p.y - oy;
    }
  }

  function atualizaJogo(dt) {
    const j = F.j;
    F.t += dt; F.anim += dt;
    if (F.invuln > 0) F.invuln -= dt;
    if (F.latido > 0) F.latido -= dt;
    if (F.latidoCd > 0) F.latidoCd -= dt;
    atualizaPlataformas(dt);
    const cf = ctxF();

    if (F.morto) {
      F.fimT += dt;
      if (F.fimT > 0.5) { j.vy += 900 * dt; j.y += j.vy * dt; }
      if (F.fimT > 2.4 && !F.saindo) { F.saindo = true; aoFim?.({ id: F.id, venceu: false, dourados: F.dourados }); }
      return;
    }
    if (F.festa) {
      F.fimT += dt;
      j.vy = Math.min(j.vy + 900 * dt, 300); j.vx = 0; const r = moveCorpo(j, F.mundo, dt); j.noChao = r.chao;
      if (F.fimT > 1 && F.tempo > 0) { const n = Math.min(F.tempo, Math.ceil(dt * 120)); F.tempo -= n; estado.pontos += n * 50; if (Math.floor(F.t * 30) % 2) som('select'); }
      if (F.fimT > 1 && F.tempo <= 0 && !F.saindo && F.fimT > 3.5) { F.saindo = true; aoFim?.({ id: F.id, venceu: true, dourados: F.dourados }); }
      return;
    }

    // tempo
    F.tempo -= dt;
    if (F.tempo <= 0) { F.tempo = 0; morre(); return; }

    // ação: latido / bolinha
    if (Input.acaoP && F.latidoCd <= 0) {
      const bolas = F.projeteis.filter(p => p.tipo === 'bolinha').length;
      if (estado.forma === 2 && bolas < 2) {
        F.projeteis.push(criaBolinha(j.x + (j.dir > 0 ? j.w : -6), j.y + 2, j.dir));
        som('throw'); F.latidoCd = 0.25; F.latido = 0.12; F.latidoTipo = 'bola';
      } else {
        F.latido = 0.22; F.latidoCd = 0.5; F.latidoTipo = 'au'; som('bark'); shake(1);
        popup(j.x + j.dir * 12, j.y - 8, 'AU!', '#ffe060');
        const md = j.mods || {}, alc = 34 * (md.latido || 1);
        const area = { x: j.dir > 0 ? j.x + j.w : j.x - alc, y: j.y - 6, w: alc, h: j.h + 10 };
        for (const en of F.inimigos) if (en.vivo && sobrepoe(area, en)) if (md.gelo) { en.atordoado = 3; en.congelado = 3; som('splash'); particulas(en.x + en.w / 2, en.y + en.h / 2, 10, '#a8e8ff', { vel: 80 }); } else { derruba(en, j.dir); pontos(en.pontos, en.x, en.y); som('stomp'); particulas(en.x + en.w / 2, en.y + en.h / 2, 8, '#ffe060', { vel: 100 }); }
        if (F.chefe && F.chefe.vivo && sobrepoe(area, F.chefe)) { F.chefe.vx = j.dir * 80; }
        for (let ty = Math.floor(area.y / TILE); ty <= Math.floor((area.y + area.h) / TILE); ty++)
          for (let tx = Math.floor(area.x / TILE); tx <= Math.floor((area.x + area.w) / TILE); tx++)
            if (tileEm(tx, ty) === '=') quebra(tx, ty);
      }
    }

    const inp = { esq: Input.esq, dir: Input.dir, pulo: Input.pulo, puloP: Input.puloP, acao: Input.acao, baixo: Input.baixo };
    const ev = atualizaJogador(j, inp, F.mundo, dt);
    if (ev.pulou) {
      som('jump'); F.sx = 0.7; F.sy = 1.35;
      if (ev.wallJump) particulas(j.x + (j.dir > 0 ? 0 : j.w), j.y + j.h / 2, 6, '#e8dcc0', { ang: j.dir > 0 ? 0 : Math.PI, abre: 1.2, vel: 60, vida: 0.3, g: 0 });
      else if (ev.duplo) { // pulo duplo: anel de patinhas/estrelinhas embaixo + giro
        particulas(j.x + j.w / 2, j.y + j.h, 10, '#fff4b0', { ang: Math.PI / 2, abre: 3.2, vel: 70, vida: 0.35, g: 0, tam: 2 });
        particulas(j.x + j.w / 2, j.y + j.h, 6, '#f4a040', { ang: Math.PI / 2, abre: 2.4, vel: 45, vida: 0.3, g: 0, tam: 1 });
        j.giro = 0.3; SFX?.spring?.();
      }
      else poeira(j.x + j.w / 2, j.y + j.h, 5);
    }
    if (ev.nadou) { som('splash'); particulas(j.x + 6, j.y + j.h, 4, '#bfe8ff', { ang: Math.PI / 2, abre: 2, vel: 40, vida: 0.4 }); }
    if (ev.aterrissou) {
      F.combo = 0;
      const k = Math.min(1, ev.velQueda / 320);
      F.sx = 1 + 0.35 * k; F.sy = 1 - 0.3 * k;
      if (ev.velQueda > 120) poeira(j.x + j.w / 2, j.y + j.h, 4 + Math.round(k * 6));
      if (ev.velQueda > 300) shake(1.5);
    }
    if (j.deslizando && Math.floor(F.t * 20) % 3 === 0) particulas(j.x + (j.parede > 0 ? j.w : 0), j.y + j.h - 2, 1, '#e8dcc0', { ang: -Math.PI / 2, abre: 1, vel: 20, vida: 0.3, g: 0 });
    if (j.giro > 0) { j.giro -= 1 / 60; if (j.noChao) j.giro = 0; }
    if (j.noChao && Math.abs(j.vx) > 130 && Math.floor(F.t * 30) % 4 === 0) poeira(j.x + j.w / 2 - j.dir * 6, j.y + j.h, 1);
    if (j.naAgua !== F.ultimoNaAgua) { F.ultimoNaAgua = j.naAgua; som('splash'); particulas(j.x + 6, j.y + 6, 10, '#bfe8ff', { ang: -Math.PI / 2, abre: 1.5, vel: 120, vida: 0.5 }); }
    for (const c of ev.cabecas) batida(c.tx, c.ty);
    F.sx += (1 - F.sx) * Math.min(1, 12 * dt); F.sy += (1 - F.sy) * Math.min(1, 12 * dt);

    // plataforma que cai
    if (j.suporte && j.suporte.tipo === 'F' && j.suporte.timer === 0 && !j.suporte.caiu) j.suporte.timer = 0.0001;

    // tile embaixo: mola, esteira
    if (j.noChao && !j.suporte) {
      const ty = Math.floor((j.y + j.h + 1) / TILE);
      const txc = Math.floor((j.x + j.w / 2) / TILE);
      const chs = [tileEm(Math.floor((j.x + 1) / TILE), ty), tileEm(Math.floor((j.x + j.w - 1) / TILE), ty)];
      if (chs.includes('R')) {
        const tx = tileEm(txc, ty) === 'R' ? txc : (chs[0] === 'R' ? Math.floor((j.x + 1) / TILE) : Math.floor((j.x + j.w - 1) / TILE));
        j.vy = Input.pulo ? -560 : -480; j.noChao = false; j.pulando = false; j.coyote = 0;
        F.molas.set(tx + ',' + ty, 0.25); som('spring'); F.sx = 0.6; F.sy = 1.5; shake(1);
      } else {
        const ch = tileEm(txc, ty);
        if (ch === '<' || ch === '>') {
          const vx = j.vx; j.vx = ch === '>' ? 55 : -55; const vy = j.vy; j.vy = 0;
          moveCorpo(j, F.mundo, dt); j.vx = vx; j.vy = vy;
        }
      }
    }

    // ímã do Parafuso: puxa ossos num raio de 3 tiles
    if (j.mods?.ima) {
      const cx = Math.floor((j.x + j.w / 2) / TILE), cy = Math.floor((j.y + j.h / 2) / TILE);
      for (let ty = cy - 3; ty <= cy + 3; ty++) for (let tx = cx - 3; tx <= cx + 3; tx++)
        if (tileEm(tx, ty) === 'o') { F.grid[ty][tx] = '.'; ganhaOsso(); som('bone'); pontos(10); particulas(tx * TILE + 8, ty * TILE + 8, 4, '#40e0ff', { vel: 60, vida: 0.3, g: 0 }); }
    }
    // tiles que tocam o jogador
    const x0 = Math.floor(j.x / TILE), x1 = Math.floor((j.x + j.w - 1) / TILE);
    const y0 = Math.floor(j.y / TILE), y1 = Math.floor((j.y + j.h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const ch = tileEm(tx, ty);
      if (ch === 'o') { F.grid[ty][tx] = '.'; ganhaOsso(); som('bone'); pontos(10); particulas(tx * TILE + 8, ty * TILE + 8, 5, '#fff6e0', { vel: 60, vida: 0.3, g: 0 }); }
      else if (ch === '*') {
        F.grid[ty][tx] = '.';
        const i = F.douradoPos.findIndex(d => d.tx === tx && d.ty === ty);
        if (i >= 0 && i < 3) F.dourados[i] = true;
        som('golden'); pontos(1000); shake(2); F.hitstop = 0.1;
        popup(tx * TILE, ty * TILE - 4, 'OSSO DOURADO!', '#ffd23a');
        particulas(tx * TILE + 8, ty * TILE + 8, 24, '#ffd23a', { vel: 140, vida: 0.8, g: 100, tam: 2 });
        (F.fx || (F.fx = [])).push({ x: tx * TILE + 8, y: ty * TILE + 8, t0: F.t });
      }
      else if (ch === '^' && j.y + j.h > ty * TILE + 8 && !j.mods?.imuneEspinho) dano(tx * TILE + 8);
      else if (ch === 'L' && j.y + j.h > ty * TILE + 5) { particulas(j.x + 6, j.y + 10, 16, '#ff8a20', { ang: -Math.PI / 2, vel: 160 }); morre(); return; }
    }
    // checkpoints
    for (const c of F.checkpoints) if (!c.ativo && sobrepoe(j, { x: c.tx * TILE, y: c.ty * TILE - 4, w: 16, h: 20 })) {
      c.ativo = true; estado.checkpoint = { id: F.id, tx: c.tx, ty: c.ty }; som('checkpoint'); popup(c.tx * TILE - 8, c.ty * TILE - 10, 'CHECKPOINT!', '#9ad8ff');
      particulas(c.tx * TILE + 8, c.ty * TILE, 16, '#9ad8ff', { ang: -Math.PI / 2, abre: 1.5, vel: 150, vida: 0.8 });
      salva();
    }
    // casinha
    if (F.goal && F.goalVisivel && sobrepoe(j, { x: F.goal.tx * TILE - 6, y: F.goal.ty * TILE - 16, w: 28, h: 32 })) { vence(); return; }
    // caiu do mapa
    if (j.y > F.alturaPx + 8) { morre(); return; }

    // inimigos
    for (const en of F.inimigos) {
      if (!en.ativo) { if (Math.abs(en.x - (F.camX + W / 2)) < W / 2 + 40 && Math.abs(en.y - (F.camY + H / 2)) < H) en.ativo = true; else continue; }
      if (!atualizaInimigo(cf, en, dt)) { en.remover = true; continue; }
      if (!en.vivo || F.invuln > 1.3) continue;
      if (!sobrepoe(j, en)) continue;
      const peAnt = j.y + j.h - j.vy * dt;
      if (j.vy > 0 && peAnt <= en.y + 6 && en.pisavel) {
        F.combo++;
        const pts = [100, 200, 400, 800, 1000, 2000, 4000, 8000][Math.min(F.combo - 1, 7)];
        quicaPisao(j, Input.pulo);
        j.y = en.y - j.h;
        F.hitstop = 0.05; shake(2); som('stomp');
        particulas(j.x + j.w / 2, en.y, 8, '#ffe060', { ang: -Math.PI / 2, abre: 3, vel: 120, vida: 0.3, g: 0 });
        F.sx = 1.3; F.sy = 0.75;
        if (F.combo >= 8) { estado.vidas++; som('life'); popup(en.x, en.y - 8, '1UP!', '#7aff7a'); }
        else pontos(pts, en.x, en.y - 6);
        if (en.tipo === 'a' && en.vida > 1) { en.vida--; en.atordoado = 0.6; }
        else { en.achatado = true; derruba(en, 0); en.vy = -60; }
      } else dano(en.x + en.w / 2);
    }
    F.inimigos = F.inimigos.filter(e => !e.remover);

    // chefe
    const b = F.chefe;
    if (b) {
      atualizaChefe(cf, b, dt);
      if (b.vivo && sobrepoe(j, b)) {
        const peAnt = j.y + j.h - j.vy * dt;
        if (j.vy > 0 && peAnt <= b.y + 10 && b.pisca <= 0 && b.pisavel !== false) {
          b.vida--; b.pisca = 1.2; quicaPisao(j, true); j.vy = -360; j.y = b.y - j.h;
          F.hitstop = 0.12; shake(6); som('bossHit'); pontos(1000, b.x + 10, b.y - 10);
          particulas(b.x + b.w / 2, b.y, 16, '#ffe060', { vel: 160 });
          if (b.vida <= 0) {
            b.vivo = false; F.bossDerrotado = 0.0001; som('bossDie'); shake(10); pontos(5000, b.x, b.y - 20);
            for (const p of F.projeteis) p.vida = 0;
          }
        } else if (b.pisca <= 0.6) dano(b.x + b.w / 2);
      }
      if (F.bossDerrotado > 0) {
        F.bossDerrotado += dt;
        if (Math.floor(F.bossDerrotado * 10) % 2) particulas(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 4, ['#ffd040', '#ff6a3a', '#fff'][Math.floor(Math.random() * 3)], { vel: 120 });
        if (F.bossDerrotado > 2 && !F.goalVisivel) {
          F.bossDerrotado = -1;
          const segue = () => {
            if (F.goal) { F.goalVisivel = true; som('power'); popup(F.goal.tx * TILE - 16, F.goal.ty * TILE - 30, 'A CASINHA APARECEU!', '#ffd23a'); particulas(F.goal.tx * TILE + 8, F.goal.ty * TILE, 30, '#ffd23a', { vel: 140, vida: 1 }); }
            else vence();
          };
          // depois do chefe: amigo resgatado + revelação do mistério (fases.js: revelacao)
          if (F.def.revelacao?.length) abreDialogo(F.def.revelacao, segue); else segue();
        }
      }
    }

    // itens
    for (const it of F.itens) {
      if (it.tipo === 'ossopop') { it.t += dt; it.vy += 900 * dt; it.y += it.vy * dt; if (it.t > 0.45) { it.remover = true; particulas(it.x + 8, it.y + 8, 5, '#fff6e0', { vel: 50, vida: 0.3, g: 0 }); } continue; }
      if (!atualizaItem(cf, it, dt)) { it.remover = true; continue; }
      if (it.nascendo <= 0 && sobrepoe(j, it)) {
        it.remover = true; som('power'); F.hitstop = 0.08; shake(2);
        const nova = it.tipo === 'pernil' ? Math.max(1, estado.forma) : 2;
        if (nova > estado.forma) { estado.forma = nova; F.sx = 1.4; F.sy = 1.4; }
        pontos(1000, it.x, it.y - 6);
        popup(it.x - 10, it.y - 16, it.tipo === 'pernil' ? 'PERNIL!' : 'BOLA DE TENIS!', '#ffb060');
        particulas(j.x + 6, j.y + 6, 20, it.tipo === 'pernil' ? '#ff8a5a' : '#d8f040', { vel: 120, vida: 0.6 });
      }
    }
    F.itens = F.itens.filter(i => !i.remover);

    // projéteis
    for (const p of F.projeteis) {
      if (!atualizaProjetil(cf, p, dt)) { p.remover = true; continue; }
      if (p.amigo) {
        for (const en of F.inimigos) if (en.vivo && sobrepoe(p, en)) { derruba(en, Math.sign(p.vx)); pontos(en.pontos, en.x, en.y); som('stomp'); particulas(p.x, p.y, 8, '#d8f040', { vel: 100 }); p.remover = true; break; }
        if (b && b.vivo && !p.remover && sobrepoe(p, b)) { p.vx = -p.vx; p.vy = -200; som('bump'); }
      } else if (sobrepoe(p, j)) { dano(p.x); p.remover = true; }
    }
    F.projeteis = F.projeteis.filter(p => !p.remover);

    // animações de bloco e mola
    for (const [k, v] of F.blocosAnim) { if (v - dt <= 0) F.blocosAnim.delete(k); else F.blocosAnim.set(k, v - dt); }
    for (const [k, v] of F.molas) { if (v - dt <= 0) F.molas.delete(k); else F.molas.set(k, v - dt); }

    // piscar do Caramelo
    F.piscar -= dt; if (F.piscar < -0.12) F.piscar = 2 + Math.random() * 3;
  }

  function atualizaCamera(dt) {
    const j = F.j;
    const alvoLa = Math.abs(j.vx) > 20 ? Math.sign(j.vx) * 40 : j.dir * 24;
    F.la += (alvoLa - F.la) * Math.min(1, 2.2 * dt);
    const cx = j.x + j.w / 2 + F.la - W / 2;
    const zona = 12;
    let alvoX = F.camX;
    if (cx > F.camX + zona) alvoX = cx - zona; else if (cx < F.camX - zona) alvoX = cx + zona;
    F.camX += (alvoX - F.camX) * Math.min(1, 7 * dt);
    F.camX = clamp(F.camX, 0, Math.max(0, F.larguraPx - W));
    const sy = j.y - F.camY;
    if (j.noChao || j.naAgua || j.deslizando || sy > H * 0.68 || sy < H * 0.22) F.alvoY = j.y - H * 0.58;
    if (F.alvoY == null) F.alvoY = j.y - H * 0.58;
    const vel = sy > H * 0.75 ? 10 : 4;
    F.camY += (F.alvoY - F.camY) * Math.min(1, vel * dt);
    F.camY = camYMax(F, F.camY);
  }

  // ---------- desenho ----------
  function desenhaMundo(c) {
    const sh = F.shake > 0 ? F.shake : 0;
    const ox = Math.round(F.camX + (Math.random() - 0.5) * sh * 2), oy = Math.round(F.camY + (Math.random() - 0.5) * sh * 2);
    S.desenhaFundo(c, F.tema, F.camX, Math.max(0, F.camY), F.t);
    c.save(); c.translate(-ox, -oy);
    const tx0 = Math.floor(ox / TILE) - 1, tx1 = Math.ceil((ox + W) / TILE) + 1;
    const ty0 = Math.floor(oy / TILE) - 1, ty1 = Math.ceil((oy + H) / TILE) + 1;
    const viz = (tx, ty) => { const ch = tileEm(tx, ty); return ch === '#' || ch === 'B'; };
    const extra = { ehL: (tx, ty) => tileEm(tx, ty) === 'L', ehW: (tx, ty) => tileEm(tx, ty) === 'w', ch: tileEm, alt: F.altura };
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const ch = tileEm(tx, ty);
      if (ch === '.' || ch === 'w' || ch === 'L') continue;
      const x = tx * TILE, y = ty * TILE;
      if (ch === 'o') { S.brilhoItem(c, x, y, F.t); S.desenhaOsso(c, x, y, F.t); continue; }
      if (ch === '*') {
        const i = F.douradoPos.findIndex(d => d.tx === tx && d.ty === ty);
        const ja = (estado.dourados[F.id] || [])[i];
        if (ja) c.globalAlpha = 0.5;
        if (!ja) S.brilhoItem(c, x, y, F.t, '255,200,40'); S.desenhaOsso(c, x, y, F.t, true); c.globalAlpha = 1; continue;
      }
      if (ch === 'R') { S.desenhaMola(c, x, y, F.molas.has(tx + ',' + ty) ? 1 : 0); continue; }
      const a = F.blocosAnim.get(tx + ',' + ty);
      const dy = a ? -Math.round(Math.sin((0.18 - a) / 0.18 * Math.PI) * 5) : 0;
      S.desenhaTile(c, ch, x, y + dy, tx, ty, F.tema, viz, F.t, extra);
    }
    for (const p of F.plataformas) if (!p.inativa) S.desenhaPlataforma(c, p, F.tema, F.t);
    for (const cp of F.checkpoints) S.desenhaHidrante(c, cp.tx * TILE, cp.ty * TILE, cp.ativo, F.t);
    if (F.goal && F.goalVisivel) S.desenhaCasinha(c, F.goal.tx * TILE, F.goal.ty * TILE, F.t);
    for (const it of F.itens) {
      if (it.tipo === 'ossopop') S.desenhaOsso(c, it.x, it.y, 0);
      else if (it.tipo === 'pernil') S.desenhaPernil(c, Math.round(it.x), Math.round(it.y));
      else S.desenhaBola(c, Math.round(it.x + 7), Math.round(it.y + 6), 6);
    }
    for (const en of F.inimigos) {
      if (en.x < ox - 32 || en.x > ox + W + 32) continue;
      if (!en.vivo && S.desenhaMorteInimigo && S.desenhaMorteInimigo(c, en)) continue;
      if (!en.vivo && en.giro && !en.achatado) { c.save(); c.translate(Math.round(en.x + en.w / 2), Math.round(en.y + en.h / 2)); c.scale(1, -1); c.translate(-Math.round(en.x + en.w / 2), -Math.round(en.y + en.h / 2)); S.desenhaInimigo(c, en, F.t); c.restore(); }
      else S.desenhaInimigo(c, en, F.t);
      if (en.vivo && en.atordoado > 0 && en.congelado > 0) { c.fillStyle = 'rgba(150,220,255,0.55)'; c.fillRect(Math.round(en.x) - 1, Math.round(en.y) - 1, en.w + 2, en.h + 2); c.fillStyle = '#e8faff'; c.fillRect(Math.round(en.x), Math.round(en.y), 2, 2); }
    }
    if (F.chefe && (F.chefe.vivo || F.chefe.morto < 2)) {
      if (!F.chefe.vivo) { c.globalAlpha = Math.max(0, 1 - F.chefe.morto / 2); }
      S.desenhaChefe(c, F.chefe, F.t); c.globalAlpha = 1;
    }
    // jogador
    const j = F.j;
    if (!(F.invuln > 0 && Math.floor(F.t * 20) % 2)) {
      let est = 'parado';
      if (F.morto) est = 'morto';
      else if (F.latido > 0 && F.latidoTipo === 'au') est = 'latir';
      else if (j.naAgua) est = 'nadar';
      else if (j.deslizando) est = 'parede';
      else if (!j.noChao) est = j.vy < 0 ? 'pular' : 'cair';
      else if (Math.abs(j.vx) > 8) est = 'correr';
      const dir = est === 'parede' ? -j.parede : j.dir;
      if (j.giro > 0) { // giro do pulo duplo em torno do centro do corpo
        const gx = j.x + j.w / 2, gy = j.y + j.h / 2;
        c.save(); c.translate(gx, gy); c.rotate((1 - j.giro / 0.3) * Math.PI * 2 * (j.dir || 1)); c.translate(-gx, -gy);
      S.desenhaCaramelo(c, j.x + j.w / 2, j.y + j.h + 1, { estado: est === 'parede' ? 'cair' : est, t: F.anim, dir: est === 'parede' ? j.parede : dir, forma: estado.forma, cao: F.cao, sx: F.sx, sy: F.sy, rapido: Math.abs(j.vx) > 110, piscando: F.piscar < 0 });
        c.restore();
      } else
      S.desenhaCaramelo(c, j.x + j.w / 2, j.y + j.h + 1, { estado: est === 'parede' ? 'cair' : est, t: F.anim, dir: est === 'parede' ? j.parede : dir, forma: estado.forma, cao: F.cao, sx: F.sx, sy: F.sy, rapido: Math.abs(j.vx) > 110, piscando: F.piscar < 0 });
    }
    // latido
    if (F.latido > 0 && F.latidoTipo === 'au') {
      const k = 1 - F.latido / 0.22, ml = j.mods?.latido || 1;
      c.strokeStyle = j.mods?.gelo ? `rgba(160,230,255,${1 - k})` : `rgba(255,230,120,${1 - k})`; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const r = 6 + k * 26 * ml - i * 6; if (r <= 2) continue;
        c.beginPath(); c.arc(j.x + j.w / 2 + j.dir * 6, j.y + 4, r, j.dir > 0 ? -0.8 : Math.PI - 0.8, j.dir > 0 ? 0.8 : Math.PI + 0.8); c.stroke();
      }
    }
    for (const p of F.projeteis) {
      if (p.tipo === 'bolinha') S.desenhaBola(c, Math.round(p.x + 3), Math.round(p.y + 3), 3);
      else if (S.desenhaProjetilChefe && S.desenhaProjetilChefe(c, p, F.t)) { /* vaso, bolha, pena */ }
      else if (p.tipo === 'pedra') { c.fillStyle = '#6a5a8a'; c.fillRect(Math.round(p.x), Math.round(p.y), 10, 10); c.fillStyle = '#a090c0'; c.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 1, 4, 3); }
      else { c.fillStyle = '#d0d8e0'; c.fillRect(Math.round(p.x), Math.round(p.y), 7, 5); c.fillStyle = '#6a7280'; c.fillRect(Math.round(p.x) + 2, Math.round(p.y) + 1, 3, 3); }
    }
    // água/lava por cima
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const ch = tileEm(tx, ty);
      if (ch === 'w' || ch === 'L') S.desenhaTile(c, ch, tx * TILE, ty * TILE, tx, ty, F.tema, viz, F.t, extra);
    }
    if (F.fx) { F.fx = F.fx.filter(f => F.t - f.t0 < 0.4); for (const f of F.fx) S.desenhaBrilhoColeta?.(c, f.x, f.y, (F.t - f.t0) / 0.4); }
    for (const p of F.particulas) { c.globalAlpha = Math.max(0, Math.min(1, p.vida / p.max * 1.5)); c.fillStyle = p.cor; c.fillRect(Math.round(p.x), Math.round(p.y), p.tam, p.tam); }
    c.globalAlpha = 1;
    for (const p of F.popups) texto(c, p.txt, p.x + 6, p.y, { cor: p.cor, alinha: 'centro' });
    c.restore();
    S.desenhaAmbiente(c, F.tema, F.camX, Math.max(0, F.camY), F.t);
  }

  function desenhaHUD(c) {
    c.fillStyle = 'rgba(10,8,24,.55)'; c.fillRect(0, 0, W, 14);
    // vidas
    S.desenhaCaramelo(c, 10, 13, { estado: 'parado', t: 0, dir: 1, forma: estado.forma, cao: F.cao });
    texto(c, 'X' + estado.vidas, 22, 5, { cor: '#fff' });
    S.desenhaOsso(c, 44, -2, 0);
    texto(c, 'X' + String(estado.ossos).padStart(2, '0'), 61, 5, { cor: '#fff6e0' });
    for (let i = 0; i < 3; i++) {
      const tem = F.dourados[i], ja = (estado.dourados[F.id] || [])[i];
      c.globalAlpha = tem ? 1 : ja ? 0.45 : 0.18;
      S.desenhaOsso(c, 92 + i * 14, -2, 0, true);
      c.globalAlpha = 1;
    }
    texto(c, String(estado.pontos).padStart(7, '0'), 230, 5, { cor: '#fff', alinha: 'centro' });
    const tm = Math.ceil(F.tempo);
    texto(c, 'TEMPO ' + tm, W - 6, 5, { cor: tm < 60 && Math.floor(F.t * 4) % 2 ? '#ff5050' : '#ffe080', alinha: 'direita' });
    // nome da fase no começo
    // cartão de abertura: nome + história (máquina de escrever). Some após ~4 s ou ao apertar pulo.
    const hist = F.def.historia || [];
    const fimCartao = F.cartaoFim ?? (hist.length ? 4.4 : 2.0);
    if (F.t < fimCartao + 0.5) {
      const a = Math.min(1, (fimCartao + 0.5 - F.t) * 2, F.t * 4);
      c.globalAlpha = a;
      const mundo = MUNDOS?.find?.(m => m.n === F.def.mundo);
      const alt = 40 + hist.length * 11 + (hist.length ? 4 : 0), y0 = 58;
      caixa(c, W / 2 - 150, y0, 300, alt);
      texto(c, (F.id) + (mundo ? '  ' + mundo.nome : ''), W / 2, y0 + 8, { cor: '#f4c06a', alinha: 'centro' });
      texto(c, F.def.nome || '', W / 2, y0 + 22, { cor: '#fff', alinha: 'centro', escala: 2 });
      let resta = Math.max(0, Math.floor((F.t - 0.35) * 42));
      hist.forEach((l, i) => {
        const parte = l.slice(0, resta); resta -= l.length;
        if (parte) texto(c, parte, Math.round(W / 2 - larguraTexto(l) / 2), y0 + 42 + i * 11, { cor: '#ffe9b8' });
      });
      c.globalAlpha = 1;
    }
    // barra do chefe
    const b = F.chefe;
    if (b && b.acordado && b.vivo) {
      caixa(c, W / 2 - 70, H - 18, 140, 12);
      texto(c, b.nome, W / 2 - 66, H - 15, { cor: '#ffd040' });
      for (let i = 0; i < b.vidaMax; i++) { c.fillStyle = i < b.vida ? '#ff4060' : '#402030'; c.fillRect(W / 2 + 64 - (b.vidaMax - i) * 8, H - 15, 6, 6); }
    }
    if (F.festa) {
      caixa(c, W / 2 - 80, 60, 160, 48);
      texto(c, 'FASE COMPLETA!', W / 2, 70, { cor: '#ffd23a', alinha: 'centro', escala: 2 });
      texto(c, 'BONUS DE TEMPO: ' + Math.ceil(F.tempo), W / 2, 90, { cor: '#fff', alinha: 'centro' });
    }
    if (F.dlg) desenhaDialogo(c);
    if (F.pausa) {
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, W, H);
      caixa(c, W / 2 - 70, 70, 140, 72);
      texto(c, 'PAUSA', W / 2, 80, { cor: '#f4c06a', alinha: 'centro', escala: 2 });
      ['CONTINUAR', 'VOLTAR AO MAPA'].forEach((s, i) => texto(c, (F.pausaSel === i ? '> ' : '  ') + s, W / 2 - 44, 104 + i * 14, { cor: F.pausaSel === i ? '#fff' : '#9a98b0' }));
    }
  }

  return {
    get debug() { return F; },
    entra(dados = {}) {
      const id = dados.id || dados.fase || (FASES[0] && FASES[0].id);
      F = carregaFase(id);
      try { tocaMusica(F.def.musica || F.tema); } catch (_) {}
    },
    sai() {},
    atualiza(dt) {
      if (!F) return;
      if (F.pausa) {
        if (Input.cimaP || Input.baixoP) { F.pausaSel = 1 - F.pausaSel; som('select'); }
        if (Input.voltarP) { F.pausa = false; return; }
        if (Input.startP || Input.puloP) {
          if (F.pausaSel === 0) { F.pausa = false; som('pause'); }
          else if (!F.saindo) { F.saindo = true; F.pausa = false; aoFim?.({ id: F.id, venceu: false, desistiu: true, dourados: F.dourados }); }
        }
        return;
      }
      // cartão de abertura com a história: a fase fica congelada até fechar (PULO/START ou ~4,4 s)
      if ((F.def.historia || []).length && F.cartaoFim == null) {
        F.t += dt; F.anim += dt;
        if ((F.t > 0.6 && (Input.puloP || Input.startP || Input.acaoP)) || F.t >= 4.4) { F.cartaoFim = F.t; Input.puloP = false; Input.startP = false; }
        return;
      }
      if (F.dlg) { atualizaDialogo(dt); return; }
      if (Input.startP && !F.morto && !F.festa && !F.saindo) { F.pausa = true; F.pausaSel = 0; som('pause'); return; }
      if (F.shake > 0) F.shake = Math.max(0, F.shake - 30 * dt);
      for (const p of F.particulas) { p.vida -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      F.particulas = F.particulas.filter(p => p.vida > 0);
      for (const p of F.popups) { p.vida -= dt; p.y -= 30 * dt; }
      F.popups = F.popups.filter(p => p.vida > 0);
      if (F.hitstop > 0) { F.hitstop -= dt; return; }
      atualizaJogo(dt);
      if (!F.morto) atualizaCamera(dt);
    },
    desenha(c) {
      if (!F) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); return; }
      desenhaMundo(c);
      desenhaHUD(c);
    },
  };
}
