import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePreferences, normalizeMetronome, validateEmail, validatePassword, validateUsername } from "../backend/js/utils/validators.js";
import { getFavoriteType } from "../backend/js/utils/favorite-types.js";

test("normalizePreferences troca valores inválidos pelos padrões", () => {
  const p = normalizePreferences({ root: "H", scaleId: "__proto__", tuningId: "constructor", fretCount: 99, scaleOnly: "sim", selectionMode: "x" });
  assert.deepEqual(p, { root: "E", scaleId: "minor", tuningId: "standard", fretCount: 12, scaleOnly: false, selectionMode: "single", accidental: "sharp",
    metronome: { bpm: 120, meter: "4/4", subdivision: "quarter" } });
});

test("normalizePreferences preserva valores válidos", () => {
  const p = normalizePreferences({ root: "F#", scaleId: "blues", tuningId: "dropD", fretCount: 24, scaleOnly: true, selectionMode: "multiple" });
  assert.equal(p.root, "F#");
  assert.equal(p.scaleId, "blues");
  assert.equal(p.fretCount, 24);
});

test("normalizePreferences aceita lixo sem quebrar", () => {
  assert.doesNotThrow(() => { normalizePreferences(null); normalizePreferences("x"); normalizePreferences(42); });
});

test("validadores de formulário", () => {
  assert.ok(validateEmail("abc"));
  assert.equal(validateEmail("a@b.co"), null);
  assert.ok(validatePassword("1234567"));
  assert.equal(validatePassword("12345678"), null);
  assert.equal(validateUsername(""), null);
  assert.ok(validateUsername("Ab"));
  assert.equal(validateUsername("ana_music"), null);
});

test("favorito de escala: build/parse e rejeição de payload adulterado", () => {
  const t = getFavoriteType("scale");
  const built = t.build({ root: "E", scaleId: "minor", tuningId: "standard", fretCount: 12 });
  assert.equal(built.key, "E:minor:standard");
  assert.ok(t.parse(built.payload));
  assert.equal(t.parse({ root: "E", scaleId: "naoExiste", tuningId: "standard" }), null);
  assert.equal(t.build({ root: "E", scaleId: "all", tuningId: "standard" }), null);
  assert.equal(getFavoriteType("__proto__"), null);
});

test("metrônomo: valores válidos são preservados e inválidos viram padrão", () => {
  assert.deepEqual(normalizeMetronome({ bpm: 90, meter: "6/8", subdivision: "triplet" }), { bpm: 90, meter: "6/8", subdivision: "triplet" });
  assert.deepEqual(normalizeMetronome({ bpm: 999, meter: "7/4", subdivision: "x" }), { bpm: 120, meter: "4/4", subdivision: "quarter" });
  assert.deepEqual(normalizeMetronome({ bpm: "abc" }), { bpm: 120, meter: "4/4", subdivision: "quarter" });
  assert.equal(normalizeMetronome({ bpm: 90.6 }).bpm, 91);          // arredonda
  assert.equal(normalizeMetronome({ bpm: 39 }).bpm, 120);           // abaixo do mínimo (40)
  assert.equal(normalizeMetronome({ bpm: 240 }).bpm, 240);          // limite máximo válido
  assert.doesNotThrow(() => { normalizeMetronome(null); normalizeMetronome("x"); });
});

test("normalizePreferences saneia metrônomo vindo do servidor (dado externo)", () => {
  const p = normalizePreferences({ metronome: { bpm: -5, meter: "<script>", subdivision: "eighth" } });
  assert.deepEqual(p.metronome, { bpm: 120, meter: "4/4", subdivision: "eighth" });
});
