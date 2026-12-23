import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMeter, formatMeter, cleanGroupsText, subdivisionLabels, groupStarts, describeMeter } from "../js/theory/meter.js";
import { normalizeMetronome } from "../js/utils/validators.js";
import { APP_VERSION } from "../js/config/app-info.js";
import { readFileSync } from "node:fs";

test("parseMeter aceita compassos comuns e personalizados", () => {
  assert.equal(parseMeter("4/4").pulses, 4);
  assert.equal(parseMeter("7/8").pulses, 7);
  assert.equal(parseMeter("32/16").numerator, 32);
  const m = parseMeter("7/8:2+2+3");
  assert.deepEqual(m.groups, [2, 2, 3]);
  assert.equal(m.canonical, "7/8:2+2+3");
  assert.equal(parseMeter("04/4").canonical, "4/4");
});

test("6/8, 9/8 e 12/8 são compostos; com grupos deixam de ser", () => {
  assert.equal(parseMeter("6/8").compound, true);
  assert.equal(parseMeter("6/8").pulses, 2);
  assert.equal(parseMeter("9/8").pulses, 3);
  assert.equal(parseMeter("12/8").pulses, 4);
  assert.equal(parseMeter("3/8").compound, false);
  assert.equal(parseMeter("6/4").compound, false);
  const grouped = parseMeter("6/8:2+2+2");
  assert.equal(grouped.compound, false);
  assert.equal(grouped.pulses, 6);
});

test("parseMeter rejeita entradas inválidas sem lançar erro", () => {
  for (const bad of ["0/4", "33/4", "4/3", "4/9", "9/9", "4", "", null, undefined, 4, "7/8:2+2", "7/8:2+2+4", "7/8:0+7", "7/8:7", "<script>", "4/4:", "7/8:2++5"]) {
    assert.equal(parseMeter(bad), null, String(bad));
  }
});

test("início dos grupos, descrição, rótulos e limpeza do texto", () => {
  assert.deepEqual([...groupStarts(parseMeter("7/8:2+2+3"))], [0, 2, 4]);
  assert.deepEqual([...groupStarts(parseMeter("4/4"))], [0]);
  assert.equal(describeMeter(parseMeter("7/8:2+2+3")), "7/8 (2+2+3)");
  assert.equal(formatMeter({ numerator: 5, denominator: 4, groups: null }), "5/4");
  assert.equal(subdivisionLabels(parseMeter("4/4")).quarter, "Semínimas");
  assert.equal(subdivisionLabels(parseMeter("6/8")).quarter, "Colcheias"); // igual ao comportamento antigo
  assert.equal(subdivisionLabels(parseMeter("6/8")).sixteenth, "Fusas");
  assert.equal(subdivisionLabels(parseMeter("7/8")).quarter, "Colcheias");
  assert.equal(cleanGroupsText(" 2 2, 3 "), "2+2+3");
  assert.equal(cleanGroupsText("+2+3+"), "2+3");
});

test("metrônomo: 500 BPM é aceito, 501 não; compasso personalizado vira forma canônica", () => {
  assert.equal(normalizeMetronome({ bpm: 500 }).bpm, 500);
  assert.equal(normalizeMetronome({ bpm: 501 }).bpm, 120);
  assert.equal(normalizeMetronome({ bpm: 39 }).bpm, 120);
  assert.equal(normalizeMetronome({ meter: "7/8:2+2+3" }).meter, "7/8:2+2+3");
  assert.equal(normalizeMetronome({ meter: "13/16" }).meter, "13/16");
  assert.equal(normalizeMetronome({ meter: "7/8:2+2+4" }).meter, "4/4");
});

test("versão mostrada no app é a mesma do package.json", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(APP_VERSION, pkg.version);
});
