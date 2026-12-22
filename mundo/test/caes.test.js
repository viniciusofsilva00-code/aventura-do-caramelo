import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criaJogador, atualizaJogador, mundoDeMapa } from '../js/fisica.js';
import { CAES, caoAtual, escolheCao, liberados, liberaTodosCaes, checaLiberacoes, mods, resetaCaes } from '../js/caes.js';

const DT = 1 / 60;
const nada = { esq: false, dir: false, pulo: false, puloP: false, acao: false, baixo: false };
const passo = (j, m, inp = {}, n = 1) => { let ev; for (let i = 0; i < n; i++) ev = atualizaJogador(j, { ...nada, ...inp }, m, DT); return ev; };
const ceu = Array.from({ length: 30 }, () => '.'.repeat(40));
const mundoAlto = () => mundoDeMapa([...ceu, '#'.repeat(40)]);
const modsDe = id => CAES.find(c => c.id === id).mods;

function contaPulos(j, m) {
  let n = 0;
  passo(j, m, {}, 60); // assenta no chão
  for (let k = 0; k < 4; k++) {
    if (passo(j, m, { pulo: true, puloP: true }).pulou) n++;
    passo(j, m, { pulo: true }, 12);
  }
  return n;
}

test('7 cães com id, nome, raça, cores e mods', () => {
  assert.equal(CAES.length, 7);
  for (const c of CAES) { assert.ok(c.id && c.nome && c.raca && c.cor && c.cor2 && c.detalhe); assert.ok(c.mods); }
});

test('Floquinho tem pulo triplo; Caramelo (padrão) só o pulo normal', () => {
  const m = mundoAlto();
  const a = criaJogador(100, 30 * 16 - 13);
  assert.equal(contaPulos(a, m), 1);
  const c = criaJogador(100, 30 * 16 - 13); c.mods = modsDe('caramelo');
  assert.equal(contaPulos(c, m), 1);
  const b = criaJogador(100, 30 * 16 - 13); b.mods = modsDe('floquinho');
  assert.equal(contaPulos(b, m), 3);
});

test('Paçoca corre mais rápido que o Caramelo', () => {
  const m = mundoAlto();
  const a = criaJogador(20, 30 * 16 - 13), b = criaJogador(20, 30 * 16 - 13);
  b.mods = modsDe('pacoca');
  passo(a, m, { dir: true, acao: true }, 90); passo(b, m, { dir: true, acao: true }, 90);
  assert.ok(b.x > a.x + 20, `${b.x} > ${a.x}`);
});

test('Pipoca pula mais alto', () => {
  const m = mundoAlto();
  const alt = mods => { const j = criaJogador(100, 30 * 16 - 13); j.mods = mods; passo(j, m, {}, 30); const y0 = j.y; let min = y0; passo(j, m, { pulo: true, puloP: true }); for (let i = 0; i < 60; i++) { passo(j, m, { pulo: true }); min = Math.min(min, j.y); } return y0 - min; };
  assert.ok(alt(modsDe('pipoca')) > alt(undefined) + 10);
});

test('liberação: começa com 3, chefe 1-C libera Floquinho, 30 dourados libera Parafuso', () => {
  resetaCaes();
  assert.deepEqual(liberados().sort(), ['caramelo', 'pacoca', 'pipoca']);
  assert.equal(escolheCao('trovao'), false);
  assert.equal(caoAtual().id, 'caramelo');
  const novos = checaLiberacoes({ concluidas: { '1-1': true, '1-C': true }, dourados: {} });
  assert.deepEqual(novos.map(c => c.id), ['floquinho']);
  assert.deepEqual(checaLiberacoes({ concluidas: { '1-C': true }, dourados: {} }), []);
  const dourados = {}; for (let i = 0; i < 10; i++) dourados['f' + i] = [true, true, true];
  assert.deepEqual(checaLiberacoes({ concluidas: {}, dourados }).map(c => c.id), ['parafuso']);
  assert.equal(escolheCao('floquinho'), true);
  assert.equal(caoAtual().id, 'floquinho');
  assert.equal(mods().pulosAr, 2);
});

test('liberaTodosCaes libera os 7', () => {
  resetaCaes();
  liberaTodosCaes();
  assert.equal(liberados().length, 7);
});

// ---- poderes embutidos (P3) ----
const comCao = (id, x, y, linhas) => { const j = criaJogador(x, y); j.mods = modsDe(id); return j; };
const grade = linhas => mundoDeMapa(linhas.map(l => l.split('')));

test('cada cão tem um poder em mods.poder', () => {
  const p = Object.fromEntries(CAES.map(c => [c.id, c.mods.poder]));
  assert.deepEqual(p, { caramelo: 'planador', pacoca: 'cavar', pipoca: 'bola', floquinho: 'nuvem', trovao: 'trovao', nevasca: 'arranque', parafuso: 'mola' });
});

test('Caramelo: segurar PULO caindo plana (cai bem mais devagar)', () => {
  const m = mundoAlto();
  const queda = (id, pulo) => { const j = comCao(id, 100, 0); passo(j, m, { pulo }, 40); return j.y; };
  assert.ok(queda('caramelo', true) < queda('caramelo', false) - 60);
  const j = comCao('caramelo', 100, 0); passo(j, m, { pulo: true }, 40);
  assert.equal(j.planando, true); assert.ok(j.vy <= 60.001);
  // outro cão não plana
  assert.ok(Math.abs(queda('pipoca', true) - queda('pipoca', false)) < 1);
});

test('Caramelo planando sobe no vento v; sem planar, não', () => {
  const linhas = [...Array.from({ length: 10 }, () => '.'.repeat(20)), ...Array.from({ length: 10 }, () => 'v'.repeat(20)), '#'.repeat(20)];
  const a = comCao('caramelo', 100, 12 * 16); passo(a, mundoDeMapa(linhas), { pulo: true }, 60);
  assert.ok(a.y < 12 * 16 - 16, `subiu: ${a.y}`);
  const b = comCao('caramelo', 100, 12 * 16); passo(b, mundoDeMapa(linhas), {}, 60);
  assert.equal(b.noChao, true);
});

test('Caramelo continua sem pulo no ar', () => {
  assert.equal(modsDe('caramelo').pulosAr, 0);
});

test('Paçoca: hitbox baixa (9), rápida, pulo menor; cava terra fofa d segurando AÇÃO', () => {
  const md = modsDe('pacoca');
  assert.equal(md.h, 9); assert.ok(md.vel >= 1.3); assert.ok(md.pulo < 1);
  const m = grade(['..........', '....d.....', '##########']);
  const j = comCao('pacoca', 40, 2 * 16 - 13);
  passo(j, m, {}, 5);
  assert.equal(j.h, 9); assert.equal(j.y + j.h, 32);
  let cava = [];
  for (let i = 0; i < 60 && !cava.length; i++) cava = passo(j, m, { dir: true, acao: true }).cava;
  assert.deepEqual(cava, [{ tx: 4, ty: 1 }]);
  // sem segurar AÇÃO não cava
  const k = comCao('pacoca', 40, 2 * 16 - 13); let n = 0;
  for (let i = 0; i < 60; i++) n += passo(k, m, { dir: true }).cava.length;
  assert.equal(n, 0);
});

test('Paçoca passa na fresta t', () => {
  const m = mundoDeMapa(['..........', '....t.....', '##########']);
  const j = comCao('pacoca', 10, 2 * 16 - 13);
  passo(j, m, { dir: true }, 120);
  assert.ok(j.x > 5 * 16);
});

test('Pipoca: BAIXO correndo vira bola (h 10, mais rápida), passa na fresta e quebra X', () => {
  const m = mundoAlto();
  const j = comCao('pipoca', 20, 30 * 16 - 13);
  passo(j, m, { dir: true, acao: true }, 30);
  passo(j, m, { dir: true, acao: true, baixo: true }, 2);
  assert.equal(j.bola, true); assert.equal(j.h, 10);
  passo(j, m, { dir: true, acao: true, baixo: true }, 60);
  assert.ok(Math.abs(j.vx) > 158 * 1.2, `vx ${j.vx}`);
  passo(j, m, {}, 2);
  assert.equal(j.bola, false); assert.equal(j.h, 13);
  // parede rachada
  const w = grade(['..............', '..........X...', '##############']);
  const b = comCao('pipoca', 10, 2 * 16 - 13); let q = [];
  for (let i = 0; i < 120 && !q.length; i++) q = passo(b, w, { dir: true, acao: true, baixo: i > 20 }).quebra;
  assert.deepEqual(q, [{ tx: 10, ty: 1, tile: 'X' }]);
  // sem bola, encostar no X não quebra
  const c = comCao('pipoca', 10, 2 * 16 - 13); let n = 0;
  for (let i = 0; i < 120; i++) n += passo(c, w, { dir: true, acao: true }).quebra.length;
  assert.equal(n, 0);
});

test('Pipoca: bola presa na fresta não desenrola; mola 1,3× só em bola', async () => {
  const { fatorMola } = await import('../js/fisica.js');
  const m = mundoDeMapa(['..........', '..ttttt...', '##########']);
  const j = comCao('pipoca', 4, 2 * 16 - 13);
  passo(j, m, { dir: true, acao: true }, 8);
  passo(j, m, { dir: true, acao: true, baixo: true }, 25);
  assert.ok(j.x > 2 * 16 && j.x < 6 * 16, `dentro: ${j.x}`);
  passo(j, m, {}, 1);
  assert.equal(j.bola, true); assert.equal(j.h, 10);
  assert.equal(fatorMola(j), 1.3);
  assert.equal(fatorMola(comCao('pipoca', 0, 0)), 1);
  assert.equal(fatorMola(criaJogador(0, 0)), 1);
});

test('Floquinho: cada pulo no ar gera evento nuvem (x, y)', () => {
  const m = mundoAlto();
  const j = comCao('floquinho', 100, 30 * 16 - 13);
  passo(j, m, {}, 10);
  passo(j, m, { pulo: true, puloP: true }); passo(j, m, { pulo: true }, 12);
  const ev = passo(j, m, { pulo: true, puloP: true });
  assert.equal(ev.duplo, true);
  assert.ok(ev.nuvem && Math.abs(ev.nuvem.x - (j.x + j.w / 2)) < 4 && Math.abs(ev.nuvem.y - (j.y + j.h)) < 8);
  const n = criaJogador(100, 30 * 16 - 13); n.mods = { ...modsDe('pipoca'), pulosAr: 1 };
  passo(n, m, {}, 10); passo(n, m, { pulo: true, puloP: true }); passo(n, m, { pulo: true }, 12);
  assert.equal(passo(n, m, { pulo: true, puloP: true }).nuvem, null);
});

test('Trovão: segurar AÇÃO carrega; soltar cheio emite trovao com alcance 2×', () => {
  const m = mundoAlto();
  const j = comCao('trovao', 100, 30 * 16 - 13);
  passo(j, m, {}, 5);
  passo(j, m, { acao: true }, 20);
  assert.ok(j.carga > 0 && j.carga < 1);
  passo(j, m, { acao: true }, 40);
  assert.equal(j.carga, 1);
  const ev = passo(j, m, {});
  assert.ok(ev.trovao); assert.equal(ev.trovao.dir, 1);
  assert.equal(ev.trovao.alcance, 34 * modsDe('trovao').latido * 2);
  assert.equal(j.carga, 0);
  // soltar antes de encher não emite
  passo(j, m, { acao: true }, 10);
  assert.equal(passo(j, m, {}).trovao, null);
});

test('Nevasca: AÇÃO arranca a ~260 px/s por ~0,25 s com recarga', () => {
  const m = mundoAlto();
  const j = comCao('nevasca', 100, 30 * 16 - 13);
  passo(j, m, {}, 5);
  const x0 = j.x;
  passo(j, m, { acao: true }); passo(j, m, { acao: true }, 14);
  assert.ok(j.x - x0 > 260 * 0.25 * 0.85, `andou ${j.x - x0}`);
  passo(j, m, {}, 2);
  const v = Math.abs(j.vx); passo(j, m, { acao: true }, 2);
  assert.ok(j.dashT <= 0 && Math.abs(j.vx) <= v + 1, 'em recarga não arranca');
});

test('Nevasca: arrancada sobre a água congela (evento) e ela atravessa; não escorrega no gelo', () => {
  const linhas = ['....................', '....................', '###www##############', '####################'].map(l => l.split(''));
  const m = mundoDeMapa(linhas);
  const j = comCao('nevasca', 20, 2 * 16 - 13);
  passo(j, m, {}, 5);
  const gelados = [];
  for (let i = 0; i < 40; i++) {
    const ev = passo(j, m, { dir: true, acao: i === 0 });
    for (const t of ev.congela) { gelados.push(t); linhas[t.ty][t.tx] = 'i'; } // a fase troca w→i
  }
  assert.ok(gelados.length >= 3);
  assert.ok(gelados.every(t => t.ty === 2));
  assert.equal(j.naAgua, false);
  // gelo: nevasca para tão rápido quanto no chão normal
  const g = mundoDeMapa(['.'.repeat(40), '.'.repeat(40), 'i'.repeat(40)]);
  const n = comCao('nevasca', 20, 2 * 16 - 13);
  passo(n, g, { dir: true }, 60); const x0 = n.x; passo(n, g, {}, 60);
  assert.ok(n.x - x0 < 20, `deslizou ${n.x - x0}`);
});

test('Parafuso: BAIXO parado carrega; PULO dá super pulo (~1,6× de altura)', () => {
  const m = mundoAlto();
  const alt = carrega => {
    const j = comCao('parafuso', 100, 30 * 16 - 13); passo(j, m, {}, 10);
    if (carrega) passo(j, m, { baixo: true }, 40);
    const y0 = j.y; let min = y0;
    const ev = passo(j, m, { pulo: true, puloP: true, baixo: carrega });
    for (let i = 0; i < 80; i++) { passo(j, m, { pulo: true }); min = Math.min(min, j.y); }
    return { h: y0 - min, ev };
  };
  const n = alt(false), s = alt(true);
  assert.equal(s.ev.superPulo, true); assert.equal(n.ev.superPulo, false);
  assert.ok(s.h > n.h * 1.45, `${s.h} vs ${n.h}`);
});

test('Parafuso: pesado, afunda na água e anda no fundo (não nada)', () => {
  const linhas = ['....................', ...Array.from({ length: 6 }, () => 'wwwwwwwwwwwwwwwwwwww'), '####################'];
  const m = mundoDeMapa(linhas);
  const j = comCao('parafuso', 100, 0);
  let nadou = false;
  for (let i = 0; i < 180; i++) nadou ||= passo(j, m, { puloP: i % 10 === 0, pulo: true }).nadou;
  assert.equal(nadou, false);
  passo(j, m, {}, 60);
  assert.equal(j.noChao, true); assert.equal(j.y + j.h, 7 * 16);
  const x0 = j.x; passo(j, m, { dir: true }, 30);
  assert.ok(j.x > x0 + 10);
  assert.equal(modsDe('parafuso').imuneEspinho, true);
});

test('Nevasca: a arrancada também sai de dentro da água (não afunda no lago)', () => {
  const linhas = [...Array.from({ length: 8 }, () => '.'.repeat(30)), ...Array.from({ length: 4 }, () => 'w'.repeat(30)), '#'.repeat(30)];
  const m = mundoDeMapa(linhas.map(l => l.split('')));
  const j = comCao('nevasca', 80, 8 * 16 + 4);
  passo(j, m, {}, 3);
  assert.equal(j.naAgua, true);
  const ev = passo(j, m, { acao: true, dir: true });
  assert.equal(ev.arranque, true);
});
