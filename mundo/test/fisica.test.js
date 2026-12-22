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
