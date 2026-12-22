# Caramelo e a Ordem da Lanterna — Documento de Design (GDD) v1

> Para aprovar. Nada disto foi implementado ainda. **A fonte da verdade da história é o Lendário em [lore/](lore/README.md)**: mundo, magia, povos, eras, personagens e o recorte. Este GDD cuida da jogabilidade.
> É o jogo 3 reimaginado: fantasia medieval mágica, com personagens humanoides (cães em duas patas), um grupo com troca na hora e metroidvania com cutscenes e mapa. Campanha principal de 2 h ou mais.

## 1. Visão em uma frase
Um vira-lata sem nome atravessa um reino mágico, forma uma família de heróis improváveis e descobre que a luz que procura sempre esteve em quem caminha ao lado dele.

**Pilares**
1. **Família que cresce:** cada amigo entra com história, personalidade e uma habilidade que muda o jogo.
2. **Trocar é jogar:** o grupo inteiro anda junto e os puzzles e as lutas pedem combinar habilidades (estilo Trine e Lost Vikings).
3. **Um reino que se abre:** metroidvania. Novas habilidades abrem caminhos antigos, com segredos em todo canto.
4. **Uma história de verdade:** cutscenes, diálogos entre os personagens e um vilão com profundidade.

Inspirações de clima: escola de magia, castelos, florestas encantadas, Harry Potter (sem copiar nada). Na jogabilidade: Hollow Knight (mundo), Trine (grupo), Ori (emoção) e Mario World (mapa claro).

## 2. Mundo, personagens e vilão
Ver o Lendário:
- **Mundo:** sem humanos, as Terras de Lume (lore/01 a 06).
- **Personagens e vilão:** lore/07. O grupo é Caramelo, Paçoca, Floquinho, Trovão, Pipoca e Nevasca. O vilão é Vesper Dunmoor, o lince Arquimago Desbotado.
- **Atos e capítulos:** lore/08.

## 3. Grupo e troca na hora
- O botão TROCAR (Q/E ou LB/RB) alterna entre os membros já reunidos. Os outros seguem como "fantasmas de luz". A vida é do grupo e cada um tem a sua barra de lume.
- **Ordem de entrada:** Caramelo e Floquinho (prólogo), Paçoca (cap. 1), Trovão (cap. 4), Pipoca (cap. 5), Nevasca (cap. 6; antes disso é rival e mini-chefe).
- **Fagulha, o dragão:** companheiro que acende tochas, ilumina, derrete gelo e, no Ato III, voa curto com o grupo.
- **Estrutura da busca:** a Fagulha precisa provar as **Seis Chamas dos Povos** (Rio, Palavra, Forja, Lar, Sem-Casa, Uivo); cada região dá uma.
- **Medidor de Laço** entre pares: sobe com fogueiras e ações juntas e libera golpes em dupla (Lei 1 do Lume).

| Personagem | Travessia | Combate |
|---|---|---|
| Caramelo | Planar com a capa → Lume de Encruzilhada (golpes de laço) | Espada de madeira → Lâmina de Lumen |
| Paçoca | Cavar e frestas → Broca | Pá giratória |
| Floquinho | Pulo triplo (nuvens) → Runas à distância | Faíscas |
| Trovão | Escudo-plataforma, empurrar, brado quebra-parede | Golpe de escudo |
| Pipoca | Rolar e quicar em fungos | Poções; cura o grupo e limpa a Bruma |
| Nevasca | Arrancada de gelo (congela água) | Flechas de gelo |

## 4. Inimigos
- **Cinzentos:** bichos tomados pela Bruma (vítimas, não monstros). Ao vencer um, ele recupera a cor por um instante e foge.
- **Chefes por capítulo:** Cervo de Musgo, Grimório Devorador, Toco (na Broca Gigante), Grão-Mestre Bastião, Rainha-Sapo da Bruma, Uivo Sem Nome, Grael (mini) e Vesper (3 fases).
- **Nevasca:** rival nos caps. 1, 3 e 5.

## 5. Estrutura: metroidvania + cutscenes + mapa
- **Um reino conectado**, com 6 regiões e salas de tela-e-meia a 3 telas cada, ligadas por portas. São de 120 a 150 salas no total.
- **Mapa do reino** (tecla M): visão completa no estilo pergaminho, com as salas exploradas, ícones de segredo, portões que pedem uma habilidade e marcadores de objetivo. É o "mapa para ver tudo" que você gostou, agora como mapa do metroidvania.
- **Hub:** a **Vila Quebra-Pote**, com a taverna da Pipoca (descanso e diálogos do grupo), a loja do Bigode e o quadro de missões secundárias.
- **Cutscenes** com quadros ilustrados e diálogos com retrato, nos marcos da história. Há **conversas de fogueira** opcionais entre os personagens nos pontos de salvamento.
- **Pontos de salvamento:** lanternas pequenas. Acender uma salva o jogo, cura e permite viagem rápida entre lanternas acesas.

### Regiões e ordem das habilidades
| # | Região | Tema | Personagem que entra | Habilidade que abre |
|---|---|---|---|---|
| 1 | Vila Quebra-Pote + Bosque de Musgo | Vila de mercado, floresta encantada | Caramelo + Floquinho; Paçoca | Pulo triplo; cavar; planar |
| 2 | Academia de Altocéu | Castelo-escola de magia, bibliotecas voadoras | (arco da Floquinho) | Runas |
| 3 | Minas de Cristal da Guilda | Túneis, cristais de memória | (arco da Paçoca) | Broca |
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
- [ ] O Lendário (lore/) como base: mundo sem humanos, magia do Lume, povos, eras.
- [ ] O vilão **Vesper Dunmoor**: a causa justa usada para ressuscitar a irmã; Bastião como vilão do sistema.
- [ ] O Caramelo ladrão que vive sozinho com os Pequenos do Beco; a Floquinho desde o prólogo.
- [ ] Os 6 personagens e as habilidades da tabela.
- [ ] As 7 regiões nesta ordem.
- [ ] Começar pela etapa 1 (fundação) e parar na etapa 4 para você jogar e opinar.
