// Escalas. Cada uma tem: nome, intervalos (em semitons a partir da tônica), distâncias entre notas,
// fórmula (graus) e o grupo em que aparece na lista.
// Para ACRESCENTAR uma escala nova basta uma linha com scale(...): a lista da tela é gerada daqui.
//
// A fórmula usa os graus da escala maior (1 · 2 · ♭3 ...). O programa usa esses números para escolher
// o nome certo de cada nota (veja theory/spelling.js), por isso escreva-os com cuidado.

export const SCALE_GROUPS = Object.freeze({
  basic: "Básicas",
  modes: "Modos",
  other: "Menos comuns"
});

function scale(name, intervals, formula, group = "basic") {
  const semitones = intervals.map((value, index) => (intervals[index + 1] ?? 12) - value);
  return { name, intervals, semitones, formula, group };
}

export const SCALES = {
  all: { name: "Todas as notas", intervals: [], semitones: [], formula: "—", group: "basic" },

  major: scale("Maior (Jônica)", [0, 2, 4, 5, 7, 9, 11], "1 · 2 · 3 · 4 · 5 · 6 · 7"),
  minor: scale("Menor natural (Eólica)", [0, 2, 3, 5, 7, 8, 10], "1 · 2 · ♭3 · 4 · 5 · ♭6 · ♭7"),
  minorPentatonic: scale("Pentatônica menor", [0, 3, 5, 7, 10], "1 · ♭3 · 4 · 5 · ♭7"),
  majorPentatonic: scale("Pentatônica maior", [0, 2, 4, 7, 9], "1 · 2 · 3 · 5 · 6"),
  blues: scale("Blues", [0, 3, 5, 6, 7, 10], "1 · ♭3 · 4 · ♭5 · 5 · ♭7"),

  dorian: scale("Dórico", [0, 2, 3, 5, 7, 9, 10], "1 · 2 · ♭3 · 4 · 5 · 6 · ♭7", "modes"),
  phrygian: scale("Frígio", [0, 1, 3, 5, 7, 8, 10], "1 · ♭2 · ♭3 · 4 · 5 · ♭6 · ♭7", "modes"),
  lydian: scale("Lídio", [0, 2, 4, 6, 7, 9, 11], "1 · 2 · 3 · ♯4 · 5 · 6 · 7", "modes"),
  mixolydian: scale("Mixolídio", [0, 2, 4, 5, 7, 9, 10], "1 · 2 · 3 · 4 · 5 · 6 · ♭7", "modes"),
  locrian: scale("Lócrio", [0, 1, 3, 5, 6, 8, 10], "1 · ♭2 · ♭3 · 4 · ♭5 · ♭6 · ♭7", "modes"),

  harmonicMinor: scale("Menor harmônica", [0, 2, 3, 5, 7, 8, 11], "1 · 2 · ♭3 · 4 · 5 · ♭6 · 7", "other"),
  melodicMinor: scale("Menor melódica", [0, 2, 3, 5, 7, 9, 11], "1 · 2 · ♭3 · 4 · 5 · 6 · 7", "other"),
  phrygianDominant: scale("Frígio dominante", [0, 1, 4, 5, 7, 8, 10], "1 · ♭2 · 3 · 4 · 5 · ♭6 · ♭7", "other"),
  lydianDominant: scale("Lídio dominante", [0, 2, 4, 6, 7, 9, 10], "1 · 2 · 3 · ♯4 · 5 · 6 · ♭7", "other"),
  superLocrian: scale("Super-lócria (alterada)", [0, 1, 3, 4, 6, 8, 10], "1 · ♭2 · ♭3 · ♭4 · ♭5 · ♭6 · ♭7", "other"),
  hungarianMinor: scale("Húngara menor", [0, 2, 3, 6, 7, 8, 11], "1 · 2 · ♭3 · ♯4 · 5 · ♭6 · 7", "other"),
  doubleHarmonic: scale("Harmônica dupla (Bizantina)", [0, 1, 4, 5, 7, 8, 11], "1 · ♭2 · 3 · 4 · 5 · ♭6 · 7", "other"),
  wholeTone: scale("Tons inteiros", [0, 2, 4, 6, 8, 10], "1 · 2 · 3 · ♯4 · ♯5 · ♭7", "other"),
  diminished: scale("Diminuta (tom-semitom)", [0, 2, 3, 5, 6, 8, 9, 11], "1 · 2 · ♭3 · 4 · ♭5 · ♭6 · 6 · 7", "other"),
  hirajoshi: scale("Hirajoshi", [0, 2, 3, 7, 8], "1 · 2 · ♭3 · 5 · ♭6", "other"),
  insen: scale("In-sen", [0, 1, 5, 7, 10], "1 · ♭2 · 4 · 5 · ♭7", "other"),
  iwato: scale("Iwato", [0, 1, 5, 6, 10], "1 · ♭2 · 4 · ♭5 · ♭7", "other")
};
