import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SONGS, noteHz, musicaPara, SOM_EVENTO, tocaEvento, mudo, alternaMudo } from "./audio.js";

test("6 músicas do jogo 1, cada uma com 32 passos de melodia, baixo e bateria", () => {
  assert.deepEqual(Object.keys(SONGS), ["menu", "quintal", "parque", "cidade", "boss", "vitoria"]);
  for (const [k, S] of Object.entries(SONGS)) {
    assert.equal(S.lead.split(" ").length, 32, `${k} lead`);
    assert.equal(S.bass.split(" ").length, 32, `${k} bass`);
    assert.equal(S.drum.length, 32, `${k} drum`);
    for (const n of S.lead.split(" ").concat(S.bass.split(" "))) if (n !== "-" && n !== ".") assert.ok(noteHz(n) > 20, `${k} nota ${n}`);
  }
  assert.ok(Math.abs(noteHz("A4") - 440) < 1e-9);
});

test("música por estado: menus, fases, chefão, vitória; parado = silêncio; Parafuso acelera", () => {
  assert.deepEqual(musicaPara("title", "jogando", 0, false, false), ["menu", 1]);
  assert.deepEqual(musicaPara("mode", "jogando", 0, false, false), ["menu", 1]);
  assert.deepEqual(musicaPara("card", "jogando", 1, false, false), ["parque", 1]);
  assert.deepEqual(musicaPara("play", "jogando", 2, false, false), ["cidade", 1]);
  assert.deepEqual(musicaPara("play", "jogando", 0, false, true), ["quintal", 1.15]);
  assert.deepEqual(musicaPara("pause", "jogando", 2, true, false), ["boss", 1]);
  assert.deepEqual(musicaPara("play", "morrendo", 0, false, false), [null, 1]);
  assert.deepEqual(musicaPara("play", "venceu", 0, true, false), [null, 1]);
  assert.deepEqual(musicaPara("over", "fim", 0, false, false), [null, 1]);
  assert.deepEqual(musicaPara("win", "concluida", 0, false, false), ["vitoria", 1]);
});

test("todo evento das regras (J.ev) tem som; sem áudio iniciado não quebra", () => {
  const fonte = readFileSync(new URL("./logica.js", import.meta.url), "utf8");
  const eventos = new Set([...fonte.matchAll(/ev\.push\("(\w+)"\)/g)].map(m => m[1]));
  assert.ok(eventos.size > 20);
  for (const ev of eventos) assert.equal(typeof SOM_EVENTO[ev], "function", `evento ${ev} sem som`);
  for (const ev of eventos) tocaEvento(ev); // AudioContext ainda não existe: nada toca e nada quebra
});

test("mudo alterna (tecla M)", () => {
  assert.equal(mudo(), false);
  assert.equal(alternaMudo(), true);
  assert.equal(mudo(), true);
  alternaMudo();
});
