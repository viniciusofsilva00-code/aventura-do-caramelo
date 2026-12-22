import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criaJogador, atualizaJogador, mundoDeMapa, moveCorpo, K, TILE } from '../js/fisica.js';

const DT = 1 / 60;
const nada = { esq: false, dir: false, pulo: false, puloP: false, acao: false, baixo: false };
const passo = (j, m, inp = {}, n = 1) => { let ev; for (let i = 0; i < n; i++) ev = atualizaJogador(j, { ...nada, ...inp }, m, DT); return ev; };

const plano = [
  '..........',
  '..........',
  '..........',
  '..........',
  '##########',
];

test('cai e para em cima do chão sólido', () => {
  const m = mundoDeMapa(plano);
  const j = criaJogador(20, 0);
  passo(j, m, {}, 120);
  assert.equal(j.noChao, true);
  assert.equal(j.y + j.h, 4 * TILE);
  assert.equal(j.vy, 0);
});

test('parede sólida bloqueia o movimento horizontal', () => {
  const m = mundoDeMapa(['.....#', '.....#', '######']);
  const j = criaJogador(20, 2);
  passo(j, m, { dir: true }, 120);
  assert.ok(j.x + j.w <= 5 * TILE + 0.001);
});

test('coyote time: ainda pula logo depois de sair da beirada', () => {
  const m = mundoDeMapa(['......', '......', '......', '......', '##....', '......', '......']);
  const j = criaJogador(4, 4 * TILE - 13);
  passo(j, m, {}, 2);
  assert.equal(j.noChao, true);
  // anda para fora da beirada
  let saiu = 0;
  for (let i = 0; i < 120 && j.noChao; i++) { passo(j, m, { dir: true }); saiu = i; }
  assert.equal(j.noChao, false, 'saiu da beirada');
  passo(j, m, { dir: true }, 2); // 2 quadros no ar (< 0,1 s)
  const ev = passo(j, m, { pulo: true, puloP: true });
  assert.equal(ev.pulou, true);
  assert.ok(j.vy < 0);
});

test('sem coyote depois de muito tempo no ar', () => {
  const m = mundoDeMapa(['......', '......', '......', '......', '......', '......', '......', '......', '......', '......']);
  const j = criaJogador(4, 0);
  j.pulosAr = 0; // sem pulo duplo disponível: só o coyote poderia pular
  passo(j, m, {}, 20);
  const ev = passo(j, m, { pulo: true, puloP: true });
  assert.equal(ev.pulou, false);
});

test('buffer de pulo: apertar pouco antes de aterrissar pula ao tocar o chão', () => {
  const m = mundoDeMapa(plano);
  const j = criaJogador(20, 4 * TILE - 13 - 6);
  j.vy = 200; j.noChao = false; j.coyote = 0;
  passo(j, m, { pulo: true, puloP: true }); // aperta no ar
  let pulou = false;
  for (let i = 0; i < 5; i++) { const ev = passo(j, m, { pulo: true }); if (ev.pulou) pulou = true; }
  assert.equal(pulou, true);
});

test('pulo variável: soltar cedo pula mais baixo', () => {
  const alt = (segura) => {
    const m = mundoDeMapa(['..........', ...Array(20).fill('..........'), '##########']);
    const j = criaJogador(20, 21 * TILE - 13);
    passo(j, m, {}, 2);
    passo(j, m, { pulo: true, puloP: true });
    let minY = j.y;
    for (let i = 0; i < 90; i++) { passo(j, m, { pulo: segura || i < 3 }); minY = Math.min(minY, j.y); }
    return 21 * TILE - 13 - minY;
  };
  assert.ok(alt(true) > alt(false) + 10);
});

test('wall-jump: pulo encostado na parede empurra para longe', () => {
  const m = mundoDeMapa(['.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '######']);
  const j = criaJogador(5 * TILE - 12, TILE);
  j.vy = 40; j.noChao = false; j.coyote = 0;
  passo(j, m, { dir: true }, 3);
  assert.equal(j.parede, 1);
  assert.equal(j.deslizando, true);
  const ev = passo(j, m, { dir: true, pulo: true, puloP: true });
  assert.equal(ev.wallJump, true);
  assert.ok(j.vx < 0 && j.vy < 0);
});

test('wall-slide limita a velocidade de queda', () => {
  const m = mundoDeMapa(['.....#', ...Array(30).fill('.....#'), '######']);
  const j = criaJogador(5 * TILE - 12, 0);
  passo(j, m, { dir: true }, 40);
  assert.ok(j.vy <= K.slideMax + 0.001);
});

test('one-way: atravessa subindo e para descendo', () => {
  const m = mundoDeMapa(['......', '......', '......', '------', '......', '......', '######']);
  const c = { x: 20, y: 4 * TILE, w: 12, h: 13, vx: 0, vy: -200 };
  moveCorpo(c, m, 0.2); // sobe atravessando
  assert.ok(c.y < 3 * TILE);
  c.vy = 120;
  let chao = false;
  for (let i = 0; i < 60 && !chao; i++) chao = moveCorpo(c, m, DT).chao;
  assert.equal(chao, true);
  assert.equal(c.y + c.h, 3 * TILE);
});

test('baixo + pulo atravessa a plataforma one-way', () => {
  const m = mundoDeMapa(['......', '......', '------', '......', '......', '######']);
  const j = criaJogador(20, 2 * TILE - 13);
  passo(j, m, {}, 3);
  assert.equal(j.noChao, true);
  passo(j, m, { baixo: true, pulo: true, puloP: true });
  passo(j, m, {}, 30);
  assert.ok(j.y > 2 * TILE);
});

test('cabeçada registra o bloco acima', () => {
  const m = mundoDeMapa(['......', '..?...', '......', '......', '######']);
  const j = criaJogador(2 * TILE + 2, 4 * TILE - 13);
  passo(j, m, {}, 2);
  let cab = [];
  for (let i = 0; i < 30; i++) { const ev = passo(j, m, { pulo: true, puloP: i === 0 }); if (ev.cabecas.length) cab = ev.cabecas; }
  assert.deepEqual(cab, [{ tx: 2, ty: 1 }]);
});

test('plataforma móvel carrega o jogador', () => {
  const p = { x: 16, y: 48, w: 48, h: 8, dx: 0, dy: 0 };
  const m = mundoDeMapa(['........', '........', '........', '........', '........', '........'], { plataformas: [p] });
  const j = criaJogador(24, 20);
  passo(j, m, {}, 60);
  assert.equal(j.y + j.h, 48);
  const x0 = j.x;
  p.dx = 1; p.x += 1;
  passo(j, m);
  assert.ok(Math.abs(j.x - (x0 + 1)) < 0.01);
});

// ---- pulo alcança os degraus das fases, ajuda na quina e pulo duplo ----
function paredeAlta(h) {
  const L = []; for (let y = 0; y < 14; y++) { let s = ''; for (let x = 0; x < 40; x++) s += (y === 13) ? '#' : (x >= 20 && y >= 13 - h) ? '#' : '.'; L.push(s); }
  return mundoDeMapa(L);
}
function tentaSubir(h, { correr = false, gap = 2, duplo = false } = {}) {
  const m = paredeAlta(h), j = criaJogador(TILE * 8, 13 * TILE - 13); let jf = -1;
  if (duplo) j.mods = { vel: 1, pulo: 1, pulosAr: 1 }; // cão com pulo extra
  for (let f = 0; f < 400; f++) {
    if (jf < 0 && j.noChao && (20 * TILE - (j.x + j.w)) <= gap) jf = f;
    const inp = { dir: true, acao: correr, pulo: jf >= 0, puloP: f === jf || (duplo && jf >= 0 && f === jf + 24), esq: false, baixo: false };
    atualizaJogador(j, inp, m, 1 / 60);
    if (j.noChao && j.x > 20 * TILE) return true;
  }
  return false;
}
test('pulo andando, colado na parede, sobe degrau de 4 blocos', () => {
  assert.ok(tentaSubir(3)); assert.ok(tentaSubir(4));
});
test('pulo duplo sobe degrau de 6 blocos', () => {
  assert.ok(!tentaSubir(6, { gap: 40 })); assert.ok(tentaSubir(6, { gap: 40, duplo: true }));
});
test('Caramelo (padrão) não pula no ar', () => {
  const m = paredeAlta(0), j = criaJogador(TILE * 5, 13 * TILE - 13);
  const p = (puloP) => atualizaJogador(j, { pulo: true, puloP }, m, 1 / 60);
  p(false); assert.ok(p(true).pulou);
  for (let i = 0; i < 15; i++) p(false);
  const d = p(true); assert.ok(!d.duplo && !d.pulou); assert.ok(j.vy > -200);
});
test('pulo extra (cão com pulosAr 1) só uma vez no ar e recarrega ao tocar o chão', () => {
  const m = paredeAlta(0), j = criaJogador(TILE * 5, 13 * TILE - 13); j.mods = { vel: 1, pulo: 1, pulosAr: 1 };
  const p = (puloP) => atualizaJogador(j, { pulo: true, puloP }, m, 1 / 60);
  p(false); assert.ok(j.noChao);
  assert.ok(p(true).pulou);
  for (let i = 0; i < 15; i++) p(false);
  const d = p(true); assert.ok(d.duplo); assert.ok(j.vy < 0);
  for (let i = 0; i < 10; i++) p(false);
  assert.ok(!p(true).duplo);
  for (let i = 0; i < 200 && !j.noChao; i++) p(false);
  assert.ok(j.noChao); p(true); for (let i = 0; i < 15; i++) p(false);
  assert.ok(p(true).duplo);
});
test('ajuda na quina: pé poucos px abaixo do topo ainda sobe', () => {
  const m = paredeAlta(2), j = criaJogador(20 * TILE - 12 - 0.5, 11 * TILE - 13 + 4); // pé 4px abaixo do topo
  j.vy = 20; j.vx = 80;
  for (let i = 0; i < 20; i++) atualizaJogador(j, { dir: true }, m, 1 / 60);
  assert.ok(j.x > 20 * TILE - 4 && j.y + j.h <= 11 * TILE + 0.01, `x=${j.x} pe=${j.y + j.h}`);
});

// ---- tiles novos (P3) ----
const chaoEm = (linhas) => mundoDeMapa(linhas.map(l => l.split('')));

test('d, X, i e S são sólidos; v não é', () => {
  const m = mundoDeMapa(['dXiSv']);
  assert.equal(m.solido(0, 0), true); assert.equal(m.solido(1, 0), true);
  assert.equal(m.solido(2, 0), true); assert.equal(m.solido(3, 0), true);
  assert.equal(m.solido(4, 0), false);
  assert.equal(m.tile(4, 0), 'v');
});

test('fresta t: bloqueia hitbox alta (13) e deixa passar hitbox baixa (≤10)', () => {
  const linhas = ['..........', '....t.....', '##########'];
  const alto = criaJogador(10, 2 * TILE - 13);
  passo(alto, mundoDeMapa(linhas), { dir: true }, 120);
  assert.ok(alto.x + alto.w <= 4 * TILE + 0.001, `alto parou: ${alto.x}`);
  const baixo = criaJogador(10, 2 * TILE - 9); baixo.h = 9; baixo.mods = { h: 9 };
  passo(baixo, mundoDeMapa(linhas), { dir: true }, 120);
  assert.ok(baixo.x > 5 * TILE, `baixo passou: ${baixo.x}`);
});

test('gelo i: escorrega mais que o chão normal', () => {
  const desliza = (ch) => {
    const m = mundoDeMapa(['.'.repeat(40), '.'.repeat(40), ch.repeat(40)]);
    const j = criaJogador(20, 2 * TILE - 13);
    passo(j, m, { dir: true, acao: true }, 60);
    const x0 = j.x; passo(j, m, {}, 60); return j.x - x0;
  };
  assert.ok(desliza('i') > desliza('#') * 2, `${desliza('i')} vs ${desliza('#')}`);
});

test('sino S: encostar gera evento sino com o tile', () => {
  const m = mundoDeMapa(['......', '....S.', '######']);
  const j = criaJogador(20, 2 * TILE - 13);
  let achou = null;
  for (let i = 0; i < 90 && !achou; i++) { const ev = passo(j, m, { dir: true }); if (ev.sino.length) achou = ev.sino[0]; }
  assert.deepEqual(achou, { tx: 4, ty: 1 });
});

test('sem poder: vento v não levanta e eventos novos vêm vazios', () => {
  const m = mundoDeMapa(['.....', 'vvvvv', 'vvvvv', 'vvvvv', '#####']);
  const j = criaJogador(20, 0);
  const ev = passo(j, m, { pulo: true }, 60);
  assert.equal(j.noChao, true);
  assert.deepEqual(ev.cava, []); assert.deepEqual(ev.quebra, []); assert.deepEqual(ev.congela, []);
  assert.equal(ev.nuvem, null); assert.equal(ev.trovao, null); assert.equal(ev.superPulo, false);
});
