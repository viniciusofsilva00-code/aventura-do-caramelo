# As Aventuras do Caramelo

Jogo de plataforma 2D no estilo 8-bit. Escolha um dos três cães e atravesse o quintal, o parque e os telhados da cidade até a casinha.

**Jogar:** https://viniciusofsilva00-code.github.io/aventura-do-caramelo/

## Modos

| Modo | Inimigos | Prêmio ao vencer o jogo |
|---|---|---|
| Fácil | cerca de metade | libera o Floquinho |
| Médio | quantidade normal | libera o Trovão |
| Difícil | quase o dobro | libera a Nevasca |
| Impossível | cerca de quatro vezes mais, e mais rápidos | libera o Parafuso |

Os cães liberados ficam salvos no navegador. Também existe um código secreto, digitado na tela inicial, que libera todos de uma vez.

## Personagens

| Cão | Raça | Velocidade | Pulo | 1 pernil | 2 pernis: super poder |
|---|---|---|---|---|---|
| Caramelo | vira-lata | média | médio | capa de herói | **Voo**: segurar o pulo no ar faz voar |
| Paçoca | salsicha | alta | baixo | piloto | **Turbo**: corre muito mais rápido e atropela os inimigos |
| Pipoca | pug | baixa | alto | realeza | **Terremoto**: pula mais alto e a aterrissagem derruba os inimigos por perto |
| Floquinho 🔒 | poodle | média | médio | bailarina | **Pulo triplo**: mais dois pulos no ar |
| Trovão 🔒 | pastor | alta | médio | policial | **Latido sônico**: ondas de latido derrubam os inimigos à frente |
| Nevasca 🔒 | husky | alta | alto | gelo | **Congelar**: os inimigos param e quebram ao encostar |
| Parafuso 🔒 | robô | média | médio | antena | **Ímã de ossos**: os ossos por perto vêm até ele |

### Parafuso, o cão-robô

- Sempre ativo: engole os gatos e não leva dano deles; os robôs aspiradores viram aliados, seguem ele e não machucam.
- Em compensação, com ele o mundo se desfaz:
  - um segundo depois do início, uma onda apaga o chão atrás dele. Ela fica mais rápida a cada fase e em modos mais difíceis, e acelera para alcançá-lo se ele abrir muita vantagem (perto de plataformas móveis ela desacelera um pouco);
  - pedaços de chão à frente tremem, racham e caem;
  - pedras caem do céu depois de um aviso vermelho e machucam o Parafuso.
  - a tela fica avermelhada, pulsando, com bordas escuras, e a música da fase toca mais rápida.
- Depois da fase 3 vem o chefão **MECA-BIGODE**, um gato-robô gigante que corre, salta e atira parafusos. Ele machuca o Parafuso e precisa de 5 pisões na cabeça.

O primeiro pernil, que sai dos blocos, muda o cão para a segunda forma e aguenta um golpe extra. Pegar outro pernil nessa forma ativa o super poder por 15 segundos (a barra aparece embaixo do placar). Levar dano tira o pernil e o super poder.

## Regras

- Uma vida extra a cada 20 ossos (máximo de 9 vidas).
- Perdeu todas as vidas: a jornada recomeça na fase 1.
- Fases longas: quintal com 168 colunas (300 s), parque com 180 (400 s) e telhados com 192 (450 s).

## Controles

- Setas ou A/D: andar
- Espaço, W ou ↑: pular (segurar pula mais alto)
- Enter ou Esc: pausar. No menu de pausa, escolha entre continuar e voltar ao menu inicial
- Esc ou Backspace: voltar (da escolha de modo para a de cão, e dela para a tela inicial); no celular, botão VOLTAR no canto
- F: tela cheia · M: liga e desliga som e música
- No celular: botão TELA CHEIA no menu e TELA durante o jogo. No iPhone (o Safari não permite tela cheia em páginas), use Compartilhar → Adicionar à Tela de Início e abra pelo ícone: o jogo roda sem a barra do navegador
- No celular, botões na tela (TELA liga a tela cheia)

## Como funciona

Um único `index.html` com HTML, CSS e JavaScript puro em `<canvas>`, sem bibliotecas. A altura interna é de 240 pixels e a largura acompanha a janela (de 256 a 480). Sprites desenhados em código; efeitos e músicas chiptune (menu, uma por fase, chefão e vitória) gerados com Web Audio a partir de partituras no próprio script (`SONGS`).

Para adicionar uma fase, acrescente um objeto `{name, sub, theme, time, map}` ao array `LEVELS`. A legenda dos tiles está no topo do script.

## Jogo 3D (`/3d/`)

O mesmo jogo em 3D, em terceira pessoa: a câmera fica atrás e um pouco acima do cão, que corre por um corredor de blocos coloridos (estilo low-poly) com cenário em volta. As regras são as do jogo 2D: mesmas fases (Quintal, Parque, Cidade e o chefão MECA-BIGODE), cães, modos, super poderes, física, pontos e vidas, e as mesmas músicas e efeitos sonoros. Os cães liberados ficam salvos numa chave própria do navegador, separada do jogo 2D.

**Jogar:** o mesmo link do jogo 2D com `/3d/` no final (ou o botão "JOGAR 3D" no jogo clássico do jogo clássico). Dentro do 3D, "Voltar ao clássico" leva de volta.

### Controles do 3D

- ↑ ou W: andar para a frente · ↓ ou S: andar para trás (a câmera continua olhando para a frente)
- Espaço: pular (segurar pula mais alto; soltar corta o pulo; no topo o cão paira um instante)
- Enter ou Esc: pausar · Esc ou Backspace: voltar nos menus
- F: tela cheia · M: liga e desliga som e música (o áudio só começa depois do primeiro toque ou tecla)
- No celular: botões na tela (◀ ▶, PULO, START e TELA)

### Código para liberar tudo (3D)

Na tela inicial ou na escolha de cão, digite **LIBERATUDO** ou o código Konami **↑ ↑ ↓ ↓ ← → ← → B A** (teclado). Aparece "TUDO LIBERADO!": todos os cães e modos ficam liberados (salvo no navegador, chave `caramelo3d`) e, depois de escolher o modo, surge uma tela para escolher a fase inicial. No celular, o código do jogo 2D (◀ ◀ ▶ ▶ ◀ ▶ ◀ ▶ na tela inicial) também libera tudo.

### Chefão MECA-BIGODE

Pule 5 vezes na cabeça dele. Ele anda atrás do cão (mais rápido a cada golpe), salta a cada 2,5 s e atira raios; encostar de lado ou ser atingido machuca. A barra CHEFE no canto da tela mostra a vida que resta. Os modos não mudam o chefão. Só o Parafuso chega até ele: com os outros cães o jogo termina na Cidade, como no jogo 2D.

### Como rodar e testar o 3D

```
python3 -m http.server 8000     # na raiz do repositório; abra http://localhost:8000/3d/
cd 3d && node --test            # testes da lógica (sem dependências)
```

O 3D usa Three.js por CDN (precisa de internet). Atalho de teste: `/3d/?fase=2`, `?fase=3` ou `?fase=4` abre direto no Parque, na Cidade ou no chefão.

Arquivos: `3d/logica.js` (toda a regra, testável no Node), `3d/camera.js`, `3d/cenario.js` (cenário e modelo do cão), `3d/audio.js` (som e músicas chiptune, copiados do jogo 2D) e `3d/index.html` (desenho, HUD, menus e toque).

## Jogo 3: Caramelo: Mundo Afora (`/mundo/`)

Plataforma 2D novo com **mapa-múndi**: 5 mundos (Quintal da Vó, Praia do Sol, Mina dos Cristais, Telhados da Cidade, Fábrica do MECA-BIGODE), 20 fases e 5 chefões (Gatão do Muro, Rei Caranguejo, Gato Rei da Mina, Pombo-Rei e MECA-BIGODE). Cada fase tem 3 ossos dourados escondidos, e o progresso fica salvo no navegador.

**História:** toda tarde a Vó assava biscoito de osso, e o Caramelo era o primeiro da fila. Até que a fábrica velha acordou: o MECA-BIGODE, gato-robô inventor, ligou uma antena que hipnotizou os bichos do bairro, entregou os amigos do Caramelo aos seus chefões e levou a Vó para fazer biscoito de sardinha infinito para o exército de gatos. O Caramelo segue o rastro pelo quintal, pela praia, pela mina e pelos telhados, e a cada chefe vencido resgata um amigo: Floquinho (Gatão do Muro), Trovão (Rei Caranguejo), Nevasca (Gato Rei da Mina). No 4-C, ao derrubar o Pombo-Rei, o controle remoto quebra e o Parafuso, cão-robô construído pelo vilão para caçar cachorros, abana o rabo pela primeira vez e muda de lado: é ele quem guia a turma pela fábrica até a cozinha onde a Vó está presa. O jogo abre com um prólogo de 6 cartões (só na primeira vez; START pula), cada fase mostra 2 linhas de história no cartão de abertura (PULO fecha) e vencer o 5-C mostra o epílogo. Os textos ficam em `mundo/js/fases.js` (`historia`, `intro`, `vilao`) e em `mundo/js/main.js` (`PROLOGO`, `EPILOGO`).

- **Controles:** setas/WASD andam; Espaço/Z/K pulam (segurar pula mais alto); Shift/X/J correm, latem e, na forma bola de tênis, arremessam a bolinha; Enter pausa; M deixa mudo; F põe em tela cheia. Também funciona com gamepad e com toque.
- **Movimento:** coyote time, buffer de pulo, wall-slide e wall-jump, nado, molas, esteiras, plataformas móveis e que caem, checkpoints (hidrante).
- **Atalhos de teste:** `/mundo/?fase=3-C` abre direto numa fase; `/mundo/?mapa=tudo` libera o mapa inteiro.
- **Testes:** `cd mundo && node --test`. Arquitetura em `mundo/CONTRATO.md`; os mapas são gerados por `mundo/ferramentas/gera_fases.py`.

**Cães e código (Mundo Afora):** 7 cães na tela de escolha (depois do título): Caramelo (equilibrado), Paçoca (rápido, pulo menor) e Pipoca (lento, pulo alto) já vêm liberados; Floquinho (pulo triplo) vence o 1-C, Trovão (latido com o dobro de alcance) o 2-C, Nevasca (latido congela inimigos por 3 s) o 3-C, Parafuso (ímã de ossos e imune a espinhos) o 4-C ou 30 ossos dourados. No título ou na escolha de cão, digite **LIBERATUDO**, use o Konami **↑ ↑ ↓ ↓ ← → ← → B A** ou toque **◀ ◀ ▶ ▶ ◀ ▶ ◀ ▶** para liberar todos os cães e todas as fases.
