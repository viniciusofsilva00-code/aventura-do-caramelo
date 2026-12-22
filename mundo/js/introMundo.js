// introMundo.js — decide qual faixa de intro de mundo aparece ao abrir o mapa (puro, testável no Node).
// Mundo da chegada: o da fase de onde veio (ou o seguinte, se venceu o chefe); sem fase, o da posição no mapa.
// Mundos anteriores ao atual contam como vistos (saves antigos não reveem o mundo 1).
export function introDoMapa({ d = {}, posMapa, fases, vistos = [] }) {
  const f = fases.find(x => x.id === d.id) || fases.find(x => x.id === posMapa);
  const n = !f ? (parseInt(posMapa, 10) || 1) : (d.venceu && f.chefe && f.id === d.id ? f.mundo + 1 : f.mundo);
  const v = [...vistos];
  for (let i = 1; i < n; i++) if (!v.includes(i)) v.push(i);
  v.sort((a, b) => a - b);
  return { mostrar: v.includes(n) ? null : n, vistos: v };
}
