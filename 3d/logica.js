// Lógica pura do Caramelo 3D (sem Three.js): roda no navegador e no Node (testes).
// Mapas copiados do jogo 1 (index.html), mesma legenda:
// . vazio  # chão/telhado  B bloco  ? bloco com osso  P bloco com petisco  o osso
// c gato (patrulha)  m robô aspirador (linha reta)  < plataforma horizontal  ^ plataforma vertical
// S início  H casinha (chegada)  X chefão
export const LEVELS=[
{name:"QUINTAL", sub:"DIA", theme:0, time:300, map:[
  "........................................................................................................................................................................",
  "........................................................................................................................................................................",
  "........................................................................................................................................................................",
  "........................................................................................................................................................................",
  "........................................................................................................................................................................",
  "........................................................................................................................................................................",
  "........................................................................................................................................................................",
  "....................................................................................................ooo........................ooo......................................",
  "........B?P?B.........oooo............?.?....oo...........B?B..............ooooo..........?B?B?...............B?P?B.........................?B?............oo...........",
  "...............................................................................................................................BBB......................................",
  "..................oo..BBBB........oo.........##.......................oo...BBBBB......oo...........#..................oo...BBB........oo...................##...........",
  ".....ooo....................................###...............ooo.................................##......................................................###...........",
  "..S............c.............c.............####...c.............c...............c...c...........c###........c......c..............c.............c.....c..####.....c.H...",
  "##################..##############..##################################..##############..############...###############..##############..################################",
  "##################..##############..##################################..##############..############...###############..##############..################################"]},
{name:"PARQUE", sub:"ENTARDECER", theme:1, time:400, map:[
  "....................................................................................................................................................................................",
  "....................................................................................................................................................................................",
  "....................................................................................................................................................................................",
  "....................................................................................................................................................................................",
  "....................................................................................................................................................................................",
  "....................................................................................................................................................................................",
  ".............................................ooo.......................................................ooo..........................................................................",
  "....................................................................................................................................................................................",
  "........?B?.........?P?......oooo...oooo.?..........BB?BB.....?B?.......ooo....oooo...........B?P?B.........................?B?......oooo..................?B?...........BB?BB......",
  ".....................................c...........................................................................c..................................................................",
  "...............ooo..................BBBB.......................................BBBB......ooo....................BBBB...ooo............................ooo...........................",
  "......ooo..............ooo...<...............^....................ooo...<..............................^.............................<............................^.................",
  "..S.........m.............m...............m........m.c..........m................c....m............m..........c......m........m...............c..m..m.....................c..m..H...",
  "###############...##########......##########.....######################......############...##########.....############...##########......############...########.....##############",
  "###############...##########......##########.....######################......############...##########.....############...##########......############...########.....##############"]},
{name:"CIDADE", sub:"NOITE", theme:2, time:450, map:[
  "................................................................................................................................................................................................",
  "................................................................................................................................................................................................",
  "................................................................................................................................................................................................",
  "................................................................................................................................................................................................",
  "................................................................................................................................................................................................",
  "....................................................................................................................................................ooo.........................................",
  "................................................ooo..B?B................oooo......................................oooo...............ooo..................?B?...................................",
  "..............................ooo.......................................................oooo..B?P?B.........ooo............?B?...................................ooo..........oooo..............",
  ".....................ooo.?P?............ooo......................................ooo..................ooo.......c......................................................ooo......................",
  "..........ooo.................................................................c...............................####...................<.......ooo..........m.c.m.................................",
  ".....ooo.......m..c...........<.....c.m................m..c..............^..#####.......<.......m...c...####..####........m..c...m..................^..##########.............<.......c..m...H..",
  "..S..........########.............######.....c..^..#####################....#####...........##########..####..####...###############.......c...####....##########...####...c......##############",
  "##########...########...#####.....######...####....#####################....#####..####.....##########..####..####...###############.....####..####....##########...####..###.....##############",
  "##########...########...#####.....######...####....#####################....#####..####.....##########..####..####...###############.....####..####....##########...####..###.....##############",
  "##########...########...#####.....######...####....#####################....#####..####.....##########..####..####...###############.....####..####....##########...####..###.....##############"]},
// Arena do chefão: só aparece para o Parafuso depois da fase 3 (X = MECA-BIGODE)
{name:"MECA-BIGODE", sub:"CHEFÃO", theme:2, time:300, boss:true, map:[
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "..............BPB...............",
  ".....oooo..............oooo.....",
  ".....BBBB..............BBBB.....",
  "................................",
  "................................",
  "...S..........X.................",
  "################################",
  "################################"]}
];

const SOLIDOS = "#B?PU"; // U = bloco usado (só aparece em jogo)
const ENTIDADES = "cmX";
const ITENS = "o";
const PLATAFORMAS = "<^";

// Converte o mapa em texto em grid + listas de entidades/itens.
export function parseLevel(L) {
  const rows = L.map.length, cols = Math.max(...L.map.map(s => s.length));
  const grid = [], ents = [], items = [], plats = [];
  let start = { x: 1, y: 1 }, house = null;
  for (let y = 0; y < rows; y++) {
    const linha = [];
    for (let x = 0; x < cols; x++) {
      const ch = L.map[y][x] || ".";
      let t = ".";
      if (SOLIDOS.includes(ch)) t = ch;
      else if (ch === "S") start = { x, y };
      else if (ch === "H") house = { x, y };
      else if (ENTIDADES.includes(ch)) ents.push({ t: ch, x, y });
      else if (ITENS.includes(ch)) items.push({ t: ch, x, y });
      else if (PLATAFORMAS.includes(ch)) plats.push({ t: ch, x, y });
      linha.push(t);
    }
    grid.push(linha);
  }
  const tile = (x, y) => (y >= 0 && y < rows && x >= 0 && x < cols ? grid[y][x] : ".");
  const solid = (x, y) => tile(x, y) !== ".";
  const mapa0 = grid.map(l => l.slice()); // cópia original (blocos ? e P viram usados no jogo)
  return { name: L.name, sub: L.sub, theme: L.theme, idx: LEVELS.indexOf(L), time: L.time, boss: !!L.boss,
    rows, cols, grid, mapa0, ents, items, plats, start, house, tile, solid };
}

// ================= FÍSICA DO JOGADOR (porta do jogo 1) =================
// Trabalha em PIXELS do jogo 1 (TS=16, y para baixo, 60 passos/s), idêntico ao original.
// Só posicao3D() converte para unidades 3D (1 tile = 1 unidade, y para cima).
export const TS = 16;
export const SUPER_TIME = 900; // 15 s: o 2º pernil ativa o super poder (jogo 1, sem tecla)
// Stats dos cães (index.html do jogo 1, tabela CHARS, linhas 233-242): max = vel. máxima,
// jump = impulso do pulo, hold = gravidade com o botão segurado
export const CAES = {
  CARAMELO: { max: 2.2, jump: 6.2, hold: .28 },
  PAÇOCA: { max: 2.5, jump: 5.9, hold: .28 },
  PIPOCA: { max: 1.95, jump: 6.6, hold: .27 },
  FLOQUINHO: { max: 2.2, jump: 6.3, hold: .28 },
  TROVÃO: { max: 2.5, jump: 6.2, hold: .28 },
  NEVASCA: { max: 2.5, jump: 6.5, hold: .27 },
  PARAFUSO: { max: 2.3, jump: 6.3, hold: .28 },
};

// Física do pulo moderna (altura máxima ≈ a do jogo 1; trajetória própria). Em px e quadros de 1/60 s.
// corte: ao soltar o botão subindo, vy fica limitado a -jump*corte (pulo variável nítido); sobe: gravidade subindo = hold*sobe;
// apex hang: segurando o pulo com |vy| < hangV a gravidade é hold*hang; cai: gravidade da queda (mais firme que a subida); vmax: queda máxima
export const FISICA = { corte: .6, sobe: 1, hangV: 1, hang: .5, cai: 1.1, vmax: 8, arAx: .14, arFreio: .04 };

// solid() do jogo 1 (linha 460): fora das laterais é parede; acima/abaixo do mapa é vazio
const solido = (f, c, r) => {
  if (c < 0 || c >= f.cols) return true;
  if (r < 0 || r >= f.rows) return false;
  return f.solid(c, r);
};

// moveX/moveY/overlap: jogo 1, linhas 549-558
export function moveX(f, e, dx) {
  e.x += dx;
  const r0 = Math.floor(e.y / TS), r1 = Math.floor((e.y + e.h - .01) / TS);
  if (dx > 0) { const c = Math.floor((e.x + e.w - .01) / TS); for (let r = r0; r <= r1; r++) if (solido(f, c, r)) { e.x = c * TS - e.w; return true; } }
  else if (dx < 0) { const c = Math.floor(e.x / TS); for (let r = r0; r <= r1; r++) if (solido(f, c, r)) { e.x = (c + 1) * TS; return true; } }
  return false;
}
// Retorna null, ou {r, hits} se bateu a cabeça (r = linha do bloco, hits = colunas atingidas)
export function moveY(f, e, dy) {
  e.y += dy;
  const c0 = Math.floor(e.x / TS), c1 = Math.floor((e.x + e.w - .01) / TS);
  if (dy > 0) { const r = Math.floor((e.y + e.h - .01) / TS); for (let c = c0; c <= c1; c++) if (solido(f, c, r)) { e.y = r * TS - e.h; e.vy = 0; e.onGround = true; return null; } }
  else if (dy < 0) {
    const r = Math.floor(e.y / TS), hits = [];
    for (let c = c0; c <= c1; c++) if (solido(f, c, r)) hits.push(c);
    if (hits.length) { e.y = (r + 1) * TS; e.vy = 0; return { r, hits }; }
  }
  return null;
}
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Jogador no S do mapa (loadLevel, linhas 465 e 484): 12x14 px
export function criaJogador(f, cao = "CARAMELO") {
  const house = f.house ? { x: f.house.x * TS, y: (f.house.y + 1) * TS - 32, w: 32, h: 32 } : null;
  return { x: f.start.x * TS + 2, y: (f.start.y + 1) * TS - 14, w: 12, h: 14, vx: 0, vy: 0, face: 1,
    onGround: false, coyote: 0, jbuf: 0, ride: null, jPrev: false, pulando: false, anim: 0, bateu: null, inv: 0, power: false, hidden: false, prevB: 0,
    sup: 0, airJ: 0, barkT: 0, caida: 0, fimSup: false, // super poder (updPlayer do jogo 1)
    estado: "jogando", nome: CAES[cao] ? cao : "CARAMELO", cao: CAES[cao] || CAES.CARAMELO, house };
}

// Um passo de 1/60 s (updPlayer, linhas 566-602, com os super poderes do jogo 1; bump fica em passoJogo). `plats` = plataformas móveis do jogo.
// input = {l, r, j}; o "toque" do pulo (jumpEdge) é detectado aqui pela borda de j.
export function passoJogador(P, f, input, plats = []) {
  if (P.estado !== "jogando") return P;
  if (P.ride) { moveX(f, P, P.ride.dx); P.y += P.ride.dy; } // carona na plataforma
  const C = P.cao, inp = input, edge = inp.j && !P.jPrev, sp = P.sup > 0, nome = P.nome, turbo = sp && nome === "PAÇOCA";
  P.jPrev = !!inp.j; P.fimSup = false; P.caida = 0; P.pulouAr = false; P.pulou = false;
  const ax = (P.onGround ? .15 : FISICA.arAx) * (turbo ? 2 : 1), MAXV = turbo ? 3.8 : C.max;
  if (inp.l && !inp.r) { P.vx -= P.vx > 0 ? .3 : ax; P.face = -1; }
  else if (inp.r && !inp.l) { P.vx += P.vx < 0 ? .3 : ax; P.face = 1; }
  else if (P.onGround) { P.vx = Math.abs(P.vx) < .18 ? 0 : P.vx - Math.sign(P.vx) * .18; }
  else if (P.vx) { P.vx = Math.abs(P.vx) < FISICA.arFreio ? 0 : P.vx - Math.sign(P.vx) * FISICA.arFreio; } // no ar sem direção: freia de leve
  P.vx = Math.max(-MAXV, Math.min(MAXV, P.vx));
  if (edge) P.jbuf = 6; else if (P.jbuf > 0) P.jbuf--;           // buffer de pulo: 6 quadros
  if (P.onGround) P.coyote = 6; else if (P.coyote > 0) P.coyote--; // coyote time: 6 quadros
  if (P.onGround) P.airJ = 2;
  if (P.jbuf > 0 && P.coyote > 0) { P.vy = -(sp && nome === "PIPOCA" ? 8.2 : C.jump); P.jbuf = 0; P.coyote = 0; P.ride = null; P.pulou = true; P.pulando = true; }
  else if (sp && nome === "FLOQUINHO" && edge && !P.onGround && P.airJ > 0) { // PULO TRIPLO: mais dois pulos no ar
    P.airJ--; P.vy = -C.jump * .95; P.jbuf = 0; P.pulouAr = true; P.pulando = true;
  }
  if (sp && nome === "CARAMELO" && inp.j && !P.onGround) { // VOO: segurar o pulo no ar sustenta e sobe
    P.vy = P.vy < -2.4 ? P.vy + C.hold : Math.max(-2.4, P.vy - .45);
    if (P.y < -20) { P.y = -20; P.vy = Math.max(P.vy, 0); }
  } else {
    const corte = -C.jump * FISICA.corte;
    if (P.pulando && !inp.j && P.vy < corte) P.vy = corte; // soltou subindo: corta a subida
    let g = FISICA.cai;
    if (P.pulando && inp.j && Math.abs(P.vy) < FISICA.hangV) g = C.hold * FISICA.hang; // apex hang
    else if (P.vy < 0 && inp.j) g = C.hold * FISICA.sobe;
    P.vy = Math.min(FISICA.vmax, P.vy + g);
  }
  if (P.vy > FISICA.hangV) P.pulando = false; // passou do topo (e do hang)
  const fallV = P.vy, noAr = !P.onGround;
  P.prevB = P.y + P.h;
  if (moveX(f, P, P.vx)) P.vx = 0;
  P.onGround = false;
  P.bateu = moveY(f, P, P.vy);
  P.ride = null;
  if (P.onGround) P.pulando = false;
  if (P.vy >= 0) for (const m of plats) { // pousa em cima da plataforma (só descendo)
    if (P.x + P.w > m.x + 1 && P.x < m.x + m.w - 1 && P.prevB <= m.y + Math.abs(m.dy) + 2 && P.y + P.h >= m.y) { P.y = m.y - P.h; P.vy = 0; P.onGround = true; P.ride = m; break; }
  }
  if (sp && nome === "PIPOCA" && noAr && P.onGround && fallV > 3) P.caida = fallV; // TERREMOTO: aterrissagem forte (passoJogo faz a onda)
  if (P.sup > 0 && --P.sup === 0) P.fimSup = true;
  P.anim = P.onGround && Math.abs(P.vx) > .3 ? P.anim + Math.abs(P.vx) * .08 : 0;
  if (P.y > f.rows * TS + 8) P.estado = "morto"; // buraco (die(true), linha 602)
  else if (P.house && P.x + P.w > P.house.x + 10 && P.x < P.house.x + 22 && P.y + P.h > P.house.y + 10) {
    P.estado = "venceu"; P.vx = 0; // chegada na casinha (linha 700)
  }
  return P;
}

// Saída em unidades 3D: x = centro do cão, y = pés (y para cima, 1 tile = 1 unidade)
export function posicao3D(P, f) {
  return { x: (P.x + P.w / 2) / TS, y: f.rows - (P.y + P.h) / TS, vx: P.vx / TS * 60, vy: -P.vy / TS * 60,
    noChao: P.onGround, dir: P.face };
}

// ================= JOGO: itens, blocos, gatos, vidas, placar, tempo =================
// Porta de loadLevel/updEnts/updItems/collide/hurt/die/bump/update do jogo 1 (sem poderes,
// poderes, aliados e chefão: entram nas etapas 7 a 10). Tudo em px do jogo 1, 60 passos/s.
const ATIVA = 260;        // gato acorda quando está a menos de 260 px à frente (jogo 1: borda da tela + 24)
const OSSOS_POR_VIDA = 20;
const TEMPO_MORRER = 110, TEMPO_VENCER = 60;

// Modo (jogo 1, loadLevel): fácil mantém metade dos inimigos; difícil/impossível põem inimigos extras perto de cada um
// de tipo alternado (gato → aspirador, aspirador → gato); impossível ainda acelera 1,3x em todos.
// Gato (12x12, -.55) ou aspirador (14x10, -.95) com os pés no fim da linha `row`; `x` em px
const novoInimigo = (t, x, row) => t === "cat"
  ? { t, x, y: (row + 1) * TS - 12, w: 12, h: 12, vx: -.55, vy: 0, active: false, dead: 0 }
  : { t, x, y: (row + 1) * TS - 10, w: 14, h: 10, vx: -.95, vy: 0, active: false, dead: 0 };

function aplicaModo(f, ents, diff) {
  if (diff === 0) return ents.filter((e, i) => i % 2 === 0);
  if (diff < 2) return ents;
  const sx = f.start.x * TS + 2, casaX = f.house ? f.house.x * TS : null, extra = [], offs = diff === 3 ? [2, -2, 4, -4, 6] : [0];
  for (const e of ents) for (const o of offs) {
    const tx = Math.floor(e.x / TS) + (o || (e.t === "cat" ? 3 : -3)), ty = Math.floor((e.y + e.h - 1) / TS);
    if (tx > 4 && tx < f.cols - 4 && tx * TS > sx + 80 && !solido(f, tx, ty) && solido(f, tx, ty + 1) && !(casaX !== null && Math.abs(tx * TS - casaX) < 80)
      && !ents.concat(extra).some(q => Math.abs(q.x - tx * TS) < 14 && Math.abs(q.y - ty * TS) < 20))
      extra.push(novoInimigo(e.t === "cat" ? "vac" : "cat", tx * TS + 2, ty));
  }
  const todos = ents.concat(extra);
  if (diff === 3) for (const e of todos) e.vx *= 1.3;
  return todos;
}

// Cria o estado do jogo numa fase. `prev` (opcional) = {vidas, pontos, ossos, lifeMark, diff} para tentar de novo.
export function criaJogo(f, cao = "CARAMELO", prev = {}) {
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) f.grid[r][c] = f.mapa0[r][c]; // blocos de volta
  const pontos = prev.pontos || 0, ossos = prev.ossos || 0, diff = prev.diff ?? 1;
  const gatos = f.ents.filter(e => e.t === "c" || e.t === "m").map(e => e.t === "c" ? novoInimigo("cat", e.x * TS + 2, e.y) : novoInimigo("vac", e.x * TS + 1, e.y));
  const plats = f.plats.map(p => ({ kind: p.t === "<" ? "h" : "v", x0: p.x * TS, y0: p.y * TS, x: p.x * TS, y: p.y * TS, w: 48, h: 8, dx: 0, dy: 0,
    A: p.t === "<" ? 32 : 36, per: p.t === "<" ? 240 : 210 }));
  const i = f.idx >= 0 ? f.idx : 0, dm = [.92, 1, 1.05, 1.1][diff];
  // Parafuso: o chão desmorona atrás dele, cada fase mais rápido (loadLevel do jogo 1); a onda nunca fica mais longe que "lead" px
  const desmorona = { on: cao === "PARAFUSO" && !f.boss, x: -48, col: -3, delay: 60,
    spd: Math.min(2.1, ([1.6, 1.7, 1.72][i] || 1.7) * dm), lead: [300, 260, 230][i] || 240,
    crackEvery: Math.max(45, [110, 90, 75, 60][diff] - i * 10), rockEvery: Math.max(55, [160, 125, 100, 80][diff] - i * 12),
    crackT: 90, rockT: 120, cracks: {} };
  const P = criaJogador(f, cao);
  P.jPrev = true; // jogo 1: a tecla já segurada ao (re)aparecer não é uma nova pressão (sem pulo automático)
  return { F: f, caoNome: cao, diff, P, desmorona, rnd: Math.random, allyN: 0,
    ents: aplicaModo(f, gatos, diff), plats,
    items: f.items.filter(i => i.t === "o").map(i => ({ t: "bone", x: i.x * TS + 2, y: i.y * TS + 4, w: 12, h: 8, bob: i.x * 7 })),
    boss: f.ents.filter(e => e.t === "X").map(e => ({ x: e.x * TS, y: (e.y + 1) * TS - 30, w: 40, h: 30, vx: 0, vy: 0, hp: 5, inv: 0, t: 0, face: -1, dying: 0, onGround: false }))[0] || null,
    bumps: {}, ev: [], tremor: 0, combo: 0, frame: 0, tClock: 0,
    vidas: prev.vidas || 3, pontos, ossos, lifeMark: prev.lifeMark || 0, snap: { pontos, ossos },
    tempo: f.time || 300, estado: "jogando", estadoT: 0 };
}

// Depois de "reinicia" (perdeu vida) ou "fim" (sem vidas) ou "concluida": novo jogo da mesma fase
export function proximaTentativa(J) {
  if (J.estado === "reinicia") return criaJogo(J.F, J.caoNome, { vidas: J.vidas, pontos: J.snap.pontos, ossos: J.snap.ossos, lifeMark: J.lifeMark, diff: J.diff });
  if (J.estado === "concluida") return criaJogo(J.F, J.caoNome, { vidas: J.vidas, pontos: J.pontos, ossos: J.ossos, lifeMark: J.lifeMark, diff: J.diff });
  return criaJogo(J.F, J.caoNome, { diff: J.diff }); // fim: recomeça com vidas cheias
}

const addPontos = (J, n) => { J.pontos += n; };
function addOssos(J, n) { // vida extra a cada 20 ossos, máximo 9 (gainLife do jogo 1)
  J.ossos += n;
  const m = Math.floor(J.ossos / OSSOS_POR_VIDA);
  if (m > J.lifeMark) { J.lifeMark = m; if (J.vidas < 9) J.vidas++; J.ev.push("vida"); }
}

// bump(c, r) do jogo 1: cabeçada no bloco da coluna c, linha r
export function bump(J, c, r) {
  const ch = J.F.grid[r][c];
  J.bumps[r + "," + c] = 10;
  for (const e of J.ents) if (!e.dead && e.active && Math.abs(e.y + e.h - r * TS) < 2 && e.x + e.w > c * TS && e.x < c * TS + TS) {
    e.dead = 40; e.flip = true; e.vy = -3; addPontos(J, 100); J.ev.push("pisao");
  }
  if (ch === "?") { J.F.grid[r][c] = "U"; addOssos(J, 1); addPontos(J, 50); J.items.push({ t: "pop", x: c * TS + 2, y: r * TS - 8, w: 12, h: 12, life: 22 }); J.ev.push("osso"); }
  else if (ch === "P") { J.F.grid[r][c] = "U"; J.items.push({ t: "treat", x: c * TS + 2, y: r * TS, w: 12, h: 12, vx: .7, vy: 0, rise: 16 }); J.ev.push("brota"); }
  else J.ev.push("bump");
}

// Parafuso: topo sólido de uma coluna (topRow do jogo 1)
function topoColuna(f, c) { if (c < 0 || c >= f.cols) return -1; for (let r = 0; r < f.rows; r++) if (f.grid[r][c] !== ".") return r; return -1; }
// crumbleStep do jogo 1: a onda come o chão coluna por coluna; rachaduras à frente e pedras caindo
function desmoronaStep(J) {
  const D = J.desmorona, f = J.F, P = J.P;
  if (!D.on) return;
  if (D.delay > 0) { D.delay--; return; }
  const gap = P.x - D.x, pertoPlat = J.plats.some(m => Math.abs(m.x0 + m.w / 2 - P.x) < 110); // perto de plataforma a onda desacelera
  D.x += gap > D.lead ? Math.max(D.spd, 2.9) : D.spd * (pertoPlat ? .55 : 1);
  for (const k in D.cracks) if (--D.cracks[k] <= 0) { // rachadura vence: cai só o chão "#" da coluna
    const c = +k; delete D.cracks[k];
    for (let r = 0; r < f.rows; r++) if (f.grid[r][c] === "#") f.grid[r][c] = ".";
    J.ev.push("rachadura");
  }
  if (--D.crackT <= 0) { D.crackT = D.crackEvery;
    for (let tries = 0; tries < 8; tries++) {
      const c = Math.floor((P.x + 70 + J.rnd() * 130) / TS), top = topoColuna(f, c);
      let plano = top >= 0 && f.grid[top][c] === "#";
      for (let d = 1; d <= 4 && plano; d++) plano = topoColuna(f, c - d) === top && topoColuna(f, c + d) === top;
      if (!plano) continue;
      if (D.cracks[c - 1] || D.cracks[c + 1] || D.cracks[c - 2] || D.cracks[c + 2] || (f.house && c * TS > f.house.x * TS - 48)) continue;
      D.cracks[c] = 55; break;
    }
  }
  if (--D.rockT <= 0) { D.rockT = D.rockEvery; J.items.push({ t: "rock", x: P.x + 30 + J.rnd() * 120 + P.vx * 20, y: -14, w: 10, h: 10, vy: 0, warn: 45 }); }
  const c = Math.floor(D.x / TS);
  while (D.col < c && D.col < f.cols) {
    const cc = D.col++; if (cc < 0) continue;
    let algum = false;
    for (let r = 0; r < f.rows; r++) { if (f.grid[r][cc] !== ".") algum = true; f.grid[r][cc] = "."; }
    if (algum && cc % 2 === 0) J.ev.push("desmorona");
    J.plats = J.plats.filter(m => m.x0 + m.w > (cc + 1) * TS);
  }
}

// TERREMOTO: a pancada da aterrissagem derruba inimigos no chão por perto (quake() do jogo 1)
function terremoto(J) {
  const P = J.P;
  J.tremor = 14; J.ev.push("terremoto");
  for (const e of J.ents) if (e.active && !e.dead && e.onGround && Math.abs(e.x - P.x) < 130 && Math.abs(e.y + e.h - P.y - P.h) < 48) {
    e.dead = 40; e.flip = true; e.vy = -4; addPontos(J, 200);
  }
}

function hurt(J) {
  const P = J.P;
  if (P.inv > 0) return;
  if (P.power) { P.power = false; P.sup = 0; P.inv = 100; J.ev.push("dano"); }
  else die(J, false);
}
function die(J, pit) {
  if (J.estado !== "jogando") return;
  const P = J.P;
  J.estado = "morrendo"; J.estadoT = TEMPO_MORRER; P.vy = pit ? 0 : -5; P.vx = 0; P.power = false; P.sup = 0; P.pit = pit; P.estado = "morto";
  J.ev.push("morte");
}

function updEnts(J) {
  const f = J.F, P = J.P, congela = P.sup > 0 && P.nome === "NEVASCA"; // CONGELAR: inimigos param
  for (const e of J.ents) {
    e.frozen = false;
    if (e.dead) { if (--e.dead <= 0) e.gone = true; if (e.flip) { e.vy += .3; e.y += e.vy; if (e.vx) e.x += e.vx * .5; } continue; }
    if (!e.active) { if (e.x < P.x + ATIVA) e.active = true; else continue; }
    if (congela) { e.frozen = true; continue; }
    if (e.t === "vac" && P.nome === "PARAFUSO") { // aliado: segue o Parafuso
      const k = (e.allyIdx ??= J.allyN++), d = P.x - P.face * (22 + k % 4 * 14) - e.x;
      e.vx = Math.abs(d) < 4 ? 0 : Math.max(-1.7, Math.min(1.7, d * .06)); e.ally = true;
    }
    e.vy = Math.min(6, e.vy + .5);
    if (moveX(f, e, e.vx)) e.vx = -e.vx;
    e.onGround = false; moveY(f, e, e.vy);
    if (e.t === "cat" && e.onGround) { const ax = e.vx > 0 ? e.x + e.w + 1 : e.x - 1; if (!solido(f, Math.floor(ax / TS), Math.floor((e.y + e.h + 2) / TS))) e.vx = -e.vx; } // vira na beirada
    if (e.y > f.rows * TS + 32) e.gone = true;
  }
  J.ents = J.ents.filter(e => !e.gone);
}

// updPlats do jogo 1: seno com amplitude A e período per (quadros); dx/dy = deslocamento do passo (o cão é levado junto)
function updPlats(J) {
  for (const m of J.plats) {
    const ph = Math.sin(J.frame * 2 * Math.PI / m.per) * m.A;
    const nx = m.kind === "h" ? m.x0 + ph : m.x0, ny = m.kind === "v" ? m.y0 + ph : m.y0;
    m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
  }
}

function updItems(J) {
  const f = J.F, P = J.P;
  for (const it of J.items) {
    if (it.t === "bone") {
      if (P.sup > 0 && P.nome === "PARAFUSO" && Math.abs(it.x - P.x) < 140 && Math.abs(it.y - P.y) < 120) { it.x += (P.x - it.x) * .12; it.y += (P.y - it.y) * .12; } // ÍMÃ
      if (overlap(P, it)) { it.gone = true; addOssos(J, 1); addPontos(J, 10); J.ev.push("osso"); }
    } else if (it.t === "wave") {
      it.x += it.vx;
      if (--it.life <= 0 || solido(f, Math.floor((it.x + 4) / TS), Math.floor((it.y + 8) / TS))) it.gone = true;
      for (const e of J.ents) if (e.active && !e.dead && overlap(it, e)) { e.dead = 40; e.flip = true; e.vy = -4; addPontos(J, 200); J.ev.push("pisao"); }
    } else if (it.t === "rock") { // pedra: aviso no topo e depois a queda
      if (it.warn > 0) { it.warn--; continue; }
      it.vy = Math.min(7, it.vy + .35); it.y += it.vy;
      if (overlap(P, it)) { it.gone = true; hurt(J); J.ev.push("pedra"); }
      else if ((it.y > 0 && solido(f, Math.floor((it.x + 5) / TS), Math.floor((it.y + 10) / TS))) || it.y > f.rows * TS) it.gone = true;
    } else if (it.t === "bolt") { // raio do chefe
      it.x += it.vx;
      if (--it.life <= 0 || solido(f, Math.floor((it.x + 4) / TS), Math.floor((it.y + 3) / TS))) it.gone = true;
      else if (overlap(P, it)) { it.gone = true; hurt(J); }
    } else if (it.t === "pop") { it.y -= 1.4; if (--it.life <= 0) it.gone = true; }
    else if (it.t === "treat") {
      if (it.rise > 0) { it.y -= .5; it.rise -= .5; }
      else { it.vy = Math.min(5, it.vy + .4); if (moveX(f, it, it.vx)) it.vx = -it.vx; moveY(f, it, it.vy); if (it.y > f.rows * TS) it.gone = true; }
      if (overlap(P, it)) {
        it.gone = true;
        if (P.sup > 0) { P.sup = SUPER_TIME; addPontos(J, 1000); J.ev.push("super"); }
        else if (P.power) { P.sup = SUPER_TIME; addPontos(J, 1000); J.ev.push("super"); J.ev.push("novoSuper"); }
        else { P.power = true; addPontos(J, 500); J.ev.push("pernil"); }
      }
    }
  }
  J.items = J.items.filter(i => !i.gone);
}

// CHEFÃO (updBoss do jogo 1): MECA-BIGODE, 5 pisões na cabeça. Anda para o jogador (.7 + .3 por vida perdida),
// pula a cada 150 quadros, atira um raio a cada 100 e treme a tela ao pousar. Os modos não mudam nada nele.
function updBoss(J) {
  const b = J.boss, P = J.P, f = J.F;
  if (!b) return;
  if (b.dying) { // explode por 120 quadros e a fase acaba
    b.dying--; b.vy += .25; b.y += b.vy;
    if (b.dying % 6 === 0) J.ev.push("chefeBoom");
    if (b.dying === 0) { J.boss = null; J.estado = "venceu"; J.estadoT = TEMPO_VENCER; P.vx = 0; J.ev.push("vitoria"); }
    return;
  }
  b.t++; if (b.inv > 0) b.inv--;
  b.face = P.x + P.w / 2 > b.x + b.w / 2 ? 1 : -1;
  const spd = .7 + (5 - b.hp) * .3;
  if (b.onGround) { b.vx = b.face * spd; if (b.t % 150 === 0) { b.vy = -7.2; b.vx = b.face * 2.4; J.ev.push("chefePulo"); } }
  b.vy = Math.min(7, b.vy + .4);
  if (moveX(f, b, b.vx)) b.vx = -b.vx;
  const air = !b.onGround; b.onGround = false; moveY(f, b, b.vy);
  if (air && b.onGround) { J.tremor = 10; J.ev.push("chefePouso"); }
  if (b.t % 100 === 50) { J.items.push({ t: "bolt", x: b.x + (b.face > 0 ? b.w : -8), y: b.y + 14, w: 8, h: 6, vx: (2.4 + (5 - b.hp) * .3) * b.face, life: 160 }); J.ev.push("chefeTiro"); }
  if (J.estado !== "jogando" || !overlap(P, b)) return;
  if (P.vy > 0 && P.prevB <= b.y + 10) { // pisão na cabeça
    P.vy = -7; P.y = b.y - P.h;
    if (b.inv === 0) {
      b.hp--; b.inv = 60; J.tremor = 8; addPontos(J, 1000); J.ev.push("chefeDano");
      if (b.hp <= 0) { b.dying = 120; b.vy = -4; addPontos(J, 5000); J.ev.push("chefeFim"); }
    }
  } else hurt(J);
}

function colide(J, input) {
  const P = J.P;
  for (const e of J.ents) {
    if (e.dead || !e.active || !overlap(P, e)) continue;
    if (P.nome === "PARAFUSO") { // engole gatos; aspiradores são aliados
      if (e.t === "vac") continue;
      e.dead = 1; e.gone = true; addPontos(J, 200); J.ev.push("nhac"); continue;
    }
    if (e.frozen) { // congelado: encostar derruba (+200)
      e.dead = 40; e.flip = true; e.vy = -3; addPontos(J, 200); J.ev.push("quebra"); continue;
    }
    if (P.sup > 0 && P.nome === "PAÇOCA") { // TURBO atropela
      e.dead = 40; e.flip = true; e.vy = -4; e.vx = P.vx; addPontos(J, 200); J.ev.push("pisao"); continue;
    }
    if (P.vy > 0 && (P.prevB <= e.y + 6 || P.y + P.h <= e.y + e.h / 2 + 3)) { // pisão
      e.dead = 30; e.flip = false; J.combo++; addPontos(J, 100 * Math.min(8, 1 << (J.combo - 1)));
      P.vy = input.j ? -6.5 : -4; P.y = e.y - P.h; J.ev.push("pisao");
    } else hurt(J);
  }
}

// Um passo de 1/60 s (ordem do update() do jogo 1: plataformas, inimigos, jogador, itens, colisões, tempo, casinha)
export function passoJogo(J, input) {
  const { F, P } = J;
  J.ev = [];
  if (J.tremor > 0) J.tremor--;
  if (J.estadoT > 0) J.estadoT--;
  for (const k in J.bumps) if (--J.bumps[k] <= 0) delete J.bumps[k];
  if (J.estado === "jogando") {
    J.frame++;
    updPlats(J);
    updEnts(J);
    passoJogador(P, F, input, J.plats);
    if (P.pulou) J.ev.push("pulo");
    if (P.pulouAr) J.ev.push("puloTriplo");
    if (P.sup > 0 && P.nome === "TROVÃO" && --P.barkT <= 0) { // LATIDO SÔNICO: onda automática para a frente
      P.barkT = 40; J.items.push({ t: "wave", x: P.x + (P.face > 0 ? P.w : -8), y: P.y - 2, w: 8, h: 16, vx: 4 * P.face, life: 45 }); J.ev.push("latido");
    }
    if (P.bateu) { const cc = Math.floor((P.x + P.w / 2) / TS); bump(J, P.bateu.hits.includes(cc) ? cc : P.bateu.hits[0], P.bateu.r); }
    if (P.onGround) J.combo = 0;
    if (P.caida) terremoto(J);
    if (P.fimSup) J.ev.push("fimSuper");
    if (P.inv > 0) P.inv--;
    if (P.estado === "morto") die(J, true); // buraco
    if (J.estado === "jogando") { updItems(J); colide(J, input); updBoss(J); }
    desmoronaStep(J);
    if (J.estado === "jogando") {
      if (++J.tClock >= 60) { J.tClock = 0; if (--J.tempo <= 0) { J.tempo = 0; die(J, false); } }
      if (J.estado === "jogando" && P.estado === "venceu") { J.estado = "venceu"; J.estadoT = TEMPO_VENCER; P.vx = 0; J.ev.push("vitoria"); }
    }
  } else if (J.estado === "morrendo") {
    if (!P.pit) { P.vy += .3; P.y += P.vy; }
    if (J.boss && J.boss.dying) updBoss(J);
    if (J.estadoT <= 0) { J.vidas--; J.estado = J.vidas <= 0 ? "fim" : "reinicia"; }
  } else if (J.estado === "venceu") {
    const h = P.house;
    if (h) { if (P.x < h.x + 10) P.x += .8; if (P.x > h.x + 10) P.x -= .8; P.hidden = J.estadoT < 30; }
    if (J.tempo > 0) { if (J.estadoT <= 0) { const d = Math.min(3, J.tempo); J.tempo -= d; addPontos(J, 10 * d); if (J.tempo % 9 === 0) J.ev.push("tique"); } }
    else if (J.estadoT <= -50) J.estado = "concluida";
    if (J.tempo <= 0 && J.estadoT > -60) J.estadoT--;
  }
  return J;
}

// ================= MENUS, SAVE, CÓDIGO SECRETO E MODOS (jogo 1: CHARS, SECRET, MODES, unlock) =================
export const SAVE_KEY = "caramelo3d";
export const SECRETO = "LLRRLRLR"; // ← ← → → ← → ← →
export const MODOS = [["FÁCIL", "MENOS INIMIGOS"], ["MÉDIO", "INIMIGOS NORMAIS"], ["DIFÍCIL", "MAIS INIMIGOS"], ["IMPOSSÍVEL", "MUITO MAIS INIMIGOS"]];
export const ORDEM_CAES = ["CARAMELO", "PAÇOCA", "PIPOCA", "FLOQUINHO", "TROVÃO", "NEVASCA", "PARAFUSO"];
// Texto da escolha de cão (CHARS do jogo 1) e cores do modelo 3D (pelo/escuro/claro tiradas dos sprites)
export const INFO_CAES = {
  CARAMELO: { raca: "VIRA-LATA", forma: "CAPA DE HERÓI", sup: "VOO", supHint: "SEGURE O PULO NO AR", vel: 2, pulo: 2, cores: { pelo: "#f89838", escuro: "#a85820", claro: "#e8b888" } },
  "PAÇOCA": { raca: "SALSICHA", forma: "PILOTO", sup: "TURBO", supHint: "ATROPELA OS INIMIGOS", vel: 3, pulo: 1, cores: { pelo: "#a85820", escuro: "#6a3410", claro: "#e8b888" } },
  PIPOCA: { raca: "PUG", forma: "REALEZA", sup: "TERREMOTO", supHint: "ATERRISSE PERTO DELES", vel: 1, pulo: 3, cores: { pelo: "#e8b888", escuro: "#1a1c3a", claro: "#e8b888" } },
  FLOQUINHO: { raca: "POODLE", forma: "BAILARINA", sup: "PULO TRIPLO", supHint: "PULE DE NOVO NO AR", vel: 2, pulo: 2, cores: { pelo: "#f8f8f0", escuro: "#7c7c8c", claro: "#f8f8f0" } },
  "TROVÃO": { raca: "PASTOR", forma: "POLICIAL", sup: "LATIDO SÔNICO", supHint: "LATIDOS DERRUBAM INIMIGOS", vel: 3, pulo: 2, cores: { pelo: "#1a1c3a", escuro: "#a85820", claro: "#a85820" } },
  NEVASCA: { raca: "HUSKY", forma: "GELO", sup: "CONGELAR", supHint: "ENCOSTE NOS CONGELADOS", vel: 3, pulo: 3, cores: { pelo: "#7c7c8c", escuro: "#44465a", claro: "#f8f8f0" } },
  PARAFUSO: { raca: "ROBÔ", robo: true, forma: "ANTENA", sup: "ÍMÃ DE OSSOS", supHint: "OSSOS VÊM ATÉ VOCÊ", vel: 2, pulo: 2, cores: { pelo: "#7c7c8c", escuro: "#44465a", claro: "#f8d878" } },
};
export const caesIniciais = () => [true, true, true, false, false, false, false];
// Save = lista JSON de índices liberados (mesmo formato do jogo 1); lixo é ignorado
export function carregaSave(texto) {
  const lib = caesIniciais();
  try { const l = JSON.parse(texto || "[]"); if (Array.isArray(l)) l.forEach(i => { if (Number.isInteger(i) && i >= 0 && i < 7) lib[i] = true; }); } catch (e) { /* save inválido */ }
  return lib;
}
export const serializaSave = lib => JSON.stringify(lib.map((u, k) => (u ? k : -1)).filter(k => k >= 0));
export function libera(lib, i) { if (lib[i]) return false; lib[i] = true; return true; }
export const liberaTodos = lib => [3, 4, 5, 6].filter(i => libera(lib, i)).length;
// Código secreto: tecla "L" ou "R"; mantém as últimas 8; ok quando bate com SECRETO
export function avancaCodigo(code, tecla) {
  const c = (code + tecla).slice(-8);
  return c === SECRETO ? { code: "", ok: true } : { code: c, ok: false };
}
// Códigos "libera tudo" (novos do 3D): digitados no título/menus. Fichas: letras e setas ↑ ↓ ← →.
export const CODIGOS_TUDO = ["LIBERATUDO", "↑↑↓↓←→←→BA"]; // LIBERATUDO e Konami
const TAM_CODIGO = Math.max(...CODIGOS_TUDO.map(c => c.length));
export function avancaLiberaTudo(buf, ficha) {
  const b = (buf + ficha).slice(-TAM_CODIGO);
  return CODIGOS_TUDO.some(c => b.endsWith(c)) ? { buf: "", ok: true } : { buf: b, ok: false };
}
const FICHAS_SETA = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };
export const teclaCodigo = code => FICHAS_SETA[code] || (/^Key[A-Z]$/.test(code) ? code[3] : null);
export const tudoLiberado = lib => lib.every(Boolean);
// Escolha da fase inicial (só com tudo liberado): o Parafuso vai até o chefão, os outros até a cidade
export const fasesEscolhaveis = (caoNome, prontas = FASES_PRONTAS) => ultimaFase(caoNome, prontas) + 1;
export const navFase = (i, dir, n) => (i + n + (dir === "cima" || dir === "esq" ? -1 : 1)) % n;
// Navegação (jogo 1, update(): select e mode). dir = "esq" | "dir" | "cima" | "baixo"
export function navCao(i, dir) {
  const d = { esq: -1, dir: 1, cima: -3, baixo: 3 }[dir] || 0;
  return (i + 7 + d) % 7;
}
export function navModo(i, dir) { return (i + 4 + (dir === "cima" || dir === "esq" ? -1 : 1)) % 4; }
// Fases do jogo 1: Parafuso vai até o chefão, os demais até a cidade. As 4 fases estão prontas.
export const FASES_PRONTAS = 4;
export const ultimaFase = (caoNome, prontas = FASES_PRONTAS) => Math.min(prontas, caoNome === "PARAFUSO" ? LEVELS.length : LEVELS.length - 1) - 1;
// Ao concluir a fase `nivel`: próxima fase ou vitória (libera o cão prêmio 3+modo). Muda `lib`.
export function fimDeFase(nivel, caoNome, diff, lib, prontas = FASES_PRONTAS) {
  if (nivel < ultimaFase(caoNome, prontas)) return { proxima: nivel + 1 };
  const i = 3 + diff;
  return { vitoria: true, novoCao: libera(lib, i) ? i : -1 };
}
