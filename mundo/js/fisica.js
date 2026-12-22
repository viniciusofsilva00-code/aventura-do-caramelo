// Física pura do Caramelo (sem DOM). Unidades: px e segundos. TILE = 16.
export const TILE = 16;

export const K = {
  andar: 92, correr: 158,
  acelChao: 720, acelAr: 460, atrito: 820, atritoCorrida: 520,
  gravidade: 980, gravCorte: 2.4, apexVel: 45, apexMult: 0.5,
  pulo: 360, puloCorrendo: 385, quedaMax: 340, puloDuplo: 300, quina: 6,
  coyote: 0.1, buffer: 0.12,
  slideMax: 55, wallJumpX: 150, wallJumpY: 330, wallLock: 0.14,
  aguaGrav: 300, aguaQueda: 70, nado: 135, aguaMax: 70,
  pisaoQuica: 230, pisaoQuicaAlto: 330,
};

// modificadores por jogador (j.mods); padrão = Caramelo
export const MODS_PADRAO = { vel: 1, pulo: 1, pulosAr: 1 };

// mundo: { solido(tx,ty), oneway(tx,ty), agua?(tx,ty), plataformas?:[{x,y,w,h,dx,dy}] }

export function criaJogador(x, y) {
  return {
    x, y, w: 12, h: 13, vx: 0, vy: 0, dir: 1,
    noChao: false, naAgua: false, parede: 0, deslizando: false,
    coyote: 0, buffer: 0, travaX: 0, pulando: false, cortou: false,
    suporte: null, bateuCabeca: [], caiu: 0, pulosAr: 1, quina: true,
  };
}

function colideSolido(mundo, x, y, w, h) {
  const x0 = Math.floor(x / TILE), x1 = Math.floor((x + w - 0.001) / TILE);
  const y0 = Math.floor(y / TILE), y1 = Math.floor((y + h - 0.001) / TILE);
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      if (mundo.solido(tx, ty)) return { tx, ty };
  return null;
}

// Move um corpo retangular com colisão em tiles (eixos separados).
// Retorna {chao, teto, paredeEsq, paredeDir, cabecas:[{tx,ty}]}
export function moveCorpo(c, mundo, dt) {
  const r = { chao: false, teto: false, paredeEsq: false, paredeDir: false, cabecas: [], suporte: null };
  // X
  let nx = c.x + c.vx * dt;
  if (c.vx !== 0) {
    let hit = colideSolido(mundo, nx, c.y, c.w, c.h);
    // ajuda na quina: se só o pé bate na borda (até K.quina px), sobe o corpo e segue
    if (hit && c.quina && !c.noChao && c.vy > -60) {
      for (let d = 1; d <= K.quina; d++) {
        if (!colideSolido(mundo, nx, c.y - d, c.w, c.h) && !colideSolido(mundo, c.x, c.y - d, c.w, c.h)) {
          c.y -= d; if (c.vy > 0) c.vy = 0; hit = null; r.quina = true; break;
        }
      }
    }
    if (hit) {
      if (c.vx > 0) { nx = hit.tx * TILE - c.w; r.paredeDir = true; }
      else { nx = (hit.tx + 1) * TILE; r.paredeEsq = true; }
      // garante que realmente não sobrepõe (vários tiles)
      let guard = 0;
      while (colideSolido(mundo, nx, c.y, c.w, c.h) && guard++ < 4) nx += c.vx > 0 ? -1 : 1;
      c.vx = 0;
    }
  }
  c.x = nx;
  // Y
  const yAnt = c.y;
  let ny = c.y + c.vy * dt;
  if (c.vy !== 0) {
    const hit = colideSolido(mundo, c.x, ny, c.w, c.h);
    if (hit) {
      if (c.vy > 0) { ny = hit.ty * TILE - c.h; r.chao = true; }
      else {
        ny = (hit.ty + 1) * TILE; r.teto = true;
        // cabeçadas: todos os tiles sólidos acima
        const x0 = Math.floor(c.x / TILE), x1 = Math.floor((c.x + c.w - 0.001) / TILE);
        let melhor = null, dist = 1e9;
        for (let tx = x0; tx <= x1; tx++) if (mundo.solido(tx, hit.ty)) {
          const d = Math.abs((tx + 0.5) * TILE - (c.x + c.w / 2));
          if (d < dist) { dist = d; melhor = { tx, ty: hit.ty }; }
        }
        if (melhor) r.cabecas.push(melhor);
      }
      c.vy = 0;
    }
  }
  // one-way: só bloqueia caindo, se o pé estava acima do topo
  if (c.vy >= 0 && mundo.oneway && !c.atravessa) {
    const pAnt = yAnt + c.h, pNovo = ny + c.h;
    const x0 = Math.floor(c.x / TILE), x1 = Math.floor((c.x + c.w - 0.001) / TILE);
    const tyA = Math.floor((pAnt - 0.001) / TILE) + 1, tyB = Math.floor(pNovo / TILE);
    for (let ty = tyA; ty <= tyB && !r.chao; ty++) {
      const topo = ty * TILE;
      if (pAnt <= topo + 0.01 && pNovo >= topo) {
        for (let tx = x0; tx <= x1; tx++) if (mundo.oneway(tx, ty)) {
          ny = topo - c.h; c.vy = 0; r.chao = true; break;
        }
      }
    }
  }
  // plataformas dinâmicas (topo sólido)
  if (c.vy >= 0 && mundo.plataformas) {
    const pAnt = yAnt + c.h, pNovo = ny + c.h;
    for (const p of mundo.plataformas) {
      if (p.inativa) continue;
      if (c.x + c.w <= p.x || c.x >= p.x + p.w) continue;
      const topoAnt = p.y - (p.dy || 0);
      if (pAnt <= topoAnt + 2 && pNovo >= p.y - 0.5) {
        ny = p.y - c.h; c.vy = 0; r.chao = true; r.suporte = p; break;
      }
    }
  }
  c.y = ny;
  return r;
}

function toca(mundo, c, lado) {
  // lado -1: parede à esquerda, 1: à direita
  const x = lado > 0 ? c.x + c.w + 1 : c.x - 1;
  const tx = Math.floor(x / TILE);
  const y0 = Math.floor((c.y + 2) / TILE), y1 = Math.floor((c.y + c.h - 3) / TILE);
  for (let ty = y0; ty <= y1; ty++) if (mundo.solido(tx, ty)) return true;
  return false;
}

// chão a poucos px abaixo do pé: aí o aperto de pulo vira buffer (pulo normal ao aterrissar), não pulo duplo
function pertoDoChao(mundo, j) {
  if (j.vy <= 0) return false;
  const y = j.y + j.h + 10, ty = Math.floor(y / TILE);
  const x0 = Math.floor(j.x / TILE), x1 = Math.floor((j.x + j.w - 0.001) / TILE);
  for (let tx = x0; tx <= x1; tx++) if (mundo.solido(tx, ty) || mundo.oneway?.(tx, ty)) return true;
  return false;
}

export function emAgua(mundo, c) {
  if (!mundo.agua) return false;
  return mundo.agua(Math.floor((c.x + c.w / 2) / TILE), Math.floor((c.y + c.h / 2) / TILE));
}

// inp: {esq, dir, pulo, puloP, acao, baixo}
// Retorna eventos: {pulou, aterrissou, wallJump, nadou, cabecas, velQueda}
export function atualizaJogador(j, inp, mundo, dt) {
  const ev = { duplo: false, pulou: false, aterrissou: false, wallJump: false, nadou: false, cabecas: [], velQueda: 0 };
  // carregar com plataforma
  if (j.suporte && !j.suporte.inativa) { j.x += j.suporte.dx || 0; j.y += j.suporte.dy || 0; }

  j.naAgua = emAgua(mundo, j);
  const eixo = (inp.dir ? 1 : 0) - (inp.esq ? 1 : 0);
  const md = j.mods || MODS_PADRAO;
  const max = j.naAgua ? K.aguaMax : (inp.acao ? K.correr : K.andar) * (md.vel || 1);

  // horizontal
  if (j.travaX > 0) j.travaX -= dt;
  else {
    const acel = j.noChao ? K.acelChao : K.acelAr;
    if (eixo !== 0) {
      j.dir = eixo;
      let alvo = eixo * max;
      if (Math.sign(j.vx) !== eixo && j.vx !== 0) j.vx += eixo * acel * 1.6 * dt; // virar rápido
      else if (Math.abs(j.vx) < max) j.vx = Math.max(-max, Math.min(max, j.vx + eixo * acel * dt));
      else if (j.noChao) j.vx += (alvo - j.vx) * Math.min(1, 6 * dt);
    } else if (j.noChao || j.naAgua) {
      const at = (Math.abs(j.vx) > K.andar ? K.atritoCorrida : K.atrito) * dt;
      j.vx = Math.abs(j.vx) <= at ? 0 : j.vx - Math.sign(j.vx) * at;
    } else {
      j.vx *= Math.pow(0.35, dt); // leve arrasto no ar
    }
  }

  // timers
  if (j.noChao) j.coyote = K.coyote; else j.coyote -= dt;
  if (inp.puloP) j.buffer = K.buffer; else j.buffer -= dt;

  // parede
  j.parede = 0;
  if (!j.noChao && !j.naAgua) {
    if (toca(mundo, j, 1)) j.parede = 1; else if (toca(mundo, j, -1)) j.parede = -1;
  }
  j.deslizando = j.parede !== 0 && j.vy > 0 && eixo === j.parede;

  // descer de plataforma one-way (baixo + pulo)
  if (inp.baixo && inp.puloP && j.noChao && mundo.oneway && !j.suporte) {
    const ty = Math.floor((j.y + j.h + 1) / TILE);
    const x0 = Math.floor(j.x / TILE), x1 = Math.floor((j.x + j.w - 0.001) / TILE);
    let so = true;
    for (let tx = x0; tx <= x1; tx++) if (mundo.solido(tx, ty)) so = false;
    if (so) { j.atravessaT = 0.22; j.buffer = 0; j.noChao = false; j.coyote = 0; j.y += 1; }
  }
  if (j.atravessaT > 0) j.atravessaT -= dt;
  j.atravessa = j.atravessaT > 0;

  // pulo
  if (j.naAgua) {
    if (inp.puloP) { j.vy = -K.nado; ev.nadou = true; j.buffer = 0; }
  } else if (j.buffer > 0 && j.coyote > 0) {
    j.vy = -(Math.abs(j.vx) > K.andar + 10 ? K.puloCorrendo : K.pulo) * (md.pulo || 1);
    j.buffer = 0; j.coyote = 0; j.pulando = true; j.cortou = false; j.noChao = false; j.suporte = null;
    ev.pulou = true;
  } else if (j.buffer > 0 && j.parede !== 0) {
    j.vy = -K.wallJumpY; j.vx = -j.parede * K.wallJumpX; j.dir = -j.parede;
    j.travaX = K.wallLock; j.buffer = 0; j.pulando = true; j.cortou = false;
    ev.wallJump = true; ev.pulou = true; j.pulosAr = md.pulosAr ?? 1;
  } else if (inp.puloP && !j.noChao && j.coyote <= 0 && j.pulosAr > 0 && !(j.atravessaT > 0) && !pertoDoChao(mundo, j)) {
    j.vy = -K.puloDuplo * (md.pulo || 1); j.pulosAr--; j.buffer = 0; j.pulando = true; j.cortou = false;
    ev.duplo = true; ev.pulou = true;
  }

  // gravidade
  let g = j.naAgua ? K.aguaGrav : K.gravidade;
  if (!j.naAgua) {
    if (j.vy < 0 && !inp.pulo && j.pulando) g *= K.gravCorte; // pulo variável
    else if (Math.abs(j.vy) < K.apexVel && inp.pulo && j.pulando) g *= K.apexMult; // apex hang
  }
  j.vy += g * dt;
  const qmax = j.naAgua ? K.aguaQueda : (j.deslizando ? K.slideMax : K.quedaMax);
  if (j.vy > qmax) j.vy = j.deslizando && j.vy > qmax + 30 ? j.vy * 0.8 : qmax;
  if (j.naAgua && j.vy < -K.nado) j.vy = -K.nado;

  const vqAnt = j.vy;
  const eraChao = j.noChao;
  const r = moveCorpo(j, mundo, dt);
  j.noChao = r.chao;
  j.suporte = r.suporte;
  if (r.chao) { j.pulosAr = md.pulosAr ?? 1; j.pulando = false; if (!eraChao) { ev.aterrissou = true; ev.velQueda = vqAnt; } }
  if (r.teto) j.pulando = false;
  ev.cabecas = r.cabecas;
  return ev;
}

export function quicaPisao(j, segurandoPulo) {
  j.vy = -(segurandoPulo ? K.pisaoQuicaAlto : K.pisaoQuica);
  j.pulando = !!segurandoPulo; j.noChao = false; j.coyote = 0;
}

export function sobrepoe(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Cria um "mundo" a partir de linhas de mapa (strings) — útil para testes e para a fase.
export const SOLIDOS = new Set(['#', 'B', '=', '?', '!', 'u', '<', '>', 'R']);
export function mundoDeMapa(linhas, extras = {}) {
  const at = (tx, ty) => (ty < 0 || ty >= linhas.length) ? '.' : (linhas[ty][tx] ?? '.');
  return {
    solido: (tx, ty) => {
      if (tx < 0 || (linhas[0] && tx >= linhas[0].length)) return true; // bordas laterais
      return SOLIDOS.has(at(tx, ty));
    },
    oneway: (tx, ty) => at(tx, ty) === '-',
    agua: (tx, ty) => at(tx, ty) === 'w',
    plataformas: [],
    ...extras,
  };
}
