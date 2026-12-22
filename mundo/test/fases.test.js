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
          assert.ok('#B=?!-FHV<>R^dXiSt'.includes(m[y + 1][x]), `${m[y][x]} sem chao em ${x},${y}`);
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

// ---------- segredos de cão (P5) ----------
const CAES = ['caramelo', 'pacoca', 'pipoca', 'floquinho', 'trovao', 'nevasca', 'parafuso'];
const NORMAIS = FASES.filter((f) => !f.chefe);

// BFS simplificado do Caramelo SEM poderes: pulo de até 4 tiles (9 na mola R, 8 no elevador V),
// alcance de 7 tiles (10 na mola ou na plataforma H), nado livre na água, subida em parede (wall-jump).
// Fresta t, terra d, parede X, gelo i, sino S e portão | contam como sólidos; ^, L e água sobre ácido matam.
const SOLIDO = new Set('#B=?!<>RdXiSt|'.split(''));
const PISA = new Set('#B=?!<>RdXiS-HVF'.split(''));
function alcancaveis(m) {
  const W = m[0].length, A = m.length;
  const at = (x, y) => (x < 0 || x >= W ? 'B' : y < 0 || y >= A ? '.' : m[y][x]);
  const livre = (x, y) => {
    if (y < 0 || y >= A) return false;
    const c = at(x, y);
    if (c === 'w' && at(x, y + 1) === 'L') return false;
    return !SOLIDO.has(c) && c !== '^' && c !== 'L';
  };
  const pisa = (x, y) => livre(x, y) && (PISA.has(at(x, y + 1)) || at(x, y) === 'w');
  const parede = (x, y) => livre(x, y) && y < A - 1 && (SOLIDO.has(at(x - 1, y)) || SOLIDO.has(at(x + 1, y)));
  const caminho = (x, y, tx, ty, py) => {
    for (let yy = y; yy >= py; yy--) if (!livre(x, yy)) return false;
    const s = Math.sign(tx - x);
    for (let xx = x; xx !== tx; xx += s) if (!livre(xx, py)) return false;
    for (let yy = py; yy <= ty; yy++) if (!livre(tx, yy)) return false;
    return true;
  };
  const vis = new Set(), fila = [];
  const add = (x, y) => { const k = y * W + x; if (!vis.has(k)) { vis.add(k); fila.push([x, y]); } };
  m.forEach((l, y) => { const x = l.indexOf('P'); if (x >= 0) add(x, y); });
  for (let i = 0; i < fila.length; i++) {
    const [x, y] = fila[i];
    const baixo = at(x, y + 1), agua = at(x, y) === 'w';
    if (agua) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (livre(x + dx, y + dy)) add(x + dx, y + dy);
    if (parede(x, y) && livre(x, y - 1)) add(x, y - 1);
    if (!pisa(x, y) && !agua && livre(x, y + 1)) add(x, y + 1);
    if (!(pisa(x, y) || parede(x, y))) continue;
    const J = baixo === 'R' ? 9 : baixo === 'V' ? 8 : 4;
    const DX = baixo === 'H' || baixo === 'R' ? 10 : 7;
    for (let dx = -DX - 5; dx <= DX + 5; dx++) {
      for (let ty = Math.max(0, y - J); ty < Math.min(A, y + 11); ty++) {
        const tx = x + dx;
        if (Math.abs(dx) > DX + Math.max(0, Math.floor((ty - y) / 2))) continue;
        if (!(pisa(tx, ty) || parede(tx, ty))) continue;
        for (let py = Math.min(y, ty); py >= y - J; py--) if (caminho(x, y, tx, ty, py)) { add(tx, ty); break; }
      }
    }
  }
  return (x, y) => vis.has(y * W + x);
}
const acha = (m, ch) => { const r = []; m.forEach((l, y) => [...l].forEach((c, x) => { if (c === ch) r.push([x, y]); })); return r; };

test('legenda inclui os tiles novos dos poderes', () => {
  for (const ch of 'dtXviS') assert.ok(LEGENDA.includes(ch), ch);
});

for (const f of NORMAIS) {
  test(`segredos ${f.id}`, () => {
    const m = f.mapa, W = m[0].length, A = m.length;
    assert.ok(Array.isArray(f.segredos) && f.segredos.length >= 1 && f.segredos.length <= 2, '1 ou 2 segredos');
    for (const s of f.segredos) {
      assert.ok(CAES.includes(s.cao), `cão desconhecido ${s.cao}`);
      assert.ok(s.x >= 0 && s.x < W && s.y >= 0 && s.y < A, 'placa dentro do mapa');
      assert.ok(!'#B=?!<>RdXiSt|^L'.includes(m[s.y][s.x]), `placa ${s.cao} em célula livre`);
      assert.ok('#B=?!<>dXiS-^'.includes(m[s.y + 1]?.[s.x]), `placa ${s.cao} apoiada no chão`);
    }
    assert.ok(Array.isArray(f.props) && f.props.length >= 3, 'props narrativos');
    for (const p of f.props) assert.ok(typeof p.tipo === 'string' && p.x >= 0 && p.x < W && p.y >= 0 && p.y < A, `prop ${p.tipo}`);
    // o portão | só existe onde há sino (senão é bandeira decorativa)
    if (acha(m, 'S').length) assert.ok(acha(m, '|').length >= 1, 'sino sem portão');
  });

  test(`alcance ${f.id}: o Caramelo sem poderes chega ao fim, e os segredos pedem poder`, () => {
    const chega = alcancaveis(f.mapa);
    const [g] = acha(f.mapa, 'G');
    assert.ok(chega(...g), 'caminho principal P→G');
    const presos = acha(f.mapa, '*').filter(([x, y]) => !chega(x, y)).length;
    assert.ok(presos >= f.segredos.length, `dourados fora do alcance sem poder (${presos}) >= segredos (${f.segredos.length})`);
  });
}

test('todos os cães têm ao menos um segredo no jogo', () => {
  const usados = new Set(NORMAIS.flatMap((f) => f.segredos.map((s) => s.cao)));
  for (const c of CAES) assert.ok(usados.has(c), c);
});

test('cada mundo usa os tiles do seu tema', () => {
  const tem = (mundo, ch) => FASES.some((f) => f.mundo === mundo && f.mapa.some((l) => l.includes(ch)));
  for (const [mundo, chs] of [[1, 'dt'], [2, 'vw'], [3, 'X^'], [4, 'vS|'], [5, 'iwX']])
    for (const ch of chs) assert.ok(tem(mundo, ch), `mundo ${mundo} sem ${ch}`);
});
