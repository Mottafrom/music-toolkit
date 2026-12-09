export const SCALES = {
  all: { name: "Todas as notas", intervals: [], semitones: [], formula: "—" },
  major: { name: "Maior (Jônica)", intervals: [0,2,4,5,7,9,11], semitones: [2,2,1,2,2,2,1], formula: "1 · 2 · 3 · 4 · 5 · 6 · 7" },
  minor: { name: "Menor natural (Eólica)", intervals: [0,2,3,5,7,8,10], semitones: [2,1,2,2,1,2,2], formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · ♭7" },
  minorPentatonic: { name: "Pentatônica menor", intervals: [0,3,5,7,10], semitones: [3,2,2,3,2], formula: "1 · ♭3 · 4 · 5 · ♭7" },
  majorPentatonic: { name: "Pentatônica maior", intervals: [0,2,4,7,9], semitones: [2,2,3,2,3], formula: "1 · 2 · 3 · 5 · 6" },
  blues: { name: "Blues", intervals: [0,3,5,6,7,10], semitones: [3,2,1,1,3,2], formula: "1 · ♭3 · 4 · ♭5 · 5 · ♭7" },
  dorian: { name: "Dórico", intervals: [0,2,3,5,7,9,10], semitones: [2,1,2,2,2,1,2], formula: "1 · 2 · ♭3 · 4 · 5 · 6 · ♭7" },
  phrygian: { name: "Frígio", intervals: [0,1,3,5,7,8,10], semitones: [1,2,2,2,1,2,2], formula: "1 · ♭2 · ♭3 · 4 · 5 · ♭6 · ♭7" },
  lydian: { name: "Lídio", intervals: [0,2,4,6,7,9,11], semitones: [2,2,2,1,2,2,1], formula: "1 · 2 · 3 · ♯4 · 5 · 6 · 7" },
  mixolydian: { name: "Mixolídio", intervals: [0,2,4,5,7,9,10], semitones: [2,2,1,2,2,1,2], formula: "1 · 2 · 3 · 4 · 5 · 6 · ♭7" },
  locrian: { name: "Lócrio", intervals: [0,1,3,5,6,8,10], semitones: [1,2,2,1,2,2,2], formula: "1 · ♭2 · ♭3 · 4 · ♭5 · ♭6 · ♭7" }
};
