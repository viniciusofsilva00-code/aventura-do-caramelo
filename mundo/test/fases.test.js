import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FASES, MUNDOS, LEGENDA } from '../js/fases.js';

const ORDEM = ['1-1', '1-2', '1-3', '1-C', '2-1', '2-2', '2-3', '2-4', '2-C', '3-1', '3-2', '3-3', '3-C',
  '4-1', '4-2', '4-3', '4-C', '5-1', '5-2', '5-C'];
const conta = (mapa, ch) => mapa.join('').split(ch).length - 1;

test('ids unicos e na ordem combinada', () => {
  assert.deepEqual(FASES.map((f) => f.id), ORDEM);
});

test('5 mundos com tema e todas as fases apontam para um mundo existente', () => {
  assert.equal(MUNDOS.length, 5);
  for (const f of FASES) assert.ok(MUNDOS.some((m) => m.n === f.mundo && m.tema === f.tema), f.id);
});

for (const f of FASES) {
  test(`fase ${f.id}`, () => {
    const m = f.mapa;
    assert.ok(m.length >= 15 && m.length <= 30, 'altura entre 15 e 30');
    const w = m[0].length;
    for (const linha of m) assert.equal(linha.length, w, 'todas as linhas com a mesma largura');
    if (f.chefe) assert.ok(w >= 40 && w <= 60, 'arena de chefe 40..60');
    else assert.ok(w >= 150 && w <= 260, 'largura 150..260');
    for (const ch of m.join('')) assert.ok(LEGENDA.includes(ch), `caractere invalido ${ch}`);
    assert.equal(conta(m, 'P'), 1, '1 P');
    assert.equal(conta(m, 'G'), 1, '1 G');
    const dourados = conta(m, '*');
    if (f.chefe) assert.ok(dourados === 0 || dourados === 3, 'chefe: 0 ou 3 dourados');
    else assert.equal(dourados, 3, '3 dourados');
    assert.equal(conta(m, 'K') > 0, f.chefe, 'K so em fase de chefe');
    if (f.chefe) assert.equal(f.musica, 'chefe');
    // inimigos de chao, checkpoint, P e G apoiados em algo solido
    for (let y = 0; y < m.length - 1; y++) {
      for (let x = 0; x < w; x++) {
        if ('grsaecKPCG'.includes(m[y][x])) {
          assert.ok('#B=?!-FHV<>R^'.includes(m[y + 1][x]), `${m[y][x]} sem chao em ${x},${y}`);
        }
      }
    }
  });
}

test('lore: toda fase tem historia curta e todo mundo tem intro e vilao', () => {
  for (const f of FASES) {
    assert.ok(Array.isArray(f.historia) && f.historia.length >= 1 && f.historia.length <= 2, f.id);
    for (const l of f.historia) assert.ok(l.trim() && l.length <= 60, `${f.id}: ${l}`);
  }
  for (const m of MUNDOS) assert.ok(m.intro && m.vilao, `mundo ${m.n}`);
});

test('lore: toda fase de chefe tem dialogo (3+ falas) e revelacao', () => {
  for (const f of FASES.filter((x) => x.chefe)) {
    for (const campo of ['dialogo', 'revelacao']) {
      const d = f[campo];
      assert.ok(Array.isArray(d) && d.length >= (campo === 'dialogo' ? 3 : 1), `${f.id} ${campo}`);
      for (const fala of d) assert.ok(typeof fala.quem === 'string' && fala.txt && fala.txt.length <= 140, `${f.id}: ${fala.txt}`);
    }
  }
  const fim = FASES.find((f) => f.id === '5-C').revelacao.map((d) => d.txt).join(' ');
  assert.ok(fim.includes('Tarde demais para mim. Não para você.'));
});
