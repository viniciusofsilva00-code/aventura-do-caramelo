// Gera segredos de cão, tiles de tema e props nas fases normais. Uso: node gera.mjs [--grava]
import fs from 'node:fs';
import { FASES } from '/home/vinicius/vini_lab/aventura-do-caramelo/mundo/js/fases.js';
import { alcancaveis } from './bfs.mjs';
const ARQ = '/home/vinicius/vini_lab/aventura-do-caramelo/mundo/js/fases.js';

// moldes: [dy relativo ao topo do chão g0, texto]; ' ' = mantém o que já existe
// placa: [dx, dy] da plaquinha; limpo: linhas acima do chão que precisam estar livres; fundo: precisa de 3 linhas de chão
const MOLDES = {
  pacoca: { w: 6, linhas: [[0, 'dd####'], [1, '..o*.#'], [2, '######']], placa: [0, -1], limpo: 3, fundo: true },
  pipoca: { w: 7, linhas: [[-2, 'BBBBBBB'], [-1, 'tttXo*B']], placa: [-1, -1], limpo: 4, fundo: false },
  trovao: { w: 7, linhas: [[-2, 'BBBBBBB'], [-1, '|.*.BSB']], placa: [-1, -1], limpo: 4, fundo: false },
  trovaoTeto: { w: 5, linhas: [[-4, 'BBBBB'], [-3, 'B o*B'], [-2, 'BBXBB']], placa: [-1, -1], limpo: 5, fundo: false },
  nevasca: { w: 10, linhas: [[-2, 'BBBBBBBBBB'], [-1, 'B*........'], [0, '##wwwwwww#'], [1, '##LLLLLLL#'], [2, '##########']], placa: [10, -1], limpo: 4, fundo: true },
  parafuso: { w: 13, linhas: [[-2, 'BBBBBBBBBBBBB'], [-1, 'B*o^^^^^^^^^ ']], placa: [13, -1], limpo: 4, fundo: false },
  floquinho: { w: 3, linhas: [[-11, ' * '], [-10, '---']], placa: [1, -1], limpo: 12, margem: 0, fundo: false },
  caramelo: { w: 5, linhas: [[-11, '   * '], [-10, 'vv---'], ...[-9, -8, -7, -6, -5, -4, -3, -2, -1].map((d) => [d, 'vv   '])], placa: [-1, -1], limpo: 12, margem: 0, fundo: false },
};

// fase → [[molde, fração do comprimento onde procurar], ...], tema extra
const PLANO = {
  '1-1': { seg: [['pacoca', 0.42]], props: ['pote', 'cartaz-viu-este-cao', 'bicho-espiral', 'casa-vo-apagada'] },
  '1-2': { seg: [['pipoca', 0.5]], props: ['varal-roupas', 'coleira', 'cartaz-viu-este-cao', 'pote'] },
  '1-3': { seg: [['floquinho', 0.62], ['pacoca', 0.25]], props: ['regador', 'espantalho-espiral', 'cartaz-viu-este-cao', 'pote'] },
  '2-1': { seg: [['nevasca', 0.55]], props: ['coleira', 'garrafa-bilhete', 'coleira', 'conchas'] },
  '2-2': { seg: [['parafuso', 0.62]], props: ['coleira', 'garrafa-bilhete', 'ancora'], agua: true },
  '2-3': { seg: [['trovao', 0.45]], props: ['sino-barco', 'coleira', 'garrafa-bilhete', 'conchas'] },
  '2-4': { seg: [['caramelo', 0.35], ['floquinho', 0.75]], props: ['pipa', 'coleira', 'conchas-castelo', 'garrafa-bilhete'] },
  '3-1': { seg: [['pipoca', 0.4], ['pacoca', 0.75]], props: ['cristal-memoria', 'carrinho-sucata', 'lampiao'] },
  '3-2': { seg: [['parafuso', 0.45]], props: ['cristal-memoria', 'trilho', 'carrinho-sucata'] },
  '3-3': { seg: [['trovaoTeto', 0.3]], props: ['cristal-memoria', 'cristal-memoria', 'carrinho-sucata'] },
  '4-1': { seg: [['carameloPoco', 0.5]], props: ['antena-sinal', 'cartaz-procura-bigode', 'janela-gato-pelucia'] },
  '4-2': { seg: [['trovao', 0.55]], props: ['igreja-sino', 'cartaz-procura-bigode', 'antena-sinal'] },
  '4-3': { seg: [['floquinho', 0.45], ['nevasca', 0.7]], props: ['janela-gato-pelucia', 'antena-sinal', 'cartaz-procura-bigode'] },
  '5-1': { seg: [['nevasca', 0.35], ['pipoca', 0.7]], gelo: 0.55, props: ['foto-lia-bigode', 'esteira-coleiras', 'frigorifico'] },
  '5-2': { seg: [['parafuso', 0.3], ['trovao', 0.6]], gelo: 0.45, props: ['foto-lia-bigode', 'engrenagem-coracao', 'esteira-coleiras'] },
};

const SOL = new Set('#B'.split(''));
const VAZIO = new Set('.o'.split(''));
const LIVRE_OK = new Set('.ogrsaecpb'.split(''));

function topoChao(m, x) { // topo da coluna sólida que encosta no fundo
  let y = m.length - 1;
  if (!SOL.has(m[y][x])) return -1;
  while (y > 0 && SOL.has(m[y - 1][x])) y--;
  return y;
}
function cabe(m, mol, x0, agua) {
  const W = m[0].length, Hh = m.length;
  const mg = mol.margem ?? 1;
  if (x0 - mg < 1 || x0 + mol.w + mg >= W - 1) return null;
  const g0 = topoChao(m, x0);
  if (g0 < 0 || g0 - mol.limpo < 0) return null;
  const vazio = (c) => LIVRE_OK.has(c) || (agua && c === 'w');
  for (let x = x0 - 1; x < x0 + mol.w + 1; x++) {
    if (topoChao(m, x) !== g0) return null;
    if (g0 + 1 >= Hh || !SOL.has(m[g0 + 1][x])) return null;
    if (mol.fundo && (g0 + 2 >= Hh || !SOL.has(m[g0 + 2][x]))) return null;
    if (mol.fundo && m[g0][x] !== '#') return null;
    for (let y = g0 - mol.limpo; y < g0; y++) if (!vazio(m[y][x])) return null;
  }
  for (let y = 0; y < Hh; y++) for (let x = x0 - 8; x < x0 + mol.w + 8; x++) if ('PGC'.includes(m[y][x] || '')) return null;
  return g0;
}
function carimba(m, mol, x0, g0) {
  for (const [dy, s] of mol.linhas) {
    const l = [...m[g0 + dy]];
    for (let i = 0; i < s.length; i++) if (s[i] !== ' ') l[x0 + i] = s[i];
    m[g0 + dy] = l.join('');
  }
}
// Caramelo: corrente de vento subindo de um vão entre prédios até uma marquise alta
function poco(m, alvo, [rx, ry]) {
  const W = m[0].length, Hh = m.length;
  const xs = []; for (let x = 4; x < W - 6; x++) xs.push(x);
  xs.sort((a, b) => Math.abs(a - alvo) - Math.abs(b - alvo));
  for (const x of xs) {
    const vao = (c) => { for (let y = 1; y < Hh; y++) if (m[y][c] !== '.') return false; return true; };
    if (!vao(x) || !vao(x + 1) || vao(x - 1) || vao(x + 2)) continue;
    const g0 = topoChao(m, x + 2); if (g0 < 0) continue;
    const L = g0 - 10; if (L < 1) continue;
    let livre = true;
    for (let y = L - 1; y < g0; y++) for (let c = x + 2; c <= x + 4; c++) if (m[y][c] !== '.') livre = false;
    if (!livre) continue;
    const t = [...m];
    t[ry] = t[ry].slice(0, rx) + '.' + t[ry].slice(rx + 1);
    const put = (c, y, ch) => { t[y] = t[y].slice(0, c) + ch + t[y].slice(c + 1); };
    for (let y = Math.max(0, L - 2); y < Hh; y++) { put(x, y, 'v'); put(x + 1, y, 'v'); }
    for (let c = x + 2; c <= x + 4; c++) put(c, L, '-');
    put(x + 3, L - 1, '*');
    const { vis, W: w } = alcancaveis(t);
    const [gx, gy] = pos(t, 'G')[0];
    if (!vis.has(gy * w + gx) || vis.has((L - 1) * w + x + 3)) continue;
    return { m: t, s: { x: x + 2, y: g0 - 1, cao: 'caramelo', osso: [x + 3, L - 1] } };
  }
  return null;
}
const pos = (m, ch) => { const r = []; m.forEach((l, y) => [...l].forEach((c, x) => { if (c === ch) r.push([x, y]); })); return r; };
const chega = (m, x, y) => { const { vis, W } = alcancaveis(m); return vis.has(y * W + x); };

const saida = {};
for (const f of FASES) {
  const p = PLANO[f.id]; if (!p) continue;
  let m = [...f.mapa];
  const W = m[0].length;
  const segredos = [], props = [];
  // remove os dourados fáceis (alcançáveis pelo Caramelo), um por segredo
  const vis0 = alcancaveis(m);
  const dour = pos(m, '*').sort((a, b) => (vis0.vis.has(b[1] * W + b[0]) ? 1 : 0) - (vis0.vis.has(a[1] * W + a[0]) ? 1 : 0));
  for (const [nome, fr] of p.seg) {
    if (nome === 'carameloPoco') { const r = poco(m, Math.floor(W * fr), dour[segredos.length]); if (r) { m = r.m; segredos.push(r.s); } else { console.log(f.id, 'SEM POCO'); p.seg.push(['caramelo', fr]); } continue; }
    const mol = MOLDES[nome];
    const alvo = Math.floor(W * fr);
    const cands = [];
    for (let x = 4; x < W - 4; x++) cands.push(x);
    cands.sort((a, b) => Math.abs(a - alvo) - Math.abs(b - alvo));
    let ok = false;
    for (const x0 of cands) {
      const g0 = cabe(m, mol, x0, p.agua);
      if (g0 == null) continue;
      const teste = [...m];
      const [rx, ry] = dour[segredos.length];
      teste[ry] = teste[ry].slice(0, rx) + '.' + teste[ry].slice(rx + 1);
      carimba(teste, mol, x0, g0);
      const { vis, W: w } = alcancaveis(teste);
      const [gx, gy] = pos(teste, 'G')[0];
      if (!vis.has(gy * w + gx)) continue;
      // o dourado do segredo não pode ser alcançável sem poder
      const dy = mol.linhas.find(([, s]) => s.includes('*'));
      const sx = x0 + dy[1].indexOf('*'), sy = g0 + dy[0];
      if (vis.has(sy * w + sx)) continue;
      m = teste;
      segredos.push({ x: x0 + mol.placa[0], y: g0 + mol.placa[1], cao: nome === 'trovaoTeto' ? 'trovao' : nome, osso: [sx, sy] });
      ok = true; break;
    }
    if (!ok) { console.log(`${f.id}: SEM LUGAR para ${nome}`, cands.filter((x) => cabe(m, mol, x, p.agua) != null).length); continue; }
  }
  // portões: em fase com sino, a bandeira decorativa '|' perto da casinha viraria portão -> tira
  if (m.some((l) => l.includes('S'))) {
    const gates = new Set(); for (const s of segredos) if (s.cao === 'trovao') { const [ox, oy] = s.osso; gates.add(`${ox - 2},${oy}`); }
    m = m.map((l, y) => [...l].map((c, x) => (c === '|' && !gates.has(`${x},${y}`) ? '.' : c)).join(''));
  }
  // gelo de frigorífico no caminho principal (fábrica)
  if (p.gelo) {
    const alvo = Math.floor(W * p.gelo);
    const cands = []; for (let x = 4; x < W - 14; x++) cands.push(x);
    cands.sort((a, b) => Math.abs(a - alvo) - Math.abs(b - alvo));
    for (const x0 of cands) {
      const g0 = topoChao(m, x0); if (g0 < 3) continue;
      let bom = true;
      for (let x = x0; x < x0 + 10 && bom; x++) if (topoChao(m, x) !== g0 || m[g0][x] !== '#' || !VAZIO.has(m[g0 - 1][x]) && !'grsaecr'.includes(m[g0 - 1][x])) bom = false;
      if (!bom) continue;
      m[g0] = m[g0].slice(0, x0) + 'i'.repeat(10) + m[g0].slice(x0 + 10);
      props.push({ x: x0, y: g0 - 1, tipo: 'frigorifico' });
      break;
    }
  }
  // props narrativos no chão, espalhados
  p.props.forEach((tipo, i) => {
    const alvo = Math.floor(W * (0.12 + (0.8 * i) / p.props.length));
    for (let d = 0; d < W; d++) for (const x of [alvo + d, alvo - d]) {
      if (x < 2 || x >= W - 2) continue;
      const g0 = topoChao(m, x); if (g0 < 1) continue;
      if (m[g0 - 1][x] !== '.' && m[g0 - 1][x] !== 'w') continue;
      if (props.some((q) => Math.abs(q.x - x) < 3) || segredos.some((s) => Math.abs(s.x - x) < 3)) continue;
      props.push({ x, y: g0 - 1, tipo }); return;
    }
  });
  // dica visual em cada segredo
  for (const s of segredos) props.push({ x: s.osso[0], y: s.osso[1], tipo: 'lore-' + s.cao });
  props.sort((a, b) => a.x - b.x);
  saida[f.id] = { mapa: m, segredos: segredos.map(({ x, y, cao }) => ({ x, y, cao })), props };
  if (process.argv.includes('--ver')) for (const s of segredos) { console.log('--', f.id, s.cao); const x0 = Math.max(0, s.x - 18); m.forEach((l, y) => console.log(String(y).padStart(2), l.slice(x0, x0 + 40))); }
  console.log(f.id, segredos.map((s) => `${s.cao}@${s.x},${s.y}`).join(' '), '| dourados', pos(m, '*').length);
}

if (process.argv.includes('--grava')) {
  const src = fs.readFileSync(ARQ, 'utf8').split('\n');
  const out = [];
  let atual = null, i = 0;
  while (i < src.length) {
    const l = src[i];
    const mid = l.match(/^\s+id: '([^']+)'/);
    if (mid) atual = mid[1];
    if (atual && saida[atual] && /^\s+mapa: \[/.test(l)) {
      const ind = l.match(/^(\s+)/)[1];
      out.push(l);
      for (const r of saida[atual].mapa) out.push(`${ind}  '${r}',`);
      i++; while (!/^\s+\],\s*$/.test(src[i])) i++;
      out.push(src[i]); i++;
      // remove segredos/props antigos se existirem
      while (/^\s+(segredos|props): /.test(src[i])) i++;
      const fmt = (o) => '{ ' + Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ') + ' }';
      out.push(`${ind}segredos: [${saida[atual].segredos.map(fmt).join(', ')}],`);
      out.push(`${ind}props: [`);
      for (const p of saida[atual].props) out.push(`${ind}  ${fmt(p)},`);
      out.push(`${ind}],`);
      atual = null;
      continue;
    }
    out.push(l); i++;
  }
  fs.writeFileSync(ARQ, out.join('\n'));
  console.log('gravado');
}
