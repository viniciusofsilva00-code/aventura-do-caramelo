// estado.js — estado global, save (localStorage) e grafo do mapa-múndi.
// Sem DOM obrigatório: roda no Node (testes) e no navegador.

const CHAVE = 'caramelo-mundo';

function estadoInicial() {
  return {
    vidas: 5, ossos: 0, pontos: 0, forma: 0,
    concluidas: {}, dourados: {}, posMapa: '1-1', checkpoint: null,
  };
}

export const estado = estadoInicial();

// ---------- Grafo do mapa (pixels no mapa-múndi, que é maior que a tela) ----------
export const MAPA_W = 1152;
export const MAPA_H = 400;

export const NOS = {
  '1-1': { x: 64,   y: 296, mundo: 1 },
  '1-2': { x: 136,  y: 248, mundo: 1 },
  '1-3': { x: 216,  y: 288, mundo: 1 },
  '1-C': { x: 256,  y: 304, mundo: 1, chefe: true },
  '2-1': { x: 296,  y: 256, mundo: 2 },
  '2-2': { x: 360,  y: 312, mundo: 2 },
  '2-3': { x: 440,  y: 280, mundo: 2 },
  '2-4': { x: 488,  y: 216, mundo: 2 },
  '2-C': { x: 488,  y: 176, mundo: 2, chefe: true },
  '3-1': { x: 448,  y: 152, mundo: 3 },
  '3-2': { x: 528,  y: 112, mundo: 3 },
  '3-3': { x: 600,  y: 152, mundo: 3 },
  '3-C': { x: 664,  y: 96,  mundo: 3, chefe: true },
  '4-1': { x: 712,  y: 200, mundo: 4 },
  '4-2': { x: 784,  y: 256, mundo: 4 },
  '4-3': { x: 864,  y: 216, mundo: 4 },
  '4-C': { x: 888,  y: 184, mundo: 4, chefe: true },
  '5-1': { x: 912,  y: 144, mundo: 5 },
  '5-2': { x: 992,  y: 104, mundo: 5 },
  '5-C': { x: 1080, y: 136, mundo: 5, chefe: true },
};

// Caminhos: de → para (concluir "de" revela o caminho e libera "para").
// pts = pontos intermediários (curvas) entre os dois nós.
export const CAMINHOS = [
  { de: '1-1', para: '1-2', pts: [[80, 260], [108, 248]] },
  { de: '1-2', para: '1-3', pts: [[168, 248], [184, 288]] },
  { de: '1-3', para: '1-C', pts: [[240, 288], [240, 304]] },
  { de: '1-C', para: '2-1', pts: [[272, 304], [272, 256]] },
  { de: '2-1', para: '2-2', pts: [[296, 312]] },
  { de: '2-2', para: '2-3', pts: [[400, 312], [416, 280]] },
  { de: '2-3', para: '2-4', pts: [[488, 280]] },
  { de: '2-4', para: '2-C', pts: [] },
  { de: '2-C', para: '3-1', pts: [[448, 176]] },
  { de: '3-1', para: '3-2', pts: [[472, 112]] },
  { de: '3-2', para: '3-3', pts: [[560, 112], [576, 152]] },
  { de: '3-3', para: '3-C', pts: [[632, 152], [632, 96]] },
  { de: '3-C', para: '4-1', pts: [[696, 96], [696, 152], [712, 168]] },
  { de: '4-1', para: '4-2', pts: [[712, 256]] },
  { de: '4-2', para: '4-3', pts: [[824, 256], [840, 216]] },
  { de: '4-3', para: '4-C', pts: [[888, 216]] },
  { de: '4-C', para: '5-1', pts: [[888, 144]] },
  { de: '5-1', para: '5-2', pts: [[936, 104]] },
  { de: '5-2', para: '5-C', pts: [[1032, 104], [1048, 136]] },
  // atalho secreto: terminar a 2-2 também abre a 3-1 por uma ponte
  { de: '2-2', para: '3-1', pts: [[360, 200], [400, 152]], secreto: true },
];

// ---------- liberação ----------
let _liberaTudo = false;
try {
  if (typeof location !== 'undefined' && /[?&]mapa=tudo/.test(location.search)) _liberaTudo = true;
} catch (_) { /* sem location */ }

export function liberaTudo(v = true) { _liberaTudo = !!v; }
export function tudoLiberado() { return _liberaTudo; }

/** Caminho visível/andável: a fase de origem (ou destino) foi concluída. */
export function caminhoAberto(c) {
  if (_liberaTudo) return true;
  return !!(estado.concluidas[c.de] || estado.concluidas[c.para]);
}

export function faseLiberada(id) {
  if (!(id in NOS)) return false;
  if (_liberaTudo || id === '1-1' || estado.concluidas[id]) return true;
  return CAMINHOS.some(c => (c.para === id && estado.concluidas[c.de]) ||
                            (c.de === id && estado.concluidas[c.para]));
}

export function totalDourados() {
  let n = 0;
  for (const k in estado.dourados) {
    const arr = estado.dourados[k];
    if (Array.isArray(arr)) for (const b of arr) if (b) n++;
  }
  return n;
}

/** Atalho usado ao vencer uma fase. Mescla dourados (nunca perde um já pego). */
export function concluiFase(id, dourados) {
  estado.concluidas[id] = true;
  const antes = estado.dourados[id] || [false, false, false];
  const novos = Array.isArray(dourados) ? dourados : [];
  estado.dourados[id] = [0, 1, 2].map(i => !!(antes[i] || novos[i]));
}

// ---------- save ----------
function temStorage() {
  try { return typeof localStorage !== 'undefined' && localStorage !== null; } catch (_) { return false; }
}

export function salva() {
  if (!temStorage()) return false;
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); return true; } catch (_) { return false; }
}

export function carrega() {
  if (!temStorage()) return false;
  try {
    const txt = localStorage.getItem(CHAVE);
    if (!txt) return false;
    const d = JSON.parse(txt);
    const base = estadoInicial();
    for (const k in base) {
      if (d[k] !== undefined && d[k] !== null && typeof d[k] === typeof base[k]) estado[k] = d[k];
      else if (k === 'checkpoint') estado[k] = d[k] ?? null;
      else estado[k] = base[k];
    }
    if (!(estado.posMapa in NOS)) estado.posMapa = '1-1';
    return true;
  } catch (_) { return false; }
}

export function reinicia() {
  const base = estadoInicial();
  for (const k in estado) delete estado[k];
  Object.assign(estado, base);
  if (temStorage()) { try { localStorage.removeItem(CHAVE); } catch (_) {} }
}
