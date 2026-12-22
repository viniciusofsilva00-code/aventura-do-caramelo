import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradeCao, RACAS_IDS, FW, FH } from '../js/caesPixel.js';

const silhueta = (G, lx, ly) => { let s = ''; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) s += G.px[(ly * FH + y) * G.w + lx * FW + x] ? 1 : 0; return s; };

test('7 raças geram folha 6×12 de 33×32', () => {
  assert.equal(RACAS_IDS.length, 7);
  for (const id of RACAS_IDS) { const G = gradeCao(id); assert.equal(G.w, FW * 6); assert.equal(G.h, FH * 12); }
});
test('parado e correr: pés na linha 31, sem vazar do quadro', () => {
  for (const id of RACAS_IDS) {
    const G = gradeCao(id);
    for (const [ly, n] of [[0, 4], [1, 6]]) for (let lx = 0; lx < n; lx++) {
      const s = silhueta(G, lx, ly); assert.ok(s.includes('1'), `${id} ${ly}/${lx} vazio`);
      if (ly === 0) assert.ok(s.slice(31 * FW).includes('1'), `${id} pés fora da linha 31`);
      for (let y = 0; y < FH; y++) assert.ok(s[y * FW] === '0' && s[y * FW + FW - 1] === '0', `${id} encosta na borda`);
    }
  }
});
test('cada raça tem silhueta própria', () => {
  const vistas = new Set(RACAS_IDS.map(id => silhueta(gradeCao(id), 0, 0)));
  assert.equal(vistas.size, 7);
});
test('raça desconhecida devolve null', () => assert.equal(gradeCao('gato'), null));
