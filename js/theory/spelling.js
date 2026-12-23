// Nome das notas: "A#" ou "Bb"?  São o MESMO som, mas têm nomes diferentes.
//
// Por dentro, o app sempre guarda as notas em sustenido (C#, D#, F#, G#, A#).
// Isso nunca muda: favoritos, banco de dados e cálculos continuam iguais.
// Este arquivo só decide COMO a nota é ESCRITA NA TELA, conforme a escolha do usuário:
//   "auto"  -> nome correto para cada escala (Fá maior: F G A Bb C D E)
//   "sharp" -> sempre sustenidos (F G A A# C D E)
//   "flat"  -> sempre bemóis    (F G A Bb C D E)

import { CHROMATIC_NOTES, ENHARMONIC } from "../data/notes.js";

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const NATURAL_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_DEGREES = [1, 2, 3, 4, 5, 6, 7];

const PT_LETTERS = { C: "Dó", D: "Ré", E: "Mi", F: "Fá", G: "Sol", A: "Lá", B: "Si" };

// "1 · ♭3 · 4 · ♭5" -> [1, 3, 4, 5]  (só o número do grau; a letra da nota depende dele)
export function parseDegrees(formula) {
  if (typeof formula !== "string") return null;
  const degrees = formula.split("·").map(part => {
    const match = part.trim().match(/^[♭♯]?(\d+)$/);
    return match ? Number(match[1]) : null;
  });
  return degrees.length && degrees.every(d => d !== null) ? degrees : null;
}

function pitchClass(name) {
  const letterIndex = LETTERS.indexOf(name[0]);
  let pc = NATURAL_SEMITONES[letterIndex];
  for (const ch of name.slice(1)) pc += ch === "#" ? 1 : -1;
  return ((pc % 12) + 12) % 12;
}

// Escreve cada nota da escala usando uma letra por grau (1->letra da tônica, 2->próxima letra...).
// Resultado: lista de { note (interno, sustenido), name (escrito), accidentals (quantidade de # ou b) }.
function spellByDegrees(rootName, intervals, degrees) {
  const rootLetter = LETTERS.indexOf(rootName[0]);
  const rootPc = pitchClass(rootName);
  return intervals.map((interval, i) => {
    const letterIndex = (rootLetter + degrees[i] - 1) % 7;
    const targetPc = (rootPc + interval) % 12;
    const diff = ((targetPc - NATURAL_SEMITONES[letterIndex] + 18) % 12) - 6; // -6..5
    const name = LETTERS[letterIndex] + (diff > 0 ? "#".repeat(diff) : "b".repeat(-diff));
    return { note: CHROMATIC_NOTES[targetPc], name, accidentals: diff };
  });
}

function rootCandidates(root) {
  return ENHARMONIC[root] ? [root, ENHARMONIC[root]] : [root]; // sustenido primeiro: vence empates
}

function penalty(spelled) {
  return spelled.reduce((sum, s) => sum + Math.abs(s.accidentals) + (Math.abs(s.accidentals) > 1 ? 10 : 0), 0);
}

/**
 * Cria o "escritor de notas" para a combinação atual.
 * @param {string} root        tônica interna (ex.: "A#")
 * @param {{intervals:number[], formula:string}} definition  escala (de scales-data.js)
 * @param {"auto"|"sharp"|"flat"} mode
 * @returns {{ name(note:string):string, root:string }}
 */
export function createSpeller(root, definition, mode) {
  const names = Object.fromEntries(CHROMATIC_NOTES.map(note => [note, note]));

  if (mode === "flat") {
    for (const [sharp, flat] of Object.entries(ENHARMONIC)) names[sharp] = flat;
  } else if (mode === "auto") {
    const hasScale = Boolean(definition?.intervals?.length);
    const degrees = hasScale ? parseDegrees(definition.formula) : null;
    const intervals = degrees ? definition.intervals : MAJOR_INTERVALS;
    const useDegrees = degrees || MAJOR_DEGREES;

    // Escolhe o nome da tônica (A# ou Bb?) que gera a escala com menos # e b.
    let best = null;
    for (const candidate of rootCandidates(root)) {
      const spelled = spellByDegrees(candidate, intervals, useDegrees);
      const score = penalty(spelled);
      if (!best || score < best.score) best = { candidate, spelled, score };
    }

    // Notas fora da escala seguem a "direção" da tônica: bemóis se a escala usa bemóis.
    const usesFlats = best.spelled.some(s => s.accidentals < 0);
    if (usesFlats) for (const [sharp, flat] of Object.entries(ENHARMONIC)) names[sharp] = flat;

    if (degrees) {
      for (const s of best.spelled) if (Math.abs(s.accidentals) <= 1) names[s.note] = s.name;
    }
    names[root] = best.candidate;
  }

  return { name: note => names[note] ?? note, root: names[root] };
}

// "Bb" -> "Bb · Si bemol"  (usado na lista de tônicas)
export function describeNote(name) {
  const base = PT_LETTERS[name[0]];
  if (name.length === 1) return `${name} · ${base}`;
  return `${name} · ${base} ${name[1] === "#" ? "sustenido" : "bemol"}`;
}
