// Teoria de acordes: (1) descobrir o nome de um acorde a partir de notas e
// (2) montar o campo harmônico de uma escala.
// Tudo aqui é cálculo puro (sem tela), por isso é fácil de testar.
// As notas são sempre as internas (em sustenido: "A#"); o nome bonito (Bb) vem do spelling.js.

import { CHROMATIC_NOTES, noteIndex } from "../data/notes.js";
import { CHORD_TYPES } from "../data/chords-data.js";
import { createSpeller } from "./spelling.js";

const pitchClassSet = notes => new Set(notes.map(note => noteIndex(note)));

/** Para cada tipo de acorde: as 12 notas (uma por fundamental) em que ele "cabe" exatamente nas notas dadas. */
function matchesFor(rootIndex, pitchClasses) {
  const relative = new Set([...pitchClasses].map(pc => (pc - rootIndex + 12) % 12));
  return CHORD_TYPES.filter(type => {
    const typeSet = new Set(type.intervals.map(i => i % 12));
    return typeSet.size === relative.size && [...typeSet].every(i => relative.has(i));
  });
}

/**
 * Descobre acordes a partir das notas.
 * @param {string[]} notes  notas internas (podem repetir; a ordem não importa)
 * @param {string} [bass]   a nota mais grave (para escrever C/E quando o baixo não é a fundamental)
 * @param {"auto"|"sharp"|"flat"} mode  notação
 * @returns {{ name:string, symbol:string, typeName:string, root:string, rootName:string, noteNames:string[] }[]}
 *          Do mais provável para o menos provável. Vazio se não reconhecer nenhum.
 */
export function identifyChords(notes, bass = null, mode = "auto") {
  const pitchClasses = pitchClassSet(notes);
  if (pitchClasses.size < 2) return [];

  const results = [];
  for (const rootIndex of pitchClasses) {
    for (const type of matchesFor(rootIndex, pitchClasses)) {
      if (type.id === "power" && pitchClasses.size !== 2) continue;
      const root = CHROMATIC_NOTES[rootIndex];
      const speller = createSpeller(root, type, mode);
      const noteNames = type.intervals.map(interval => speller.name(CHROMATIC_NOTES[(rootIndex + interval) % 12]));
      const inversion = bass && bass !== root ? `/${speller.name(bass)}` : "";
      results.push({
        name: `${speller.root}${type.symbol}${inversion}`,
        symbol: type.symbol,
        typeName: type.name,
        typeId: type.id,
        root,
        rootName: speller.root,
        noteNames,
        // quanto menor, mais provável: fundamental no baixo primeiro, depois a ordem da lista de tipos
        rank: (bass && root !== bass ? 1000 : 0) + CHORD_TYPES.indexOf(type)
      });
    }
  }
  return results.sort((a, b) => a.rank - b.rank);
}

// ---------------------------------------------------------------------------------------
// Campo harmônico: empilha terças dentro da escala (nota 1+3+5 e 1+3+5+7 de cada grau).

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

function qualityOf(typeId) {
  if (["minor", "min7", "m6", "mMaj7", "madd9", "m9"].includes(typeId)) return "minor";
  if (["dim", "dim7", "m7b5"].includes(typeId)) return "dim";
  if (["aug", "aug7"].includes(typeId)) return "aug";
  return "major";
}

function buildRoman(degreeIndex, formula, triadTypeId) {
  const token = formula.split("·")[degreeIndex]?.trim() ?? "";
  const accidental = token.startsWith("♭") || token.startsWith("♯") ? token[0] : "";
  const quality = qualityOf(triadTypeId);
  const base = ROMAN[degreeIndex];
  const numeral = quality === "minor" || quality === "dim" ? base.toLowerCase() : base;
  return `${accidental}${numeral}${quality === "dim" ? "°" : quality === "aug" ? "+" : ""}`;
}

/**
 * Campo harmônico de uma escala de 7 notas.
 * @param {string} root        tônica interna
 * @param {{intervals:number[], formula:string}} definition
 * @param {"auto"|"sharp"|"flat"} mode
 * @returns {null | { degree:number, roman:string, triad:{name,noteNames,notes}|null, seventh:{...}|null }[]}
 *          null se a escala não tem 7 notas (ex.: pentatônica).
 */
export function buildHarmonicField(root, definition, mode = "auto") {
  if (!definition?.intervals || definition.intervals.length !== 7) return null;
  const speller = createSpeller(root, definition, mode);
  const rootIndex = noteIndex(root);
  const scaleNotes = definition.intervals.map(interval => CHROMATIC_NOTES[(rootIndex + interval) % 12]);

  return scaleNotes.map((degreeRoot, degreeIndex) => {
    const pick = offsets => offsets.map(offset => scaleNotes[(degreeIndex + offset) % 7]);
    const describe = notes => {
      const found = identifyChords(notes, notes[0], mode).find(c => c.root === degreeRoot);
      return {
        notes,
        noteNames: notes.map(note => speller.name(note)), // nomes certos para ESTA escala
        name: found ? `${speller.name(degreeRoot)}${found.symbol}` : null,
        typeId: found?.typeId ?? null
      };
    };
    const triad = describe(pick([0, 2, 4]));
    const seventh = describe(pick([0, 2, 4, 6]));
    return {
      degree: degreeIndex + 1,
      roman: buildRoman(degreeIndex, definition.formula, triad.typeId),
      triad,
      seventh
    };
  });
}

// ---------------------------------------------------------------------------------------
// Qual é a nota mais grave de um conjunto de posições do braço? (decide C x C/E)

/** Altura absoluta (em semitons) de cada corda solta, da mais grave para a mais aguda. */
export function openStringPitches(tuningStrings) {
  const pitches = [];
  let previous = null;
  for (const name of tuningStrings) {
    let pitch = noteIndex(name);
    if (previous !== null) while (pitch <= previous) pitch += 12; // cada corda é mais aguda que a anterior
    pitches.push(pitch);
    previous = pitch;
  }
  return pitches;
}

/** positions: [{ stringNumber, fret }]; devolve a nota (interna) mais grave, ou null. */
export function lowestNote(tuningStrings, positions) {
  if (!positions.length) return null;
  const open = openStringPitches(tuningStrings);
  const lowest = Math.min(...positions.map(p => open[6 - p.stringNumber] + p.fret));
  return CHROMATIC_NOTES[lowest % 12];
}
