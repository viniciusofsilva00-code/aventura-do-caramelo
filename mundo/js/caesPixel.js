// caesPixel.js — folhas de sprite dos 7 cães em pixel art gerada em código (estilo Sunny Land).
// Cada raça = parâmetros (corpo, pernas, paleta) + carimbos desenhados à mão (cabeça, orelhas, rabo).
// Saída no MESMO layout da foxy.png: quadros 33×32, 6 colunas × 12 linhas, pés na linha 31, olhando p/ direita.
// Linhas: 0 parado(4) · 1 correr(6) · 2 escalar(4) · 3 agachar(3) · 4 machucado(2) · 5 pular/cair(2)
//         6 festa(2) · 7 sentado(1) · 8 rolar/bola(6) · 9 cavar(4) · 10 latir(1) · 11 planar(1)
// Puro (sem DOM) até `folhaCanvas`: `gradeCao(id)` devolve índices de cor, testável no node.

export const FW = 33, FH = 32, COLS = 6, LINHAS = 12;
const CHAO = 30; // última linha de conteúdo; o contorno ocupa a 31

// ---------------- materiais ----------------
// cada material: 3 tons [sombra, base, luz]. Fixos: x contorno, o pupila, O brilho, n nariz, l língua, u olho especial, L led, r rebite.
const CONTORNO = '#2b2035';
const FIXOS = { x: CONTORNO, o: '#1b1626', O: '#ffffff', l: '#e8607a', r: '#f4f8ff' };

// ---------------- raças ----------------
// torso: retângulo [x0,x1,y0,y1] com cantos cortados `corte`; marca(x,y,T) → material do pixel.
// pernas: xs das 4 pernas [frente-perto, frente-longe, trás-perto, trás-longe], largura, material, estilo.
// cabeca: carimbo + posição (canto sup. esq.). orelhas/rabo: carimbos por pose com deslocamento.
const RACAS = {
  caramelo: {
    pal: { a: ['#a8581c', '#d98a3a', '#f2b25e'], b: ['#d8ac72', '#f6dcae', '#fff4dc'], e: ['#6e3412', '#9a501c', '#bc6c28'], n: '#2a1610' },
    torso: [8, 21, 19, 24], corte: 1,
    marca: (x, y) => (y >= 24 && x >= 11 && x <= 18) || (x >= 20 && y >= 20) ? 'b' : 'a',
    pernas: { x: [19, 18, 10, 11], w: 2, mat: 'a' },
    cabeca: { pos: [15, 10], px: [
      '..aaaaa.....',
      '.aaaaaaa....',
      'aaaaaaaaa...',
      'aaaaaaaoaa..',
      'aaaaaaaoabbn',
      '.aaaaabbbbb.',
      '..aabbbbbb..',
      '...bbbbb....',
      '...bbbb.....'] },
    orelha: {
      rest: { d: [1, 1], px: ['eee', 'eee', 'eeee', 'eeee', '.eee', '..e'] },
      up: { d: [0, -3], px: ['..ee', '.eee', 'eee.', 'ee..'] },
      back: { d: [-2, 1], px: ['eeee', '.eee', '..ee', '...e'] },
      planar: { d: [-4, 0], px: ['eeeeeeee', '.eeeeee.', '..eeee..'] },
    },
    rabo: {
      rest: { pos: [4, 13], px: ['..bb', '.aa.', 'aa..', 'aa..', '.aa.', '..aa'] },
      up: { pos: [5, 12], px: ['.bb', 'aa.', 'aa.', 'aa.', '.aa', '..a', '..a'] },
      down: { pos: [2, 16], px: ['bb....', '.aa...', '..aaaa', '....aa'] },
    },
  },
  pacoca: {
    pal: { a: ['#40200e', '#663418', '#8c4e26'], b: ['#9a6036', '#c08050', '#dca070'], e: ['#2c1408', '#46220e', '#5e3016'], n: '#1a0c06' },
    torso: [6, 24, 22, 27], corte: 2,
    marca: (x, y) => (y >= 27 && x >= 9) || (x >= 23 && y >= 24) ? 'b' : 'a',
    pernas: { x: [21, 20, 8, 9], w: 2, mat: 'a', pataMat: 'b' },
    cabeca: { pos: [17, 15], px: [
      '..aaaa.......',
      '.aaaaaa......',
      '.aaaaaoaa....',
      '.aaaaaoaaaaan',
      '..aaaaaabbbb.',
      '...abbbbbb...',
      '...bbbbb.....',
      '....bb.......'] },
    orelha: {
      rest: { d: [1, 1], px: ['eee.', 'eeee', 'eeee', 'eeee', 'eeee', '.eee', '..ee'] },
      up: { d: [0, -2], px: ['..ee', '.eee', 'eeee', 'eee.', 'ee..'] },
      back: { d: [-2, 1], px: ['eeeee', '.eeee', '..eee', '...ee'] },
      planar: { d: [-3, 1], px: ['eeeeee', '.eeee.'] },
    },
    rabo: {
      rest: { pos: [3, 21], px: ['a....', '.aaa.', '...aa'] },
      up: { pos: [4, 19], px: ['a...', 'aa..', '.aa.', '..aa', '...a'] },
      down: { pos: [3, 23], px: ['..aa', 'aaa.'] },
    },
  },
  pipoca: {
    pal: { a: ['#b08e5c', '#d8bc88', '#f0dcb0'], b: ['#d8c09a', '#f4e6c8', '#fffaf0'], c: ['#1e1616', '#3a2e2a', '#5a4a42'], e: ['#1e1616', '#3a2e2a', '#5a4a42'], n: '#0e0a0a' },
    torso: [8, 22, 19, 26], corte: 3,
    marca: () => 'a',
    pernas: { x: [19, 18, 9, 10], w: 3, mat: 'a' },
    cabeca: { pos: [16, 9], px: [
      '...aaaaaa...',
      '.aaaaaaaaaa.',
      'aaaaaaaacaaa',
      'aaaaaOoaaOoa',
      'aaaaaoocaooc',
      'aaaaaaccnncc',
      'aaaaaacccccc',
      '.aaaaabccl..',
      '..aaaabbb...',
      '...abbb.....'] },
    orelha: {
      rest: { d: [1, 0], px: ['.cc', 'ccc', 'cc.'] },
      up: { d: [1, -2], px: ['.c.', 'ccc', 'ccc'] },
      back: { d: [0, 0], px: ['ccc', '.cc'] },
      planar: { d: [-1, 0], px: ['cccc', '.cc.'] },
    },
    rabo: {
      rest: { pos: [8, 14], px: ['.aa.', 'a..a', 'a.aa', '.aa.'] },
      up: { pos: [8, 13], px: ['.aa.', 'a..a', 'a.aa', '.aa.'] },
      down: { pos: [7, 15], px: ['.aa.', 'a..a', 'aa.a', '.aa.'] },
    },
  },
  floquinho: {
    pal: { a: ['#a898c8', '#d8d0ea', '#f4f0fc'], b: ['#b8a8dc', '#ece6fa', '#ffffff'], e: ['#b8a8dc', '#ece6fa', '#ffffff'], n: '#3a2a48' },
    fofo: 'be', // materiais com textura de cachinho
    torso: [11, 20, 18, 21], corte: 1, marca: () => 'a',
    pernas: { x: [19, 18, 12, 13], w: 1, mat: 'a', pompom: true },
    extras: [ // pompons do corpo (peito e quadril), com contorno próprio
      { tipo: 'bola', c: [20, 18], r: 3, mat: 'b' },
      { tipo: 'bola', c: [11, 18], r: 2.6, mat: 'b' },
    ],
    cabeca: { pos: [17, 5], px: [
      '..bbbbb....',
      '.bbbbbbb...',
      '.bbbbbbb...',
      '..bbbbb....',
      '...aaaaa...',
      '..aaaaoa...',
      '..aaaaoaaan',
      '...aaaaaa..',
      '....aaa....',
      '....aa.....'] },
    orelha: {
      rest: { d: [1, 4], px: ['eee', 'eeee', 'eeee', 'eeee', '.ee.'] },
      up: { d: [0, 2], px: ['.ee.', 'eeee', 'eeee', '.ee.'] },
      back: { d: [-1, 4], px: ['eeee', 'eeee', '.eee', '..e.'] },
      planar: { d: [-3, 4], px: ['.eeeee', 'eeeeee', '.eeee.'] },
    },
    rabo: {
      rest: { pos: [7, 9], px: ['bbb.', 'bbbb', 'bbb.', '.a..', '.a..', '..a.', '..a.', '...a'] },
      up: { pos: [8, 8], px: ['bbb.', 'bbbb', 'bbb.', '.a..', '.a..', '.a..', '..a.', '..a.', '...a'] },
      down: { pos: [5, 12], px: ['bbb...', 'bbbb..', 'bbb...', '..aa..', '....a.', '.....a'] },
    },
  },
  trovao: {
    pal: { a: ['#9a5a22', '#c98a3e', '#e8b468'], b: ['#c89a5a', '#e8c088', '#f6dcb0'], c: ['#16100e', '#2e2622', '#4a3e36'], e: ['#16100e', '#2e2622', '#4a3e36'], n: '#0a0606' },
    torso: [5, 22, 15, 22], corte: 2,
    marca: (x, y) => (y <= 18 + (x < 9 ? 1 : 0) && x <= 19) ? 'c' : (y >= 22 && x >= 9) || (x >= 21 && y >= 17) ? 'b' : 'a',
    pernas: { x: [20, 19, 7, 8], w: 3, mat: 'a' },
    cabeca: { pos: [17, 7], px: [
      '..cccc.......',
      '.acccca......',
      '.aaaaaaa.....',
      '.aaaaoaaa....',
      '.aaaaoaaaaccn',
      '..aaaaaaaccc.',
      '..aaabbbbb...',
      '...abbbb.....',
      '...abbb......'] },
    orelha: {
      rest: { d: [1, -5], px: ['...c', '..cc', '.ccc', 'cccc', 'cccc', 'ccc.'] },
      up: { d: [1, -5], px: ['...c', '..cc', '.ccc', 'cccc', 'cccc', 'ccc.'] },
      back: { d: [-1, -3], px: ['c...', 'ccc.', 'cccc', '.ccc'] },
      planar: { d: [-2, -3], px: ['cc....', '.cccc.', '..cccc'] },
    },
    rabo: {
      rest: { pos: [1, 15], px: ['..cc', '.cca', '.caa', 'ccaa', 'caa.', 'aa..', 'a...'] },
      up: { pos: [0, 13], px: ['cc...', '.cca.', '..caa', '..caa', '...ca'] },
      down: { pos: [2, 16], px: ['.cc', 'cca', 'caa', 'caa', 'aa.', 'aa.', 'a..'] },
    },
  },
  nevasca: {
    pal: { a: ['#4e5c74', '#73839c', '#98a8c0'], b: ['#b8c4d8', '#eef3fa', '#ffffff'], c: ['#2e3648', '#3e4a60', '#56647c'], e: ['#4e5c74', '#73839c', '#98a8c0'], n: '#1a1e2a', u: '#58c8ff' },
    torso: [8, 21, 17, 23], corte: 1,
    marca: (x, y) => (y >= 23 && x >= 11 && x <= 17) || (x >= 19 && y >= 18) ? 'b' : 'a',
    pernas: { x: [18, 17, 10, 11], w: 2, mat: 'b' },
    cabeca: { pos: [15, 8], px: [
      '..aaaaa....',
      '.aaaaaaa...',
      '.aaacbacb..',
      '.aaabbubb..',
      '.aabbbbbbbn',
      '..abbbbbbb.',
      '..bbbbbbb..',
      '...bbbbb...',
      '...bbbb....'] },
    orelha: {
      rest: { d: [1, -4], px: ['..e.', '.ee.', '.eb.', 'eebe'] },
      up: { d: [1, -4], px: ['..e.', '.ee.', '.eb.', 'eebe'] },
      back: { d: [0, -3], px: ['ee..', 'eee.', 'ebee'] },
      planar: { d: [-1, -2], px: ['eee..', '.ebee'] },
    },
    rabo: {
      rest: { pos: [4, 10], px: ['..aa.', '.aaab', 'aa.bb', 'aa...', '.aa..', '..aa.', '...aa'] },
      up: { pos: [5, 9], px: ['.aaa.', 'aa.ab', 'a..bb', 'aa...', '.aa..', '..aa.', '...aa'] },
      down: { pos: [3, 12], px: ['.aaa..', 'aa.bb.', 'a...aa', '....aa', '.....a'] },
    },
  },
  parafuso: {
    pal: { a: ['#5a6880', '#8494ac', '#b8c6d8'], b: ['#94a4bc', '#c4d0e0', '#eef4fa'], c: ['#262e3c', '#3a4558', '#525e74'], e: ['#262e3c', '#3a4558', '#525e74'], n: '#262e3c', u: '#ff4a4a', L: '#40e8ff' },
    torso: [9, 21, 15, 23], corte: 0,
    marca: (x, y) => (x === 10 || x === 20) && (y === 16 || y === 22) ? 'r'
      : (y === 23) ? 'c' : (x >= 12 && x <= 18 && y >= 17 && y <= 21) ? ((y === 19 && x % 2 === 0) ? 'c' : 'b') : 'a',
    plano: true, // sem sombreamento automático de volume (lata)
    pernas: { x: [18, 17, 11, 12], w: 2, mat: 'c', pistao: true },
    cabeca: { pos: [17, 6], px: [
      '.aaaaaaaa..',
      'araaaaaara.',
      'aaccccccaa.',
      'aacccccuca.',
      'aacccccuca.',
      'aaccccccaab',
      'araaaaaaabb',
      '.aaaaaaaab.',
      '...cc.cc...'] },
    orelha: { // antena
      rest: { d: [3, -4], px: ['L', 'c', 'c', 'c'] },
      up: { d: [2, -4], px: ['L.', '.c', '.c', '.c'] },
      back: { d: [2, -4], px: ['L.', 'c.', '.c', '.c'] },
      planar: { d: [1, -3], px: ['L..', '.c.', '..c'] },
    },
    rabo: {
      rest: { pos: [6, 11], px: ['L..', '.c.', 'c..', '.c.', 'c..'] },
      up: { pos: [7, 10], px: ['L.', 'c.', '.c', 'c.', '.c', 'c.'] },
      down: { pos: [4, 13], px: ['L....', '.c.c.', 'c.c.c'] },
    },
  },
};
export const RACAS_IDS = Object.keys(RACAS);

// ---------------- poses ----------------
// p: by (corpo ↓), hx/hy (cabeça), pernas [[dx,lift]×4] (frente-perto, frente-longe, trás-perto, trás-longe),
// orelha, rabo, olho ('aberto'|'fechado'|'dor'), boca (aberta?), bola (ângulo, p/ rolar), led (aceso?)
const P = (o) => ({ by: 0, hx: 0, hy: 0, pernas: [[0, 0], [0, 0], [0, 0], [0, 0]], orelha: 'rest', rabo: 'rest', olho: 'aberto', boca: false, led: true, ...o });
function poses(curta) {
  const A = curta ? 1 : 3; // amplitude da passada
  const corre = [];
  for (let f = 0; f < 6; f++) {
    const ph = f / 6 * Math.PI * 2;
    const perna = (o) => { const s = Math.sin(ph + o); return [Math.round(A * Math.cos(ph + o)), s > 0.2 ? Math.round((curta ? 1 : 2) * s) : 0]; };
    corre.push(P({ by: f % 3 === 0 ? 0 : -1, pernas: [perna(0), perna(0.7), perna(Math.PI), perna(Math.PI + 0.7)],
      orelha: f % 3 === 0 ? 'rest' : 'back', rabo: ['rest', 'up', 'up', 'rest', 'down', 'down'][f], hy: f % 3 === 2 ? 1 : 0, led: f % 2 === 0 }));
  }
  const L = curta ? 1 : 2;
  return [
    [P({}), P({ rabo: 'up' }), P({ by: 1, rabo: 'rest' }), P({ by: 1, rabo: 'down', olho: 'fechado', led: false })],
    corre,
    [0, 1, 2, 3].map(f => P({ by: -1, pernas: [[1, f % 2 ? 3 : 1], [1, f % 2 ? 1 : 3], [-1, f % 2 ? 1 : 2], [-1, f % 2 ? 2 : 1]], orelha: 'up', rabo: 'up', led: f % 2 === 0 })),
    [P({ by: 1, pernas: [[1, 0], [1, 0], [-1, 0], [-1, 0]] }), P({ by: L + 1, hy: 1, pernas: [[2, 0], [2, 0], [-2, 0], [-2, 0]], rabo: 'down' }), P({ by: L + 1, hy: 1, pernas: [[2, 0], [2, 0], [-2, 0], [-2, 0]], rabo: 'down', olho: 'fechado' })],
    [P({ by: -1, hy: -1, hx: -1, pernas: [[A, 2], [A - 1, 1], [-A, 2], [-A + 1, 1]], orelha: 'up', rabo: 'up', olho: 'dor', boca: true }),
      P({ by: -2, hy: -2, hx: -1, pernas: [[A, 3], [A - 1, 2], [-A, 3], [-A + 1, 2]], orelha: 'up', rabo: 'down', olho: 'dor', boca: true, led: false })],
    [P({ by: -1, hy: -1, pernas: [[A, 3], [A - 1, 2], [-A, 1], [-A + 1, 1]], orelha: 'back', rabo: 'down' }),
      P({ by: 0, hy: 0, pernas: [[1, 3], [0, 3], [0, 3], [1, 3]], orelha: 'up', rabo: 'up' })],
    [P({ by: -2, hy: -2, pernas: [[2, 5], [1, 4], [0, 0], [0, 0]], orelha: 'up', rabo: 'up', boca: true }),
      P({ by: -1, hy: -1, pernas: [[2, 3], [1, 4], [0, 0], [0, 0]], orelha: 'rest', rabo: 'down', boca: true, led: false })],
    [P({ by: L, hy: -1, pernas: [[0, 0], [0, 0], [2, 0], [2, 0]], rabo: 'down' })],
    [0, 1, 2, 3, 4, 5].map(f => P({ bola: f, led: f % 2 === 0 })),
    [0, 1, 2, 3].map(f => P({ by: 1, hy: 2, hx: 1, pernas: [[f % 2 ? 2 : 0, f % 2 ? 0 : 2], [f % 2 ? 0 : 2, f % 2 ? 2 : 0], [-1, 0], [-1, 0]], rabo: f % 2 ? 'up' : 'rest', orelha: 'back', led: f % 2 === 0 })),
    [P({ hy: -1, boca: true, orelha: 'up', rabo: 'up' })],
    [P({ by: -1, pernas: [[A, 2], [A, 1], [-A, 2], [-A, 1]], orelha: 'planar', rabo: 'down' })],
  ];
}

// ---------------- rasterização ----------------
function novaGrade() { return { m: new Array(FW * FH).fill(''), longe: new Uint8Array(FW * FH), parte: new Int16Array(FW * FH).fill(-1) }; }
function carimbo(G, px, x0, y0, opt = {}) {
  const pid = opt.pid ?? 0;
  for (let y = 0; y < px.length; y++) for (let x = 0; x < px[y].length; x++) {
    const ch = px[y][x]; if (ch === '.') continue;
    pinta(G, x0 + x, y0 + y, ch, opt.longe, pid);
  }
  if (opt.separa) separa(G, pid);
}
function pinta(G, x, y, ch, longe, pid) {
  if (x < 1 || y < 1 || x >= FW - 1 || y > CHAO) return;
  const i = y * FW + x; G.m[i] = ch; G.longe[i] = longe ? 1 : 0; G.parte[i] = pid;
}
// contorno interno: pixels de partes anteriores encostados na parte `pid` viram contorno
function separa(G, pid, so = -1) {
  const marca = [];
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const i = y * FW + x; if (G.parte[i] === pid || !G.m[i] || G.m[i] === 'x' || (so >= 0 && G.parte[i] !== so)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= FW || yy >= FH) continue;
      if (G.parte[yy * FW + xx] === pid) { marca.push(i); break; }
    }
  }
  for (const i of marca) { G.m[i] = 'x'; G.longe[i] = 0; }
}
function perna(G, R, hx, hy, dx, lift, longe, pid) {
  const pe = R.pernas, fy = CHAO - lift, w = pe.w;
  const alt = Math.max(1, fy - hy);
  for (let y = hy; y <= fy; y++) {
    const x = Math.round(hx + dx * (y - hy) / alt);
    for (let k = 0; k < w; k++) pinta(G, x + k, y, pe.pistao && y > hy + 2 && k > 0 ? 'b' : pe.mat, longe, pid);
    if (pe.pistao && y === hy + 2) for (let k = -1; k <= w; k++) pinta(G, x + k, y, 'c', longe, pid);
    if (y === fy) {
      const pata = pe.pataMat || pe.mat;
      if (pe.pistao) { for (let k = -1; k <= w + 1; k++) pinta(G, x + k, y, 'a', longe, pid); }
      else if (pe.pompom) { for (let yy = y - 3; yy <= y - 1; yy++) for (let k = -1; k <= 1; k++) pinta(G, x + k, yy, 'b', longe, pid); pinta(G, x, y, pe.mat, longe, pid); pinta(G, x + 1, y, pe.mat, longe, pid); }
      else for (let k = 0; k <= w; k++) pinta(G, x + k, y, pata, longe, pid);
    }
  }
}
function bola(G, cx, cy, r, mat, pid, longe) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5) pinta(G, x, y, mat, longe, pid);
}

function compoe(R, p) {
  const G = novaGrade();
  const [tx0, tx1, ty0, ty1] = R.torso, by = p.by;
  if (p.bola !== undefined) { compoeBola(G, R, p); return G; }
  const legTop = ty1 - 1 + by;
  // 1) rabo e pernas do lado de longe
  const rb = R.rabo[p.rabo] || R.rabo.rest;
  carimbo(G, rb.px, rb.pos[0], rb.pos[1] + by, { pid: 1, longe: false });
  perna(G, R, R.pernas.x[1], legTop, p.pernas[1][0], p.pernas[1][1], true, 2);
  perna(G, R, R.pernas.x[3], legTop, p.pernas[3][0], p.pernas[3][1], true, 2);
  // 2) torso (com contorno contra o que está atrás)
  const c = R.corte;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const dy = Math.min(y - ty0, ty1 - y), dx = Math.min(x - tx0, tx1 - x);
    if (dx + dy < c) continue;
    pinta(G, x, y + by, R.marca(x, y), false, 3);
  }
  separa(G, 3);
  // 3) pernas de perto (contorno só contra as de longe)
  perna(G, R, R.pernas.x[0], legTop, p.pernas[0][0], p.pernas[0][1], false, 5);
  perna(G, R, R.pernas.x[2], legTop, p.pernas[2][0], p.pernas[2][1], false, 5);
  separa(G, 5, 2);
  for (const e of R.extras || []) { bola(G, e.c[0], e.c[1] + by, e.r, e.mat, 4); separa(G, 4); }
  // 4) cabeça (+ boca aberta, olhos) e orelha
  const hx = R.cabeca.pos[0] + p.hx, hy = R.cabeca.pos[1] + by + p.hy;
  let px = R.cabeca.px.map(s => s);
  if (p.olho !== 'aberto') px = olhos(px, p.olho);
  if (p.boca) px = abreBoca(px);
  carimbo(G, px, hx, hy, { pid: 6 });
  const or = R.orelha[p.orelha] || R.orelha.rest;
  carimbo(G, or.px, hx + or.d[0], hy + or.d[1], { pid: 7, separa: true });
  if (!p.led) for (let i = 0; i < G.m.length; i++) if (G.m[i] === 'L') G.m[i] = 'c';
  return G;
}
function olhos(px, tipo) {
  const g = px.map(s => s.split(''));
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
    if (!'oOu'.includes(g[y][x])) continue;
    const baixo = g[y + 1] && 'oOu'.includes(g[y + 1][x]);
    g[y][x] = tipo === 'dor' ? (baixo ? 'x' : 'x') : (baixo ? (g[y][x - 1] && g[y][x - 1] !== '.' ? g[y][x - 1] : 'a') : 'x');
  }
  return g.map(r => r.join(''));
}
// boca aberta: a parte de baixo do focinho (abaixo do nariz) desce 2 px; o vão vira contorno + língua
function abreBoca(px) {
  let ny = -1, nx = -1;
  px.forEach((s, y) => { const i = s.lastIndexOf('n'); if (i >= 0 && ny < 0) { ny = y; nx = i; } });
  if (ny < 0) { px.forEach((s, y) => { const m = s.replace(/\.+$/, '').length - 1; if (m > nx) { nx = m; ny = y; } }); }
  const x0 = Math.max(0, nx - 4);
  const g = px.map(s => s.padEnd(nx + 1, '.').split(''));
  while (g.length < px.length + 2) g.push(new Array(g[0].length).fill('.'));
  for (let y = g.length - 1; y > ny; y--) for (let x = x0; x < g[y].length; x++) g[y][x] = y - 2 > ny ? (g[y - 2][x] || '.') : '.';
  for (let x = x0 + 1; x <= nx; x++) { g[ny + 1][x] = 'x'; g[ny + 2][x] = x < nx - 1 ? 'l' : '.'; }
  g[ny + 1][nx] = '.';
  return g.map(r => r.join(''));
}
function compoeBola(G, R, p) {
  const cx = 16, cy = 23, r = 6.5, ang = p.bola * Math.PI / 3;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const marca = R.pal.c ? 'c' : 'b';
  for (let y = 16; y <= CHAO; y++) for (let x = 9; x <= 23; x++) {
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy > r * r + 0.5) continue;
    const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    let m = 'a';
    if (u > 2.5) m = R.pernas.pistao ? 'c' : (R.fofo ? 'b' : 'b');
    if (Math.abs(v) < 0.8 && u < -1) m = R.pernas.pistao ? 'c' : 'a';
    pinta(G, x, y, m, false, 3);
  }
  // olho e orelha girando junto
  const ox = Math.round(cx + 3.5 * Math.cos(ang - 1.2)), oy = Math.round(cy + 3.5 * Math.sin(ang - 1.2));
  pinta(G, ox, oy, R.pal.u ? 'u' : 'o', false, 3);
  const ex = Math.round(cx + 5 * Math.cos(ang + 2.2)), ey = Math.round(cy + 5 * Math.sin(ang + 2.2));
  pinta(G, ex, ey, 'e', false, 3); pinta(G, ex + (ex < cx ? -1 : 1), ey, 'e', false, 3);
  // listras de velocidade
  pinta(G, 3, 20, 'x', false, 9); pinta(G, 4, 20, 'x', false, 9); pinta(G, 2, 24, 'x', false, 9); pinta(G, 3, 24, 'x', false, 9);
}

// sombreamento: luz de cima à esquerda → borda de cima clara, borda de baixo/direita escura; longe = 1 tom abaixo
function tons(G, R) {
  const out = new Array(FW * FH).fill(null);
  const mat = i => G.m[i];
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const i = y * FW + x, m = mat(i); if (!m) continue;
    if (FIXOS[m] !== undefined) { out[i] = m; continue; }
    if (m === 'n' || m === 'u' || m === 'L') { out[i] = m; continue; }
    const igual = (xx, yy) => xx >= 0 && yy >= 0 && xx < FW && yy < FH && G.m[yy * FW + xx] === m;
    let t = 1;
    if (!R.plano) {
      if (!igual(x, y - 1)) t = 2;
      if (!igual(x, y + 1) || (!igual(x + 1, y) && igual(x - 1, y))) t = 0;
      if (!igual(x, y - 1) && !igual(x - 1, y) && igual(x + 1, y)) t = 2;
      if (R.fofo && R.fofo.includes(m) && t === 1 && (x * 2 + y * 3) % 5 === 0) t = 0;
    } else {
      if (!igual(x, y - 1)) t = 2; else if (!igual(x, y + 1)) t = 0;
    }
    if (G.longe[i]) t = Math.max(0, t - 1);
    out[i] = m + t;
  }
  // contorno externo (4 vizinhos)
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const i = y * FW + x; if (out[i]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < FW && yy < FH && G.m[yy * FW + xx] && G.m[yy * FW + xx] !== 'x' && out[yy * FW + xx] !== 'x#') { out[i] = 'x#'; break; }
    }
  }
  return out;
}
function corDe(R, k) {
  if (k === 'x#' || k === 'x') return CONTORNO;
  if (FIXOS[k]) return FIXOS[k];
  if (k === 'n') return R.pal.n; if (k === 'u') return R.pal.u || FIXOS.o; if (k === 'L') return R.pal.L || '#40e8ff';
  const m = k[0], t = +k[1];
  const p = R.pal[m] || R.pal.a;
  return p[t];
}

// ---------------- folha completa ----------------
const _grades = new Map();
// Devolve { w, h, px: Array<string|null> (cor hex por pixel), meta }
export function gradeCao(id) {
  if (_grades.has(id)) return _grades.get(id);
  const R = RACAS[id]; if (!R) return null;
  const W = FW * COLS, H = FH * LINHAS;
  const px = new Array(W * H).fill(null);
  const ps = poses(CHAO - R.torso[3] <= 4);
  // centraliza a raça pelo quadro parado 0
  const g0 = tons(compoe(R, ps[0][0]), R);
  let mn = 99, mx = -1; g0.forEach((v, i) => { if (v) { const x = i % FW; mn = Math.min(mn, x); mx = Math.max(mx, x); } });
  const sx = 16 - Math.round((mn + mx) / 2);
  ps.forEach((linha, ly) => linha.forEach((p, lx) => {
    const g = tons(compoe(R, p), R);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const v = g[y * FW + x]; if (!v) continue;
      const X = x + sx; if (X < 0 || X >= FW) continue;
      px[(ly * FH + y) * W + lx * FW + X] = corDe(R, v);
    }
  }));
  // meta: cabeça (para o ícone) e pescoço (para a coleira), em coords do quadro
  const [hx, hy] = R.cabeca.pos, hw = Math.max(...R.cabeca.px.map(s => s.length)), hh = R.cabeca.px.length;
  const meta = {
    cabeca: [hx + sx + Math.round(hw / 2), hy + Math.round(hh / 2) - 1],
    pescoco: [hx + sx + 2, hy + hh - 1],
    dyCorrer: ps[1].map(p => p.by), dyParado: ps[0].map(p => p.by),
  };
  const r = { w: W, h: H, px, meta };
  _grades.set(id, r);
  return r;
}
export const metaCao = id => (gradeCao(id) || {}).meta || null;

// Canvas da folha (cache). Só no navegador.
const _canvas = new Map();
export function folhaCanvas(id, cor) {
  const k = id + '|' + (cor || '');
  if (_canvas.has(k)) return _canvas.get(k);
  if (typeof document === 'undefined') return null;
  const G = gradeCao(id); if (!G) return null;
  const cv = document.createElement('canvas'); cv.width = G.w; cv.height = G.h;
  const g = cv.getContext('2d'), d = g.createImageData(G.w, G.h), a = d.data;
  const memo = {};
  const rgb = h => memo[h] || (memo[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  for (let i = 0; i < G.px.length; i++) {
    const c = G.px[i]; if (!c) continue;
    const v = rgb(cor || c); a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  _canvas.set(k, cv);
  return cv;
}
