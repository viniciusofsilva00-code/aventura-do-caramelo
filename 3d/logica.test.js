import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, parseLevel, criaJogador, passoJogador, FISICA, CAES, moveY, posicao3D, TS, criaJogo, passoJogo, bump, proximaTentativa } from "./logica.js";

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
  let bateu = false, minY = Infinity;
  for (let i = 0; i < 30; i++) {
    passoJogador(P, f, { l: false, r: false, j: true });
    minY = Math.min(minY, P.y);
    if (P.bateu) { bateu = true; assert.equal(P.vy, 0); assert.equal(P.y, 2 * TS); assert.deepEqual(P.bateu, { r: 1, hits: [0] }); }
  }
  assert.ok(bateu, "devia bater a cabeça no bloco");
  assert.equal(minY, 2 * TS, "nunca entra no bloco");
});

// ---- física do pulo moderna (altura parecida com a do jogo 1, mas queda firme, apex hang e corte ao soltar) ----
const FUNDO = ["....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "S...", "####"];
// altura do pulo no jogo 1 (vy = -jump; vy += (vy<0 && segurando) ? hold : .8)
const alturaJogo1 = (jump, hold) => { let y = 0, vy = -jump, min = 0; for (let i = 0; i < 200; i++) { vy += vy < 0 ? hold : .8; if (vy > 6) vy = 6; y += vy; min = Math.min(min, y); if (y >= 0) break; } return -min; };
// pula e devolve {alt, sobe, desce, vyMax} (solta o botão no quadro `solta`)
const pulaMede = (cao, solta = 999) => {
  const f = mini(FUNDO), P = criaJogador(f, cao);
  roda(P, f, NADA, 10);
  const y0 = P.y; let min = y0, sobe = 0, desce = 0, vyMax = 0;
  for (let i = 0; i < 200; i++) {
    passoJogador(P, f, { l: false, r: false, j: i < solta });
    if (i > 0 && P.onGround) break;
    if (P.y < min) { min = P.y; sobe = i + 1; }
    vyMax = Math.max(vyMax, P.vy);
  }
  return { alt: y0 - min, sobe, desce: 0, vyMax };
};

test("pulo segurado: altura ≈ a do jogo 1 (±10%) para todos os cães", () => {
  for (const [nome, c] of Object.entries(CAES)) {
    const ref = alturaJogo1(c.jump, c.hold), { alt } = pulaMede(nome);
    assert.ok(Math.abs(alt - ref) / ref <= .1, `${nome}: ${alt} vs ${ref}`);
  }
});

test("pulo curto (solta o botão logo): bem mais baixo que o segurado, mas ainda sai do chão", () => {
  const curto = pulaMede("CARAMELO", 2).alt, longo = pulaMede("CARAMELO").alt;
  assert.ok(curto >= 8, `curto=${curto}`);
  assert.ok(curto < longo * .4, `${curto} vs ${longo}`);
});

test("soltar o botão no meio da subida corta a subida na hora (vy limitado)", () => {
  const f = mini(FUNDO), P = criaJogador(f);
  roda(P, f, NADA, 10);
  for (let i = 0; i < 4; i++) passoJogador(P, f, { l: false, r: false, j: true });
  assert.ok(P.vy < -FISICA.corte * P.cao.jump, "ainda subindo rápido");
  passoJogador(P, f, NADA);
  assert.ok(P.vy >= -FISICA.corte * P.cao.jump, `vy=${P.vy}`);
});

test("queda mais firme que a subida: velocidade média descendo > subindo, e há velocidade máxima de queda", () => {
  const f = mini(FUNDO), P = criaJogador(f);
  roda(P, f, NADA, 10);
  const y0 = P.y; let min = y0, quadroTopo = 0, n = 0, vyMax = 0;
  for (; n < 200; n++) {
    passoJogador(P, f, { l: false, r: false, j: true });
    if (n > 0 && P.onGround) break;
    if (P.y < min) { min = P.y; quadroTopo = n + 1; }
    vyMax = Math.max(vyMax, P.vy);
  }
  const alt = y0 - min, desce = n + 1 - quadroTopo;
  assert.ok(alt / desce > alt / quadroTopo * 1.3, `sobe ${quadroTopo} quadros, desce ${desce}`);
  assert.ok(vyMax <= FISICA.vmax + 1e-9);
  // queda longa chega na velocidade máxima e para nela
  const g = mini(["S...", "....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "####"]);
  const Q = criaJogador(g); Q.onGround = false; Q.y = 0; let vm = 0;
  for (let i = 0; i < 80 && !Q.onGround; i++) { passoJogador(Q, g, NADA); vm = Math.max(vm, Q.vy); }
  assert.equal(vm, FISICA.vmax);
});

test("apex hang: perto do topo, segurando o pulo, a gravidade é menor", () => {
  const f = mini(FUNDO);
  const dvy = segura => {
    const P = criaJogador(f); roda(P, f, NADA, 10);
    passoJogador(P, f, { l: false, r: false, j: true });
    while (P.vy < -.6) passoJogador(P, f, { l: false, r: false, j: true });
    const v0 = P.vy; passoJogador(P, f, { l: false, r: false, j: segura });
    return P.vy - v0;
  };
  assert.ok(dvy(true) < dvy(false) * .6, `${dvy(true)} vs ${dvy(false)}`);
});

test("controle no ar: acelera no ar quase como no chão", () => {
  const f = mini(FUNDO);
  const P = criaJogador(f); roda(P, f, NADA, 10);
  P.onGround = false; P.vx = 0; P.y -= 40;
  passoJogador(P, f, { l: false, r: true, j: false });
  assert.ok(P.vx >= .13, `vx=${P.vx}`);
});

test("buracos das fases continuam passáveis: todos os cães cruzam 5 tiles correndo e pulando na borda", () => {
  const f = mini(["S............", ".............", "####.....####"]); // buraco nas colunas 4 a 8
  for (const nome of Object.keys(CAES)) {
    const P = criaJogador(f, nome);
    for (let i = 0; i < 400 && P.estado === "jogando"; i++) {
      const naBorda = P.x + P.w >= 4 * TS - 3;
      passoJogador(P, f, { l: false, r: true, j: naBorda && P.x < 9 * TS });
      if (P.onGround && P.x > 9 * TS) break;
    }
    assert.equal(P.estado, "jogando", `${nome} caiu no buraco`);
  }
});

test("respawn com Espaço segurado não pula sozinho (jogo 1: sem nova borda)", () => {
  const f = mini(["S...", "####"]);
  const J = criaJogo(f);
  for (let i = 0; i < 20; i++) passoJogo(J, { l: false, r: false, j: true });
  assert.ok(J.P.onGround, "ficou no chão");
  passoJogo(J, NADA);
  passoJogo(J, { l: false, r: false, j: true }); // nova pressão pula
  assert.ok(J.P.vy < 0);
});

test("posicao3D converte px do jogo 1 em tiles 3D (y para cima)", () => {
  const f = mini(["S...", "####"]);
  const P = criaJogador(f);
  roda(P, f, NADA, 10);
  const p = posicao3D(P, f);
  assert.ok(Math.abs(p.x - (2 + 6) / 16) < 1e-9);
  assert.ok(Math.abs(p.y - 1) < 1e-9); // pés no topo do chão (linha 1 → y=1)
});

// ---------- itens, blocos, gatos, vidas, placar, tempo (regras do jogo 1) ----------
const passos = (J, input, n) => { for (let i = 0; i < n; i++) passoJogo(J, input); return J; };
// jPrev = false: nos testes o Espaço começa solto (no jogo real o respawn começa com jPrev = true)
const solta = J => { J.P.jPrev = false; return J; };
const jogo = map => solta(criaJogo(mini(map), "CARAMELO"));

test("criaJogo: 3 vidas, placar zerado, tempo da fase, gatos e ossos do mapa", () => {
  const J = criaJogo(parseLevel(LEVELS[0]), "CARAMELO");
  assert.equal(J.vidas, 3);
  assert.equal(J.pontos, 0);
  assert.equal(J.ossos, 0);
  assert.equal(J.tempo, 300);
  assert.equal(J.estado, "jogando");
  assert.ok(J.ents.length > 5 && J.ents.every(e => e.t === "cat" && e.vx === -.55 && e.w === 12 && e.h === 12));
  assert.ok(J.items.length > 10 && J.items.every(i => i.t === "bone" && i.w === 12 && i.h === 8));
});

test("osso: +1 osso e +10 pontos, some da lista", () => {
  const J = jogo(["S.o..", "#####"]);
  const n = J.items.length;
  J.items[0].x = J.P.x; J.items[0].y = J.P.y;
  passoJogo(J, NADA);
  assert.equal(J.ossos, 1);
  assert.equal(J.pontos, 10);
  assert.equal(J.items.length, n - 1);
});

test("20 ossos dão 1 vida extra (máximo 9)", () => {
  const J = jogo(["S....", "#####"]);
  J.ossos = 19;
  J.items.push({ t: "bone", x: J.P.x, y: J.P.y, w: 12, h: 8 });
  passoJogo(J, NADA);
  assert.equal(J.vidas, 4);
  J.vidas = 9; J.ossos = 39;
  J.items.push({ t: "bone", x: J.P.x, y: J.P.y, w: 12, h: 8 });
  passoJogo(J, NADA);
  assert.equal(J.vidas, 9);
});

test("bloco ? por baixo: vira usado, +1 osso, +50 pontos", () => {
  const J = jogo([".....", "..?..", ".....", ".....", "..S..", "#####"]);
  for (let i = 0; i < 90 && J.F.tile(2, 1) === "?"; i++) passoJogo(J, { l: false, r: false, j: true });
  assert.equal(J.F.tile(2, 1), "U");
  assert.equal(J.ossos, 1);
  assert.equal(J.pontos, 50);
});

test("bloco U continua sólido e bump nele não dá nada", () => {
  const J = jogo(["..U..", ".....", "..S..", "#####"]);
  assert.equal(J.F.solid(2, 0), true);
  bump(J, 2, 0);
  assert.equal(J.pontos, 0);
});

test("bloco P solta o pernil, que sobe, anda e dá a 2ª forma (+500)", () => {
  const J = jogo(["P....", ".....", ".....", "S....", "#####"]);
  bump(J, 0, 0);
  assert.equal(J.F.tile(0, 0), "U");
  const t = J.items.find(i => i.t === "treat");
  assert.ok(t && t.vx === .7 && t.rise === 16);
  J.P.x = 40; J.P.y = 0; // longe, só deixa o pernil sair
  t.x = J.P.x; t.y = J.P.y;
  passoJogo(J, NADA);
  assert.equal(J.P.power, true);
  assert.equal(J.pontos, 500);
  assert.ok(!J.items.includes(t));
});

test("bloco B não quebra: só balança", () => {
  const J = jogo(["B....", ".....", "S....", "#####"]);
  bump(J, 0, 0);
  assert.equal(J.F.tile(0, 0), "B");
  assert.ok(J.bumps["0,0"] > 0);
  assert.equal(J.pontos, 0);
});

test("bloco acertado mata o gato em cima dele (+100)", () => {
  const J = jogo(["S....", "#.###"]);
  const g = { t: "cat", x: 2 * TS + 2, y: 1 * TS - 12, w: 12, h: 12, vx: -.55, vy: 0, active: true, dead: 0 };
  J.ents.push(g);
  bump(J, 2, 1);
  assert.equal(g.dead, 40);
  assert.equal(g.flip, true);
  assert.equal(J.pontos, 100);
});

test("gato só anda depois de ficar perto e vai para a esquerda a .55 px/passo", () => {
  const J = criaJogo(parseLevel(LEVELS[0]), "CARAMELO");
  const longe = J.ents[J.ents.length - 1], x0 = longe.x;
  passos(J, NADA, 5);
  assert.equal(longe.x, x0); // inativo
  const perto = J.ents[0];
  assert.equal(perto.active, true);
});

test("gato vira na beirada sem cair", () => {
  const J = jogo(["S.......", "........", "####...."]);
  const g = { t: "cat", x: 2 * TS, y: 2 * TS - 12, w: 12, h: 12, vx: .55, vy: 0, active: true, dead: 0 };
  J.ents.push(g);
  passos(J, NADA, 90);
  assert.ok(g.vx < 0, "virou");
  assert.equal(g.y, 2 * TS - 12);
});

test("gato vira ao bater na parede", () => {
  const J = jogo(["S.......", ".....#..", "########"]);
  const g = { t: "cat", x: 3 * TS + 2, y: 2 * TS - 12, w: 12, h: 12, vx: .55, vy: 0, active: true, dead: 0 };
  J.ents.push(g);
  passos(J, NADA, 90);
  assert.ok(g.vx < 0);
});

test("pisão: gato morre (30 quadros), +100, cão quica; combo dobra", () => {
  const J = jogo(["S.....", "......", "######"]);
  const mk = x => ({ t: "cat", x, y: 2 * TS - 12, w: 12, h: 12, vx: 0, vy: 0, active: true, dead: 0 });
  const g1 = mk(60); J.ents.push(g1);
  J.P.x = 60; J.P.y = 2 * TS - 12 - 14 - 2; J.P.vy = 3; J.P.onGround = false;
  passoJogo(J, NADA);
  assert.equal(g1.dead, 30);
  assert.equal(J.pontos, 100);
  assert.equal(J.P.vy, -4);
  assert.equal(J.estado, "jogando");
  // segundo pisão sem tocar o chão: 200
  const g2 = mk(60); J.ents.push(g2);
  J.P.x = 60; J.P.y = g2.y - 14 - 2; J.P.vy = 3;
  passoJogo(J, NADA);
  assert.equal(J.pontos, 300);
});

test("pisão com pulo segurado quica mais alto (-6.5)", () => {
  const J = jogo(["S.....", "......", "######"]);
  J.ents.push({ t: "cat", x: 60, y: 2 * TS - 12, w: 12, h: 12, vx: 0, vy: 0, active: true, dead: 0 });
  J.P.x = 60; J.P.y = 2 * TS - 12 - 14 - 2; J.P.vy = 3;
  passoJogo(J, { l: false, r: false, j: true });
  assert.equal(J.P.vy, -6.5);
});

test("encostar de lado no gato sem 2ª forma: morre", () => {
  const J = jogo(["......", "S.....", "######"]);
  J.ents.push({ t: "cat", x: J.P.x + 8, y: 2 * TS - 12, w: 12, h: 12, vx: 0, vy: 0, active: true, dead: 0 });
  passoJogo(J, NADA);
  assert.equal(J.estado, "morrendo");
  assert.equal(J.P.power, false);
});

test("com 2ª forma: perde a forma, fica invencível 100 quadros e não morre", () => {
  const J = jogo(["......", "S.....", "######"]);
  J.P.power = true;
  J.ents.push({ t: "cat", x: J.P.x + 8, y: 2 * TS - 12, w: 12, h: 12, vx: 0, vy: 0, active: true, dead: 0 });
  passoJogo(J, NADA);
  assert.equal(J.estado, "jogando");
  assert.equal(J.P.power, false);
  assert.ok(J.P.inv > 90 && J.P.inv <= 100);
  passos(J, NADA, 10); // ainda encostado, mas invencível
  assert.equal(J.estado, "jogando");
});

test("morte: depois de 110 quadros perde 1 vida e pede para reiniciar a fase", () => {
  const J = jogo(["......", "S.....", "######"]);
  J.pontos = 0;
  J.ents.push({ t: "cat", x: J.P.x + 8, y: 2 * TS - 12, w: 12, h: 12, vx: 0, vy: 0, active: true, dead: 0 });
  passos(J, NADA, 200);
  assert.equal(J.estado, "reinicia");
  assert.equal(J.vidas, 2);
});

test("sem vidas: estado fim; nova tentativa volta com vidas cheias e placar zerado", () => {
  const J = jogo(["......", "S.....", "######"]);
  J.vidas = 1; J.pontos = 700;
  J.ents.push({ t: "cat", x: J.P.x + 8, y: 2 * TS - 12, w: 12, h: 12, vx: 0, vy: 0, active: true, dead: 0 });
  passos(J, NADA, 200);
  assert.equal(J.estado, "fim");
  const N = proximaTentativa(J);
  assert.equal(N.vidas, 3);
  assert.equal(N.pontos, 0);
});

test("tentar de novo mantém vidas, volta pontos/ossos do começo da fase e refaz os blocos", () => {
  const J = jogo([".....", "..?..", ".....", ".....", "..S..", "#####"]);
  J.pontos = 1000; J.ossos = 5; J.snap = { pontos: 1000, ossos: 5 };
  bump(J, 2, 1); // +1 osso, +50
  J.estado = "reinicia"; J.vidas = 2;
  const N = proximaTentativa(J);
  assert.equal(N.vidas, 2);
  assert.equal(N.pontos, 1000);
  assert.equal(N.ossos, 5);
  assert.equal(N.F.tile(2, 1), "?");
});

test("cair no buraco: morre sem quicar, perde vida", () => {
  const J = jogo(["S..", "#.."]);
  J.P.x = 24;
  passos(J, NADA, 400);
  assert.equal(J.estado, "reinicia");
  assert.equal(J.vidas, 2);
});

test("tempo: 1 s a cada 60 passos; chegando a 0 morre", () => {
  const J = criaJogo(mini(["S....", "#####"]), "CARAMELO");
  J.tempo = 2;
  passos(J, NADA, 60);
  assert.equal(J.tempo, 1);
  assert.equal(J.estado, "jogando");
  passos(J, NADA, 60);
  assert.equal(J.tempo, 0);
  assert.equal(J.estado, "morrendo");
});

test("chegar na casinha: vence e o tempo restante vira pontos (10 por s)", () => {
  const J = jogo(["S....H..", "########"]);
  J.tempo = 10;
  for (let i = 0; i < 300 && J.estado === "jogando"; i++) passoJogo(J, { l: false, r: true, j: false });
  assert.equal(J.estado, "venceu");
  passos(J, NADA, 400);
  assert.equal(J.estado, "concluida");
  assert.equal(J.tempo, 0);
  assert.equal(J.pontos, 100);
});

// ================= MENUS, SAVE, CÓDIGO SECRETO E MODOS (etapa 5) =================
import { SAVE_KEY, MODOS, SECRETO, ORDEM_CAES, INFO_CAES, caesIniciais, carregaSave, serializaSave, libera, avancaCodigo, liberaTodos, navCao, navModo, ultimaFase, fimDeFase } from "./logica.js";

test("save usa a chave caramelo3d e 3 cães iniciais liberados", () => {
  assert.equal(SAVE_KEY, "caramelo3d");
  assert.deepEqual(caesIniciais(), [true, true, true, false, false, false, false]);
  assert.deepEqual(ORDEM_CAES, ["CARAMELO", "PAÇOCA", "PIPOCA", "FLOQUINHO", "TROVÃO", "NEVASCA", "PARAFUSO"]);
});

test("todo cão tem stats (CAES), info e cores", () => {
  for (const n of ORDEM_CAES) {
    assert.ok(CAES[n], n);
    for (const k of ["raca", "forma", "sup", "supHint", "vel", "pulo", "cores"]) assert.ok(INFO_CAES[n][k] !== undefined, n + k);
    for (const c of ["pelo", "escuro", "claro"]) assert.match(INFO_CAES[n].cores[c], /^#[0-9a-f]{6}$/i);
  }
  assert.deepEqual([INFO_CAES.CARAMELO.vel, INFO_CAES.CARAMELO.pulo], [2, 2]);
  assert.deepEqual([INFO_CAES["PAÇOCA"].vel, INFO_CAES["PAÇOCA"].pulo], [3, 1]);
  assert.deepEqual([INFO_CAES.PIPOCA.vel, INFO_CAES.PIPOCA.pulo], [1, 3]);
});

test("serializa/carrega o save no formato do jogo 1 (lista de índices)", () => {
  const lib = caesIniciais(); libera(lib, 4);
  assert.equal(serializaSave(lib), "[0,1,2,4]");
  assert.deepEqual(carregaSave("[0,1,2,4]"), [true, true, true, false, true, false, false]);
});

test("carregaSave ignora lixo, nulo e índices fora de 0-6; iniciais sempre liberados", () => {
  const base = caesIniciais();
  assert.deepEqual(carregaSave(null), base);
  assert.deepEqual(carregaSave("não é json"), base);
  assert.deepEqual(carregaSave('{"a":1}'), base);
  assert.deepEqual(carregaSave("[9,-1,5]"), [true, true, true, false, false, true, false]);
});

test("libera devolve true só na primeira vez", () => {
  const lib = caesIniciais();
  assert.equal(libera(lib, 3), true);
  assert.equal(libera(lib, 3), false);
  assert.equal(libera(lib, 1), false);
});

test("código secreto ← ← → → ← → ← → libera todos; guarda só os últimos 8", () => {
  assert.equal(SECRETO, "LLRRLRLR");
  let c = "", ok = false;
  for (const t of "RRLLLRRLRLR".split("")) ({ code: c, ok } = avancaCodigo(c, t));
  assert.equal(ok, true);
  assert.equal(c, "");
  ({ code: c, ok } = avancaCodigo("LLRRLRL", "L"));
  assert.equal(ok, false);
  assert.equal(c.length, 8);
});

test("liberaTodos devolve quantos cães novos liberou", () => {
  const lib = caesIniciais(); libera(lib, 5);
  assert.equal(liberaTodos(lib), 3);
  assert.deepEqual(lib, [true, true, true, true, true, true, true]);
  assert.equal(liberaTodos(lib), 0);
});

test("modos como no jogo 1", () => {
  assert.deepEqual(MODOS.map(m => m[0]), ["FÁCIL", "MÉDIO", "DIFÍCIL", "IMPOSSÍVEL"]);
});

test("navegação da escolha de cão: ←→ circulam, ↑↓ pulam 3 (grade de 3 colunas)", () => {
  assert.equal(navCao(0, "esq"), 6);
  assert.equal(navCao(6, "dir"), 0);
  assert.equal(navCao(0, "cima"), 4);
  assert.equal(navCao(0, "baixo"), 3);
  assert.equal(navCao(5, "baixo"), 1);
});

test("navegação dos modos circula nos 4", () => {
  assert.equal(navModo(0, "cima"), 3);
  assert.equal(navModo(3, "baixo"), 0);
  assert.equal(navModo(1, "esq"), 0);
  assert.equal(navModo(1, "dir"), 2);
});

test("sequência de fases: Parafuso vai até o chefão, os outros até a cidade (limitado às fases prontas)", () => {
  assert.equal(ultimaFase("CARAMELO", 4), 2);
  assert.equal(ultimaFase("PARAFUSO", 4), 3);
  assert.equal(ultimaFase("CARAMELO"), 2); // por enquanto Quintal, Parque e Cidade
});

test("fimDeFase: vai à próxima fase ou vence e libera o cão prêmio do modo (3+modo)", () => {
  const lib = caesIniciais();
  assert.deepEqual(fimDeFase(0, "CARAMELO", 1, lib, 4), { proxima: 1 });
  assert.deepEqual(fimDeFase(2, "CARAMELO", 1, lib, 4), { vitoria: true, novoCao: 4 });
  assert.equal(lib[4], true);
  assert.deepEqual(fimDeFase(2, "CARAMELO", 1, lib, 4), { vitoria: true, novoCao: -1 }); // já tinha
  assert.deepEqual(fimDeFase(2, "CARAMELO", 0, lib, 4).novoCao, 3);
  assert.deepEqual(fimDeFase(3, "PARAFUSO", 3, lib, 4).novoCao, 6);
});

test("modo fácil mantém metade dos gatos; impossível acelera 1,3x e põe gatos extras", () => {
  const f = parseLevel(LEVELS[0]);
  const med = criaJogo(f, "CARAMELO", { diff: 1 }), fac = criaJogo(f, "CARAMELO", { diff: 0 });
  const dif = criaJogo(f, "CARAMELO", { diff: 2 }), imp = criaJogo(f, "CARAMELO", { diff: 3 });
  assert.equal(fac.ents.length, Math.ceil(med.ents.length / 2));
  assert.ok(dif.ents.length > med.ents.length);
  assert.ok(imp.ents.length > dif.ents.length);
  assert.ok(Math.abs(imp.ents[0].vx) > Math.abs(med.ents[0].vx));
  assert.equal(med.diff, 1);
  assert.equal(proximaTentativa({ ...fac, estado: "reinicia" }).ents.length, fac.ents.length);
});

// ---------- etapa 6: aspiradores, plataformas móveis e modos (regras do jogo 1) ----------
const mkVac = (x, y, vx = -.95) => ({ t: "vac", x, y, w: 14, h: 10, vx, vy: 0, active: true, dead: 0 });

test("aspirador (m): 14x10 px, vx -.95, nasce em x*16+1; Parque tem aspiradores e plataformas", () => {
  const J = criaJogo(parseLevel(LEVELS[1]), "CARAMELO");
  const vacs = J.ents.filter(e => e.t === "vac");
  assert.ok(vacs.length > 10 && J.ents.some(e => e.t === "cat"));
  assert.ok(vacs.every(e => e.vx === -.95 && e.w === 14 && e.h === 10 && e.x % TS === 1));
  assert.ok(J.plats.some(p => p.kind === "h") && J.plats.some(p => p.kind === "v"));
  assert.ok(J.plats.every(p => p.w === 48 && p.h === 8));
});

test("aspirador anda reto a .95 px/passo e NÃO vira na beirada (cai do buraco)", () => {
  const J = jogo(["S.......", "........", "####...."]);
  const v = mkVac(2 * TS + 1, 2 * TS - 10, .95); J.ents.push(v);
  passos(J, NADA, 40);
  assert.ok(v.vx > 0, "continua indo para a direita");
  assert.ok(v.y > 2 * TS - 10, "caiu no buraco");
});

test("aspirador vira ao bater na parede", () => {
  const J = jogo(["S.......", ".....#..", "########"]);
  const v = mkVac(3 * TS + 1, 2 * TS - 10, .95); J.ents.push(v);
  passos(J, NADA, 60);
  assert.ok(v.vx < 0);
});

test("aspirador só acorda perto do cão", () => {
  const J = criaJogo(parseLevel(LEVELS[1]), "CARAMELO");
  const longe = J.ents[J.ents.length - 1], x0 = longe.x;
  passos(J, NADA, 5);
  assert.equal(longe.x, x0);
});

test("pisão no aspirador: morre (30), +100, cão quica; encostar de lado machuca", () => {
  const J = jogo(["S.....", "......", "######"]);
  const v = mkVac(60, 2 * TS - 10, 0); J.ents.push(v);
  J.P.x = 60; J.P.y = 2 * TS - 10 - 14 - 2; J.P.vy = 3; J.P.onGround = false;
  passoJogo(J, NADA);
  assert.equal(v.dead, 30);
  assert.equal(J.pontos, 100);
  assert.ok(J.P.vy < 0);
  const K = jogo(["S.....", "......", "######"]);
  K.ents.push(mkVac(2 * TS + 4, 2 * TS - 10, 0));
  K.P.x = 2 * TS; K.P.y = 2 * TS - 14; K.P.onGround = true; K.P.prevB = K.P.y + K.P.h;
  passoJogo(K, NADA);
  assert.equal(K.estado, "morrendo");
});

test("bloco acertado também derruba o aspirador em cima dele (+100)", () => {
  const J = jogo(["S....", "#.###"]);
  const v = mkVac(2 * TS + 1, 1 * TS - 10, 0); J.ents.push(v);
  bump(J, 2, 1);
  assert.equal(v.dead, 40);
  assert.equal(J.pontos, 100);
});

test("plataforma horizontal: seno de amplitude 32 px e período 240 quadros", () => {
  const J = criaJogo(parseLevel(LEVELS[1]), "CARAMELO");
  const m = J.plats.find(p => p.kind === "h"), x0 = m.x0;
  assert.equal(m.A, 32); assert.equal(m.per, 240);
  passos(J, NADA, 60); // quarto de período = pico
  assert.ok(Math.abs(m.x - (x0 + 32)) < 1e-6);
  assert.equal(m.y, m.y0);
  assert.ok(Math.abs(m.dx) < 1 && m.dy === 0);
});

test("plataforma vertical: amplitude 36 px e período 210 quadros", () => {
  const J = criaJogo(parseLevel(LEVELS[1]), "CARAMELO");
  const m = J.plats.find(p => p.kind === "v");
  assert.equal(m.A, 36); assert.equal(m.per, 210);
  passos(J, NADA, 52); // quase um quarto de período = pico
  assert.ok(m.y < m.y0 + 36 + 1e-6 && m.y > m.y0 + 30);
  assert.equal(m.x, m.x0);
});

test("pousar na plataforma: o cão fica em cima e é carregado junto (horizontal)", () => {
  const f = mini(["S.............", "..............", "..............", "##############"]);
  f.plats.push({ t: "<", x: 1, y: 1 });
  const J2 = criaJogo(f, "CARAMELO");
  const m = J2.plats[0];
  J2.P.x = m.x + 10; J2.P.y = m.y - 14 - 6; J2.P.vy = 2; J2.P.onGround = false;
  passos(J2, NADA, 3);
  assert.equal(J2.P.onGround, true);
  assert.equal(J2.P.y, m.y - 14);
  const x0 = J2.P.x, mx0 = m.x;
  passos(J2, NADA, 30);
  assert.ok(Math.abs((J2.P.x - x0) - (m.x - mx0)) < 1e-6, "acompanha a plataforma");
  assert.equal(J2.P.y, m.y - 14);
});

test("plataforma vertical carrega o cão para cima e para baixo", () => {
  const f = mini(["S.............", "..............", "..............", "..............", "..............", "..............", "##############"]);
  f.plats.push({ t: "^", x: 1, y: 3 });
  const J = criaJogo(f, "CARAMELO"), m = J.plats[0];
  J.P.x = m.x + 10; J.P.y = m.y - 14 - 1; J.P.vy = 1; J.P.onGround = false;
  passos(J, NADA, 3);
  assert.equal(J.P.y, m.y - 14);
  passos(J, NADA, 50); // chega ao ponto mais baixo (≈ frame 52)
  assert.equal(J.P.y, m.y - 14);
  assert.ok(m.y > m.y0 + 30, "desceu junto");
  passos(J, NADA, 105); // meio período depois, no ponto mais alto
  assert.equal(J.P.y, m.y - 14);
  assert.ok(m.y < m.y0 - 30, "subiu junto");
});

test("plataforma: por baixo (subindo) o cão atravessa; pulo desgruda do carona", () => {
  const f = mini(["S.............", "..............", "..............", "##############"]);
  f.plats.push({ t: "<", x: 6, y: 1 });
  const J = criaJogo(f, "CARAMELO"), m = J.plats[0];
  J.P.x = m.x + 10; J.P.y = m.y + 10; J.P.vy = -3; J.P.onGround = false; J.P.prevB = J.P.y + 14;
  passoJogo(J, NADA);
  assert.equal(J.P.ride, null);
  assert.ok(J.P.y < m.y + 10);
  const K = criaJogo(f, "CARAMELO"), n = K.plats[0];
  K.P.x = n.x + 10; K.P.y = n.y - 14 - 1; K.P.vy = 1; K.P.onGround = false;
  passos(K, NADA, 3);
  assert.ok(K.P.ride);
  passoJogo(K, { l: false, r: false, j: true });
  assert.equal(K.P.ride, null);
  assert.ok(K.P.vy < 0);
});

test("modo difícil: extras seguem o tipo oposto (gato→aspirador, aspirador→gato); impossível 1,3x em todos", () => {
  const f = parseLevel(LEVELS[1]);
  const med = criaJogo(f, "CARAMELO", { diff: 1 }), dif = criaJogo(f, "CARAMELO", { diff: 2 }), imp = criaJogo(f, "CARAMELO", { diff: 3 });
  const extras = dif.ents.slice(med.ents.length);
  assert.ok(extras.length > 0 && extras.some(e => e.t === "cat") && extras.some(e => e.t === "vac"));
  assert.ok(extras.filter(e => e.t === "vac").every(e => e.w === 14 && e.h === 10 && e.vx === -.95));
  assert.ok(imp.ents.some(e => e.t === "vac" && Math.abs(e.vx - -.95 * 1.3) < 1e-9));
  assert.ok(imp.ents.some(e => e.t === "cat" && Math.abs(e.vx - -.55 * 1.3) < 1e-9));
});

// ---------- etapa 7: super poderes dos cães iniciais (jogo 1: SUPER_TIME 900, ativa no 2º pernil, sem tecla) ----------
import { SUPER_TIME } from "./logica.js";
const jogoCao = (map, cao) => solta(criaJogo(mini(map), cao));
const mkCat = (x, y, vx = 0) => ({ t: "cat", x, y, w: 12, h: 12, vx, vy: 0, active: true, dead: 0 });
const pernilNoCao = J => J.items.push({ t: "treat", x: J.P.x, y: J.P.y, w: 12, h: 12, vx: 0, vy: 0, rise: 0 });

test("2º pernil ativa o super poder por 900 quadros (+1000); o 3º renova o tempo", () => {
  assert.equal(SUPER_TIME, 900);
  const J = jogo(["S....", "#####"]);
  J.P.power = true; pernilNoCao(J);
  passoJogo(J, NADA);
  assert.equal(J.P.sup, SUPER_TIME - 0);
  assert.equal(J.pontos, 1000);
  assert.ok(J.ev.includes("super"));
  J.P.sup = 100; pernilNoCao(J);
  passoJogo(J, NADA);
  assert.equal(J.P.sup, SUPER_TIME);
  assert.equal(J.pontos, 2000);
});

test("1º pernil só dá a 2ª forma, sem super poder", () => {
  const J = jogo(["S....", "#####"]);
  pernilNoCao(J);
  passoJogo(J, NADA);
  assert.equal(J.P.power, true);
  assert.equal(J.P.sup, 0);
});

test("o super poder acaba depois de SUPER_TIME quadros (evento fimSuper); dano zera poder e super", () => {
  const J = jogo(["S....", "#####"]);
  J.P.power = true; J.P.sup = 3;
  passos(J, NADA, 2);
  assert.equal(J.P.sup, 1);
  passoJogo(J, NADA);
  assert.equal(J.P.sup, 0);
  assert.ok(J.ev.includes("fimSuper"));
  const K = jogo(["S.....", "######"]);
  K.P.power = true; K.P.sup = 500;
  K.ents.push(mkCat(2 * TS, 1 * TS - 12, 0));
  K.P.x = 2 * TS; K.P.y = 1 * TS - 14; K.P.onGround = true;
  passoJogo(K, NADA);
  assert.equal(K.P.power, false);
  assert.equal(K.P.sup, 0);
  assert.equal(K.estado, "jogando");
});

test("TURBO (Paçoca): velocidade máxima 3,8 e aceleração dobrada; sem super fica em 2,5", () => {
  const J = jogoCao(["S..............", "###############"], "PAÇOCA");
  J.P.sup = SUPER_TIME;
  passos(J, { l: false, r: true, j: false }, 30);
  assert.ok(J.P.vx > 2.5 && J.P.vx <= 3.8);
  passos(J, { l: false, r: true, j: false }, 30);
  assert.equal(J.P.vx, 3.8);
  const K = jogoCao(["S....................", "#####################"], "PAÇOCA");
  passos(K, { l: false, r: true, j: false }, 60);
  assert.equal(K.P.vx, 2.5);
});

test("TURBO atropela inimigos: derruba (40), +200, sem dano", () => {
  const J = jogoCao(["S.....", "......", "######"], "PAÇOCA");
  J.P.sup = SUPER_TIME;
  const g = mkCat(2 * TS, 2 * TS - 12, 0); J.ents.push(g);
  J.P.x = 2 * TS; J.P.y = 2 * TS - 14; J.P.vx = 2; J.P.onGround = true; J.P.prevB = J.P.y + J.P.h;
  passoJogo(J, NADA);
  assert.equal(g.dead, 40);
  assert.equal(g.flip, true);
  assert.equal(J.pontos, 200);
  assert.equal(J.estado, "jogando");
});

test("VOO (Caramelo): segurar o pulo no ar sustenta e sobe até -2,4; sem super cai normalmente", () => {
  const mapa = ["S....", ".....", ".....", ".....", ".....", "#####"];
  const J = jogoCao(mapa, "CARAMELO");
  J.P.sup = SUPER_TIME; J.P.onGround = false; J.P.vy = 0; J.P.y = 4 * TS;
  const y0 = J.P.y;
  passos(J, { l: false, r: false, j: true }, 20);
  assert.ok(J.P.y < y0 - 20, "subiu");
  assert.ok(J.P.vy >= -2.4 - 1e-9);
  const K = jogoCao(mapa, "CARAMELO");
  K.P.onGround = false; K.P.vy = 0; K.P.y = 0;
  passos(K, { l: false, r: false, j: true }, 10);
  assert.ok(K.P.vy > 0, "sem super o pulo no ar não sustenta");
});

test("VOO: não passa de y=-20 (topo)", () => {
  const J = jogoCao(["S....", ".....", "#####"], "CARAMELO");
  J.P.sup = SUPER_TIME; J.P.onGround = false; J.P.y = 0;
  passos(J, { l: false, r: false, j: true }, 60);
  assert.ok(J.P.y >= -20);
});

test("TERREMOTO (Pipoca): pulo 8,2 com super; aterrissar (queda > 3) derruba inimigos no chão por perto (+200)", () => {
  const J = jogoCao(["S.............", "..............", "..............", "..............", "##############"], "PIPOCA");
  J.P.sup = SUPER_TIME;
  J.P.x = 3 * TS; J.P.y = 4 * TS - 14; J.P.onGround = true;
  passoJogo(J, { l: false, r: false, j: true });
  assert.ok(Math.abs(J.P.vy - (-8.2 + .27)) < 1e-9); // impulso 8,2 e já com a gravidade do quadro (segurando)
  const perto = mkCat(5 * TS, 4 * TS - 12, 0), longe = mkCat(12 * TS, 4 * TS - 12, 0);
  perto.onGround = true; longe.onGround = true; J.ents.push(perto, longe);
  let terremoto = false;
  for (let i = 0; i < 90 && !terremoto; i++) { passoJogo(J, NADA); terremoto = J.ev.includes("terremoto"); }
  assert.ok(terremoto);
  assert.equal(J.tremor, 14);
  assert.equal(perto.dead, 40);
  assert.equal(perto.flip, true);
  assert.equal(longe.dead, 0);
  assert.equal(J.pontos, 200);
});

test("sem super, aterrissar não faz terremoto e o pulo da Pipoca é 6,6", () => {
  const J = jogoCao(["S.........", "..........", "..........", "..........", "##########"], "PIPOCA");
  J.P.x = 3 * TS; J.P.y = 4 * TS - 14; J.P.onGround = true;
  passoJogo(J, { l: false, r: false, j: true });
  assert.ok(Math.abs(J.P.vy - (-6.6 + .27)) < 1e-9);
  let t = false;
  for (let i = 0; i < 90; i++) { passoJogo(J, NADA); t = t || J.ev.includes("terremoto"); }
  assert.equal(t, false);
});

// ---------- etapa 8: Floquinho (pulo triplo), Trovão (latido sônico), Nevasca (congelar) ----------
const SOBE = { l: false, r: false, j: true };
test("PULO TRIPLO (Floquinho): com super, mais dois pulos no ar (impulso x .95), o 3º não funciona", () => {
  const J = jogoCao(["S....", ".....", ".....", ".....", ".....", ".....", "#####"], "FLOQUINHO");
  J.P.sup = SUPER_TIME; J.P.x = 2 * TS; J.P.y = 6 * TS - 14; J.P.onGround = true;
  passoJogo(J, SOBE);                           // pulo do chão (6,3)
  assert.ok(Math.abs(J.P.vy - (-6.3 + .28)) < 1e-9);
  passoJogo(J, NADA); passoJogo(J, NADA);
  passoJogo(J, SOBE);                           // 1º pulo no ar
  assert.ok(Math.abs(J.P.vy - (-6.3 * .95 + .28)) < 1e-9 || J.P.vy < -5, `vy=${J.P.vy}`);
  assert.equal(J.P.airJ, 1);
  passoJogo(J, NADA); passoJogo(J, SOBE);       // 2º pulo no ar
  assert.equal(J.P.airJ, 0);
  assert.ok(J.P.vy < -5);
  passoJogo(J, NADA);
  const vy = J.P.vy;
  passoJogo(J, SOBE);                           // 3º: não conta
  assert.ok(J.P.vy > vy - 1, "sem terceiro impulso no ar");
});

test("sem super o Floquinho não pula no ar", () => {
  const J = jogoCao(["S....", ".....", ".....", ".....", "#####"], "FLOQUINHO");
  J.P.x = 2 * TS; J.P.y = 4 * TS - 14; J.P.onGround = true;
  passoJogo(J, SOBE); passoJogo(J, NADA); passoJogo(J, NADA);
  const vy = J.P.vy;
  passoJogo(J, SOBE);
  assert.ok(J.P.vy > vy, "só gravidade");
});

test("LATIDO SÔNICO (Trovão): com super solta ondas a cada 40 quadros, 4 px/passo, vida 45", () => {
  const J = jogoCao(["S.............", "..............", "##############"], "TROVÃO");
  J.P.sup = SUPER_TIME;
  passoJogo(J, NADA);
  let ondas = J.items.filter(i => i.t === "wave");
  assert.equal(ondas.length, 1);
  assert.equal(ondas[0].vx, 4);
  assert.equal(ondas[0].w, 8); assert.equal(ondas[0].h, 16);
  assert.ok(J.ev.includes("latido"));
  passos(J, NADA, 39);
  assert.equal(J.items.filter(i => i.t === "wave").length >= 1, true);
  passoJogo(J, NADA);                          // 41º quadro: segunda onda
  assert.equal(J.ev.includes("latido"), true);
  const K = jogoCao(["S.............", "..............", "##############"], "TROVÃO");
  passos(K, NADA, 5);
  assert.equal(K.items.filter(i => i.t === "wave").length, 0);
});

test("a onda anda a 4 px/passo para a frente, derruba inimigo (+200) e some na parede ou após 45 quadros", () => {
  const J = jogoCao(["S.........#", "...........", "###########"], "TROVÃO");
  J.P.sup = SUPER_TIME; J.P.barkT = 99;
  const g = mkCat(5 * TS, 2 * TS - 12, 0); J.ents.push(g);
  J.items.push({ t: "wave", x: 2 * TS, y: 2 * TS - 18, w: 8, h: 16, vx: 4, life: 45 });
  passos(J, NADA, 15);
  assert.equal(g.dead > 0, true);
  assert.equal(g.flip, true);
  assert.equal(J.pontos, 200);
  const K = jogoCao(["S..........", "..........#", "###########"], "TROVÃO");
  K.P.sup = SUPER_TIME; K.P.barkT = 99;
  K.items.push({ t: "wave", x: 2 * TS, y: 2 * TS - 18, w: 8, h: 16, vx: 4, life: 45 });
  passos(K, NADA, 36);
  assert.equal(K.items.filter(i => i.t === "wave").length, 0, "parou na parede");
});

test("CONGELAR (Nevasca): inimigos ativos param (frozen) e encostar neles os derruba (+200) sem dano", () => {
  const J = jogoCao(["S.......", "........", "########"], "NEVASCA");
  J.P.sup = SUPER_TIME;
  const g = mkCat(6 * TS, 2 * TS - 12, -.55), v = mkVac(4 * TS, 2 * TS - 10, -.95); J.ents.push(g, v);
  passos(J, NADA, 10);
  assert.equal(g.frozen, true); assert.equal(g.x, 6 * TS);
  assert.equal(v.x, 4 * TS);
  J.P.x = 6 * TS - 6; J.P.y = 2 * TS - 14; J.P.onGround = true; J.P.prevB = J.P.y + J.P.h;
  passoJogo(J, NADA);
  assert.equal(g.dead, 40); assert.equal(g.flip, true);
  assert.equal(J.pontos, 200);
  assert.equal(J.estado, "jogando");
});

test("sem o super da Nevasca os inimigos andam e machucam", () => {
  const J = jogoCao(["S.......", "........", "########"], "NEVASCA");
  const g = mkCat(6 * TS, 2 * TS - 12, -.55); J.ents.push(g);
  passos(J, NADA, 10);
  assert.ok(g.x < 6 * TS);
  assert.ok(!g.frozen);
});

test("os 3 cães liberáveis têm os stats e nomes de super poder do jogo 1", () => {
  assert.deepEqual([INFO_CAES.FLOQUINHO.sup, INFO_CAES["TROVÃO"].sup, INFO_CAES.NEVASCA.sup], ["PULO TRIPLO", "LATIDO SÔNICO", "CONGELAR"]);
  assert.equal(criaJogador(mini(["S.", "##"]), "NEVASCA").nome, "NEVASCA");
});

// ---------- etapa 9: Parafuso (chão que se desfaz, rachaduras, pedras, aliados, ímã) ----------
const plano = n => ["S" + ".".repeat(n - 1), "#".repeat(n), "#".repeat(n)];
const mkParafuso = (map, diff = 1, nivel = 0) => { const f = mini(map); f.idx = nivel; return criaJogo(f, "PARAFUSO", { diff }); };

test("Parafuso: só ele e fora do chefão liga o chão que desmorona (parâmetros do jogo 1, loadLevel)", () => {
  const J = criaJogo(parseLevel(LEVELS[0]), "PARAFUSO", { diff: 1 });
  assert.equal(J.desmorona.on, true);
  assert.equal(J.desmorona.x, -48);
  assert.equal(J.desmorona.col, -3);
  assert.equal(J.desmorona.delay, 60);
  assert.equal(J.desmorona.spd, 1.6);        // min(2.1, 1.6 * dm) na fase 1, modo médio (dm 1)
  assert.equal(J.desmorona.lead, 300);
  assert.equal(criaJogo(parseLevel(LEVELS[0]), "CARAMELO").desmorona.on, false);
  assert.equal(criaJogo(parseLevel(LEVELS[3]), "PARAFUSO").desmorona.on, false); // arena do chefão
});

test("velocidade do chão por fase e modo (fases 1-3 x fácil..impossível) e intervalos de rachadura/pedra", () => {
  const d = (nivel, diff) => mkParafuso(plano(20), diff, nivel).desmorona;
  assert.equal(d(0, 1).spd, 1.6);
  assert.equal(d(1, 1).spd, 1.7);
  assert.equal(d(2, 1).spd, 1.72);
  assert.ok(Math.abs(d(0, 0).spd - 1.6 * .92) < 1e-9);
  assert.equal(d(2, 3).spd, Math.min(2.1, 1.72 * 1.1));
  assert.equal(d(0, 1).lead, 300); assert.equal(d(1, 1).lead, 260); assert.equal(d(2, 1).lead, 230);
  assert.equal(d(0, 1).crackEvery, 90); assert.equal(d(2, 1).crackEvery, 70);
  assert.equal(d(0, 0).crackEvery, 110); assert.equal(d(2, 3).crackEvery, 45);
  assert.equal(d(0, 1).rockEvery, 125); assert.equal(d(2, 3).rockEvery, Math.max(55, 80 - 24));
});

test("o chão espera 60 quadros e depois some coluna por coluna (todas as linhas), atrás do cão", () => {
  const J = mkParafuso(plano(40));
  J.P.x = 5 * TS; J.P.onGround = true; J.P.y = 1 * TS - 14; // perto: a onda não acelera
  J.rnd = () => .99;
  passos(J, NADA, 60);
  assert.equal(J.F.tile(0, 1), "#");
  assert.equal(J.desmorona.x, -48);
  passos(J, NADA, 30);
  assert.ok(J.desmorona.x > -48);
  // x chega a ~ -48 + 1.6*30 = 0 ... coluna 0 cai quando x >= 16
  passos(J, NADA, 30);
  assert.equal(J.F.tile(0, 1), ".");
  assert.equal(J.F.tile(0, 2), ".");
  assert.equal(J.F.tile(30, 1), "#");
});

test("a onda acelera (>= 2,9) quando o cão está além da distância-limite e perde velocidade perto de plataforma", () => {
  const J = mkParafuso(plano(80));
  J.desmorona.delay = 0; J.P.x = 70 * TS; J.rnd = () => .99; J.P.y = 1 * TS - 14;
  J.desmorona.x = 0;
  passoJogo(J, NADA);
  assert.ok(J.desmorona.x >= 2.9);
  const K = mkParafuso(plano(80));
  K.desmorona.delay = 0; K.desmorona.x = 0; K.rnd = () => .99; K.P.x = 10;
  K.plats.push({ kind: "h", x0: 0, y0: 0, x: 0, y: 0, w: 48, h: 8, dx: 0, dy: 0, A: 0, per: 240 });
  passoJogo(K, NADA);
  assert.ok(Math.abs(K.desmorona.x - 1.6 * .55) < 1e-9);
});

test("plataforma móvel some junto com a coluna que desmorona", () => {
  const J = mkParafuso(plano(40));
  J.P.x = 30 * TS; J.P.y = TS - 14; J.rnd = () => .99;
  J.plats.push({ kind: "h", x0: 0, y0: 5, x: 0, y: 5, w: 48, h: 8, dx: 0, dy: 0, A: 0, per: 240 });
  J.desmorona.delay = 0; J.desmorona.x = 100;
  passoJogo(J, NADA);
  assert.equal(J.plats.length, 0);
});

test("rachadura: marca uma coluna de chão plano à frente, 55 quadros depois só o '#' dessa coluna cai", () => {
  const J = mkParafuso(plano(60));
  J.P.x = 5 * TS; J.P.y = TS - 14; J.P.onGround = true;
  J.rnd = () => 0;                                  // coluna = floor((P.x + 70) / 16)
  J.desmorona.delay = 0; J.desmorona.crackT = 1; J.desmorona.rockT = 999; J.desmorona.x = -999;
  passoJogo(J, NADA);
  const col = Math.floor((J.P.x + 70) / TS);
  assert.equal(J.desmorona.cracks[col], 55);
  passos(J, NADA, 54);
  assert.equal(J.F.tile(col, 1), "#");
  passoJogo(J, NADA);
  assert.equal(J.F.tile(col, 1), ".");
  assert.equal(J.F.tile(col, 2), ".");
  assert.equal(J.F.tile(col + 1, 1), "#");
  assert.equal(J.desmorona.cracks[col], undefined);
});

test("rachadura não escolhe coluna perto da casinha nem fora de chão plano", () => {
  const J = mkParafuso(["S.........", "...H......", "#########."]);
  J.desmorona.delay = 0; J.desmorona.crackT = 1; J.desmorona.x = -999; J.desmorona.rockT = 999;
  J.rnd = () => 0;
  passoJogo(J, NADA);
  assert.deepEqual(Object.keys(J.desmorona.cracks), []);
});

test("pedra: a cada rockEvery cai uma pedra 10x10 (aviso de 45 quadros, depois queda)", () => {
  const J = mkParafuso(plano(60));
  J.P.x = 5 * TS; J.P.y = TS - 14; J.P.onGround = true; J.rnd = () => .5;
  J.desmorona.delay = 0; J.desmorona.rockT = 1; J.desmorona.crackT = 999; J.desmorona.x = -999;
  passoJogo(J, NADA);
  const r = J.items.find(i => i.t === "rock");
  assert.ok(r);
  assert.equal(r.w, 10); assert.equal(r.warn, 45); assert.equal(r.y, -14);
  assert.equal(r.x, J.P.x + 30 + .5 * 120 + J.P.vx * 20);
  assert.equal(J.desmorona.rockT, J.desmorona.rockEvery);
  passos(J, NADA, 45);
  assert.equal(r.y, -14, "ainda avisando");
  passos(J, NADA, 5);
  assert.ok(r.y > -14, "caiu");
});

test("pedra machuca o Parafuso (morre sem 2ª forma); some ao bater no chão", () => {
  const J = mkParafuso(plano(60));
  J.P.x = 20 * TS; J.P.y = TS - 14; J.P.onGround = true; J.desmorona.on = false;
  J.items.push({ t: "rock", x: J.P.x + 1, y: J.P.y, w: 10, h: 10, vy: 0, warn: 0 });
  passoJogo(J, NADA);
  assert.equal(J.estado, "morrendo");
  const K = mkParafuso(plano(60)); K.desmorona.on = false;
  K.items.push({ t: "rock", x: 40 * TS, y: 0, w: 10, h: 10, vy: 0, warn: 0 });
  passos(K, NADA, 20);
  assert.equal(K.items.filter(i => i.t === "rock").length, 0);
  assert.equal(K.estado, "jogando");
});

test("com 2ª forma a pedra tira só a forma; sem chão (buraco) o Parafuso morre por queda", () => {
  const J = mkParafuso(plano(60)); J.desmorona.on = false; J.P.power = true;
  J.P.x = 20 * TS; J.P.y = TS - 14; J.P.onGround = true;
  J.items.push({ t: "rock", x: J.P.x + 1, y: J.P.y, w: 10, h: 10, vy: 0, warn: 0 });
  passoJogo(J, NADA);
  assert.equal(J.estado, "jogando");
  assert.equal(J.P.power, false);
  const K = mkParafuso(plano(60));
  K.P.x = 0; K.P.y = TS - 14; K.P.onGround = true; K.rnd = () => .99;
  K.desmorona.delay = 0; K.desmorona.x = 5 * TS;
  passos(K, NADA, 90);
  assert.ok(["morrendo", "reinicia"].includes(K.estado));
});

test("aliados: aspirador segue o Parafuso (vel. máx 1,7), fica parado perto e nunca machuca", () => {
  const J = mkParafuso(["S...............", "................", "################"]);
  J.desmorona.on = false;
  const v = mkVac(10 * TS, 2 * TS - 10, -.95); J.ents.push(v);
  J.P.x = 2 * TS; J.P.y = 2 * TS - 14; J.P.onGround = true; J.P.face = 1;
  passos(J, NADA, 5);
  assert.equal(v.ally, true);
  assert.ok(v.vx < 0 && v.vx >= -1.7);
  passos(J, NADA, 400);
  assert.ok(Math.abs(v.x - (J.P.x - J.P.face * 22)) < 6, `x=${v.x} P=${J.P.x}`);
  assert.equal(J.estado, "jogando");
});

test("Parafuso engole gatos ao encostar (+200, sem dano, sem pisão); outros cães não", () => {
  const J = mkParafuso(["S.....", "......", "######"]); J.desmorona.on = false;
  const g = mkCat(2 * TS, 2 * TS - 12, 0); J.ents.push(g);
  J.P.x = 2 * TS; J.P.y = 2 * TS - 14; J.P.onGround = true; J.P.prevB = J.P.y + J.P.h;
  passoJogo(J, NADA);
  assert.ok(J.ev.includes("nhac"));
  passoJogo(J, NADA);
  assert.equal(J.estado, "jogando");
  assert.equal(J.pontos, 200);
  assert.equal(J.ents.includes(g), false);
});

test("ÍMÃ DE OSSOS: com super, ossos até 140 x 120 px vêm até o Parafuso (12% por passo)", () => {
  const J = mkParafuso(plano(60)); J.desmorona.on = false;
  J.P.sup = SUPER_TIME; J.P.x = 20 * TS; J.P.y = TS - 14;
  const perto = { t: "bone", x: J.P.x + 100, y: J.P.y, w: 12, h: 8, bob: 0 };
  const longe = { t: "bone", x: J.P.x + 200, y: J.P.y, w: 12, h: 8, bob: 0 };
  J.items.push(perto, longe);
  passoJogo(J, NADA);
  assert.ok(Math.abs(perto.x - (J.P.x + 100 - 100 * .12)) < 1.5);
  assert.equal(longe.x, J.P.x + 200);
  const K = mkParafuso(plano(60)); K.desmorona.on = false;
  const o = { t: "bone", x: K.P.x + 60, y: K.P.y, w: 12, h: 8, bob: 0 }; const x0 = o.x; K.items.push(o);
  passoJogo(K, NADA);
  assert.equal(o.x, x0, "sem super não puxa");
});

// ---------- etapa 10: chefão MECA-BIGODE (seção CHEFÃO do jogo 1) ----------
const ARENA = ["..............", "..............", "..............", "S.....X.......", "##############"];
const jogoChefe = (diff = 1, cao = "CARAMELO") => { const J = criaJogo(parseLevel({ name: "T", map: ARENA, boss: true }), cao, { diff }); J.P.jPrev = false; return J; };

test("fase 4 é o chefão: criaJogo cria o MECA-BIGODE (40x30, 5 de vida, olhando para a esquerda)", () => {
  const J = criaJogo(parseLevel(LEVELS[3]), "CARAMELO");
  const b = J.boss;
  assert.ok(b);
  assert.deepEqual([b.w, b.h, b.hp, b.face, b.inv, b.dying], [40, 30, 5, -1, 0, 0]);
  assert.equal(b.x, 14 * TS);
  assert.equal(b.y, 13 * TS - 30);
  assert.equal(J.ents.length, 0);
  assert.equal(J.desmorona.on, false); // Parafuso também não tem chão que desmorona no chefão
  assert.equal(criaJogo(parseLevel(LEVELS[0]), "CARAMELO").boss, null);
});

test("chefe anda para o jogador a .7 px/passo e fica mais rápido a cada vida perdida (.3)", () => {
  const J = jogoChefe();
  J.P.x = 1 * TS; J.P.y = 3 * TS; J.P.vy = 0;
  J.P.sup = 0;
  passoJogo(J, NADA); passoJogo(J, NADA); // 1º quadro: apoia no chão; 2º já anda
  const x0 = J.boss.x;
  passoJogo(J, NADA);
  assert.equal(J.boss.face, -1);
  assert.ok(Math.abs(J.boss.x - (x0 - .7)) < 1e-9);
  J.boss.hp = 2;
  const x1 = J.boss.x; passoJogo(J, NADA);
  assert.ok(Math.abs(J.boss.x - (x1 - (.7 + 3 * .3))) < 1e-9);
  J.P.x = 13 * TS; passoJogo(J, NADA); // jogador à direita: ele vira
  assert.equal(J.boss.face, 1);
});

test("chefe pula a cada 150 quadros (vy -7,2, vx 2,4 para o jogador) e treme a tela ao pousar", () => {
  const J = jogoChefe();
  J.boss.x = 180; J.P.x = 0; J.P.y = 3 * TS; J.P.inv = 9999;
  let pulou = false, pousou = false;
  for (let i = 0; i < 200 && !pousou; i++) {
    passoJogo(J, NADA); J.P.x = 0; J.P.y = 3 * TS; J.P.vy = 0; J.P.onGround = true;
    if (J.ev.includes("chefePulo")) { pulou = true; assert.equal(J.boss.t, 150); assert.ok(Math.abs(J.boss.vy - (-7.2 + .4)) < 1e-9); assert.equal(J.boss.vx, -2.4); }
    if (pulou && J.ev.includes("chefePouso")) { pousou = true; assert.equal(J.tremor, 10); }
  }
  assert.ok(pulou && pousou);
});

test("chefe atira um raio a cada 100 quadros (t%100 = 50): vx 2,4+.3*dano, some em 160 quadros ou na parede", () => {
  const J = jogoChefe();
  J.P.x = 0; J.P.y = 3 * TS; J.P.inv = 9999;
  const raios = [];
  for (let i = 0; i < 160; i++) { passoJogo(J, NADA); J.P.x = 0; J.P.y = 3 * TS; J.P.vy = 0; if (J.ev.includes("chefeTiro")) raios.push(J.boss.t); }
  assert.deepEqual(raios, [50, 150]);
  J.items = []; J.boss.t = 49; J.boss.hp = 3; J.boss.onGround = true; J.boss.face = -1;
  passoJogo(J, NADA);
  const r = J.items.find(i => i.t === "bolt");
  assert.ok(r);
  assert.equal(r.w, 8); assert.equal(r.h, 6); assert.equal(r.life, 160);
  assert.ok(Math.abs(r.vx - -(2.4 + 2 * .3)) < 1e-9);
});

test("raio acerta o cão: dano (sem pernil morre; com pernil perde a forma) e some", () => {
  const J = jogoChefe();
  J.boss.dying = 0; J.boss.x = 12 * TS; J.boss.hp = 5;
  J.items.push({ t: "bolt", x: J.P.x, y: J.P.y + 4, w: 8, h: 6, vx: 0, life: 160 });
  passoJogo(J, NADA);
  assert.equal(J.estado, "morrendo");
  const K = jogoChefe();
  K.boss.x = 12 * TS; K.P.power = true;
  K.items.push({ t: "bolt", x: K.P.x, y: K.P.y + 4, w: 8, h: 6, vx: 0, life: 160 });
  passoJogo(K, NADA);
  assert.equal(K.P.power, false);
  assert.equal(K.items.some(i => i.t === "bolt"), false);
  const W = jogoChefe();
  W.items.push({ t: "bolt", x: 100, y: 20, w: 8, h: 6, vx: 0, life: 1 }, { t: "bolt", x: 100, y: 62, w: 8, h: 6, vx: 0, life: 160 }, { t: "bolt", x: 100, y: 20, w: 8, h: 6, vx: 0, life: 160 });
  passoJogo(W, NADA);
  assert.equal(W.items.filter(i => i.t === "bolt").length, 1); // um expirou (vida 1), outro bateu no chão
});

// jogador caindo em cima do chefe (parado no chão): pisão
function caiSobre(J) {
  const b = J.boss; b.onGround = true; b.vy = 0;
  J.P.x = b.x + 14; J.P.y = b.y - J.P.h - 1; J.P.vy = 2; J.P.onGround = false; J.P.coyote = 0;
}
test("pisão na cabeça: -1 de vida, +1000, quique -7, invencível 60 quadros, treme a tela", () => {
  const J = jogoChefe();
  caiSobre(J);
  const by = J.boss.y;
  passoJogo(J, NADA);
  assert.equal(J.boss.hp, 4);
  assert.equal(J.boss.inv, 60);
  assert.equal(J.pontos, 1000);
  assert.equal(J.P.vy, -7);
  assert.equal(J.P.y, by - J.P.h);
  assert.equal(J.tremor, 8);
  assert.ok(J.ev.includes("chefeDano"));
  assert.equal(J.estado, "jogando");
});

test("com o chefe invencível (inv > 0) o pisão quica sem tirar vida nem dar pontos", () => {
  const J = jogoChefe();
  caiSobre(J); J.boss.inv = 30;
  passoJogo(J, NADA);
  assert.equal(J.boss.hp, 5);
  assert.equal(J.pontos, 0);
  assert.equal(J.P.vy, -7);
  assert.equal(J.estado, "jogando");
});

test("encostar de lado no chefe machuca (morre sem pernil)", () => {
  const J = jogoChefe();
  const b = J.boss; b.onGround = true;
  J.P.x = b.x - 8; J.P.y = b.y + 10; J.P.vy = 0;
  passoJogo(J, NADA);
  assert.equal(J.estado, "morrendo");
  assert.equal(J.boss.hp, 5);
});

test("5 pisões: +5000, explode por 120 quadros e a fase termina (estado venceu), sem tirar mais vidas", () => {
  const J = jogoChefe();
  for (let k = 0; k < 5; k++) { J.boss.inv = 0; caiSobre(J); passoJogo(J, NADA); }
  assert.equal(J.boss.hp, 0);
  assert.equal(J.boss.dying, 120);
  assert.equal(J.pontos, 5 * 1000 + 5000);
  assert.ok(J.ev.includes("chefeFim"));
  assert.equal(J.estado, "jogando");
  J.P.x = 0; J.P.y = 3 * TS; J.P.vy = 0; J.P.inv = 9999;
  let venceu = false;
  for (let i = 0; i < 130 && !venceu; i++) { passoJogo(J, NADA); J.P.x = 0; J.P.y = 3 * TS; venceu = J.estado === "venceu"; }
  assert.ok(venceu);
  assert.equal(J.boss, null);
  assert.ok(J.ev.includes("vitoria"));
  // depois vem a contagem do tempo e "concluida"
  for (let i = 0; i < 1500 && J.estado !== "concluida"; i++) passoJogo(J, NADA);
  assert.equal(J.estado, "concluida");
});

test("chefe morrendo não machuca nem leva pisão", () => {
  const J = jogoChefe();
  J.boss.hp = 0; J.boss.dying = 50; J.boss.vy = -4;
  J.P.x = J.boss.x; J.P.y = J.boss.y; J.P.inv = 0;
  passoJogo(J, NADA);
  assert.equal(J.estado, "jogando");
});

test("modos não mudam o chefão (jogo 1: só gatos e aspiradores mudam)", () => {
  const ref = criaJogo(parseLevel(LEVELS[3]), "CARAMELO", { diff: 1 }).boss;
  for (const d of [0, 2, 3]) {
    const J = criaJogo(parseLevel(LEVELS[3]), "CARAMELO", { diff: d });
    assert.deepEqual(J.boss, ref);
    assert.equal(J.ents.length, 0);
  }
});

test("tentar de novo no chefão recria o chefe com a vida cheia", () => {
  const J = jogoChefe();
  J.boss.hp = 2;
  J.estado = "reinicia";
  const K = proximaTentativa(J);
  assert.equal(K.boss.hp, 5);
});

test("Parafuso também luta contra o chefe (pisão normal) e as 4 fases estão prontas", async () => {
  const J = jogoChefe(1, "PARAFUSO");
  caiSobre(J); passoJogo(J, NADA);
  assert.equal(J.boss.hp, 4);
  const L = await import("./logica.js");
  assert.equal(L.FASES_PRONTAS, 4);
  assert.equal(L.ultimaFase("PARAFUSO"), 3);
  assert.equal(L.ultimaFase("CARAMELO"), 2); // os outros cães acabam na Cidade (o chefão é do Parafuso)
});

// ---------- etapa 11: eventos de som que faltavam (pulo, tique do tempo, chão desmoronando) ----------
test("evento pulo: só no pulo do chão (o pulo duplo e a queda não contam)", () => {
  const J = jogo(["S....", "#####"]);
  passos(J, NADA, 10);
  passoJogo(J, SOBE);
  assert.ok(J.ev.includes("pulo"));
  passoJogo(J, SOBE);
  assert.equal(J.ev.includes("pulo"), false);
});

test("evento tique: o tempo restante vira pontos e toca a cada 9 s (jogo 1: time % 9 === 0)", () => {
  const J = jogo(["S....H..", "########"]);
  J.tempo = 30;
  let tiques = 0;
  for (let i = 0; i < 400; i++) { passoJogo(J, { l: false, r: true, j: false }); if (J.ev.includes("tique")) { tiques++; assert.equal(J.tempo % 9, 0); } }
  assert.ok(tiques >= 2, `tiques=${tiques}`);
});

test("evento desmorona: a onda do Parafuso derruba coluna de chão (colunas pares)", () => {
  const J = jogoCao(["S...........", "#############"], "PARAFUSO");
  let ev = false;
  for (let i = 0; i < 300 && !ev; i++) { passoJogo(J, NADA); ev = J.ev.includes("desmorona"); }
  assert.ok(ev);
});

// ================= CÓDIGO "LIBERA TUDO" E ESCOLHA DE FASE =================
import { CODIGOS_TUDO, avancaLiberaTudo, teclaCodigo, tudoLiberado, navFase, fasesEscolhaveis } from "./logica.js";

const digita = (tokens, buf = "") => { let r = { buf, ok: false }; for (const t of tokens) { r = avancaLiberaTudo(r.buf, t); if (r.ok) break; } return r; };

test("LIBERATUDO digitado libera (aceita lixo antes) e zera o buffer", () => {
  assert.ok(CODIGOS_TUDO.includes("LIBERATUDO"));
  const r = digita([..."XYZLIBERATUDO"]);
  assert.equal(r.ok, true);
  assert.equal(r.buf, "");
});

test("código Konami ↑↑↓↓←→←→BA libera", () => {
  const r = digita([..."↑↑↓↓←→←→BA"]);
  assert.equal(r.ok, true);
  assert.equal(r.buf, "");
});

test("código incompleto ou errado não libera; o buffer guarda só o tamanho do maior código", () => {
  assert.equal(digita([..."LIBERATUD"]).ok, false);
  assert.equal(digita([..."↑↑↓↓←→←→B"]).ok, false);
  assert.equal(digita([..."LIBERATUDX"]).ok, false);
  const r = digita([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]);
  assert.ok(r.buf.length <= 12);
});

test("teclaCodigo converte KeyboardEvent.code em ficha do código (setas e letras)", () => {
  assert.equal(teclaCodigo("ArrowUp"), "↑");
  assert.equal(teclaCodigo("ArrowDown"), "↓");
  assert.equal(teclaCodigo("ArrowLeft"), "←");
  assert.equal(teclaCodigo("ArrowRight"), "→");
  assert.equal(teclaCodigo("KeyB"), "B");
  assert.equal(teclaCodigo("Space"), null);
  assert.equal(teclaCodigo("Digit1"), null);
});

test("tudoLiberado: todos os cães liberados; liberaTodos antes e depois", () => {
  const lib = caesIniciais();
  assert.equal(tudoLiberado(lib), false);
  liberaTodos(lib);
  assert.equal(tudoLiberado(lib), true);
  assert.equal(tudoLiberado(carregaSave(serializaSave(lib))), true, "sobrevive ao salvar e carregar");
});

test("fasesEscolhaveis: Parafuso vai até o chefão, os outros até a cidade", () => {
  assert.equal(fasesEscolhaveis("CARAMELO"), 3);
  assert.equal(fasesEscolhaveis("PARAFUSO"), 4);
  assert.equal(fasesEscolhaveis("PARAFUSO", 3), 3);
});

test("navFase gira entre as fases", () => {
  assert.equal(navFase(0, "dir", 3), 1);
  assert.equal(navFase(2, "dir", 3), 0);
  assert.equal(navFase(0, "esq", 3), 2);
  assert.equal(navFase(1, "baixo", 3), 2);
  assert.equal(navFase(1, "cima", 3), 0);
});
