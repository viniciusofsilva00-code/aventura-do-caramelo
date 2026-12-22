# Caramelo: Mundo Afora (jogo 3, 2D com mapa-múndi) — CONTRATO entre módulos

HTML + JS puro, ES modules, SEM build, SEM bibliotecas, SEM assets externos (tudo desenhado em código no canvas).
Pasta: `mundo/`. Rodar: `python3 -m http.server 8000` na raiz → http://localhost:8000/mundo/
Textos do jogo em português. Personagem original: Caramelo, vira-lata caramelo brasileiro. Nada copiado de jogos existentes (nomes, sprites, músicas).

## Resolução
- Canvas interno 384×216 (16:9), `imageSmoothingEnabled=false`, escalado para caber na janela (escala inteira quando possível).
- TILE = 16 px.

## Arquivos e donos
| Arquivo | Dono | Exporta |
|---|---|---|
| `index.html` | CORE | canvas `#tela`, botões de toque, `<script type="module" src="js/main.js">` |
| `js/motor.js` | CORE | `W, H, TILE, Input, iniciaMotor(canvas), trocaCena(cena, dados), texto(ctx,str,x,y,{cor,alinha,escala,sombra}), caixa(ctx,x,y,w,h)` |
| `js/fisica.js` | CORE | física pura (sem DOM), testável no Node |
| `js/sprites.js` | CORE | desenho de Caramelo, inimigos, itens, tiles por tema, fundos parallax |
| `js/entidades.js` | CORE | inimigos, itens, power-ups, chefão |
| `js/fase.js` | CORE | `criaCenaFase()` → cena de fase (usa FASES, estado, audio) |
| `js/main.js` | CORE | fluxo: título → mapa → fase → mapa… |
| `js/fases.js` | FASES | `MUNDOS`, `FASES` |
| `js/mapa.js` | MAPA | `criaCenaMapa()` → cena do mapa-múndi |
| `js/estado.js` | MAPA | estado global + save |
| `js/audio.js` | AUDIO | `audioOn, alternaMudo, mudo, SFX, tocaMusica(nome), paraMusica(), atualizaMusica()` |
| `test/*.test.js` | cada dono | `cd mundo && node --test` |

## Cena (interface)
```js
{ entra(dados){}, atualiza(dt){}, desenha(ctx){}, sai(){} }   // dt fixo = 1/60 s
```
`trocaCena(cena, dados)` chama `sai()` da atual e `entra(dados)` da nova (com fade preto de 0,3 s feito pelo motor).

## Input (motor.js) — objeto global `Input`, atualizado a cada quadro
Campos booleanos "segurado": `esq, dir, cima, baixo, pulo, acao, start, voltar`.
Campos "apertado neste quadro" (borda): `puloP, acaoP, startP, voltarP, cimaP, baixoP, esqP, dirP`.
- Teclado: setas/WASD movem; Espaço/Z/K/↑? NÃO — pulo = Espaço, Z, K; ação (correr/latir) = Shift, X, J; start = Enter; voltar = Esc/Backspace; M = mudo (chama audio.alternaMudo); F = tela cheia.
- Gamepad (API Gamepad): direcional/analógico, A=pulo, B/X=ação, Start.
- Toque: ◀ ▶ ▼ à esquerda, PULO e AÇÃO à direita, START no topo; só aparece em telas de toque.

## Estado (estado.js)
```js
export const estado = { vidas:5, ossos:0, pontos:0, forma:0 /*0 pequeno,1 pernil,2 bola de tênis*/,
  concluidas:{}, /* id → true */  dourados:{}, /* id → [bool,bool,bool] */  posMapa:'1-1', checkpoint:null };
export function salva(){}  export function carrega(){}  export function reinicia(){}
export function faseLiberada(id){}  // true se é a 1-1 ou se alguma fase vizinha no mapa foi concluída
```
localStorage chave `caramelo-mundo`.

## fases.js
```js
export const MUNDOS = [ {n:1, nome:'Quintal da Vó', tema:'quintal'}, ... ];   // 5 mundos
export const FASES = [ { id:'1-1', mundo:1, nome:'Primeiro Latido', tema:'quintal', tempo:300,
   musica:'quintal', chefe:false, mapa:[ /* strings de largura igual, altura 15 a 30 linhas */ ] }, ... ];
```
Temas: `quintal`, `praia`, `caverna`, `cidade`, `fabrica` (+ `ceu` opcional). Música = nome do tema ou `chefe`.

### Legenda dos tiles (o mapa é a fonte da verdade; a última linha costuma ser chão)
```
.  vazio                       #  chão/terra do tema (sólido)
B  bloco sólido (pedra/metal)  =  tijolo quebrável (quebra com cabeçada se forma>=1; senão só treme)
?  bloco de item: solta 1 osso  !  bloco de power-up: pernil (forma 0) ou bola de tênis (forma>=1)
-  plataforma atravessável por baixo (one-way)
o  osso (moeda; 100 ossos = 1 vida)          *  OSSO DOURADO (exatamente 3 por fase, escondidos/difíceis)
^  espinhos (dano)             L  lava/ácido (morte)
w  água (nadar: pulo repetido sobe, gravidade baixa)
R  mola/trampolim (pulo muito alto)
F  plataforma que cai 0,5 s depois de pisada (volta depois)
H  plataforma móvel horizontal (vai e volta 4 tiles)   V  plataforma móvel vertical (4 tiles)
<  esteira para a esquerda     >  esteira para a direita
C  checkpoint (hidrante; ao tocar vira ativo)
P  início do jogador (1 por fase)              G  fim da fase: casinha do Caramelo (1 por fase)
| (barra vertical) bandeira/estaca decorativa — opcional
```
Inimigos (o tile embaixo deles é vazio):
```
g  gato (anda, vira na parede/beirada; pisão derruba)
r  rato (rápido, cai das beiradas)
p  pombo (voa em onda; pisão derruba)
s  sapo (pula a cada 1,5 s)
a  robô aspirador (persegue o jogador no chão; precisa de 2 pisões)
e  ouriço/porco-espinho (NÃO pode pisar; só latido ou bola de tênis)
c  caranguejo (praia; anda de lado, pinças: pisão ok)
b  morcego (caverna; dorme no teto, mergulha quando o jogador passa embaixo)
K  chefão (só em fases com chefe:true; arena ≥ 24 tiles largura). Mundo 3: Gato Rei da Mina; Mundo 5: MECA-BIGODE.
```

## Mecânicas do jogador (fase.js / fisica.js)
- Aceleração/desaceleração suaves; correr segurando AÇÃO (velocidade máx. maior).
- Coyote time 0,1 s, buffer de pulo 0,12 s, pulo variável (soltar corta), leve "apex hang", queda máxima limitada.
- Wall-slide e wall-jump em paredes sólidas.
- Latido (AÇÃO apertado rápido, cooldown 0,5 s): onda curta à frente que atordoa/derruba inimigos; quebra `=`.
- Formas: 0 pequeno → pernil (1) aguenta 1 golpe extra → bola de tênis (2) AÇÃO arremessa bolinha quicante. Dano reduz a forma; dano em forma 0 = morte.
- Pisão em inimigo → quica (pular segurado quica mais alto); combos de pisões dão mais pontos.
- Câmera com lookahead e deadzone, segue em X e Y; screen shake; partículas (poeira ao aterrissar, faíscas).
- HUD: vidas, ossos, ossos dourados da fase (3 slots), pontos, tempo.
- Fim da fase: tocar a casinha G → festa (contagem de tempo vira pontos) → volta ao mapa.

## Fluxo (main.js)
título ("CARAMELO: MUNDO AFORA", aperte START) → mapa-múndi → fase → (venceu: marca concluída, volta ao mapa e desbloqueia caminho) / (morreu: perde vida, volta ao mapa; 0 vidas: game over → vidas=5, volta ao mapa, mantém progresso).
`criaCenaMapa({ aoEntrarFase(id) })` e `criaCenaFase({ aoFim({id, venceu, dourados:[b,b,b]}) })` — main.js liga uma na outra.
Atalho de teste: `?fase=2-3` abre direto na fase; `?mapa=tudo` libera todas.

## Poderes dos cães e tiles novos (P3, física pura em `fisica.js`)
Tiles (em `mundoDeMapa`, que agora também expõe `tile(tx,ty)`, `fresta`, `vento`, `gelo`):
```
d  terra fofa (sólido; Paçoca cava, Pipoca-bola quebra)   X  parede rachada (sólido; Pipoca-bola/trovão quebram)
t  fresta (sólido só para hitbox com h > K.frestaH = 10; Paçoca h 9 e Pipoca-bola h 10 passam; desenhar como teto baixo)
v  corrente de vento (não sólido; levanta só quem está planando)
i  gelo (sólido, atrito baixo; Nevasca não escorrega)     S  sino-botão (sólido; evento ao encostar)
```
`j.mods.poder` (em `caes.js`): `planador` Caramelo, `cavar` Paçoca, `bola` Pipoca, `nuvem` Floquinho, `trovao` Trovão, `arranque` Nevasca, `mola` Parafuso.
Estado novo no jogador: `j.planando`, `j.bola` (Pipoca rolando: derruba inimigos ao encostar), `j.carga` 0→1 (Trovão/Parafuso), `j.dashT` (>0 = arrancando), `j.dashRec`, `j.h` muda (Paçoca 9, bola 10; sprite ancorado nos pés).
Eventos extras devolvidos por `atualizaJogador` (sempre presentes; vazios/null/false quando nada acontece). A FASE aplica:
- `cava: [{tx,ty}]` Paçoca cavou `d` (AÇÃO segurado 0,2 s encostado; BAIXO cava o chão) → trocar por `.`.
- `quebra: [{tx,ty,tile}]` bola rolando contra `X`/`d` → trocar por `.` (a física já manteve o embalo).
- `congela: [{tx,ty}]` água sob/à frente da Nevasca arrancando → trocar `w` por `i` NO MESMO QUADRO; voltar a `w` em 3 s.
- `sino: [{tx,ty}]` encostou num `S` (repete enquanto encosta: a fase faz o debounce) → abre portão `|` por 5 s.
- `nuvem: {x,y}|null` Floquinho pulou no ar → degrau one-way temporário (1 s) centrado em x, topo em y.
- `trovao: {x,y,dir,alcance}|null` Trovão soltou AÇÃO com carga cheia (0,8 s); alcance = 34 × latido × 2 → quebra `X`, ativa `S`, atordoa.
- `superPulo: bool` Parafuso pulou com carga cheia (BAIXO parado 0,5 s); `arranque: bool` Nevasca começou a arrancada.
- Mola `R`: multiplicar o impulso por `fatorMola(j)` (exportado; 1,3 para Pipoca em bola, 1 nos demais).
- Parafuso (`mods.pesado`) não nada: afunda e anda no fundo; `imuneEspinho` continua valendo para `^`.
