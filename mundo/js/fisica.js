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
  // poderes e tiles novos (P3)
  hPadrao: 13, frestaH: 10, latidoAlc: 34,
  planaQueda: 60, planaAr: 1.2, vento: 700, ventoMax: 130,
  cavar: 0.2, bolaMin: 60, atritoBola: 200,
  cargaTrovao: 0.8, cargaMola: 0.5,
  dashT: 0.25, dashVel: 260, dashRec: 0.7,
  geloAcel: 0.3, geloAtrito: 0.12,
  pesadoGrav: 0.5, pesadoQueda: 120, pesadoPulo: 0.6,
};

// modificadores por jogador (j.mods); padrão = Caramelo
export const MODS_PADRAO = { vel: 1, pulo: 1, pulosAr: 0 };

// mundo: { solido(tx,ty), oneway(tx,ty), agua?(tx,ty), plataformas?:[{x,y,w,h,dx,dy}],
//          tile?(tx,ty) → char, fresta?(tx,ty), vento?(tx,ty), gelo?(tx,ty) }  (opcionais: poderes/tiles P3)

export function criaJogador(x, y) {
  return {
    x, y, w: 12, h: 13, vx: 0, vy: 0, dir: 1,
    noChao: false, naAgua: false, parede: 0, deslizando: false,
    coyote: 0, buffer: 0, travaX: 0, pulando: false, cortou: false,
    suporte: null, bateuCabeca: [], caiu: 0, pulosAr: 0, quina: true,
    // poderes (P3)
    planando: false, bola: false, carga: 0, dashT: 0, dashDir: 0, dashRec: 0, cavaT: 0, acaoAnt: false,
  };
}

function colideSolido(mundo, x, y, w, h) {
  const x0 = Math.floor(x / TILE), x1 = Math.floor((x + w - 0.001) / TILE);
  const y0 = Math.floor(y / TILE), y1 = Math.floor((y + h - 0.001) / TILE);
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      if (mundo.solido(tx, ty) || (h > K.frestaH && mundo.fresta?.(tx, ty))) return { tx, ty };
  return null;
}

// tiles de uma coluna tx que cobrem as linhas do corpo, filtrados por fn(tile)
function colunaDoCorpo(mundo, j, tx, fn) {
  const out = [];
  if (!mundo.tile) return out;
  const y0 = Math.floor(j.y / TILE), y1 = Math.floor((j.y + j.h - 0.001) / TILE);
  for (let ty = y0; ty <= y1; ty++) { const t = mundo.tile(tx, ty); if (fn(t)) out.push({ tx, ty, t }); }
  return out;
}
// algum tile que o corpo sobrepõe satisfaz fn?
function sobreTile(mundo, j, fn) {
  const x0 = Math.floor(j.x / TILE), x1 = Math.floor((j.x + j.w - 0.001) / TILE);
  const y0 = Math.floor(j.y / TILE), y1 = Math.floor((j.y + j.h - 0.001) / TILE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (fn(tx, ty)) return true;
  return false;
}
// tiles logo abaixo dos pés (linha ty) de x0 a x1 (px)
function tilesAbaixo(j, xa, xb) {
  const ty = Math.floor((j.y + j.h + 1) / TILE), out = [];
  for (let tx = Math.floor(xa / TILE); tx <= Math.floor((xb - 0.001) / TILE); tx++) out.push({ tx, ty });
  return out;
}

// Ajusta a altura da hitbox mantendo os pés no lugar. Crescer só se houver espaço.
function ajustaAltura(j, mundo, h) {
  if (j.h === h) return true;
  const y = j.y + j.h - h;
  if (h > j.h && colideSolido(mundo, j.x, y, j.w, h)) return false;
  j.y = y; j.h = h; return true;
}

// Fator da mola (R) para a fase multiplicar o impulso: Pipoca em bola quica 1,3×.
export function fatorMola(j) {
  return j.bola ? (j.mods?.molaBola || 1) : 1;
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

// inp: {esq, dir, pulo, puloP, acao, acaoP?, baixo}  (acaoP é deduzido de acao se faltar)
// Retorna eventos: {pulou, duplo, aterrissou, wallJump, nadou, cabecas, velQueda,
//   cava:[{tx,ty}], quebra:[{tx,ty,tile}], congela:[{tx,ty}], sino:[{tx,ty}],
//   nuvem:{x,y}|null, trovao:{x,y,dir,alcance}|null, superPulo, arranque}
export function atualizaJogador(j, inp, mundo, dt) {
  const ev = { duplo: false, pulou: false, aterrissou: false, wallJump: false, nadou: false, cabecas: [], velQueda: 0,
    cava: [], quebra: [], congela: [], sino: [], nuvem: null, trovao: null, superPulo: false, arranque: false };
  // carregar com plataforma
  if (j.suporte && !j.suporte.inativa) { j.x += j.suporte.dx || 0; j.y += j.suporte.dy || 0; }

  const md = j.mods || MODS_PADRAO;
  const poder = md.poder || '';
  const acaoP = inp.acaoP ?? (!!inp.acao && !j.acaoAnt);
  j.acaoAnt = !!inp.acao;

  // Pipoca: BAIXO correndo vira bola; desenrola ao soltar BAIXO (se couber)
  if (poder === 'bola') {
    if (!j.bola && inp.baixo && j.noChao && Math.abs(j.vx) > K.bolaMin) j.bola = true;
    else if (j.bola && !inp.baixo) j.bola = false;
  } else j.bola = false;
  // hitbox: altura do cão (Paçoca 9) ou da bola (10); preso em fresta continua bola
  const hAlvo = j.bola ? (md.hBola || 10) : (md.h || K.hPadrao);
  if (!ajustaAltura(j, mundo, hAlvo) && poder === 'bola') { j.bola = true; ajustaAltura(j, mundo, md.hBola || 10); }

  j.naAgua = emAgua(mundo, j);
  const nada = j.naAgua && !md.pesado; // Parafuso é pesado: não nada
  const eixo = (inp.dir ? 1 : 0) - (inp.esq ? 1 : 0);
  const max = j.naAgua ? K.aguaMax
    : j.bola ? K.correr * (md.velBola || 1.5)
    : (inp.acao ? K.correr : K.andar) * (md.vel || 1);
  const noGelo = j.noChao && !md.antiGelo && mundo.gelo && tilesAbaixo(j, j.x, j.x + j.w).some(t => mundo.gelo(t.tx, t.ty));

  // Nevasca: arrancada horizontal com recarga
  if (j.dashRec > 0) j.dashRec -= dt;
  if (poder === 'arranque' && acaoP && j.dashRec <= 0 && !j.naAgua) {
    j.dashDir = eixo || j.dir; j.dir = j.dashDir;
    j.dashT = md.dashT || K.dashT; j.dashRec = md.dashRec || K.dashRec; ev.arranque = true;
  }
  const arrancando = j.dashT > 0;

  // horizontal
  if (arrancando) j.vx = j.dashDir * (md.dashVel || K.dashVel);
  else if (j.travaX > 0) j.travaX -= dt;
  else {
    let acel = j.noChao ? K.acelChao : K.acelAr;
    if (noGelo) acel *= K.geloAcel;
    if (j.planando) acel *= K.planaAr;
    if (eixo !== 0) {
      j.dir = eixo;
      let alvo = eixo * max;
      if (Math.sign(j.vx) !== eixo && j.vx !== 0) j.vx += eixo * acel * 1.6 * dt; // virar rápido
      else if (Math.abs(j.vx) < max) j.vx = Math.max(-max, Math.min(max, j.vx + eixo * acel * dt));
      else if (j.noChao && !noGelo) j.vx += (alvo - j.vx) * Math.min(1, 6 * dt);
    } else if (j.noChao || j.naAgua) {
      let at = (j.bola ? K.atritoBola : Math.abs(j.vx) > K.andar ? K.atritoCorrida : K.atrito) * dt;
      if (noGelo) at *= K.geloAtrito;
      j.vx = Math.abs(j.vx) <= at ? 0 : j.vx - Math.sign(j.vx) * at;
    } else {
      j.vx *= Math.pow(j.planando ? 0.6 : 0.35, dt); // leve arrasto no ar
    }
  }

  // timers
  if (j.noChao) j.coyote = K.coyote; else j.coyote -= dt;
  if (inp.puloP) j.buffer = K.buffer; else j.buffer -= dt;

  // cargas: Trovão (AÇÃO segurado) e Parafuso (BAIXO parado no chão)
  if (poder === 'trovao') {
    if (inp.acao) j.carga = Math.min(1, j.carga + dt / K.cargaTrovao);
    else {
      if (j.carga >= 1) ev.trovao = { x: j.x + j.w / 2, y: j.y + j.h / 2, dir: j.dir, alcance: K.latidoAlc * (md.latido || 1) * (md.alcTrovao || 2) };
      j.carga = 0;
    }
  } else if (poder === 'mola') {
    if (inp.baixo && j.noChao && Math.abs(j.vx) < 30) j.carga = Math.min(1, j.carga + dt / K.cargaMola);
    else if (!inp.baixo) j.carga = 0;
  }
  const superPronto = poder === 'mola' && j.carga >= 1;

  // parede
  j.parede = 0;
  if (!j.noChao && !j.naAgua) {
    if (toca(mundo, j, 1)) j.parede = 1; else if (toca(mundo, j, -1)) j.parede = -1;
  }
  j.deslizando = j.parede !== 0 && j.vy > 0 && eixo === j.parede;

  // descer de plataforma one-way (baixo + pulo)
  if (inp.baixo && inp.puloP && j.noChao && mundo.oneway && !j.suporte && !superPronto) {
    const ty = Math.floor((j.y + j.h + 1) / TILE);
    const x0 = Math.floor(j.x / TILE), x1 = Math.floor((j.x + j.w - 0.001) / TILE);
    let so = true;
    for (let tx = x0; tx <= x1; tx++) if (mundo.solido(tx, ty)) so = false;
    if (so) { j.atravessaT = 0.22; j.buffer = 0; j.noChao = false; j.coyote = 0; j.y += 1; }
  }
  if (j.atravessaT > 0) j.atravessaT -= dt;
  j.atravessa = j.atravessaT > 0;

  // pulo
  if (nada) {
    if (inp.puloP) { j.vy = -K.nado; ev.nadou = true; j.buffer = 0; }
  } else if (j.buffer > 0 && j.coyote > 0) {
    j.vy = -(Math.abs(j.vx) > K.andar + 10 ? K.puloCorrendo : K.pulo) * (md.pulo || 1);
    if (superPronto) { j.vy *= Math.sqrt(md.superPulo || 1.6); ev.superPulo = true; j.carga = 0; }
    if (j.naAgua) j.vy *= K.pesadoPulo; // pesado pulando no fundo da água
    j.buffer = 0; j.coyote = 0; j.pulando = true; j.cortou = false; j.noChao = false; j.suporte = null;
    ev.pulou = true;
  } else if (j.buffer > 0 && j.parede !== 0) {
    j.vy = -K.wallJumpY; j.vx = -j.parede * K.wallJumpX; j.dir = -j.parede;
    j.travaX = K.wallLock; j.buffer = 0; j.pulando = true; j.cortou = false;
    ev.wallJump = true; ev.pulou = true; j.pulosAr = md.pulosAr ?? 0;
  } else if (inp.puloP && !j.noChao && j.coyote <= 0 && j.pulosAr > 0 && !(j.atravessaT > 0) && !pertoDoChao(mundo, j)) {
    j.vy = -K.puloDuplo * (md.pulo || 1); j.pulosAr--; j.buffer = 0; j.pulando = true; j.cortou = false;
    ev.duplo = true; ev.pulou = true;
    if (poder === 'nuvem') ev.nuvem = { x: j.x + j.w / 2, y: j.y + j.h };
  }

  // Caramelo: segurar PULO caindo abre as orelhas e plana
  j.planando = poder === 'planador' && !j.noChao && !j.naAgua && !!inp.pulo && (j.vy > 0 || j.planando);
  const noVento = j.planando && mundo.vento && sobreTile(mundo, j, mundo.vento);

  // gravidade
  let g = nada ? K.aguaGrav : j.naAgua ? K.gravidade * K.pesadoGrav : K.gravidade;
  if (!j.naAgua) {
    if (j.vy < 0 && !inp.pulo && j.pulando) g *= K.gravCorte; // pulo variável
    else if (Math.abs(j.vy) < K.apexVel && inp.pulo && j.pulando) g *= K.apexMult; // apex hang
  }
  if (noVento) g = -K.vento;
  if (arrancando) { j.vy = 0; j.dashT -= dt; } else j.vy += g * dt;
  const qmax = nada ? K.aguaQueda : j.naAgua ? K.pesadoQueda
    : j.deslizando ? K.slideMax : j.planando ? (md.planaQueda || K.planaQueda) : K.quedaMax;
  if (j.vy > qmax) j.vy = j.deslizando && j.vy > qmax + 30 ? j.vy * 0.8 : qmax;
  if (nada && j.vy < -K.nado) j.vy = -K.nado;
  if (noVento && j.vy < -K.ventoMax) j.vy = -K.ventoMax;

  // Nevasca: água sob os pés (e logo à frente) vira gelo durante a arrancada
  if (arrancando && mundo.agua) {
    const xa = j.dashDir < 0 ? j.x - TILE : j.x, xb = j.dashDir > 0 ? j.x + j.w + TILE : j.x + j.w;
    for (const t of tilesAbaixo(j, xa, xb)) if (mundo.agua(t.tx, t.ty)) ev.congela.push(t);
  }

  // Paçoca: AÇÃO segurado encostado em terra fofa d cava (BAIXO cava o chão)
  if (poder === 'cavar' && inp.acao) {
    const lado = colunaDoCorpo(mundo, j, Math.floor((j.dir > 0 ? j.x + j.w + 1 : j.x - 1) / TILE), t => t === 'd');
    const chao = inp.baixo && mundo.tile ? tilesAbaixo(j, j.x, j.x + j.w).filter(t => mundo.tile(t.tx, t.ty) === 'd') : [];
    const alvo = [...lado.map(({ tx, ty }) => ({ tx, ty })), ...chao];
    if (alvo.length) { j.cavaT += dt; if (j.cavaT >= K.cavar - 1e-9) { ev.cava = alvo; j.cavaT = 0; } }
    else j.cavaT = 0;
  } else j.cavaT = 0;

  const vxAnt = j.vx, vqAnt = j.vy;
  const eraChao = j.noChao;
  const r = moveCorpo(j, mundo, dt);
  j.noChao = r.chao;
  j.suporte = r.suporte;
  if (r.chao) { j.pulosAr = md.pulosAr ?? 0; j.pulando = false; if (!eraChao) { ev.aterrissou = true; ev.velQueda = vqAnt; } }
  if (r.teto) j.pulando = false;
  ev.cabecas = r.cabecas;

  // Pipoca-bola rolando contra parede rachada X (ou terra fofa d) quebra e mantém o embalo
  if (j.bola && (r.paredeDir || r.paredeEsq) && Math.abs(vxAnt) > K.bolaMin) {
    const tx = Math.floor((r.paredeDir ? j.x + j.w + 1 : j.x - 1) / TILE);
    ev.quebra = colunaDoCorpo(mundo, j, tx, t => t === 'X' || t === 'd').map(({ tx, ty, t }) => ({ tx, ty, tile: t }));
    if (ev.quebra.length) j.vx = vxAnt;
  }
  // sino S: qualquer cão encostando
  if (mundo.tile) {
    const x0 = Math.floor((j.x - 1) / TILE), x1 = Math.floor((j.x + j.w + 1) / TILE);
    const y0 = Math.floor((j.y - 1) / TILE), y1 = Math.floor((j.y + j.h + 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (mundo.tile(tx, ty) === 'S') ev.sino.push({ tx, ty });
  }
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
// d terra fofa, X parede rachada, i gelo, S sino: sólidos. t fresta: sólido só para hitbox > K.frestaH.
export const SOLIDOS = new Set(['#', 'B', '=', '?', '!', 'u', '<', '>', 'R', 'd', 'X', 'i', 'S']);
export function mundoDeMapa(linhas, extras = {}) {
  const at = (tx, ty) => (ty < 0 || ty >= linhas.length) ? '.' : (linhas[ty][tx] ?? '.');
  return {
    solido: (tx, ty) => {
      if (tx < 0 || (linhas[0] && tx >= linhas[0].length)) return true; // bordas laterais
      return SOLIDOS.has(at(tx, ty));
    },
    oneway: (tx, ty) => at(tx, ty) === '-',
    agua: (tx, ty) => at(tx, ty) === 'w',
    tile: at,
    fresta: (tx, ty) => at(tx, ty) === 't',
    vento: (tx, ty) => at(tx, ty) === 'v',
    gelo: (tx, ty) => at(tx, ty) === 'i',
    plataformas: [],
    ...extras,
  };
}
