import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, parseLevel } from "./logica.js";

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
