# Caramelo e a Ordem da Lanterna — Documento de Design (GDD) v1

> Para aprovar. Nada disto foi implementado ainda. É o jogo 3 reimaginado: fantasia medieval mágica, com personagens humanoides (cães em duas patas), um grupo com troca na hora e metroidvania com cutscenes e mapa. Campanha principal de 2 h ou mais.

## 1. Visão em uma frase
Um vira-lata sem nome atravessa um reino mágico, forma uma família de heróis improváveis e descobre que a luz que procura sempre esteve em quem caminha ao lado dele.

**Pilares**
1. **Família que cresce:** cada amigo entra com história, personalidade e uma habilidade que muda o jogo.
2. **Trocar é jogar:** o grupo inteiro anda junto e os puzzles e as lutas pedem combinar habilidades (estilo Trine e Lost Vikings).
3. **Um reino que se abre:** metroidvania. Novas habilidades abrem caminhos antigos, com segredos em todo canto.
4. **Uma história de verdade:** cutscenes, diálogos entre os personagens e um vilão com profundidade.

Inspirações de clima: escola de magia, castelos, florestas encantadas, Harry Potter (sem copiar nada). Na jogabilidade: Hollow Knight (mundo), Trine (grupo), Ori (emoção) e Mario World (mapa claro).

## 2. O mundo: Reino de Lumen
Um reino medieval de bichos falantes. Cada noite, a **Grande Lanterna**, no alto da Torre de Lumen, acende e guia todos os perdidos de volta para casa. Os cães são a raça mais leal do reino, e a **Ordem da Lanterna**, uma antiga irmandade de guardiões, os protegia.

**O incidente:** a Lanterna se apagou. Sem ela, uma névoa cinza, a **Bruma**, cobre o reino. Quem respira a Bruma esquece quem ama. As famílias se separam e as vilas se calam.

## 3. Personagens jogáveis (grupo)
Todos são cães humanoides em pixel art detalhado (~48 px), com roupas medievais. Cada um tem uma habilidade de travessia, que abre o mapa, e uma de combate.

| Personagem | Quem é | Visual | Travessia | Combate | Arco |
|---|---|---|---|---|---|
| **Caramelo** (vira-lata) | Órfão da rua do mercado, sem nome; as crianças o chamam assim. Corajoso e brincalhão, com medo de ser deixado. | Capa marrom remendada, cachecol vermelho, orelhas caídas | **Planar** com a capa; mais tarde, **passo da lanterna** (atravessa a Bruma) | Espada de madeira, depois a Lâmina de Lumen | Aprender que pode ter um lar e merecer amor |
| **Floquinho** (poodle) | Aprendiz de maga expulsa da Academia de Altocéu por "magia exibida demais". Vaidosa, brilhante e insegura. | Vestido de maga lilás, chapéu pontudo, pompons | **Pulo triplo** com nuvens de lã mágica | Raios de faísca, curtos | Parar de buscar aprovação e confiar em si |
| **Paçoca** (salsicha) | Ladrãozinho medroso e piadista da Guilda dos Túneis | Gorro e jaqueta de couro, lanterna de mineiro | **Cavar** e passar por frestas | Pá giratória | Trocar a fuga pela coragem de ficar |
| **Trovão** (pastor) | Ex-capitão da Guarda Real, caído em desgraça, desconfiado | Armadura amassada, escudo grande | **Escudo** (bloqueia projéteis, empurra blocos, vira plataforma); **brado** que quebra paredes | Golpe de escudo e brado atordoante | Perdoar a si mesmo pela noite em que a Lanterna caiu |
| **Pipoca** (pug) | Curandeira e cozinheira da Taverna do Javali, mandona, sábia, mãezona | Avental, colher-de-pau-cajado, bolsas de ervas | **Rolar** como bola (atravessa túneis, quica em fungos) | Poções em arco; **cura o grupo** | Deixar os outros cuidarem dela |
| **Nevasca** (husky) | Exploradora silenciosa das Montanhas Geladas, que esconde um passado com o vilão | Manto de pele, arco, máscara branca | **Arrancada de gelo** (congela a água, desliza) | Flechas de gelo | Revelar a verdade e escolher a família nova |
| **Bigode** (gato, NPC) | Gato mercador e cínico, ajudante opcional | — | — | — | Alívio cômico, loja e dicas |

**Troca na hora:** o botão TROCAR (Q/E ou LB/RB) alterna entre os membros já reunidos. Os outros seguem como "fantasmas de luz" atrás do personagem ativo. A vida é compartilhada pelo grupo e cada um tem a sua barra de magia.

## 4. O vilão: o Arquimago Sombrio **Vesper Dunmoor**
- **Quem era:** o maior mago da Academia de Altocéu, um gato-lince que chegou ao reino como órfão. Nunca foi aceito: diziam que gatos não eram leais. Mesmo sendo o mais brilhante, foi recusado pela Ordem da Lanterna, que só aceitava cães.
- **A ferida:** viu a irmã caçula, **Lira**, se perder numa noite de tempestade. A Lanterna não guiou Lira até ele, porque ela não "pertencia" a nenhuma casa registrada pela Ordem. Ela nunca foi encontrada.
- **A lógica:** "A Lanterna só ilumina quem já tem um lar. É uma luz para os escolhidos." Então ele **apagou a Lanterna** e criou a Bruma. Se ninguém lembra quem ama, ninguém mais é escolhido nem abandonado: todos ficam iguais na escuridão.
- **Por que é mau de verdade:** ele sabe que a Bruma faz famílias inteiras sofrerem e aceita o preço. Transforma bichos em servos cinzentos e manipula os amigos do Caramelo usando as feridas de cada um.
- **Profundidade (estilo DreamWorks):** elegante, irônico, quase sempre calmo. Tem razão sobre a injustiça da Ordem, mas a solução dele é monstruosa.
- **Reviravolta:** a Nevasca era aprendiz dele. E a Lira está viva: perdeu a memória na Bruma e vive com outro nome como a **Vó Cida da floresta**, que cuida do Caramelo no começo.
- **Final:** o Caramelo reacende a Lanterna com a "luz da família" e, pela primeira vez, ela ilumina os que ninguém escolheu. Vesper vê a Lanterna iluminar a irmã. Não há perdão fácil: ele aceita o exílio para reparar o que fez, e a Ordem muda as regras e passa a aceitar todos.

## 5. Estrutura: metroidvania + cutscenes + mapa
- **Um reino conectado**, com 6 regiões e salas de tela-e-meia a 3 telas cada, ligadas por portas. São de 120 a 150 salas no total.
- **Mapa do reino** (tecla M): visão completa no estilo pergaminho, com as salas exploradas, ícones de segredo, portões que pedem uma habilidade e marcadores de objetivo. É o "mapa para ver tudo" que você gostou, agora como mapa do metroidvania.
- **Hub:** a **Vila Quebra-Pote**, com a taverna da Pipoca (descanso e diálogos do grupo), a loja do Bigode e o quadro de missões secundárias.
- **Cutscenes** com quadros ilustrados e diálogos com retrato, nos marcos da história. Há **conversas de fogueira** opcionais entre os personagens nos pontos de salvamento.
- **Pontos de salvamento:** lanternas pequenas. Acender uma salva o jogo, cura e permite viagem rápida entre lanternas acesas.

### Regiões e ordem das habilidades
| # | Região | Tema | Personagem que entra | Habilidade que abre |
|---|---|---|---|---|
| 1 | Bosque de Musgo + Vila Quebra-Pote | Floresta encantada, vila | Caramelo | Planar com a capa |
| 2 | Academia de Altocéu | Castelo-escola de magia, bibliotecas voadoras | Floquinho | Pulo triplo |
| 3 | Minas de Cristal da Guilda | Túneis, cristais de memória | Paçoca | Cavar e frestas |
| 4 | Cidadela da Guarda | Muralhas, tempestade | Trovão | Escudo e brado |
| 5 | Pântano dos Fungos e Taverna | Pântano bioluminescente | Pipoca | Rolar e cura |
| 6 | Picos Gelados | Neve, ruínas da Ordem | Nevasca | Arrancada de gelo |
| 7 | Torre de Lumen (final) | Torre na Bruma, todas as habilidades juntas | — | Passo da lanterna |

Cada região tem 1 chefe (um guardião enfeitiçado pela Bruma, com motivação própria), 1 ou 2 mini-chefes, cristais de memória com a história do Vesper e segredos que só abrem voltando com outra habilidade.

### Estimativa de tempo (campanha principal)
| Parte | Tempo médio |
|---|---|
| Região 1 (tutorial e vila) | 15 min |
| Regiões 2 a 6 (5 × ~17 min) | 85 min |
| Torre final e chefe | 20 min |
| Cutscenes e diálogos | 10 min |
| **Total principal** | **~2 h 10 min** |
| Com segredos e 100% | ~3 h 30 min |

## 6. Mecânicas
- **Movimento base:** corrida com aceleração, pulo variável, coyote e buffer, quina, wall-slide (física já pronta e testada).
- **Combate:** ataque corpo a corpo com combo de 3, recuo, invencibilidade curta, hit-stop. Inimigos com padrões legíveis.
- **Puzzles de grupo** (exemplos):
  - Trovão segura o escudo como plataforma e Floquinho pula triplo de cima dele.
  - Paçoca cava por baixo e abre uma alavanca que libera a água; Nevasca congela a água para o grupo atravessar.
  - Pipoca rolando ativa placas em sequência enquanto o Caramelo plana na corrente de vento.
- **Progressão:** corações (vida), cristais de magia, **Brasões da Ordem** (colecionável principal, que dá upgrades) e **páginas do diário de Lira** (lore).
- **Diálogo contextual:** ao entrar numa sala nova, o grupo comenta em balões curtos que não pausam o jogo.

## 7. Arte e som
- Pixel art detalhado no estilo do pacote Sunny Land (que já usamos) para os cenários. Personagens próprios de ~48 px, gerados em código como os cães atuais, só que humanoides, com 8 a 12 animações cada.
- Tilesets por região: a floresta usa o Sunny Land; castelo, minas, neve e torre vêm de pacotes CC0 adicionais (por exemplo, os de ansimuz, "Gothicvania"/"Magic Cliffs", e o "Tiny Swords") ou são desenhados em código.
- Fonte pixel Tiny5 (já em uso).
- Música de fantasia CC0 por região e efeitos de magia (o agente de áudio já está nessa direção).

## 8. Plano de construção (por etapas, uma de cada vez, cada uma jogável)
1. **Fundação:** motor de salas conectadas (portas, transição, câmera por sala), save por lanterna e mapa do reino. Reaproveita a física e o motor atuais.
2. **Grupo:** troca na hora, seguidores, vida compartilhada, HUD do grupo e testes.
3. **Personagens humanoides:** Caramelo e Floquinho primeiro, com sprites e animações.
4. **Região 1 + Vila + história de abertura:** jogável de ponta a ponta (~15 min). **Ponto de checagem com você.**
5. **Região 2 (Academia) + Floquinho + chefe.**
6. Regiões 3 a 6, uma por etapa, cada uma com personagem, chefe e cutscenes.
7. Torre final, final da história e polimento (dificuldade, segredos, 100%).

A versão atual (Mundo Afora) fica salva no histórico do Git e continua jogável até a nova substituir.

## 9. Decisões para você aprovar
- [ ] Nome do jogo: **"Caramelo e a Ordem da Lanterna"**?
- [ ] O vilão **Vesper Dunmoor** e a reviravolta da Lira/Vó Cida.
- [ ] Os 6 personagens e as habilidades da tabela.
- [ ] As 7 regiões nesta ordem.
- [ ] Começar pela etapa 1 (fundação) e parar na etapa 4 para você jogar e opinar.
