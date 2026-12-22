// opcoes.js — opções do jogador (localStorage 'caramelo-mundo-opcoes'). Sem DOM obrigatório.
// fase.js pode ler tremorLigado() para decidir se treme a tela.
const CHAVE = 'caramelo-mundo-opcoes';
export const opcoes = { musica: 0.8, efeitos: 0.9, tremor: true, toque: true };
try {
  if (typeof localStorage !== 'undefined') {
    const s = JSON.parse(localStorage.getItem(CHAVE) || '{}') || {};
    for (const k of ['musica', 'efeitos']) if (typeof s[k] === 'number' && isFinite(s[k])) opcoes[k] = Math.max(0, Math.min(1, s[k]));
    for (const k of ['tremor', 'toque']) if (typeof s[k] === 'boolean') opcoes[k] = s[k];
  }
} catch (_) {}
export function gravaOpcoes() { try { localStorage.setItem(CHAVE, JSON.stringify(opcoes)); } catch (_) {} }
export const tremorLigado = () => opcoes.tremor !== false;
