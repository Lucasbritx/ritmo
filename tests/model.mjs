import test from "node:test";
import assert from "node:assert/strict";
import { blank, mark, streak, count, parse, initial } from "../src/model.ts";
const h = {
  ...blank(),
  name: "Ler",
  start: "2026-12-31",
  days: [1, 2, 3, 4, 5],
  log: ["2026-12-31", "2027-01-01"],
};
test("descanso e dia em aberto", () =>
  assert.equal(streak(h, "2027-01-04"), 2));
test("quebra de sequência", () => assert.equal(streak(h, "2027-01-05"), 0));
test("virada de ano", () =>
  assert.deepEqual(
    ["2026", "2027-01", ""].map((p) => count(h, p)),
    [1, 1, 2],
  ));
test("marcar e desfazer", () =>
  assert.deepEqual(
    mark(mark(h, "2027-01-04", "2027-01-04"), "2027-01-04", "2027-01-04"),
    h,
  ));
test("bloqueia futuro", () =>
  assert.equal(mark(h, "2027-01-05", "2027-01-04"), h));
test("backup v1", () => {
  const d = { ...initial(), t: [{ name: "Teste", date: "2027-01-01" }] };
  assert.deepEqual(parse(JSON.stringify(d)), d);
});
test("backup inválido", () => assert.throws(() => parse('{"h":[{}],"t":[]}')));
