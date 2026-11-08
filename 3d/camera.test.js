import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, parseLevel } from "./logica.js";
import { CAM, alvoCamera, fovCamera, impactoPouso, bloqueiaVista, suaviza, suavizaAngulo, rumoCao, chaoAbaixo, poseCao } from "./camera.js";

const perto = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

test("câmera fica atrás, de lado (z) e acima do cão, olhando à frente dele", () => {
  const a = alvoCamera({ x: 10, y: 2 });
  perto(a.pos.x, 10 - CAM.atras); perto(a.pos.y, 2 + CAM.alto); perto(a.pos.z, CAM.lado);
  assert.ok(CAM.lado > 3, "vista na diagonal: fora da largura do corredor");
  assert.ok(a.olhar.x > 10, "olha à frente do cão");
  assert.ok(a.olhar.y < a.pos.y, "olha levemente para baixo");
  perto(a.olhar.z, 0);
});

test("câmera antecipa a direção do movimento, com limite", () => {
  const parado = alvoCamera({ x: 10, y: 2, vx: 0 }), rapido = alvoCamera({ x: 10, y: 2, vx: 8 }), tras = alvoCamera({ x: 10, y: 2, vx: -8 });
  assert.ok(rapido.olhar.x > parado.olhar.x && rapido.pos.x > parado.pos.x);
  assert.ok(tras.olhar.x < parado.olhar.x);
  const absurdo = alvoCamera({ x: 10, y: 2, vx: 500 });
  assert.ok(absurdo.olhar.x - parado.olhar.x <= CAM.antecMax + 1e-9);
});

test("câmera olha um pouco para cima ao subir e para baixo ao cair, sem exagero", () => {
  const sobe = alvoCamera({ x: 10, y: 2, vy: 8 }), cai = alvoCamera({ x: 10, y: 2, vy: -8 }), par = alvoCamera({ x: 10, y: 2, vy: 0 });
  assert.ok(sobe.olhar.y > par.olhar.y && cai.olhar.y < par.olhar.y);
  assert.ok(alvoCamera({ x: 10, y: 2, vy: 999 }).olhar.y - par.olhar.y <= CAM.antecY + 1e-9);
});

test("FOV cresce com a velocidade até um teto", () => {
  perto(fovCamera(60, 0), 60);
  assert.ok(fovCamera(60, 5) > 60);
  perto(fovCamera(60, 1000), 60 + CAM.fovExtra);
  perto(fovCamera(60, -1000), 60 + CAM.fovExtra);
});

test("impacto de pouso: nada em pouso suave, cresce com a queda e tem teto", () => {
  perto(impactoPouso(-3), 0); perto(impactoPouso(5), 0);
  assert.ok(impactoPouso(-17) > 0);
  assert.ok(impactoPouso(-21) > impactoPouso(-17));
  perto(impactoPouso(-999), 1);
});

test("câmera continua olhando +x quando o cão anda para trás", () => {
  const a = alvoCamera({ x: 10, y: 2, dir: -1 });
  assert.ok(a.pos.x < 10 && a.olhar.x > 10);
});

test("câmera não desce junto quando o cão cai no buraco", () => {
  const caindo = alvoCamera({ x: 18, y: -3 }), noChao = alvoCamera({ x: 18, y: 0 });
  perto(caindo.pos.y, noChao.pos.y);
});

test("suaviza aproxima sem passar do alvo e é independente do fps", () => {
  const v = suaviza(0, 10, 1 / 60, 8);
  assert.ok(v > 0 && v < 10);
  let a = 0; for (let i = 0; i < 2; i++) a = suaviza(a, 10, 1 / 60, 8);
  perto(a, suaviza(0, 10, 2 / 60, 8));
  assert.ok(suaviza(0, 10, 10, 8) <= 10);
});

test("rumo do cão: frente = 0, trás = meia volta", () => {
  perto(rumoCao(1), 0); perto(rumoCao(-1), Math.PI);
});

test("suavizaAngulo gira pelo caminho mais curto", () => {
  const a = suavizaAngulo(3, -3, 1 / 60, 8); // 3 → -3 rad: o caminho curto passa por π
  assert.ok(a > 3, `foi para ${a}`);
});

test("chaoAbaixo acha o topo do chão sob o cão e null no buraco", () => {
  const f = parseLevel(LEVELS[0]); // chão do Quintal na linha 13 → topo em y = 15 - 13 = 2
  perto(chaoAbaixo(f, 5.5, 2), 2);
  perto(chaoAbaixo(f, 5.5, 4.3), 2);
  assert.equal(chaoAbaixo(f, 18.5, 4), null);
});

test("pose parada: patas retas e corpo nivelado", () => {
  const p = poseCao(1.3, 0, 0, true);
  p.pernas.forEach(a => perto(a, 0));
  perto(p.inclina, 0);
});

test("pose correndo: patas diagonais em fase, alternando com as outras", () => {
  const p = poseCao(.5, 1, 0, true);
  assert.ok(Math.abs(p.pernas[0]) > .1);
  perto(p.pernas[0], p.pernas[3]); perto(p.pernas[1], p.pernas[2]); perto(p.pernas[0], -p.pernas[1]);
});

test("pose no ar: sobe empinado, cai de focinho para baixo", () => {
  assert.ok(poseCao(0, 0, 5, false).inclina > 0);
  assert.ok(poseCao(0, 0, -5, false).inclina < 0);
});

test("chaoAbaixo na borda do buraco: a pata ainda apoiada mantém a sombra", () => {
  const f = parseLevel(LEVELS[0]); // buraco nas colunas 18 e 19
  perto(chaoAbaixo(f, 18.2, 2), 2);
  perto(chaoAbaixo(f, 19.8, 2), 2);
  assert.equal(chaoAbaixo(f, 19, 2), null);
});

test("bloco só tapa o cão se estiver no segmento câmera → cão", () => {
  const cam = { x: 6, y: 5, z: 5 }, cao = { x: 10, y: 2.4, z: 0 };
  assert.equal(bloqueiaVista(cam, cao, { x: 9, y: 2, z: -.5, w: 1, h: 1, d: 1 }), true);   // entre os dois
  assert.equal(bloqueiaVista(cam, cao, { x: 12, y: 2, z: -.5, w: 1, h: 1, d: 1 }), false); // além do cão
  assert.equal(bloqueiaVista(cam, cao, { x: 9, y: 8, z: -.5, w: 1, h: 1, d: 1 }), false);  // bem acima
});
