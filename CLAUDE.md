# As Aventuras do Caramelo

Jogo de plataforma 8-bit no navegador. Jogo 1 (2D) em `index.html`; jogo 2 (3D, 3ª pessoa) em `3d/`.

## Stack
- HTML + JS puro, sem build. Jogo 2 usa Three.js via CDN (jsdelivr, importmap).
- Publicado no GitHub Pages (raiz = jogo 1, `/3d/` = jogo 2).

## Comandos
- Rodar local: `python3 -m http.server 8000` → http://localhost:8000 (jogo 1) e /3d/ (jogo 2)
- Testes da lógica do 3D: `cd 3d && node --test`

## Convenções
- Não alterar o jogo 1 (`index.html`) além dos botões "Jogar 3D" e "Mundo Afora".
- Jogo 3 (2D com mapa-múndi) em `mundo/`; contrato entre módulos em `mundo/CONTRATO.md`; testes `cd mundo && node --test`.
- Regras/física do 3D ficam em `3d/logica.js` (sem Three.js, testável no Node); render/input em `3d/index.html`; som e músicas em `3d/audio.js` (copiados do jogo 1, com testes de dados e do mapa evento→som).
- Atalho de teste do 3D: `/3d/?fase=2|3|4` (4 = chefão). Mudo: tecla M.
- Textos do jogo em português.

Plano em PLANO.md; memória no ai-memory, projeto `estudo-jogo` (workspace `default`).
