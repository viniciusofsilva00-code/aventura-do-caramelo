import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../js/audio.js';

const NOMES = ['titulo', 'mapa', 'quintal', 'praia', 'caverna', 'cidade', 'fabrica', 'chefe', 'vitoria', 'gameover'];
const SFXS = ['jump','bone','stomp','bump','sprout','power','hurt','die','clear','life','bark','pause',
  'spring','splash','crumble','checkpoint','golden','throw','coin1up','bossHit','bossDie','mapMove','enter','select'];

test('todas as músicas existem e têm tamanho válido', () => {
  for (const n of NOMES) {
    const S = A.SONGS[n];
    assert.ok(S, n);
    assert.ok(S.L.length >= 32 && S.L.length <= 64, `${n} lead ${S.L.length}`);
    assert.equal(S.B.length, S.L.length, `${n} baixo`);
    assert.ok(S.bpm > 40 && S.bpm < 220);
  }
});
test('notas e bateria válidas', () => {
  for (const n of NOMES) {
    const S = A.SONGS[n];
    for (const tok of [...S.L, ...S.B]) {
      if (tok === '-' || tok === '.') continue;
      assert.ok(A.noteHz(tok) > 0, `${n}: nota inválida ${tok}`);
    }
    assert.match(S.drum, /^[khs-]+$/, n);
  }
});
test('SFX são funções e não quebram sem contexto', () => {
  for (const k of SFXS) { assert.equal(typeof A.SFX[k], 'function', k); A.SFX[k](); }
});
test('API sem AudioContext', () => {
  assert.equal(typeof A.mudo(), 'boolean');
  assert.equal(A.alternaMudo(), true);
  assert.equal(A.mudo(), true);
  assert.equal(A.alternaMudo(), false);
  for (const n of NOMES) A.tocaMusica(n);
  A.atualizaMusica(); A.paraMusica();
  assert.equal(A.audioOn(), false);
});
