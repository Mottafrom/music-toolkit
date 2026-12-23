import { test } from "node:test";
import assert from "node:assert/strict";
import { MetronomeAudioEngine } from "../js/modules/metronome/audio-engine.js";

// Roda o agendador sem áudio de verdade e devolve o que ele "tocaria" em um compasso.
function run(meter, { bpm = 120, subdivision = "quarter", beats = null } = {}) {
  const engine = new MetronomeAudioEngine();
  const clicks = [];
  const visuals = [];
  engine.config = { bpm, meter, subdivision };
  engine.audioContext = { currentTime: 0 };
  engine.isPlaying = true;
  engine.nextNoteTime = 0;
  engine.scheduleClick = (time, kind) => clicks.push(kind);
  engine.scheduleVisual = (time, index, accent, secondary) => visuals.push({ index, accent, secondary });
  const pulses = beats ?? engine.getBeatCount();
  engine.scheduleAheadSeconds = (60 / bpm) * pulses - 0.01; // exatamente um compasso
  engine.scheduler();
  return { clicks, visuals, engine };
}

test("4/4 continua igual: 1 forte e 3 normais", () => {
  assert.deepEqual(run("4/4").clicks, ["strong", "normal", "normal", "normal"]);
});

test("6/8 continua igual ao comportamento antigo (2 pulsos, 6 colcheias, 1 e 4 acentuados)", () => {
  const { clicks, visuals } = run("6/8");
  assert.deepEqual(clicks, ["strong", "normal", "normal", "medium", "normal", "normal"]);
  assert.deepEqual(visuals.map(v => v.index), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(visuals.map(v => v.accent), [true, false, false, false, false, false]);
  assert.deepEqual(visuals.map(v => v.secondary), [false, false, false, true, false, false]);
});

test("9/8 e 12/8 são compostos: 3 e 4 pulsos", () => {
  assert.deepEqual(run("9/8").clicks, ["strong", "normal", "normal", "medium", "normal", "normal", "medium", "normal", "normal"]);
  assert.equal(run("12/8").engine.getBeatCount(), 4);
});

test("7/8:2+2+3 acentua o início de cada grupo", () => {
  const { clicks, visuals } = run("7/8:2+2+3");
  assert.deepEqual(clicks, ["strong", "normal", "medium", "normal", "medium", "normal", "normal"]);
  assert.deepEqual(visuals.map(v => v.secondary), [false, false, true, false, true, false, false]);
});

test("compasso sem agrupamento (5/4, 7/8) acentua só o tempo 1", () => {
  assert.deepEqual(run("5/4").clicks, ["strong", "normal", "normal", "normal", "normal"]);
  assert.deepEqual(run("7/8").clicks, ["strong", "normal", "normal", "normal", "normal", "normal", "normal"]);
});

test("6/8 com grupos deixa de ser composto (6 pulsos)", () => {
  assert.deepEqual(run("6/8:2+2+2").clicks, ["strong", "normal", "medium", "normal", "medium", "normal"]);
});

test("compasso inválido cai em 4/4 sem quebrar", () => {
  assert.equal(run("lixo").engine.getBeatCount(), 4);
});

test("subdivisões: tercinas em 3/4 geram 9 cliques, e 500 BPM funciona", () => {
  assert.equal(run("3/4", { subdivision: "triplet" }).clicks.length, 9);
  const fast = run("4/4", { bpm: 500, subdivision: "sixteenth" });
  assert.equal(fast.clicks.length, 16);
  assert.equal(fast.clicks[0], "strong");
});
