import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, parseLevel, criaJogador, passoJogador, moveY, posicao3D, TS } from "./logica.js";

test("tem as 4 fases do jogo 1 com os mesmos nomes", () => {
  assert.deepEqual(LEVELS.map(l => l.name), ["QUINTAL", "PARQUE", "CIDADE", "MECA-BIGODE"]);
});

test("parseLevel do Quintal acha início, casinha e chão", () => {
  const f = parseLevel(LEVELS[0]);
  assert.equal(f.rows, 15);
  assert.equal(f.cols, 168);
  assert.deepEqual(f.start, { x: 2, y: 12 });
  assert.equal(f.house.y, 12);
  assert.ok(f.house.x > 160);
  assert.equal(f.solid(0, 13), true);   // chão
  assert.equal(f.solid(2, 12), false);  // ar no início
  assert.equal(f.solid(18, 13), false); // buraco
});

test("parseLevel separa tipos de tile e entidades", () => {
  const f = parseLevel(LEVELS[0]);
  assert.equal(f.tile(8, 8), "B");
  assert.equal(f.tile(9, 8), "?");
  assert.equal(f.tile(10, 8), "P");
  assert.ok(f.ents.some(e => e.t === "c"));
  assert.ok(f.items.some(e => e.t === "o"));
  // entidades e marcações não ficam no grid como sólidos
  assert.equal(f.tile(2, 12), ".");
});

test("fora do mapa: laterais e topo são vazios; tile() não quebra", () => {
  const f = parseLevel(LEVELS[0]);
  assert.equal(f.solid(-1, 13), false);
  assert.equal(f.solid(5, -3), false);
  assert.equal(f.tile(999, 999), ".");
});

test("toda fase normal tem início S e casinha H", () => {
  for (const L of LEVELS.filter(l => !l.boss)) {
    const f = parseLevel(L);
    assert.ok(L.map.some(r => r.includes("S")), `${L.name} sem S`);
    assert.ok(f.house, `${L.name} sem H`);
  }
});

test("linhas de tamanhos diferentes são completadas com vazio", () => {
  const f = parseLevel({ name: "T", map: ["S..", "#"] });
  assert.equal(f.cols, 3);
  assert.equal(f.tile(2, 1), ".");
  assert.equal(f.solid(0, 1), true);
});

// ---------- física do jogador (porta do jogo 1) ----------
const NADA = { l: false, r: false, j: false };
const roda = (P, f, input, n) => { for (let i = 0; i < n; i++) passoJogador(P, f, input); return P; };
const mini = map => parseLevel({ name: "T", map });

test("cria o jogador no S do mapa (px do jogo 1) e cai até parar no chão", () => {
  const f = parseLevel(LEVELS[0]);
  const P = criaJogador(f, "CARAMELO");
  assert.equal(P.x, 2 * TS + 2);
  assert.equal(P.y, 13 * TS - 14);
  roda(P, f, NADA, 30);
  assert.equal(P.onGround, true);
  assert.equal(P.vy, 0);
  assert.equal(P.y + P.h, 13 * TS); // pés em cima do chão
  assert.equal(P.estado, "jogando");
});

test("não atravessa bloco lateral", () => {
  const f = mini(["....", "S..#", "####"]);
  const P = criaJogador(f);
  roda(P, f, { l: false, r: true, j: false }, 120);
  assert.equal(P.x + P.w, 3 * TS);
  assert.equal(P.vx, 0);
});

test("a parede esquerda/direita do mapa é sólida (como no jogo 1)", () => {
  const f = mini(["S..", "###"]);
  const P = criaJogador(f);
  roda(P, f, { l: true, r: false, j: false }, 60);
  assert.equal(P.x, 0);
});

test("pulo segurado sobe mais que pulo curto", () => {
  const f = mini(["..........", "..........", "..........", "..........", "..........", "S.........", "##########"]);
  const alt = segura => {
    const P = criaJogador(f);
    roda(P, f, NADA, 10);
    const y0 = P.y; let min = y0;
    for (let i = 0; i < 60; i++) {
      passoJogador(P, f, { l: false, r: false, j: i < segura });
      min = Math.min(min, P.y);
    }
    return y0 - min;
  };
  const curto = alt(2), longo = alt(60);
  assert.ok(curto > 0);
  assert.ok(longo > curto + 8, `${longo} vs ${curto}`);
});

test("cai no buraco (x≈18 do Quintal) e morre", () => {
  const f = parseLevel(LEVELS[0]);
  const P = criaJogador(f);
  roda(P, f, { l: false, r: true, j: false }, 400);
  assert.equal(P.estado, "morto");
});

test("tocar a casinha vence a fase", () => {
  const f = mini(["S....H..", "########"]);
  const P = criaJogador(f);
  roda(P, f, { l: false, r: true, j: false }, 300);
  assert.equal(P.estado, "venceu");
});

test("bater a cabeça em bloco zera vy e moveY informa o acerto", () => {
  const f = mini(["..B.", "....", "S...", "####"]);
  const E = { x: 2 * TS + 2, y: 20, w: 12, h: 14, vy: -6, onGround: false };
  const hit = moveY(f, E, -6);
  assert.equal(E.vy, 0);
  assert.equal(E.y, 1 * TS);   // logo abaixo do bloco (linha 0 ocupa 0..16)
  assert.deepEqual(hit, { r: 0, hits: [2] });
});

test("pulo em jogo: bater a cabeça corta a subida", () => {
  const f = mini(["....", "B...", "....", "S...", "####"]);
  const P = criaJogador(f);
  P.x = 0;
  roda(P, f, NADA, 10);
  let bateu = false;
  for (let i = 0; i < 30; i++) { passoJogador(P, f, { l: false, r: false, j: true }); if (P.y === 2 * TS && P.vy >= 0) bateu = true; }
  assert.ok(P.y >= 2 * TS - 0.001);
});

test("posicao3D converte px do jogo 1 em tiles 3D (y para cima)", () => {
  const f = mini(["S...", "####"]);
  const P = criaJogador(f);
  roda(P, f, NADA, 10);
  const p = posicao3D(P, f);
  assert.ok(Math.abs(p.x - (2 + 6) / 16) < 1e-9);
  assert.ok(Math.abs(p.y - 1) < 1e-9); // pés no topo do chão (linha 1 → y=1)
});
