import { test } from "node:test";
import assert from "node:assert/strict";
import { identifyChords, buildHarmonicField } from "../js/theory/chords.js";
import { SCALES } from "../js/data/scales-data.js";
import { createSpeller } from "../js/theory/spelling.js";
import { buildScale } from "../js/theory/scale-engine.js";

const names = (notes, bass, mode = "auto") => identifyChords(notes, bass, mode).map(c => c.name);

test("C E G Bb (A#) = C7, com o nome Bb", () => {
  const [first] = identifyChords(["C", "E", "G", "A#"], "C");
  assert.equal(first.name, "C7");
  assert.deepEqual(first.noteNames, ["C", "E", "G", "Bb"]);
});

test("tríades e sétimas básicas", () => {
  assert.equal(names(["C", "E", "G"], "C")[0], "C");
  assert.equal(names(["A", "C", "E"], "A")[0], "Am");
  assert.equal(names(["B", "D", "F"], "B")[0], "Bdim");
  assert.equal(names(["C", "E", "G#"], "C")[0], "Caug");
  assert.equal(names(["C", "E", "G", "B"], "C")[0], "Cmaj7");
  assert.equal(names(["D", "F", "A", "C"], "D")[0], "Dm7");
  assert.equal(names(["B", "D", "F", "A"], "B")[0], "Bm7(♭5)");
  assert.equal(names(["E", "B"], "E")[0], "E5");
});

test("inversão vira acorde com baixo (C/E) e a fundamental no baixo vem primeiro", () => {
  assert.equal(names(["C", "E", "G"], "E")[0], "C/E");
  const list = names(["A", "C", "E", "G"], "A");
  assert.equal(list[0], "Am7");
  assert.ok(list.some(n => n.startsWith("C6")));
});

test("nomes seguem a notação escolhida", () => {
  assert.equal(names(["A#", "D", "F"], "A#", "auto")[0], "Bb");
  assert.equal(names(["A#", "D", "F"], "A#", "sharp")[0], "A#");
  assert.equal(names(["A#", "D", "F"], "A#", "flat")[0], "Bb");
  assert.equal(names(["F#", "A#", "C#"], "F#", "auto")[0], "F#");
});

test("notas que não formam acorde conhecido devolvem lista vazia", () => {
  assert.deepEqual(identifyChords(["C", "C#", "D"], "C"), []);
  assert.deepEqual(identifyChords(["C"], "C"), []);
  assert.deepEqual(identifyChords([], null), []);
});

test("campo harmônico de Dó maior", () => {
  const field = buildHarmonicField("C", SCALES.major);
  assert.deepEqual(field.map(d => d.triad.name), ["C", "Dm", "Em", "F", "G", "Am", "Bdim"]);
  assert.deepEqual(field.map(d => d.seventh.name), ["Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7(♭5)"]);
  assert.deepEqual(field.map(d => d.roman), ["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
});

test("campo harmônico de Fá maior usa Bb; Lá menor natural; menor harmônica", () => {
  const f = buildHarmonicField("F", SCALES.major);
  assert.equal(f[3].triad.name, "Bb");
  assert.deepEqual(f[3].triad.noteNames, ["Bb", "D", "F"]);
  const am = buildHarmonicField("A", SCALES.minor);
  assert.deepEqual(am.map(d => d.triad.name), ["Am", "Bdim", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(am.map(d => d.roman), ["i", "ii°", "♭III", "iv", "v", "♭VI", "♭VII"]);
  const hm = buildHarmonicField("A", SCALES.harmonicMinor);
  assert.equal(hm[2].triad.name, "Caug");
  assert.equal(hm[4].triad.name, "E");
});

test("escalas que não têm 7 notas não têm campo harmônico", () => {
  assert.equal(buildHarmonicField("A", SCALES.minorPentatonic), null);
  assert.equal(buildHarmonicField("A", SCALES.all), null);
  assert.equal(buildHarmonicField("C", SCALES.wholeTone), null);
});

test("escalas novas: dados consistentes e nomes de nota corretos", () => {
  for (const [id, s] of Object.entries(SCALES)) {
    if (id === "all") continue;
    assert.equal(s.semitones.reduce((a, b) => a + b, 0), 12, `${id}: distâncias somam 12`);
    assert.equal(s.formula.split("·").length, s.intervals.length, `${id}: fórmula tem um grau por nota`);
    assert.equal(s.intervals[0], 0, id);
  }
  const spell = (root, id) => buildScale(root, SCALES[id]).map(createSpeller(root, SCALES[id], "auto").name).join(" ");
  assert.equal(spell("C", "superLocrian"), "C Db Eb Fb Gb Ab Bb");
  assert.equal(spell("A", "hirajoshi"), "A B C E F");
  assert.equal(spell("A", "harmonicMinor"), "A B C D E F G#");
  assert.equal(spell("E", "phrygianDominant"), "E F G# A B C D");
});
