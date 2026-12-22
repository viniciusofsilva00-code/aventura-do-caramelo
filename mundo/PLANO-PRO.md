# Plano "cara de jogo profissional" (game design)

Princípio: cada cão é uma forma diferente de jogar. O poder nasce do corpo da raça (como o Tails voa girando o rabo). As fases têm caminhos e segredos que só um cão alcança: isso dá motivo para rejogar (metroidvania leve). Inspiração: Mario (clareza), Sonic (velocidade), Crash (ritmo), Zelda (segredos por habilidade), Celeste (controle). Identidade: cachorros brasileiros e a fábula de HISTORIA.md.

## A) Os 7 cães: silhueta e poder embutido
Quadro de 33×32, pés na linha 31, contorno escuro de 1 px e 3 ou 4 tons por material (estilo Sunny Land).
| Cão | Silhueta (px) | Poder embutido (controle) | Resolve na fase | Física |
|---|---|---|---|---|
| Caramelo (vira-lata) | médio 20×18, esguio, orelhas caídas grandes, rabo em foice | **Orelhas-planador**: segurar PULO na queda abre as orelhas e ele plana. Corrente de vento `v` o levanta | abismos largos, chaminés de vento | queda máx. 60 planando, controle no ar 1,2× |
| Paçoca (salsicha) | MUITO comprido e baixo 26×11, patinhas de 2 px, orelhas longas | **Cavar**: AÇÃO segurado contra terra fofa `d` cava e atravessa. Também cabe em fresta baixa `t` (hitbox h=9) | passagens subterrâneas e segredos sob o chão | vel 1,3×, pulo 0,85× |
| Pipoca (pug) | redondo 18×15, cabeça grande, focinho chato, rabo enrolado | **Pug-bola**: BAIXO correndo vira bola. Rola rápido, quebra inimigos e parede rachada `X`, quica alto na mola | rampas, corredores de inimigos, paredes `X` | bola: vel 1,5×, h=10, mola 1,3× |
| Floquinho (poodle) | pernas finas, pompons (cabeça, peito, rabo, patas) | **Pompons-nuvem**: até 2 pulos no ar, cada um solta uma nuvenzinha de pelo que serve de degrau por 1 s | torres verticais e dourados no alto | pulosAr 2, nuvem temporária one-way |
| Trovão (pastor) | grande 22×20, orelhas em pé pontudas, sela preta | **Latido-trovão**: AÇÃO segurado carrega e solta uma onda que quebra `X`, ativa botão-sino `S` à distância e atordoa chefes | portas de sino, paredes `X` | vel 1,15×, latido 2× de alcance |
| Nevasca (husky) | orelhas triangulares, máscara branca, rabo enrolado para cima | **Arranque de neve**: AÇÃO dá uma arrancada que congela a água `w` em gelo `i` por 3 s (corre sobre a água). Não escorrega no gelo | lagos, fases de gelo | dash 0,25 s a 260 px/s |
| Parafuso (robô) | quadrado de lata, rebites, antena com LED, pernas de pistão | **Pernas-mola**: segurar BAIXO carrega e PULO lança super pulo (até 7 tiles). Pesado: anda no fundo da água. Ímã de ossos e imune a `^` | paredes altas, segredos submersos | não nada; super pulo 1,6× |
Todos latem com AÇÃO rápido (latido básico). O poder específico usa AÇÃO segurado ou as combinações acima. Dica na tela de escolha: um GIF animado do poder.

## B) Fases que usam os poderes
Tiles novos na legenda: `d` terra fofa (Paçoca cava; Pipoca-bola quebra), `t` fresta baixa (teto a 10 px; só Paçoca, Pipoca-bola), `X` parede rachada (Pipoca-bola, Trovão, bola de tênis), `v` corrente de vento (sobe; Caramelo planando ganha altitude), `i` gelo (escorrega, exceto Nevasca), `S` sino-botão (abre portão `|` por 5 s; latido do Trovão ativa de longe, os outros encostando).
- Toda fase normal ganha 1 ou 2 **segredos de cão** (área com um osso dourado e lore visual), sinalizados por uma plaquinha com a pegada do cão certo. O caminho principal sempre dá para fazer com qualquer cão.
- Por mundo:
  - Quintal: terra fofa e frestas no varal.
  - Praia: vento na orla e água para a Nevasca.
  - Mina: paredes `X` e poços para o Parafuso.
  - Cidade: vento entre prédios e sinos de igreja.
  - Fábrica: tudo misturado, mais gelo nos frigoríficos.

## C) Menu profissional
Fluxo: Logo (2 s) → Título (aperte START; parallax do bairro ao entardecer com o Sinal pulsando na chaminé ao longe) → Menu principal [Continuar · Novo jogo · Cães · Opções · Créditos] → Escolha de cão (carrossel com pedestal, GIF do poder, barras, "como liberar") → Mapa.
Pausa: [Continuar · Trocar cão (só no mapa) · Opções · Voltar ao mapa]. Opções: volume de música e efeitos, tremor de tela on/off, tamanho dos botões de toque, idioma (PT). Créditos: Sunny Land/ansimuz (CC0) e o time.
Microinterações: cursor em osso que balança, som de seleção, transição em íris (círculo fechando), textos com sombra.

## D) Mapa
Tirar as áreas de cor chapada. Todo chão com textura do tileset, tufos e pedrinhas por hash, caminhos de terra com borda, sombra das ilhas na água e água com reflexo animado. Props narrativos por mundo (seção E). Animações ambientes: barquinho, gaivotas, fumaça do Sinal. Ao chegar num mundo novo: faixa com nome e intro, e câmera que "apresenta" o mundo.

## E) Storytelling ambiental (seguir HISTORIA.md)
- **Quintal:** potes de água vazios nos portões, cartazes "VIU ESTE CÃO?" rasgados, a casa da Vó com a luz apagada (acende no epílogo), bichos de olhar vazio (olhos com espiral do Sinal).
- **Praia:** coleiras sem dono na areia, garrafas com bilhetes, conchas empilhadas formando o "castelo" do Rei Caranguejo.
- **Mina:** cristais que piscam e mostram silhuetas (Bigode e Lia) quando o cão passa perto, trilhos com carrinhos de sucata.
- **Cidade:** janela de uma casa vazia com um gato de pelúcia, cartaz "PROCURA-SE: BIGODE" desbotado, antenas transmitindo o Sinal.
- **Fábrica:** fotos de Lia e Bigode presas na parede, esteiras levando coleiras para a fornalha, o coração de engrenagens no centro.
- **Sinal do Esquecimento:** anel violeta que pulsa no céu de todos os mundos, mais forte a cada mundo.

## F) Game feel (prioridade)
1. Transições em íris e cartões com efeito de máquina de escrever (já em parte).
2. Pequeno congelamento no impacto (hit-stop), tremor de tela leve, partículas de poeira e faíscas (já).
3. Sons distintos por poder; música que muda de camada no chefe.
4. Checkpoint com animação (o hidrante acende) e respawn rápido (< 1 s).
5. Contador de ossos dourados por mundo no mapa; a tela de fim de fase mostra tempo, ossos e segredos.

## G) Pacotes de trabalho (Opus, em paralelo; arquivos sem sobreposição)
- **P1 Sprites por raça** (`js/caesPixel.js` novo, `js/arte.js` caoSprite, `desenhaCaramelo` em `js/sprites.js`): gerador de folhas no layout da foxy, com animações extras (planar, cavar, bola, nuvem, arrancada, carregar mola). Pronto: prancha 4× dos 7 cães aprovada visualmente.
- **P2 Mapa profissional** (`js/mapa.js`): seções D e E no mapa. Pronto: nenhum chão liso, props narrativos, intro de mundo com câmera.
- **P3 Física dos poderes** (`js/fisica.js`, `js/caes.js`, `test/fisica.test.js`, `test/caes.test.js`): TDD de cada poder e dos tiles `d t X v i S`. Depende de: nada. Pronto: testes de cada poder.
- **P4 Integração de poderes e tiles na fase** (`js/fase.js`, `js/entidades.js`, `js/cenario.js` para os novos tiles): depois de P3 e da história.
- **P5 Fases com segredos** (`js/fases.js` via `ferramentas/gera_fases.py` ou edição direta, `test/fases.test.js`): depois de P3. Segredos por cão, plaquinhas, props narrativos (tiles de decoração novos).
- **P6 Menu profissional** (`js/main.js`): depois que a história terminar de mexer em main.js.
