// BFS simplificado do Caramelo (sem poderes)
const SOLID = new Set('#B=?!<>RdXiSt|'.split(''));
const PISA = new Set('#B=?!<>RdXiS-HVF'.split(''));
export function alcancaveis(m) {
  const W = m[0].length, Hh = m.length;
  const at = (x, y) => (x < 0 || x >= W) ? 'B' : (y < 0 ? '.' : (y >= Hh ? '.' : m[y][x]));
  const livre = (x, y) => { if (y < 0 || y >= Hh) return false; const c = at(x, y); if (c === 'w' && at(x, y + 1) === 'L') return false; return !SOLID.has(c) && c !== '^' && c !== 'L'; };
  const pisa = (x, y) => livre(x, y) && (PISA.has(at(x, y + 1)) || at(x, y) === 'w');
  const parede = (x, y) => livre(x, y) && (SOLID.has(at(x - 1, y)) || SOLID.has(at(x + 1, y))) && y < Hh - 1;
  const caminho = (x, y, tx, ty, py) => {
    for (let yy = y; yy >= py; yy--) if (!livre(x, yy)) return false;
    const s = Math.sign(tx - x);
    for (let xx = x; xx !== tx; xx += s) if (!livre(xx, py)) return false;
    for (let yy = py; yy <= ty; yy++) if (!livre(tx, yy)) return false;
    return true;
  };
  const vis = new Set(); const fila = [];
  const add = (x, y) => { const k = y * W + x; if (!vis.has(k)) { vis.add(k); fila.push([x, y]); } };
  let p; m.forEach((l, y) => { const x = l.indexOf('P'); if (x >= 0) p = [x, y]; });
  add(...p);
  let i = 0;
  while (i < fila.length) {
    const [x, y] = fila[i++];
    const baixo = at(x, y + 1);
    const ag = at(x, y) === 'w';
    if (ag) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (livre(x + dx, y + dy)) add(x + dx, y + dy);
    if (parede(x, y)) { if (livre(x, y - 1)) add(x, y - 1); }
    // cai da beirada / do ar
    if (!pisa(x, y) && !ag && livre(x, y + 1)) add(x, y + 1);
    if (!(pisa(x, y) || parede(x, y))) continue;
    const J = baixo === 'R' ? 9 : baixo === 'V' ? 8 : 4;
    const DX = (baixo === 'H' || baixo === 'R') ? 10 : 7;
    for (let dx = -DX - 5; dx <= DX + 5; dx++) {
      for (let ty = Math.max(0, y - J); ty < Math.min(Hh, y + 11); ty++) {
        const tx = x + dx;
        const lim = DX + Math.max(0, Math.floor((ty - y) / 2));
        if (Math.abs(dx) > lim) continue;
        if (!(pisa(tx, ty) || parede(tx, ty))) continue;
        for (let py = Math.min(y, ty); py >= y - J; py--) {
          if (caminho(x, y, tx, ty, py)) { add(tx, ty); break; }
        }
      }
    }
  }
  return { vis, W };
}
export function chegaAoFim(m) {
  const { vis, W } = alcancaveis(m);
  let g; m.forEach((l, y) => { const x = l.indexOf('G'); if (x >= 0) g = [x, y]; });
  return vis.has(g[1] * W + g[0]);
}
export function alcanca(m, x, y) { const { vis, W } = alcancaveis(m); return vis.has(y * W + x); }
