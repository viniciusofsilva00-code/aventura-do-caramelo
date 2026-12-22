// caes.js — cães jogáveis, liberação e save próprio ('caramelo-mundo-caes').
const CHAVE = 'caramelo-mundo-caes';
const BASE = { vel: 1, pulo: 1, pulosAr: 0, latido: 1, gelo: false, ima: false, imuneEspinho: false };
const m = o => ({ ...BASE, ...o });

export const CAES = [
  { id: 'caramelo', nome: 'CARAMELO', raca: 'VIRA-LATA', cor: '#d98a3a', cor2: '#a85e22', detalhe: '#f3c98a', orelha: 'caida', rabo: 'reto',
    poder: 'EQUILIBRADO. BOM EM TUDO.', barras: [3, 3, 2], mods: m({}), libera: null, dica: '' },
  { id: 'pacoca', nome: 'PACOCA', raca: 'SALSICHA', cor: '#8a4a22', cor2: '#5a2c12', detalhe: '#c98a5a', orelha: 'caida', rabo: 'reto', comprido: true,
    poder: 'MUITO RAPIDO, MAS PULA MENOS.', barras: [5, 2, 2], mods: m({ vel: 1.3, pulo: 0.9 }), libera: null, dica: '' },
  { id: 'pipoca', nome: 'PIPOCA', raca: 'PUG', cor: '#e8d2a0', cor2: '#b89a68', detalhe: '#3a2a22', orelha: 'caida', rabo: 'enrolado', focinho: 'curto',
    poder: 'LENTO, MAS PULA BEM ALTO.', barras: [2, 5, 2], mods: m({ vel: 0.85, pulo: 1.15 }), libera: null, dica: '' },
  { id: 'floquinho', nome: 'FLOQUINHO', raca: 'POODLE', cor: '#f4f0f4', cor2: '#c8c0d0', detalhe: '#ff9ac0', orelha: 'fofa', rabo: 'pompom',
    poder: 'PULO TRIPLO!', barras: [3, 4, 4], mods: m({ pulosAr: 2 }), libera: { chefe: '1-C' }, dica: 'VENCA O CHEFE 1-C' },
  { id: 'trovao', nome: 'TROVAO', raca: 'PASTOR', cor: '#c88a3a', cor2: '#2a2018', detalhe: '#e8b870', orelha: 'pe', rabo: 'reto',
    poder: 'RAPIDO. LATIDO COM ALCANCE DOBRADO.', barras: [4, 3, 4], mods: m({ vel: 1.15, latido: 2 }), libera: { chefe: '2-C' }, dica: 'VENCA O CHEFE 2-C' },
  { id: 'nevasca', nome: 'NEVASCA', raca: 'HUSKY', cor: '#7a8494', cor2: '#3a4250', detalhe: '#ffffff', orelha: 'pe', rabo: 'enrolado', olho: '#4ac0ff',
    poder: 'LATIDO CONGELA INIMIGOS POR 3 S.', barras: [3, 3, 5], mods: m({ gelo: true }), libera: { chefe: '3-C' }, dica: 'VENCA O CHEFE 3-C' },
  { id: 'parafuso', nome: 'PARAFUSO', raca: 'CAO-ROBO', cor: '#9aa4b4', cor2: '#5a6474', detalhe: '#40e0ff', orelha: 'antena', rabo: 'reto', olho: '#ff4040',
    poder: 'IMA DE OSSOS. IMUNE A ESPINHOS.', barras: [3, 3, 5], mods: m({ ima: true, imuneEspinho: true }), libera: { chefe: '4-C', dourados: 30 }, dica: 'VENCA O 4-C OU JUNTE 30 OSSOS DOURADOS' },
];
const INICIAIS = ['caramelo', 'pacoca', 'pipoca'];

let save = { atual: 'caramelo', liberados: [...INICIAIS] };
const temLS = () => typeof localStorage !== 'undefined';
function grava() { if (temLS()) try { localStorage.setItem(CHAVE, JSON.stringify(save)); } catch (_) {} }
function le() {
  if (!temLS()) return;
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (s && Array.isArray(s.liberados)) save = { atual: s.atual || 'caramelo', liberados: [...new Set([...INICIAIS, ...s.liberados])] };
  } catch (_) {}
}
le();

export const cao = id => CAES.find(c => c.id === id);
export const caoAtual = () => cao(save.atual) || CAES[0];
export const liberados = () => [...save.liberados];
export const estaLiberado = id => save.liberados.includes(id);
export function escolheCao(id) { if (!estaLiberado(id)) return false; save.atual = id; grava(); return true; }
export function liberaCao(id) { if (!cao(id) || estaLiberado(id)) return false; save.liberados.push(id); grava(); return true; }
export function liberaTodosCaes() { for (const c of CAES) liberaCao(c.id); grava(); }
export function resetaCaes() { save = { atual: 'caramelo', liberados: [...INICIAIS] }; grava(); }
export const mods = () => caoAtual().mods;

function contaDourados(est) {
  let n = 0;
  for (const v of Object.values(est?.dourados || {})) if (Array.isArray(v)) n += v.filter(Boolean).length;
  return n;
}
// devolve a lista de cães recém-liberados
export function checaLiberacoes(est) {
  const novos = [], dour = contaDourados(est);
  for (const c of CAES) {
    const r = c.libera;
    if (!r || estaLiberado(c.id)) continue;
    if ((r.chefe && est?.concluidas?.[r.chefe]) || (r.dourados && dour >= r.dourados)) { liberaCao(c.id); novos.push(c); }
  }
  return novos;
}
