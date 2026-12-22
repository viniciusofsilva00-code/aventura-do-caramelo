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
