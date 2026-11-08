# As Aventuras do Caramelo 3D (jogo 2)
> slug ai-memory: `estudo-jogo` · workspace: `default`

## Objetivo
Fazer o jogo 2: o mesmo jogo atual (fases, cães, modos, poderes, chefão, músicas), mas em 3D e com visão em primeira pessoa do cachorro. O jogo 1 (2D) continua funcionando igual.

## Usuários
Quem já joga o jogo 1, no celular (toque e modo app) e no computador (teclado).

## MVP: dentro do escopo
- Caramelo jogável na fase 1 (Quintal), modo Médio, em primeira pessoa.
- Chão, blocos, blocos de item, ossos, gatos, pernil (2ª forma) e casinha (fim da fase).
- Vidas, placar e tempo no HUD; morte por queda ou por gato; pisão no gato.
- Controles por teclado e toque, iguais aos do jogo 1.
- Links: jogo 1 → "Jogar 3D", e o 3D → "Voltar ao clássico".

## Fora do escopo / Depois
- Visão em terceira pessoa (alternável).
- Fases novas que só existem no 3D.
- Multiplayer e ranking online.

## Stack
- HTML + JS puro em `/3d/` (mesmo repo e mesmo GitHub Pages), Three.js via CDN (jsdelivr, importmap), sem build.
- `3d/logica.js`: regras puras (física, colisão, inimigos, itens, estados), sem Three.js.
- `3d/index.html`: render 3D, HUD, input e áudio.
- Testes da lógica com `cd 3d && node --test` (sem dependências).

## Modelo de dados (entidades principais)
- **Fase**: o mesmo mapa em texto do jogo 1 (copiado), convertido em blocos 3D. Cada tile vira um cubo de 1×1, e o corredor tem 3 tiles de largura.
- **Cão**: velocidade, pulo, formas e poder (a mesma tabela do jogo 1).
- **Inimigo/Item**: posição (x, y) no plano do corredor; o eixo z é só visual.
- **Save**: os cães liberados ficam numa chave própria do localStorage (`caramelo3d`).

## Regras importantes
- O comportamento é igual ao do jogo 1: a física é a mesma (tile 16 px → 1 unidade), assim como as velocidades e o dano.
- Primeira pessoa: câmera na altura dos olhos do cão, com o focinho e as patas visíveis embaixo. Ao andar para trás, a câmera gira suavemente 180°.
- Nada de muitos polígonos: cubos e formas simples com cores 8-bit (estilo voxel), rodando liso no celular.
- O jogo 1 não pode ser alterado, exceto pelo botão "Jogar 3D".

## Qualidade e critério de pronto
- Lógica nova primeiro com teste (`cd 3d && node --test`).
- Cada etapa só está pronta quando: os testes passam, o jogo abre sem erro no console, ela foi verificada no navegador (desktop e viewport mobile) e o revisor olhou o diff.
- O jogo 1 é conferido a cada etapa (abre e joga).

## Etapas
- [x] 1. Esqueleto `/3d/`: Three.js carregando, corredor do Quintal renderizado em cubos, câmera em 1ª pessoa andando com teclado (sem física ainda). Pronto: dá pra "passear" pela fase.
- [x] 2. `logica.js` com física e colisão (testes): gravidade, pulo segurado, colisão com chão e blocos, queda = morte. Pronto: dá pra jogar a fase de ponta a ponta até a casinha.
- [x] 3. Câmera em 3ª pessoa: modelo low-poly do cão (corre, pula, cai), câmera atrás e acima seguindo suave; remover focinho/patas de 1ª pessoa.
- [x] 3b. Itens e inimigos: ossos, blocos com item, pernil (2ª forma), gatos com pisão e dano, HUD. Pronto: o Quintal fica completo no modo Médio.
- [ ] 4. Toque e celular: botões na tela, tela cheia, manifest/ícone do 3D e link entre os dois jogos. Pronto: dá pra jogar no celular.
- [ ] 5. Menus: título, escolha de cão (Caramelo, Paçoca, Pipoca), modos, vitória/derrota, save e código secreto.
- [ ] 6. Fases 2 e 3 (Parque e Cidade), aspiradores e plataformas móveis.
- [ ] 7. Super poderes dos 3 cães iniciais (Voo, Turbo, Terremoto).
- [ ] 8. Cães liberáveis: Floquinho, Trovão e Nevasca, com os poderes.
- [ ] 9. Parafuso: chão que se desfaz, pedras, tela avermelhada e aspiradores aliados.
- [ ] 10. Chefão MECA-BIGODE em 3D.
- [ ] 11. Músicas e efeitos sonoros (portados do jogo 1) e README atualizado.

## Decisões tomadas (com o porquê, 1 linha cada)
- Corredor 3D, não mundo aberto: mantém as fases e regras "exatamente como são".
- Pasta `/3d` no mesmo repo: o jogo 1 fica intacto e os dois saem no mesmo link do GitHub Pages.
- Three.js via CDN sem build: é o caminho mais simples, igual ao jogo 1 (arquivo estático).
- Lógica separada do render: permite testar com `cd 3d && node --test` e manter a física idêntica.
- Código copiado do jogo 1 em vez de compartilhado: alterar o jogo 1 poderia quebrá-lo.
- MVP primeiro: segue o método PILOTA, com etapas pequenas e verificáveis.

- Cenário low-poly em volta do corredor (inspirado em Megabonk), em `3d/cenario.js`: árvores, cerca, morros, nuvens, montanhas; prédios e estrelas na cidade.
- Controles do 3D: ↑/W frente, ↓/S trás (câmera sempre olhando para frente), Espaço pula (pedido do usuário em 2026-11-08).

- **Mudança (2026-11-08): câmera em TERCEIRA pessoa**, atrás e um pouco acima do cão, que fica visível (modelo low-poly do Caramelo). Substitui a 1ª pessoa; o focinho/orelhas/patas presos à câmera (`montaCao` em `3d/cenario.js`) saem. Vira a nova etapa 3; itens/inimigos passam a ser a etapa 4.

## Dúvidas em aberto
- Inimigos vistos de frente em 1ª pessoa podem ficar difíceis de pisar. Se for o caso, avaliar na etapa 3 uma sombra no chão e um leve olhar para baixo no pulo.
