// entidades.js — inimigos, itens, projéteis e chefões.
import { moveCorpo, TILE, sobrepoe } from './fisica.js';

const GRAV = 900;
const TAM = { g: [12, 12], r: [10, 7], p: [12, 10], s: [12, 10], a: [14, 9], e: [13, 11], c: [14, 10], b: [12, 10] };
const PONTOS = { g: 100, r: 100, p: 200, s: 200, a: 400, e: 300, c: 200, b: 200 };

export function criaInimigo(tipo, tx, ty, tema) {
  const [w, h] = TAM[tipo] || [12, 12];
  const en = {
    tipo, w, h, x: tx * TILE + (TILE - w) / 2, y: (ty + 1) * TILE - h, vx: 0, vy: 0, dir: -1,
    vivo: true, morto: 0, vida: tipo === 'a' ? 2 : 1, atordoado: 0, t: Math.random() * 3, noChao: false,
    pisavel: tipo !== 'e', pontos: PONTOS[tipo] || 100, estado: 'anda', x0: tx * TILE, y0: ty * TILE,
  };
  if (tipo === 'b') { en.y = ty * TILE; en.estado = 'dorme'; }
  if (tipo === 'p') { en.baseY = en.y; }
  return en;
}

function beirada(f, en) {
  const tx = Math.floor((en.dir > 0 ? en.x + en.w + 1 : en.x - 1) / TILE);
  const ty = Math.floor((en.y + en.h + 2) / TILE);
  return !f.mundo.solido(tx, ty) && !f.mundo.oneway(tx, ty);
}

function andaChao(f, en, vel, viraBeirada, dt) {
  en.vx = en.dir * vel;
  en.vy = Math.min(en.vy + GRAV * dt, 300);
  if (viraBeirada && en.noChao && beirada(f, en)) { en.dir *= -1; en.vx = en.dir * vel; }
  const r = moveCorpo(en, f.mundo, dt);
  en.noChao = r.chao;
  if (r.paredeEsq || r.paredeDir) en.dir *= -1;
  return r;
}

export function atualizaInimigo(f, en, dt) {
  en.t += dt;
  if (!en.vivo) { // caindo da tela, girando
    en.morto += dt; en.vy += GRAV * dt; en.y += en.vy * dt; en.x += en.vx * dt;
    return en.morto < 2;
  }
  if (en.atordoado > 0) { en.atordoado -= dt; en.vy = Math.min(en.vy + GRAV * dt, 300); en.vx = 0; const r = moveCorpo(en, f.mundo, dt); en.noChao = r.chao; return true; }
  const j = f.j;
  switch (en.tipo) {
    case 'g': andaChao(f, en, 34, true, dt); break;
    case 'c': andaChao(f, en, 28, true, dt); break;
    case 'e': andaChao(f, en, 20, true, dt); break;
    case 'r': andaChao(f, en, 75, false, dt); break;
    case 'p': {
      en.vx = en.dir * 40; en.x += en.vx * dt;
      en.y = en.baseY + Math.sin(en.t * 3) * 14;
      if (Math.abs(en.x - en.x0) > 64) { en.dir = en.x > en.x0 ? -1 : 1; }
      const tx = Math.floor((en.dir > 0 ? en.x + en.w : en.x) / TILE);
      if (f.mundo.solido(tx, Math.floor((en.y + en.h / 2) / TILE))) en.dir *= -1;
      break;
    }
    case 's': {
      en.vy = Math.min(en.vy + GRAV * dt, 300);
      if (en.noChao) {
        en.vx = 0; en.espera = (en.espera ?? 1.5) - dt;
        en.dir = j.x < en.x ? -1 : 1;
        if (en.espera <= 0) { en.espera = 1.5; en.vy = -280; en.vx = en.dir * 50; en.noChao = false; f.sfx?.('jump', en); }
      }
      const vx = en.vx;
      const r = moveCorpo(en, f.mundo, dt);
      if (!r.chao && (r.paredeEsq || r.paredeDir)) en.vx = -vx;
      en.noChao = r.chao;
      break;
    }
    case 'a': {
      const perto = Math.abs(j.x - en.x) < 160 && Math.abs(j.y - en.y) < 48;
      if (perto) en.dir = j.x < en.x ? -1 : 1;
      andaChao(f, en, en.vida < 2 ? 70 : (perto ? 48 : 22), !perto, dt);
      break;
    }
    case 'b': {
      if (en.estado === 'dorme') {
        if (Math.abs(j.x + j.w / 2 - (en.x + en.w / 2)) < 40 && j.y > en.y && j.y - en.y < 140) { en.estado = 'mergulha'; en.vy = 40; en.dir = j.x < en.x ? -1 : 1; f.sfx?.('bark', en, true); }
      } else if (en.estado === 'mergulha') {
        en.vy += 300 * dt; en.vx = en.dir * 50;
        en.x += en.vx * dt; en.y += en.vy * dt;
        if (en.y > j.y + 4 || en.y - en.y0 > 150 || f.mundo.solido(Math.floor((en.x + en.w / 2) / TILE), Math.floor((en.y + en.h) / TILE))) { en.estado = 'voa'; en.vy = 0; }
      } else {
        en.vx = en.dir * 60; en.x += en.vx * dt; en.y += Math.sin(en.t * 6) * 40 * dt - 15 * dt;
        if (en.y < en.y0) en.y = en.y0;
        if (f.mundo.solido(Math.floor((en.dir > 0 ? en.x + en.w : en.x) / TILE), Math.floor((en.y + en.h / 2) / TILE))) en.dir *= -1;
      }
      break;
    }
  }
  if (en.y > f.alturaPx + 32) return false;
  return true;
}

// derruba (sai girando)
export function derruba(en, dirX = 0) { en.vivo = false; en.vy = -180; en.vx = dirX * 60; en.morto = 0; en.giro = true; }

// ---------------- itens que se movem ----------------
export function criaItem(tipo, x, y) {
  return { tipo, x, y, w: 14, h: 12, vx: 0, vy: 0, nascendo: 16, dir: 1, t: 0 };
}
export function atualizaItem(f, it, dt) {
  it.t += dt;
  if (it.nascendo > 0) { it.y -= 20 * dt; it.nascendo -= 20 * dt; return true; }
  if (it.tipo === 'pernil') {
    it.vx = it.dir * 50; it.vy = Math.min(it.vy + GRAV * dt, 300);
    const r = moveCorpo(it, f.mundo, dt);
    if (r.paredeDir || r.paredeEsq) it.dir *= -1;
  } else { // bola de tênis power-up: quica
    it.vx = it.dir * 60; it.vy = Math.min(it.vy + GRAV * dt, 300);
    const r = moveCorpo(it, f.mundo, dt);
    if (r.chao) it.vy = -220;
    if (r.paredeDir || r.paredeEsq) it.dir *= -1;
  }
  return it.y < f.alturaPx + 32;
}

// ---------------- projéteis ----------------
// bolinha do jogador
export function criaBolinha(x, y, dir) { return { tipo: 'bolinha', x, y, w: 7, h: 7, vx: dir * 210, vy: -60, vida: 2.2, quiques: 0, amigo: true }; }
// pedra do chefe, parafuso do robô
export function criaPedra(x, y) { return { tipo: 'pedra', x, y, w: 10, h: 10, vx: 0, vy: 0, vida: 4, amigo: false }; }
export function criaParafuso(x, y, vx, vy) { return { tipo: 'parafuso', x, y, w: 7, h: 5, vx, vy, vida: 4, amigo: false }; }

export function atualizaProjetil(f, p, dt) {
  p.vida -= dt;
  if (p.vida <= 0) return false;
  if (p.tipo === 'bolinha') {
    p.vy = Math.min(p.vy + 800 * dt, 400);
    const vx = p.vx;
    const r = moveCorpo(p, f.mundo, dt);
    if (r.chao) { p.vy = -190; p.quiques++; }
    if (r.paredeEsq || r.paredeDir) { p.vx = -vx; p.quiques++; f.tocaBloco?.(p, vx > 0 ? 1 : -1); }
    if (r.teto) p.vy = 50;
    return p.quiques < 6;
  }
  if (p.tipo === 'pedra') {
    p.vy = Math.min(p.vy + 700 * dt, 350);
    const r = moveCorpo(p, f.mundo, dt);
    if (r.chao) { f.particulas?.(p.x + 5, p.y + 8, 8, '#8a74ad'); f.sfx?.('crumble'); f.shake?.(2); return false; }
    return true;
  }
  p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt;
  if (f.mundo.solido(Math.floor((p.x + 3) / TILE), Math.floor((p.y + 2) / TILE))) { f.particulas?.(p.x, p.y, 4, '#ffd040'); return false; }
  return true;
}

// ---------------- chefões ----------------
export function criaChefe(tx, ty, tema) {
  const gato = tema !== 'fabrica';
  return {
    tipo: 'K', modelo: gato ? 'gato' : 'robo', w: 30, h: gato ? 34 : 40,
    x: tx * TILE - 8, y: (ty + 1) * TILE - (gato ? 34 : 40), vx: 0, vy: 0, dir: -1,
    vida: gato ? 3 : 5, vidaMax: gato ? 3 : 5, vivo: true, morto: 0, pisca: 0, t: 0, fase: 'espera', timer: 1.2,
    noChao: false, acordado: false, nome: gato ? 'GATO REI DA MINA' : 'MECA-BIGODE', pisavel: true, x0: tx * TILE,
  };
}

export function atualizaChefe(f, b, dt) {
  b.t += dt;
  if (b.pisca > 0) b.pisca -= dt;
  if (!b.vivo) { b.morto += dt; return true; }
  const j = f.j;
  if (!b.acordado) {
    if (Math.abs(j.x - b.x) < 200) { b.acordado = true; f.chefeAcordou?.(b); }
    else return true;
  }
  b.vy = Math.min(b.vy + GRAV * dt, 400);
  const furia = 1 + (b.vidaMax - b.vida) * 0.25;
  b.timer -= dt * furia;
  if (b.modelo === 'gato') {
    if (b.fase === 'espera') {
      b.vx *= 0.85; b.dir = j.x < b.x ? -1 : 1;
      if (b.timer <= 0) { b.fase = 'pula'; b.vy = -360; b.vx = b.dir * (70 + Math.min(80, Math.abs(j.x - b.x) * 0.5)); b.noChao = false; f.sfx?.('jump'); }
    } else if (b.fase === 'pula' && b.noChao) {
      b.fase = 'espera'; b.timer = 1.1; b.vx = 0; f.shake?.(6); f.sfx?.('crumble');
      f.particulas?.(b.x + b.w / 2, b.y + b.h, 14, '#a98ae0');
      const n = 2 + (b.vidaMax - b.vida);
      for (let i = 0; i < n; i++) f.addProjetil?.(criaPedra(f.camX + 30 + Math.random() * 320, f.camY - 10 - i * 30));
    }
  } else {
    if (b.fase === 'espera') {
      b.vx *= 0.8; b.dir = j.x < b.x ? -1 : 1;
      if (b.timer <= 0) {
        const r = Math.random();
        if (r < 0.4) { b.fase = 'corre'; b.timer = 1.3; }
        else if (r < 0.7) { b.fase = 'atira'; b.timer = 0.9; b.tiros = 3; }
        else { b.fase = 'salta'; b.vy = -380; b.vx = b.dir * 120; b.noChao = false; f.sfx?.('jump'); }
      }
    } else if (b.fase === 'corre') {
      b.vx = b.dir * 150;
      if (b.timer <= 0) { b.fase = 'espera'; b.timer = 0.9; }
    } else if (b.fase === 'atira') {
      b.vx = 0;
      if (b.timer < b.tiros * 0.25 && b.tiros > 0) {
        b.tiros--; f.sfx?.('throw');
        f.addProjetil?.(criaParafuso(b.x + b.w / 2 + b.dir * 18, b.y + 14, b.dir * 170, -40 - Math.random() * 60));
      }
      if (b.timer <= 0) { b.fase = 'espera'; b.timer = 1; }
    } else if (b.fase === 'salta' && b.noChao) { b.fase = 'espera'; b.timer = 0.8; f.shake?.(7); f.particulas?.(b.x + b.w / 2, b.y + b.h, 14, '#ffd040'); }
  }
  const r = moveCorpo(b, f.mundo, dt);
  if ((r.paredeEsq || r.paredeDir) && b.fase === 'corre') { b.fase = 'espera'; b.timer = 0.7; f.shake?.(4); }
  b.noChao = r.chao;
  return true;
}

export { sobrepoe };
