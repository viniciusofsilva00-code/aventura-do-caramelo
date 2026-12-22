import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { estado, reinicia, faseLiberada, NOS, CAMINHOS, totalDourados,
  concluiFase, liberaTudo, caminhoAberto, salva, carrega } from '../js/estado.js';

beforeEach(() => { liberaTudo(false); reinicia(); });

test('só a 1-1 começa liberada', () => {
  assert.equal(faseLiberada('1-1'), true);
  assert.equal(faseLiberada('1-2'), false);
  assert.equal(faseLiberada('5-C'), false);
});

test('concluir uma fase libera a seguinte', () => {
  estado.concluidas['1-1'] = true;
  assert.equal(faseLiberada('1-2'), true);
  assert.equal(faseLiberada('1-3'), false);
});

test('2-2 abre 2-3 e o atalho secreto 3-1', () => {
  estado.concluidas['2-2'] = true;
  assert.equal(faseLiberada('2-3'), true);
  assert.equal(faseLiberada('3-1'), true);
  assert.equal(faseLiberada('3-2'), false);
});

test('id inexistente nunca é liberado', () => {
  assert.equal(faseLiberada('9-9'), false);
});

test('liberaTudo libera todas', () => {
  liberaTudo(true);
  for (const id in NOS) assert.equal(faseLiberada(id), true, id);
  assert.ok(CAMINHOS.every(caminhoAberto));
});

test('grafo consistente: todo caminho liga nós existentes e todo nó é alcançável', () => {
  for (const c of CAMINHOS) { assert.ok(NOS[c.de], c.de); assert.ok(NOS[c.para], c.para); }
  for (const id in NOS) estado.concluidas[id] = true;
  for (const id in NOS) assert.equal(faseLiberada(id), true);
});

test('caminho só aparece depois de concluir a origem', () => {
  const c = CAMINHOS.find(c => c.de === '1-1');
  assert.equal(caminhoAberto(c), false);
  estado.concluidas['1-1'] = true;
  assert.equal(caminhoAberto(c), true);
});

test('totalDourados conta e concluiFase não perde dourados', () => {
  concluiFase('1-1', [true, false, true]);
  concluiFase('1-1', [false, true, false]);
  assert.deepEqual(estado.dourados['1-1'], [true, true, true]);
  concluiFase('1-2', [true]);
  assert.equal(totalDourados(), 4);
});

test('salva/carrega sem localStorage não quebra', () => {
  assert.equal(salva(), false);
  assert.equal(carrega(), false);
});

test('salva/carrega com localStorage fake', () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
  try {
    estado.concluidas['1-1'] = true; estado.vidas = 3; estado.posMapa = '1-2';
    salva();
    estado.concluidas = {}; estado.vidas = 5;
    assert.equal(carrega(), true);
    assert.equal(estado.vidas, 3);
    assert.equal(estado.concluidas['1-1'], true);
    assert.equal(estado.posMapa, '1-2');
  } finally { delete globalThis.localStorage; }
});
