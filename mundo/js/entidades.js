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
  if (p.tipo === 'vaso') {
    p.vy = Math.min(p.vy + 700 * dt, 350);
    const r = moveCorpo(p, f.mundo, dt);
    if (r.chao) { f.particulas?.(p.x + 5, p.y + 8, 8, '#c8643a'); f.sfx?.('crumble'); return false; }
    return true;
  }
  if (p.tipo === 'bolha') {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    if (f.mundo.solido(Math.floor((p.x + 4) / TILE), Math.floor((p.y + 4) / TILE))) { f.particulas?.(p.x, p.y, 5, '#bfefff'); return false; }
    return true;
  }
  if (p.tipo === 'pena') {
    p.t += dt; p.y += p.vy * dt; p.x = p.x0 + Math.sin(p.t * 3) * 14;
    if (f.mundo.solido(Math.floor((p.x + 3) / TILE), Math.floor((p.y + 8) / TILE))) return false;
    return true;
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
const CHEFES = {
  quintal: { modelo: 'gatao', w: 34, h: 32, vida: 3, nome: 'GATAO DO MURO', fala: 'MIAU! ESSE MURO E MEU!' },
  praia: { modelo: 'caranguejo', w: 40, h: 26, vida: 3, nome: 'REI CARANGUEJO', fala: 'CLEC CLEC! SAI DA MINHA AREIA!' },
  caverna: { modelo: 'gato', w: 30, h: 34, vida: 3, nome: 'GATO REI DA MINA', fala: 'MIAAAU! OS CRISTAIS SAO MEUS!' },
  cidade: { modelo: 'pombo', w: 32, h: 28, vida: 4, nome: 'POMBO-REI', fala: 'RRU RRU! A CIDADE E MINHA!' },
  fabrica: { modelo: 'robo', w: 30, h: 40, vida: 5, nome: 'MECA-BIGODE', fala: 'BIGODE ATIVADO. CAO DETECTADO.' },
};
export function criaChefe(tx, ty, tema) {
  const d = CHEFES[tema] || CHEFES.caverna;
  return {
    tipo: 'K', modelo: d.modelo, w: d.w, h: d.h,
    x: tx * TILE - 8, y: (ty + 1) * TILE - d.h, vx: 0, vy: 0, dir: -1,
    vida: d.vida, vidaMax: d.vida, vivo: true, morto: 0, pisca: 0, t: 0, fase: 'espera', timer: 1.2,
    noChao: false, acordado: false, nome: d.nome, fala: d.fala, pisavel: true, x0: tx * TILE, chaoY: (ty + 1) * TILE - d.h, ang: 0,
  };
}
export function criaVaso(x, y) { return { tipo: 'vaso', x, y, w: 10, h: 10, vx: 0, vy: 0, vida: 4, amigo: false }; }
export function criaBolha(x, y, vx, vy) { return { tipo: 'bolha', x, y, w: 8, h: 8, vx, vy, vida: 4, amigo: false }; }
export function criaPena(x, y) { return { tipo: 'pena', x, y, w: 6, h: 8, vx: 0, vy: 40, vida: 5, amigo: false, x0: x, t: Math.random() * 6 }; }

export function atualizaChefe(f, b, dt) {
  b.t += dt;
  if (b.pisca > 0) b.pisca -= dt;
  if (!b.vivo) { b.morto += dt; return true; }
  const j = f.j;
  if (!b.acordado) {
    if (Math.abs(j.x - b.x) < 200) { b.acordado = true; f.chefeAcordou?.(b); }
    else return true;
  }
  if (b.imuneStun > 0) b.imuneStun -= dt;
  if (b.atordoado > 0) return chefeAtordoado(f, b, dt);
  const furia = 1 + (b.vidaMax - b.vida) * 0.25;
  if (b.modelo === 'pombo') return atualizaPombo(f, b, dt, furia);
  b.vy = Math.min(b.vy + GRAV * dt, 400);
  b.timer -= dt * furia;
  if (b.modelo === 'gatao') {
    if (b.fase === 'espera') {
      b.vx *= 0.85; b.dir = j.x < b.x ? -1 : 1;
      if (b.timer <= 0) { b.fase = 'corre'; b.timer = 1.6 + Math.random(); }
    } else if (b.fase === 'corre') {
      b.vx = b.dir * 150 * (0.8 + furia * 0.2);
      if (b.timer <= 0 && b.noChao) { b.fase = 'pula'; b.vy = -430; b.vx = (j.x < b.x ? -1 : 1) * 80; b.noChao = false; f.sfx?.('jump'); }
    } else if (b.fase === 'pula' && b.noChao) {
      b.fase = 'espera'; b.timer = 1.0; b.vx = 0; f.shake?.(8); f.sfx?.('crumble');
      f.particulas?.(b.x + b.w / 2, b.y + b.h, 16, '#c8a070');
      const n = 2 + (b.vidaMax - b.vida);
      for (let i = 0; i < n; i++) f.addProjetil?.(criaVaso(f.camX + 30 + Math.random() * 320, f.camY - 10 - i * 34));
    }
  } else if (b.modelo === 'caranguejo') {
    b.pisavel = b.fase !== 'ergue';
    if (b.fase === 'espera') {
      b.vx *= 0.8;
      if (b.timer <= 0) { b.fase = 'anda'; b.timer = 1.4; b.dir = j.x < b.x ? -1 : 1; }
    } else if (b.fase === 'anda') {
      b.vx = b.dir * 110 * (0.8 + furia * 0.2);
      if (b.timer <= 0) { b.fase = 'ergue'; b.timer = 1.1; b.vx = 0; f.sfx?.('bump'); }
    } else if (b.fase === 'ergue') {
      b.vx = 0;
      if (b.timer <= 0) { b.fase = 'atira'; b.timer = 0.9; b.tiros = 2 + (b.vidaMax - b.vida); }
    } else if (b.fase === 'atira') {
      b.vx = 0; b.dir = j.x < b.x ? -1 : 1;
      if (b.tiros > 0 && b.timer < b.tiros * 0.22) {
        b.tiros--; f.sfx?.('throw');
        const dx = j.x - (b.x + b.w / 2);
        f.addProjetil?.(criaBolha(b.x + b.w / 2, b.y + 4, Math.max(-200, Math.min(200, dx * 0.9)) + (Math.random() - 0.5) * 60, -240 - Math.random() * 60));
      }
      if (b.timer <= 0) { b.fase = 'espera'; b.timer = 0.8; }
    }
  } else if (b.modelo === 'gato') {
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
  if ((r.paredeEsq || r.paredeDir) && b.modelo === 'gatao' && b.fase === 'corre') { b.dir *= -1; f.shake?.(3); }
  else if ((r.paredeEsq || r.paredeDir) && b.modelo === 'caranguejo') b.dir *= -1;
  else if ((r.paredeEsq || r.paredeDir) && b.fase === 'corre') { b.fase = 'espera'; b.timer = 0.7; f.shake?.(4); }
  b.noChao = r.chao;
  return true;
}

// Latido-trovão: atordoa o chefe (sem dano), que fica pisável por um tempo. Depois fica imune por 4 s
// para o Trovão não travar o chefe em loop. Devolve true se atordoou.
export function atordoaChefe(b, t = 1.6) {
  if (!b || !b.vivo || b.atordoado > 0 || b.imuneStun > 0 || !b.acordado) return false;
  b.atordoado = t; b.pisavel = true; b.vx = 0;
  return true;
}
function chefeAtordoado(f, b, dt) {
  b.atordoado -= dt; b.pisavel = true; b.vx *= 0.85;
  if (b.modelo === 'pombo') { // cai até o chão e fica tonto
    b.vy = Math.min((b.vy || 0) + GRAV * dt, 400); b.y = Math.min(b.chaoY, b.y + b.vy * dt);
    if (b.y >= b.chaoY) b.vy = 0;
  } else {
    b.vy = Math.min(b.vy + GRAV * dt, 400);
    const r = moveCorpo(b, f.mundo, dt); b.noChao = r.chao;
  }
  if (b.atordoado <= 0) {
    b.atordoado = 0; b.imuneStun = 4; b.timer = 0.4;
    b.fase = b.modelo === 'pombo' ? 'sobe' : 'espera';
  }
  return true;
}

// Pombo-Rei: voa em oito, mergulha no jogador, fica tonto no chão (hora de pisar)
function atualizaPombo(f, b, dt, furia) {
  const j = f.j, cx = b.x0 - b.w / 2, cy = b.chaoY - 110;
  if (b.fase === 'espera') { b.fase = 'voa'; b.timer = 3; }
  b.timer -= dt;
  if (b.fase === 'voa') {
    b.pisavel = false;
    b.ang += dt * 1.4 * furia;
    const tx = cx + Math.sin(b.ang) * 170, ty = cy + Math.sin(b.ang * 2) * 30;
    b.x += (tx - b.x) * Math.min(1, dt * 4); b.y += (ty - b.y) * Math.min(1, dt * 4);
    b.dir = Math.cos(b.ang) >= 0 ? 1 : -1;
    if (Math.random() < dt * (0.6 + furia * 0.3)) { f.addProjetil?.(criaPena(b.x + b.w / 2, b.y + b.h)); }
    if (b.timer <= 0) { b.fase = 'mira'; b.timer = 0.5; f.sfx?.('pause'); }
  } else if (b.fase === 'mira') {
    b.dir = j.x < b.x ? -1 : 1; b.y -= 20 * dt;
    if (b.timer <= 0) {
      b.fase = 'mergulha';
      const dx = j.x + j.w / 2 - (b.x + b.w / 2), dy = b.chaoY - b.y, n = Math.hypot(dx, dy) || 1;
      b.vx = dx / n * 320; b.vy = dy / n * 320; f.sfx?.('jump');
    }
  } else if (b.fase === 'mergulha') {
    b.x += b.vx * dt; b.y += b.vy * dt;
    const minX = cx - 200, maxX = cx + 200;
    if (b.x < minX || b.x > maxX) { b.x = Math.max(minX, Math.min(maxX, b.x)); b.vx = 0; }
    if (b.y >= b.chaoY) { b.y = b.chaoY; b.fase = 'tonto'; b.timer = 2.2 / Math.sqrt(furia); b.vx = 0; b.vy = 0; f.shake?.(6); f.sfx?.('crumble'); f.particulas?.(b.x + b.w / 2, b.y + b.h, 12, '#c0c0c8'); }
  } else if (b.fase === 'tonto') {
    b.pisavel = true;
    if (b.timer <= 0 || b.pisca > 0.9) { b.fase = 'sobe'; b.timer = 1; b.pisavel = false; }
  } else if (b.fase === 'sobe') {
    b.pisavel = false; b.y -= 140 * dt;
    if (b.y < cy || b.timer <= 0) { b.fase = 'voa'; b.timer = 3 + Math.random() * 1.5; b.ang = Math.asin(Math.max(-1, Math.min(1, (b.x - cx) / 170))); }
  }
  return true;
}

export { sobrepoe };
