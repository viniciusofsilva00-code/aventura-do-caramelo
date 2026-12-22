#!/usr/bin/env python3
# Gerador de fases do Caramelo: Mundo Afora. Saida: fases.js estatico.
import json, sys

class Lv:
    def __init__(s, W, H=15):
        s.W, s.H = W, H
        s.f = H - 3              # linha do topo do chao
        s.g = [['.'] * W for _ in range(H)]
        s.x = 0
    def row(s, y): return s.f - y          # y=0 -> superficie do chao
    def put(s, x, y, c):
        r = s.row(y)
        if 0 <= x < s.W and 0 <= r < s.H: s.g[r][x] = c
    def get(s, x, y):
        r = s.row(y)
        return s.g[r][x] if 0 <= x < s.W and 0 <= r < s.H else '#'
    def floor(s, x0, n, c='#', top=0):
        for x in range(x0, x0 + n):
            for r in range(s.row(top), s.H): s.g[r][x] = c
    def plat(s, x, y, n, c='-'):
        for i in range(n): s.put(x + i, y, c)
    def col(s, x, y0, y1, c='B'):
        for y in range(y0, y1 + 1): s.put(x, y, c)
    def rect(s, x0, y0, w, h, c):
        for x in range(x0, x0 + w):
            for y in range(y0, y0 + h): s.put(x, y, c)
    # --- chunks: cada um avanca o cursor ---
    def run(s, n, inimigos=(), ossos=(), top=0):
        x0 = s.x; s.floor(x0, n, top=top)
        for dx, c in inimigos: s.put(x0 + dx, top + 1, c)
        for dx, y in ossos: s.put(x0 + dx, top + y, 'o')
        s.x += n; return x0
    def pit(s, n, c='.'):
        x0 = s.x
        if c == 'w':                      # poca d'agua com fundo
            for x in range(x0, x0 + n):
                for r in range(s.row(0), s.H - 1): s.g[r][x] = 'w'
                s.g[s.H - 1][x] = '#'
        elif c != '.':
            for x in range(x0, x0 + n):
                for r in range(s.row(0) + 1, s.H): s.g[r][x] = c
        s.x += n; return x0
    def out(s):
        rows = [''.join(r) for r in s.g]
        assert all(len(r) == s.W for r in rows)
        return rows

FASES = []
def fase(id, mundo, nome, tema, ideia, lv, musica=None, chefe=False, tempo=300):
    m = lv.out()
    FASES.append(dict(id=id, mundo=mundo, nome=nome, tema=tema, ideia=ideia, tempo=tempo,
                      musica=musica or tema, chefe=chefe, mapa=m))

def fim(L, n=12):
    """trecho final com a casinha"""
    x0 = L.run(n, ossos=[(2, 2), (3, 3), (4, 4)])
    L.col(x0 + n - 1, 1, 6, 'B')
    L.put(x0 + n - 4, 1, 'G')
    L.put(x0 + n - 7, 1, '|')

def inicio(L, n=8):
    x0 = L.run(n); L.put(x0 + 2, 1, 'P'); L.col(0, 1, 12, 'B')
    return x0

# ======================= MUNDO 1: QUINTAL DA VO =======================
# 1-1 Primeiro Latido: tutorial puro.
L = Lv(170)
inicio(L, 10)
x = L.run(14, ossos=[(3, 1), (4, 1), (5, 1)])
L.plat(x + 6, 4, 1, '?'); L.plat(x + 9, 4, 1, '?')
x = L.run(12, inimigos=[(8, 'g')])
L.plat(x + 3, 4, 3, '='); L.put(x + 4, 4, '!')
L.put(x + 4, 8, '*')                          # dourado 1: em cima dos blocos (pula do = ... so alcanca via escada abaixo)
L.plat(x + 1, 7, 2, '-')                      # one-way para chegar ao dourado
x = L.run(4)
x = L.pit(2)                                   # primeiro buraco pequeno
x = L.run(14, inimigos=[(6, 'r'), (11, 'g')], ossos=[(2, 2), (3, 2)])
L.rect(x + 8, 1, 2, 2, '#')                   # degrau
x = L.pit(3)
x = L.run(10)
L.put(x + 3, 1, 'C')
x = L.run(16, inimigos=[(10, 'g')])
L.plat(x + 2, 3, 4, '-'); L.plat(x + 7, 6, 4, '-'); L.plat(x + 12, 9, 3, '-')
L.put(x + 13, 10, '*')                        # dourado 2: topo da escadinha one-way
L.plat(x + 7, 7, 3, 'o')
x = L.pit(3)
x = L.run(12, inimigos=[(5, 'r'), (8, 'r')], ossos=[(4, 3), (5, 3), (6, 3)])
L.rect(x + 1, 1, 1, 2, '#')
x = L.run(10)
L.plat(x + 2, 4, 5, '='); L.put(x + 4, 4, '?')
x = L.pit(4)
L.plat(x, 4, 4, '-')                           # ponte one-way sobre o buraco
x = L.run(14, inimigos=[(4, 'g'), (9, 'g')])
L.rect(x + 11, 1, 3, 3, '#')
x = L.pit(3)
L.put(x + 1, 9, '*')                           # dourado 3: acima do buraco, pulo alto do degrau
L.plat(x, 7, 3, '-')
x = L.run(20 - 1, ossos=[(i, 1) for i in range(3, 9)])
fim(L, L.W - L.x)
fase('1-1', 1, 'Primeiro Latido', 'quintal', 'tutorial: correr, pular, blocos ?, ! e = e o primeiro gato', L)

# 1-2 Varal da Vo: plataformas one-way no alto (varais) e primeiro wall-jump
L = Lv(190)
inicio(L, 8)
x = L.run(10, inimigos=[(7, 'g')])
x = L.run(20)
for i in range(4): L.plat(x + 1 + i * 5, 3 + (i % 2) * 2, 3, '-')
L.plat(x + 3, 3 + 1, 1, 'o'); L.plat(x + 13, 4, 1, 'o')
L.put(x + 10, 1, 'r'); L.put(x + 16, 1, 'r')
x = L.pit(5)
L.plat(x, 4, 5, '-')                           # varal sobre buraco
x = L.run(10)
L.put(x + 2, 1, 'C')
# primeiro wall-jump: corredor entre duas paredes, saida no alto
x = L.run(16)
L.col(x + 5, 4, 9, 'B'); L.col(x + 9, 1, 8, 'B')   # parede esq. suspensa (passa por baixo), dir. ate o chao
L.rect(x + 10, 1, 5, 8, '#')
L.put(x + 7, 12, '*')                          # dourado 1: topo do poco de wall-jump
L.plat(x + 6, 6, 1, 'o'); L.plat(x + 8, 9, 1, 'o')
L.put(x + 7, 1, 'o')
x = L.run(14)
L.rect(x, 1, 2, 8, '#')                        # desce do plato
L.plat(x + 2, 8, 3, '-')
L.put(x + 8, 1, 'g'); L.put(x + 11, 1, 'g')
x = L.run(14)
L.plat(x + 3, 4, 6, '='); L.put(x + 5, 4, '?'); L.put(x + 7, 4, '!')
L.put(x + 6, 1, 'g')
x = L.pit(3)
x = L.run(12, inimigos=[(4, 'r'), (6, 'r'), (8, 'r')])
x = L.pit(4)
L.plat(x + 1, 3, 2, '-')
x = L.run(10)
L.put(x + 3, 1, 'C')
x = L.run(22)
for i in range(5): L.plat(x + 2 + i * 4, 4 + i, 2, '-')
L.put(x + 19, 10, '*')                         # dourado 2: escada de varais
L.put(x + 8, 1, 'g'); L.put(x + 14, 1, 'g'); L.put(x + 17, 1, 'r')
x = L.pit(5)
x = L.run(14, ossos=[(2, 3), (3, 3), (4, 3)])
L.rect(x + 8, 1, 2, 3, '#'); L.put(x + 12, 1, 'g')
x = L.run(16)
L.rect(x + 4, 1, 1, 5, 'B')                     # muro alto: sobe pelo degrau
L.rect(x + 2, 1, 1, 2, '#')
L.put(x + 10, 8, '*')                          # dourado 3: varal alto depois do muro
L.plat(x + 9, 7, 3, '-')
fim(L, L.W - L.x)
fase('1-2', 1, 'Varal da Vó', 'quintal', 'varais one-way em zigue-zague e o primeiro wall-jump', L)

# 1-3 Horta Alta (vertical, 24 linhas): subida pela horta e telhado do galinheiro
L = Lv(170, 24)
inicio(L, 8)
x = L.run(12, inimigos=[(8, 'g')])
L.plat(x + 3, 4, 2, '?')
x = L.run(20)
# escada de terra para cima
L.rect(x + 2, 1, 4, 3, '#'); L.rect(x + 6, 1, 4, 6, '#'); L.rect(x + 10, 1, 10, 9, '#')
L.put(x + 13, 10, 'g'); L.put(x + 17, 10, 'r')
x = L.run(16)
L.rect(x, 1, 16, 9, '#')
L.put(x + 6, 10, 'C')
L.plat(x + 8, 13, 4, '='); L.put(x + 10, 13, '!')
# poco de wall-jump para o alto (segredo)
x = L.run(14)
L.rect(x, 1, 3, 9, '#'); L.rect(x + 3, 1, 8, 2, '#')
L.col(x + 5, 6, 18, 'B'); L.col(x + 9, 6, 18, 'B')  # chamine suspensa: pula pra dentro e sobe no wall-jump
L.put(x + 7, 20, '*')                           # dourado 1: topo da chamine secreta
L.put(x + 8, 3, 'o'); L.put(x + 9, 3, 'o')
L.rect(x + 11, 1, 3, 2, '#')
x = L.run(18)
L.rect(x, 1, 18, 2, '#')
for i in range(4): L.plat(x + 2 + i * 4, 6 + i * 2, 2, '-')
L.put(x + 15, 14, '*')                         # dourado 2: topo dos varais
L.put(x + 6, 3, 'g'); L.put(x + 12, 3, 'g')
x = L.pit(4)
L.plat(x, 3, 4, '-')
x = L.run(10, inimigos=[(5, 'r')])
L.put(x + 8, 1, 'C')
x = L.run(26)
L.rect(x + 3, 1, 4, 3, '#'); L.rect(x + 9, 1, 4, 5, '#'); L.rect(x + 15, 1, 4, 7, '#')
L.plat(x + 19, 10, 4, '=')
L.put(x + 20, 1, 'g'); L.put(x + 23, 1, 'g')
L.put(x + 21, 12, '*')                          # dourado 3: em cima dos tijolos altos
x = L.pit(3)
x = L.run(14, inimigos=[(4, 'g'), (8, 'r')], ossos=[(i, 3) for i in range(3, 10)])
fim(L, L.W - L.x)
fase('1-3', 1, 'Horta Alta', 'quintal', 'subida vertical pela horta com poco secreto de wall-jump', L)

# ======================= MUNDO 2: PRAIA DO SOL =======================
# 2-1 Areia Quente: molas e caranguejos
L = Lv(190)
inicio(L, 8)
x = L.run(14, inimigos=[(8, 'c')])
L.put(x + 5, 1, 'R'); L.plat(x + 3, 9, 5, '-'); L.plat(x + 3, 10, 5, 'o')
x = L.run(14, inimigos=[(5, 'c'), (10, 'c')])
L.plat(x + 4, 4, 3, '?')
x = L.pit(4)
x = L.run(8)
L.put(x + 3, 1, 'R')
x = L.pit(8)                                    # mola leva por cima do buraco grande
L.plat(x + 2, 6, 4, '-')
x = L.run(12)
L.put(x + 3, 1, 'C')
L.put(x + 9, 1, 'R')
L.plat(x + 7, 10, 5, '-'); L.put(x + 9, 11, '*')     # dourado 1: alto da mola
x = L.run(18, inimigos=[(5, 'c'), (9, 'c'), (13, 'c')])
L.plat(x + 3, 4, 6, '='); L.put(x + 5, 4, '!')
L.put(x + 15, 6, 'p')
x = L.pit(5)
x = L.run(14)
L.rect(x + 6, 1, 3, 7, '#'); L.put(x + 3, 1, 'R')
L.put(x + 11, 1, 'c')
x = L.run(12)
L.put(x + 4, 1, 'C')
x = L.pit(3, 'w')
x = L.run(16, inimigos=[(6, 'c'), (11, 'c')])
L.put(x + 2, 1, 'R'); L.plat(x + 0, 10, 6, '-'); L.put(x + 2, 11, '*')  # dourado 2
L.put(x + 9, 7, 'p')
x = L.pit(6)
L.plat(x + 2, 2, 2, '-')
x = L.run(14)
L.put(x + 5, 1, 'R'); L.rect(x + 8, 1, 3, 8, 'B')
L.put(x + 9, 10, '*')                           # dourado 3: topo do farol
fim(L, L.W - L.x)
fase('2-1', 2, 'Areia Quente', 'praia', 'molas na areia e caranguejos andando de lado', L)

# 2-2 Recife Fundo: quase tudo nadando
L = Lv(180)
inicio(L, 8)
x = L.run(6)
x0 = L.x
L.floor(x0, 160 - 6, top=-1)
# agua do nivel y=0 ate y=10
for xx in range(x0, x0 + 154):
    for y in range(0, 11): L.put(xx, y, 'w')
L.x = x0 + 154
# obstaculos submersos
for i, (dx, y0, y1) in enumerate([(8, 0, 4), (20, 6, 10), (30, 0, 5), (42, 5, 10), (54, 0, 6), (70, 4, 10),
                                   (82, 0, 5), (96, 5, 10), (110, 0, 6), (124, 4, 10), (138, 0, 4)]):
    L.col(x0 + dx, y0, y1, 'B'); L.col(x0 + dx + 1, y0, y1, 'B')
for dx in range(12, 150, 9): L.put(x0 + dx, 3 + (dx % 5), 'o')
for dx, y in [(15, 3), (36, 8), (60, 2), (76, 7), (90, 3), (104, 8), (118, 4), (132, 6)]:
    L.put(x0 + dx, y, 'c' if y < 3 else 'p') if False else None
# espinhos de ourico-do-mar no fundo
for dx in (25, 26, 47, 48, 49, 64, 65, 88, 89, 115, 116, 117):
    L.put(x0 + dx, 0, '^')
L.put(x0 + 62, 0, 'C')
L.put(x0 + 4, 9, '*')                           # dourado 1? -> mover p/ cantinho
L.put(x0 + 4, 9, 'w')
L.col(x0 + 74, 0, 2, 'B'); L.put(x0 + 72, 0, '*')       # dourado 1: atras de coluna no fundo
L.put(x0 + 98, 3, '*')                           # dourado 2: embaixo da coluna alta, entre espinhos
L.put(x0 + 98, 0, '^'); L.put(x0 + 99, 0, '^')
L.put(x0 + 126, 1, '*')                          # dourado 3: fundo apos coluna
L.put(x0 + 100, 0, 'C')
# superficie com caranguejos em ilhotas
L.rect(x0 + 50, 11, 6, 1, '#'); L.put(x0 + 52, 12, 'c')
L.rect(x0 + 120, 11, 5, 1, '#'); L.put(x0 + 122, 12, 'c')
fim(L, L.W - L.x)
fase('2-2', 2, 'Recife Fundo', 'praia', 'fase quase toda nadando entre colunas e ouricos do mar', L)

# 2-3 Pier Velho: plataformas que caem
L = Lv(200)
inicio(L, 8)
x = L.run(10, inimigos=[(6, 'c')])
x = L.pit(6, 'w')
L.plat(x + 1, 2, 4, 'F')                        # primeira, com agua embaixo (seguro)
x = L.run(10)
L.put(x + 6, 7, 'p')
x = L.pit(14)
for i in range(4): L.plat(x + 1 + i * 3, 2 + i % 2, 2, 'F')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.pit(18)
for i in range(6): L.plat(x + 1 + i * 3, 3 + (i % 3), 2, 'F')
L.put(x + 9, 9, '*')                             # dourado 1: em cima, pulando de F alto
L.plat(x + 8, 8, 3, 'F')
L.put(x + 6, 8, 'p'); L.put(x + 14, 9, 'p')
x = L.run(12, inimigos=[(4, 'c'), (8, 'c')])
L.plat(x + 3, 4, 5, '='); L.put(x + 5, 4, '!')
x = L.pit(4)
x = L.run(8)
L.put(x + 3, 1, 'R')
x = L.pit(22)
L.plat(x + 2, 8, 3, 'F'); L.plat(x + 8, 7, 3, 'F'); L.plat(x + 14, 6, 3, 'F'); L.plat(x + 19, 4, 2, 'F')
L.put(x + 11, 11, '*')                           # dourado 2: no ar, so com mola + F
L.put(x + 6, 10, 'p')
x = L.run(10)
L.put(x + 5, 1, 'C')
x = L.pit(20, 'w')
L.plat(x + 1, 3, 2, 'F'); L.plat(x + 5, 4, 2, 'F'); L.plat(x + 9, 3, 2, 'F'); L.plat(x + 13, 5, 2, 'F'); L.plat(x + 17, 3, 2, 'F')
L.put(x + 10, 0, '*')                            # dourado 3: no fundo da agua
x = L.run(10, inimigos=[(5, 'c')])
fim(L, L.W - L.x)
fase('2-3', 2, 'Pier Velho', 'praia', 'plataformas que caem em sequencia sobre o mar', L)

# 2-4 Ventania na Orla (20 linhas): pombos, molas altas e combinacao
L = Lv(210, 20)
inicio(L, 8)
x = L.run(12, inimigos=[(7, 'c')])
L.put(x + 6, 6, 'p'); L.put(x + 10, 8, 'p')
x = L.run(14)
L.put(x + 2, 1, 'R'); L.plat(x + 4, 8, 10, '#')
L.put(x + 9, 9, 'c'); L.put(x + 7, 13, '*')       # dourado 1: no topo, sobre plataforma alta
L.plat(x + 6, 12, 3, '-')
x = L.pit(6)
L.plat(x + 1, 4, 4, 'F')
x = L.run(12, inimigos=[(5, 'c'), (9, 'c')])
L.put(x + 2, 7, 'p'); L.put(x + 8, 5, 'p')
x = L.pit(4, 'w')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.run(20)
L.put(x + 2, 1, 'R'); L.plat(x + 0, 10, 5, '-'); L.plat(x + 6, 10, 6, 'F'); L.plat(x + 13, 10, 6, '-')
L.put(x + 15, 11, '*')                            # dourado 2: rota alta
for i in range(5): L.put(x + 5 + i * 3, 1, 'c' if i % 2 else 'o')
x = L.pit(8)
L.plat(x + 2, 3, 2, 'F'); L.plat(x + 5, 3, 2, 'F')
L.put(x + 4, 7, 'p')
x = L.run(14)
L.plat(x + 3, 4, 6, '='); L.put(x + 6, 4, '!'); L.put(x + 10, 1, 'c')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.run(8); L.put(x + 4, 1, 'R')
x = L.pit(16)
L.plat(x + 3, 7, 3, 'F'); L.plat(x + 10, 6, 3, 'F')
L.put(x + 7, 13, 'p'); L.put(x + 12, 11, 'p')
x = L.run(16, inimigos=[(4, 'c'), (8, 'c'), (12, 'c')])
L.rect(x + 13, 1, 3, 4, '#')
x = L.run(14)
L.rect(x, 1, 3, 4, '#')
L.put(x + 6, 1, 'R'); L.plat(x + 5, 9, 3, '-'); L.put(x + 8, 12, '*')  # dourado 3
fim(L, L.W - L.x)
fase('2-4', 2, 'Ventania na Orla', 'praia', 'tudo junto: molas, pombos e plataformas que caem', L)

# ======================= MUNDO 3: MINA DOS CRISTAIS =======================
def teto(L, h=1):
    for x in range(L.W):
        for r in range(h): L.g[r][x] = 'B'

# 3-1 Galeria Escura: morcegos no teto e ouricos
L = Lv(180)
teto(L, 2)
inicio(L, 8)
x = L.run(14, inimigos=[(9, 'e')])
L.put(x + 6, 10, 'b')
x = L.run(14)
L.plat(x + 3, 4, 4, '='); L.put(x + 4, 4, '!'); L.put(x + 9, 10, 'b'); L.put(x + 12, 1, 'e')
x = L.pit(3)
x = L.run(12, inimigos=[(4, 'r'), (8, 'e')])
L.put(x + 3, 10, 'b'); L.put(x + 7, 10, 'b')
x = L.run(10)
L.put(x + 3, 1, 'C')
L.rect(x + 5, 6, 5, 3, 'B')
L.put(x + 6, 5, '='); L.put(x + 8, 5, '='); L.put(x + 7, 4, '=')
L.put(x + 7, 5, '*')                              # dourado 1: preso entre tijolos (latido quebra)
x = L.pit(5, 'L')
L.plat(x + 1, 3, 3, '-')
x = L.run(16, inimigos=[(5, 'e'), (11, 'e')])
L.put(x + 8, 10, 'b')
L.plat(x + 3, 4, 10, '-'); L.plat(x + 4, 5, 8, 'o')
x = L.pit(4)
x = L.run(12)
L.rect(x + 4, 1, 4, 3, '#')
L.put(x + 6, 10, 'b')
x = L.run(10)
L.put(x + 5, 1, 'C')
x = L.pit(6, 'L')
L.plat(x + 2, 3, 2, '#')
L.put(x + 3, 1, '*')                              # dourado 2: debaixo da pedra sobre lava? -> perigo
L.put(x + 3, 1, '.')
L.plat(x + 2, 7, 2, '-'); L.put(x + 2, 8, '*')     # dourado 2: no alto acima da lava
x = L.run(14, inimigos=[(4, 'e'), (8, 'r'), (11, 'e')])
L.put(x + 6, 10, 'b'); L.put(x + 10, 10, 'b')
x = L.run(12)
L.rect(x + 2, 1, 2, 2, '#'); L.rect(x + 7, 1, 2, 4, '#')
L.put(x + 8, 9, '*')                              # dourado 3: perto do teto
L.plat(x + 7, 8, 2, '-')
fim(L, L.W - L.x)
fase('3-1', 3, 'Galeria Escura', 'caverna', 'morcegos dormindo no teto e ouricos que nao se pisam', L)

# 3-2 Elevadores de Cristal: plataformas V sobre lava
L = Lv(190)
teto(L, 1)
inicio(L, 8)
x = L.run(10, inimigos=[(6, 'e')])
x = L.pit(8, 'L')
L.put(x + 3, 2, 'V')
x = L.run(10)
L.put(x + 3, 1, 'r')
x = L.pit(14, 'L')
L.put(x + 3, 3, 'V'); L.put(x + 9, 4, 'V')
L.put(x + 6, 11, 'b')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.pit(18, 'L')
L.put(x + 2, 3, 'V'); L.put(x + 7, 5, 'V'); L.put(x + 12, 3, 'V'); L.put(x + 16, 4, 'V')
L.put(x + 7, 11, '*')                             # dourado 1: topo, pulando no V alto
L.plat(x + 6, 10, 3, '-')
x = L.run(14, inimigos=[(4, 'e'), (9, 'e')])
L.plat(x + 3, 4, 5, '='); L.put(x + 5, 4, '!')
L.put(x + 8, 11, 'b')
x = L.pit(10, 'L')
L.plat(x + 3, 3, 4, 'F')
L.put(x + 5, 0, '*') if False else None
L.put(x + 5, 6, 'b') if False else None
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.pit(20, 'L')
for i in range(4): L.put(x + 2 + i * 5, 2 + (i % 2) * 3, 'V')
L.put(x + 12, 11, 'b'); L.put(x + 17, 11, 'b')
L.plat(x + 9, 9, 2, '-'); L.put(x + 10, 10, '*')  # dourado 2
x = L.run(14, inimigos=[(4, 'e'), (7, 'r'), (10, 'e')])
x = L.pit(6, 'L')
L.put(x + 3, 2, 'V')
x = L.run(10)
L.col(x + 3, 4, 11, 'B'); L.col(x + 7, 4, 11, 'B')
L.put(x + 5, 10, '*')                            # dourado 3: entre as colunas, wall-jump
fim(L, L.W - L.x)
fase('3-2', 3, 'Elevadores de Cristal', 'caverna', 'elevadores verticais sobre lagos de lava', L)

# 3-3 Poco Profundo (28 linhas): pocos verticais de wall-jump
L = Lv(150, 28)
teto(L, 1)
inicio(L, 8)
x = L.run(12, inimigos=[(7, 'e')])
L.put(x + 4, 20, 'b')
x = L.run(14)
# poco 1: subir de y=1 ate y=12 com wall-jump
L.col(x + 2, 4, 12, 'B'); L.col(x + 6, 1, 12, 'B')
L.rect(x + 7, 1, 7, 12, '#')
L.put(x + 4, 6, 'o'); L.put(x + 4, 10, 'o')
L.put(x + 10, 13, 'C')
x = L.run(16)
L.rect(x, 1, 16, 12, '#')
L.put(x + 6, 13, 'e'); L.put(x + 11, 13, 'r')
L.put(x + 8, 22, 'b')
# lava abaixo do plato: abismo de lava
x = L.run(20)
L.rect(x, 1, 20, 12, '#')
L.rect(x + 4, 6, 12, 7, 'L')                    # lago de lava no plato
L.rect(x + 4, 13, 12, 0, '.')
L.put(x + 6, 15, 'V'); L.put(x + 12, 15, 'V')
L.put(x + 9, 22, '*')                             # dourado 1: acima dos elevadores
L.plat(x + 8, 21, 3, '-')
# poco 2: descer e subir de novo
x = L.run(18)
L.rect(x, 1, 2, 12, '#')
L.rect(x + 2, 1, 14, 1, '#')
L.put(x + 6, 2, 'e'); L.put(x + 11, 2, 'e')
L.put(x + 8, 1, '*') if False else None
L.col(x + 16, 2, 12, 'B'); L.col(x + 12, 6, 20, 'B')
L.rect(x + 17, 1, 1, 12, '#')
L.put(x + 14, 16, '*')                           # dourado 2: acima da saida do poco 2
x = L.run(16)
L.rect(x, 1, 16, 12, '#')
L.put(x + 6, 13, 'C'); L.put(x + 11, 13, 'e')
x = L.run(18)
L.rect(x, 1, 3, 12, '#')
for i in range(5): L.plat(x + 4 + i * 3, 12 - i * 2 if False else 12, 2, 'F')
L.rect(x + 3, 1, 15, 2, 'L')
L.rect(x + 3, 3, 15, 1, '.')
L.put(x + 10, 20, 'b'); L.put(x + 15, 20, 'b')
L.put(x + 11, 17, '*')                           # dourado 3: acima das F
L.plat(x + 10, 15, 3, '-')
x = L.run(12)
L.rect(x, 1, 12, 12, '#')
L.put(x + 5, 13, 'e')
fim(L, L.W - L.x)
# chao do fim fica embaixo: fazer casinha no plato
for xx in range(L.W - 12, L.W):
    for y in range(1, 13):
        if L.get(xx, y) in ('G', '|', 'o'): L.put(xx, y, '#')
L.rect(L.W - 12, 1, 11, 12, '#')
L.put(L.W - 4, 13, 'G'); L.put(L.W - 7, 13, '|'); L.col(L.W - 1, 13, 18, 'B')
fase('3-3', 3, 'Poço Profundo', 'caverna', 'pocos verticais de wall-jump e lagos de lava no alto', L)

# 3-C Trono do Gato Rei (chefe)
L = Lv(50)
teto(L, 1)
inicio(L, 6)
L.run(50 - 6)
L.col(12, 1, 11, 'B')
L.rect(12, 1, 1, 3, '.')                          # porta de entrada
L.plat(18, 4, 4, '-'); L.plat(30, 4, 4, '-'); L.plat(24, 7, 4, '-')
L.put(34, 1, 'K')
L.put(46, 1, 'G'); L.col(49, 1, 11, 'B')
L.put(15, 1, 'C')
fase('3-C', 3, 'Trono do Gato Rei', 'caverna', 'arena do Gato Rei da Mina com plataformas para pular nele', L, musica='chefe', chefe=True, tempo=240)

# ======================= MUNDO 4: TELHADOS DA CIDADE =======================
def predio(L, n, h, inimigos=()):
    x0 = L.x
    L.floor(x0, n, top=h)
    for dx, c in inimigos: L.put(x0 + dx, h + 1, c)
    L.x += n; return x0

# 4-1 Varal de Antenas: saltos longos correndo entre predios
L = Lv(200)
inicio(L, 8)
x = predio(L, 12, 0, [(8, 's')])
x = L.pit(3)
x = predio(L, 10, 2, [(5, 'g')])
x = L.pit(4)
x = predio(L, 12, 1)
L.plat(x + 3, 6, 4, '='); L.put(x + 5, 6, '?')
x = L.pit(5)                                    # salto correndo
L.put(x + 2, 7, 'p')
x = predio(L, 10, 1)
L.put(x + 3, 2, 'C')
x = L.pit(5)                                    # salto longo, com predio abaixo
x = predio(L, 14, 3, [(6, 'a')])
L.plat(x + 4, 8, 4, '-'); L.put(x + 6, 9, '!')
L.put(x + 6, 9, '!')
x = L.pit(5)
L.put(x + 2, 8, '*')                            # dourado 1: alto do vao, pulo de antena
L.col(x - 1, 4, 8, '|') if False else None
x = predio(L, 12, 2, [(5, 's'), (9, 's')])
x = L.pit(4)
L.put(x + 2, 1, 'H')
x = predio(L, 10, 1)
L.put(x + 4, 2, 'C')
x = L.pit(14)
L.put(x + 2, 2, 'H'); L.put(x + 9, 3, 'H')
L.put(x + 6, 8, 'p')
L.put(x + 7, 7, '*')                            # dourado 2: entre H, perto do pombo
x = predio(L, 14, 2, [(5, 'a'), (10, 's')])
L.plat(x + 3, 7, 6, '=')
x = L.pit(6)
x = predio(L, 12, 4)
L.col(x + 6, 5, 9, 'B'); L.put(x + 6, 10, '*')   # dourado 3: topo da chamine
L.plat(x + 3, 8, 2, '-')
x = L.pit(4)
x = predio(L, L.W - L.x - 12, 1)
fim(L, L.W - L.x)
fase('4-1', 4, 'Pulo de Predio', 'cidade', 'saltos longos correndo entre predios de alturas diferentes', L)

# 4-2 Obra Suspensa: plataformas H e V em sequencia
L = Lv(200, 20)
inicio(L, 8)
x = L.run(10, inimigos=[(6, 's')])
x = L.pit(12)
L.put(x + 2, 2, 'H'); L.put(x + 8, 2, 'H')
x = L.run(8)
x = L.pit(10)
L.put(x + 4, 1, 'V')
x = L.run(4); L.rect(x, 1, 4, 5, '#')
x = L.run(10); L.rect(x, 1, 10, 5, '#'); L.put(x + 4, 6, 'C'); L.put(x + 8, 6, 'a')
x = L.pit(18)
L.put(x + 2, 6, 'H'); L.put(x + 9, 7, 'V'); L.put(x + 14, 6, 'H')
L.put(x + 9, 14, '*')                            # dourado 1: acima do elevador
L.put(x + 6, 11, 'p'); L.put(x + 13, 12, 'p')
x = L.run(12); L.rect(x, 1, 12, 4, '#')
L.put(x + 4, 5, 's'); L.put(x + 8, 5, 's')
L.plat(x + 3, 9, 6, '='); L.put(x + 5, 9, '!')
x = L.pit(10)
L.put(x + 3, 3, 'V')
x = L.run(10); L.rect(x, 1, 10, 7, '#'); L.put(x + 5, 8, 'C')
x = L.pit(22)
for i in range(4): L.put(x + 1 + i * 5, 5 + (i % 2) * 2, 'H' if i % 2 == 0 else 'V')
L.put(x + 10, 13, 'p')
L.put(x + 11, 1, '*'); L.rect(x + 10, 0, 3, 1, '#')   # dourado 2: la embaixo numa viga
L.put(x + 12, 1, 'R')                            # mola para voltar
x = L.run(14, inimigos=[(4, 'a'), (9, 's')])
L.rect(x + 11, 1, 3, 3, '#')
x = L.pit(8)
L.put(x + 2, 4, 'H')
x = L.run(12)
L.rect(x, 1, 3, 2, '#')
L.col(x + 6, 4, 14, 'B'); L.col(x + 10, 1, 11, 'B')
L.rect(x + 10, 12, 1, 0, '.')
L.put(x + 8, 15, '*')                            # dourado 3: topo do andaime (wall-jump)
L.plat(x + 7, 14, 3, '-')
x = L.run(L.W - L.x - 12, inimigos=[(3, 's'), (6, 'a')])
fim(L, L.W - L.x)
fase('4-2', 4, 'Obra Suspensa', 'cidade', 'andaimes com plataformas moveis horizontais e verticais', L)

# 4-3 Corrida no Varal: tudo junto, ritmo rapido
L = Lv(230)
inicio(L, 8)
x = L.run(12, inimigos=[(6, 'a'), (10, 's')])
x = L.pit(5)
L.put(x + 2, 6, 'p')
x = predio(L, 10, 2, [(4, 'g'), (7, 'g')])
x = L.pit(3); L.put(x + 1, 2, 'F')
x = predio(L, 8, 3)
x = L.pit(10)
L.put(x + 2, 3, 'H'); L.put(x + 7, 4, 'F')
x = predio(L, 10, 2)
L.put(x + 3, 3, 'C')
x = predio(L, 14, 2, [(5, 'a'), (9, 'a')])
L.plat(x + 3, 7, 7, '='); L.put(x + 6, 7, '!')
x = L.pit(6)
L.put(x + 3, 9, 'p')
x = predio(L, 8, 4)
L.put(x + 4, 5, 'R')
L.plat(x + 2, 13, 4, '-') if False else None
L.put(x + 4, 11, '*') if False else None
x = L.pit(16)
L.put(x + 2, 6, 'V'); L.put(x + 8, 7, 'H'); L.put(x + 13, 5, 'V')
L.put(x + 8, 11, '*')                              # dourado 1: alto, com a mola
x = predio(L, 12, 3, [(5, 's'), (8, 's')])
L.put(x + 3, 4, 'C')
x = L.pit(5)
x = predio(L, 10, 1, [(6, 'g')])
x = L.pit(4); L.put(x + 1, 2, 'F'); L.put(x + 2, 2, 'F')
x = predio(L, 10, 3)
L.col(x + 7, 4, 10, 'B'); L.col(x + 3, 7, 11, 'B')
L.put(x + 5, 11, '*')                             # dourado 2: wall-jump entre chamines
x = L.pit(12)
L.put(x + 1, 4, 'H'); L.put(x + 7, 4, 'H')
L.put(x + 5, 9, 'p')
x = predio(L, 14, 2, [(4, 'a'), (8, 's'), (11, 'g')])
x = L.pit(5)
x = predio(L, 10, 0, [(5, 'r')])
L.put(x + 5, 1, 'r')
L.put(x + 3, 1, 'C')
x = L.pit(18)
for i in range(5): L.put(x + 1 + i * 3 + (i > 2), 2 + i, 'F')
L.put(x + 16, 10, '*')                            # dourado 3: fim da escada de F
L.plat(x + 15, 9, 2, '-')
x = predio(L, L.W - L.x - 12, 2, [(3, 'a')])
fim(L, L.W - L.x)
fase('4-3', 4, 'Correria nos Telhados', 'cidade', 'corrida sem parar: predios, moveis, plataformas que caem e aspiradores', L)

# ======================= MUNDO 5: FABRICA DO MECA-BIGODE =======================
# 5-1 Linha de Montagem: esteiras e espinhos
L = Lv(210)
teto(L, 1)
inicio(L, 8)
x = L.run(10)
x = L.run(16)
L.plat(x, 0, 16, '>'); L.put(x + 8, 1, 'a')
x = L.run(6)
x = L.run(16)
L.plat(x, 0, 16, '<')                            # contra a corrida
L.plat(x + 5, 4, 3, '?')
x = L.pit(3, 'L')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.run(20)
L.plat(x, 0, 20, '>')
for dx in (4, 5, 11, 12, 13): L.put(x + dx, 1, '^')
L.plat(x + 3, 5, 4, '<'); L.plat(x + 10, 5, 5, '<')
L.put(x + 12, 9, '*')                             # dourado 1: acima de esteiras contrarias
L.plat(x + 11, 8, 3, '-')
x = L.pit(5, 'L')
L.plat(x + 1, 3, 3, '>')
x = L.run(12, inimigos=[(4, 'a'), (9, 'r')])
L.plat(x + 3, 4, 5, '='); L.put(x + 5, 4, '!')
x = L.pit(8, 'L')
L.plat(x + 1, 4, 2, 'F'); L.plat(x + 5, 4, 2, 'F')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.run(24)
L.plat(x, 0, 24, '<')
L.plat(x + 2, 4, 20, '>')
for dx in range(3, 21, 4): L.put(x + dx, 1, '^')
L.put(x + 12, 5, 'a') if False else None
L.put(x + 22, 1, '*')                            # dourado 2: no corredor de baixo cheio de espinhos
L.put(x + 21, 1, '.')
x = L.pit(6, 'L')
L.put(x + 3, 3, 'V')
x = L.run(16, inimigos=[(5, 'a'), (11, 'a')])
L.rect(x + 13, 1, 3, 3, 'B')
x = L.run(14)
L.col(x + 3, 4, 11, 'B'); L.col(x + 7, 4, 11, 'B')
L.plat(x + 4, 0, 3, '^')
L.put(x + 5, 10, '*')                            # dourado 3: wall-jump sobre espinhos
fim(L, L.W - L.x)
fase('5-1', 5, 'Linha de Montagem', 'fabrica', 'esteiras a favor e contra, com espinhos no caminho', L)

# 5-2 Caldeira de Acido (22 linhas): subida com acido e tudo junto
L = Lv(220, 22)
teto(L, 1)
inicio(L, 8)
x = L.run(12, inimigos=[(7, 'a')])
x = L.pit(10, 'L')
L.put(x + 2, 2, 'H'); L.plat(x + 7, 3, 2, 'F')
x = L.run(10)
L.put(x + 4, 1, 'C')
x = L.run(18)
L.plat(x, 0, 18, '<')
L.plat(x + 3, 4, 3, '>'); L.plat(x + 9, 7, 3, '>'); L.plat(x + 14, 10, 4, '#')
L.put(x + 6, 1, '^'); L.put(x + 7, 1, '^'); L.put(x + 12, 1, '^')
x = L.run(16)
L.rect(x, 1, 16, 9, '#')
L.put(x + 6, 10, 'a'); L.put(x + 11, 10, 'e')
L.plat(x + 4, 14, 6, '='); L.put(x + 7, 14, '!')
x = L.pit(14, 'L')
L.put(x + 2, 8, 'V'); L.put(x + 8, 9, 'V')
L.put(x + 5, 17, '*')                             # dourado 1: alto, entre os elevadores
L.plat(x + 4, 16, 3, '-')
x = L.run(12)
L.rect(x, 1, 12, 9, '#'); L.put(x + 5, 10, 'C')
x = L.run(20)
L.rect(x, 1, 20, 3, '#')
L.rect(x, 4, 20, 1, 'L')                          # piscina de acido
L.rect(x, 4, 2, 6, '#'); L.rect(x + 18, 4, 2, 6, '#')
for i in range(4): L.plat(x + 3 + i * 4, 9, 2, 'F')
L.put(x + 10, 15, 'b') if False else None
L.put(x + 10, 5, '*')                             # dourado 2: logo acima do acido (arriscado)
x = L.run(16)
L.rect(x, 1, 16, 9, '#')
L.plat(x, 9, 16, '>')
L.put(x + 5, 10, 'a'); L.put(x + 10, 10, 'a')
L.put(x + 14, 10, '^')
x = L.pit(6, 'L')
L.plat(x + 2, 7, 2, '-')
x = L.run(14)
L.rect(x, 1, 14, 5, '#')
L.put(x + 4, 6, 'C'); L.put(x + 9, 6, 'e')
x = L.pit(16, 'L')
for i in range(4): L.plat(x + 1 + i * 4, 5 + (i % 2) * 2, 2, 'F' if i % 2 else '>')
L.put(x + 9, 12, 'p') if False else None
x = L.run(14)
L.rect(x, 1, 14, 3, '#')
L.col(x + 4, 7, 18, 'B'); L.col(x + 8, 7, 18, 'B')
L.put(x + 6, 17, '*')                            # dourado 3: topo da chamine de wall-jump
x = L.run(L.W - L.x - 12, inimigos=[(3, 'a'), (6, 'r')])
fim(L, L.W - L.x)
fase('5-2', 5, 'Caldeira de Ácido', 'fabrica', 'tudo junto: esteiras, acido, elevadores, wall-jump e aspiradores', L)

# 5-C Sala do MECA-BIGODE (chefe)
L = Lv(56)
teto(L, 1)
inicio(L, 6)
L.run(56 - 6)
L.col(12, 4, 11, 'B')
L.put(9, 1, 'C')
L.plat(16, 0, 6, '<'); L.plat(34, 0, 6, '>')
L.plat(18, 4, 4, '-'); L.plat(34, 4, 4, '-'); L.plat(25, 7, 6, '-')
L.put(16, 1, 'R')
L.put(42, 1, 'K')
L.put(52, 1, 'G'); L.col(55, 1, 11, 'B')
fase('5-C', 5, 'Sala do MECA-BIGODE', 'fabrica', 'chefe final MECA-BIGODE com esteiras na arena', L, musica='chefe', chefe=True, tempo=300)

# ======================= validacao e saida =======================
ORDEM = ['1-1','1-2','1-3','2-1','2-2','2-3','2-4','3-1','3-2','3-3','3-C','4-1','4-2','4-3','5-1','5-2','5-C']
LEG = '.#B=?!-o*^LwRFHV<>CPG|grpsaecbK'
ok = True
for f in FASES:
    m = f['mapa']; s = ''.join(m)
    w = len(m[0])
    probs = []
    if any(len(r) != w for r in m): probs.append('largura')
    if any(c not in LEG for c in s): probs.append('char')
    if s.count('P') != 1 or s.count('G') != 1: probs.append('P/G %d %d' % (s.count('P'), s.count('G')))
    if s.count('*') != (0 if f['chefe'] else 3): probs.append('dourados %d' % s.count('*'))
    if ('K' in s) != f['chefe']: probs.append('K')
    # inimigos de chao precisam de chao
    for r in range(len(m)):
        for c in range(w):
            ch = m[r][c]
            if ch in 'grsaecK' + 'PCG':
                below = m[r + 1][c] if r + 1 < len(m) else '#'
                if below not in '#B=?!-FHV<>R^':
                    probs.append('%s sem chao em %d,%d (%s)' % (ch, c, r, below))
    print(f['id'], w, 'x', len(m), probs or 'ok')
    if probs: ok = False
print('ids', [f['id'] for f in FASES])
if len(sys.argv) > 1:
    out = open(sys.argv[1], 'w')
    out.write("// Caramelo: Mundo Afora - fases (gerado e revisado a mao; o mapa e a fonte da verdade)\n")
    out.write("// Legenda completa em mundo/CONTRATO.md\n\n")
    out.write("export const LEGENDA = " + json.dumps(LEG) + ";\n\n")
    out.write("export const MUNDOS = [\n")
    for M in [(1,'Quintal da Vó','quintal','#7ec850'),(2,'Praia do Sol','praia','#f5d76e'),(3,'Mina dos Cristais','caverna','#8e6cc9'),
              (4,'Telhados da Cidade','cidade','#e07a5f'),(5,'Fábrica do MECA-BIGODE','fabrica','#7d8597')]:
        fs = [f['id'] for f in FASES if f['mundo'] == M[0]]
        out.write("  { n: %d, nome: %s, tema: '%s', cor: '%s', fases: %s },\n" % (M[0], json.dumps(M[1], ensure_ascii=False), M[2], M[3], json.dumps(fs)))
    out.write("];\n\nexport const FASES = [\n")
    for f in FASES:
        out.write("  {\n    id: '%s', mundo: %d, nome: %s, tema: '%s', tempo: %d, musica: '%s', chefe: %s,\n" % (
            f['id'], f['mundo'], json.dumps(f['nome'], ensure_ascii=False), f['tema'], f['tempo'], f['musica'], 'true' if f['chefe'] else 'false'))
        out.write("    ideia: %s,\n    mapa: [\n" % json.dumps(f['ideia'], ensure_ascii=False))
        for r in f['mapa']: out.write("      '%s',\n" % r)
        out.write("    ],\n  },\n")
    out.write("];\n\nexport function fasePorId(id) { return FASES.find((f) => f.id === id) || null; }\n")
sys.exit(0 if ok else 1)
