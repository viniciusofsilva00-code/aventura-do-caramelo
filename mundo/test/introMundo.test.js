import { test } from 'node:test';
import assert from 'node:assert/strict';
import { introDoMapa } from '../js/introMundo.js';

const FASES = [
  { id: '1-1', mundo: 1 }, { id: '1-C', mundo: 1, chefe: true },
  { id: '5-1', mundo: 5 }, { id: '5-C', mundo: 5, chefe: true },
];

test('save antigo no 5-C abrindo o mapa: mostra o mundo 5 e marca 1-4 como vistos', () => {
  const r = introDoMapa({ d: {}, posMapa: '5-C', fases: FASES, vistos: [] });
  assert.equal(r.mostrar, 5);
  assert.deepEqual(r.vistos, [1, 2, 3, 4]);
});

test('mundo atual já visto: não mostra nada', () => {
  const r = introDoMapa({ d: {}, posMapa: '5-1', fases: FASES, vistos: [1, 2, 3, 4, 5] });
  assert.equal(r.mostrar, null);
});

test('venceu o chefe: mostra o próximo mundo', () => {
  const r = introDoMapa({ d: { id: '1-C', venceu: true }, posMapa: '1-C', fases: FASES, vistos: [1] });
  assert.equal(r.mostrar, 2);
  assert.deepEqual(r.vistos, [1]);
});

test('jogo novo: mostra o mundo 1', () => {
  const r = introDoMapa({ d: {}, posMapa: '1-1', fases: FASES, vistos: [] });
  assert.equal(r.mostrar, 1);
  assert.deepEqual(r.vistos, []);
});
