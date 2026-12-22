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

import { existsSync } from 'node:fs';
const DIR = new URL('../audio/', import.meta.url);
test('efeitos em arquivo existem (ogg e mp3) e têm reserva sintetizada', () => {
  for (const n of A.COM_ARQUIVO) {
    assert.equal(typeof A.SFX[n], 'function', n);
    for (const ext of ['ogg', 'mp3']) assert.ok(existsSync(new URL(`sfx/${n}.${ext}`, DIR)), `${n}.${ext}`);
  }
  for (const n of ['feitico', 'portal', 'pocao', 'pagina', 'chefeAcorda', 'gameover']) A.SFX[n]();
});
test('trilhas em arquivo: uma por mundo + título, mapa, chefe, vitória, game over', () => {
  for (const k of ['titulo', 'mapa', 'chefe', 'mundo1', 'mundo2', 'mundo3', 'mundo4', 'mundo5', 'vitoria', 'gameover']) {
    assert.ok(A.FAIXAS[k], k);
    assert.ok(existsSync(new URL(`musica/${k}.mp3`, DIR)), k);
  }
  // nomes genéricos e antigos são aceitos sem AudioContext/Audio
  for (const n of ['mundo1', 'mundo5', 'quintal', 'fabrica']) A.tocaMusica(n);
  A.atualizaMusica(); A.paraMusica();
});
