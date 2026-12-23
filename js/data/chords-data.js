// Tipos de acorde. Para acrescentar um, basta uma linha em chord(...).
//   symbol   -> o que aparece depois da nota: "C" + "m7" = Cm7
//   intervals-> semitons a partir da fundamental, NA ORDEM da fórmula
//   formula  -> graus do acorde (usado para escrever as notas com o nome certo: Bb em vez de A#)
// A ordem desta lista também desempata quando as mesmas notas formam dois acordes (Am7 x C6):
// o que vier primeiro é considerado o mais comum.

function chord(id, symbol, name, intervals, formula) {
  return { id, symbol, name, intervals, formula };
}

export const CHORD_TYPES = Object.freeze([
  chord("major", "", "Maior", [0, 4, 7], "1 · 3 · 5"),
  chord("minor", "m", "Menor", [0, 3, 7], "1 · ♭3 · 5"),
  chord("dom7", "7", "Dominante (7)", [0, 4, 7, 10], "1 · 3 · 5 · ♭7"),
  chord("maj7", "maj7", "Maior com sétima maior", [0, 4, 7, 11], "1 · 3 · 5 · 7"),
  chord("min7", "m7", "Menor com sétima", [0, 3, 7, 10], "1 · ♭3 · 5 · ♭7"),
  chord("power", "5", "Power chord (quinta)", [0, 7], "1 · 5"),
  chord("sus4", "sus4", "Suspenso 4", [0, 5, 7], "1 · 4 · 5"),
  chord("sus2", "sus2", "Suspenso 2", [0, 2, 7], "1 · 2 · 5"),
  chord("dim", "dim", "Diminuto", [0, 3, 6], "1 · ♭3 · ♭5"),
  chord("aug", "aug", "Aumentado", [0, 4, 8], "1 · 3 · ♯5"),
  chord("m7b5", "m7(♭5)", "Meio-diminuto", [0, 3, 6, 10], "1 · ♭3 · ♭5 · ♭7"),
  chord("dim7", "dim7", "Diminuto com sétima diminuta", [0, 3, 6, 9], "1 · ♭3 · ♭5 · 7"),
  chord("6", "6", "Maior com sexta", [0, 4, 7, 9], "1 · 3 · 5 · 6"),
  chord("m6", "m6", "Menor com sexta", [0, 3, 7, 9], "1 · ♭3 · 5 · 6"),
  chord("mMaj7", "m(maj7)", "Menor com sétima maior", [0, 3, 7, 11], "1 · ♭3 · 5 · 7"),
  chord("add9", "add9", "Maior com nona (add9)", [0, 4, 7, 2], "1 · 3 · 5 · 9"),
  chord("madd9", "m(add9)", "Menor com nona (add9)", [0, 3, 7, 2], "1 · ♭3 · 5 · 9"),
  chord("7sus4", "7sus4", "Dominante suspenso 4", [0, 5, 7, 10], "1 · 4 · 5 · ♭7"),
  chord("aug7", "7(♯5)", "Dominante com quinta aumentada", [0, 4, 8, 10], "1 · 3 · ♯5 · ♭7"),
  chord("7b5", "7(♭5)", "Dominante com quinta diminuta", [0, 4, 6, 10], "1 · 3 · ♭5 · ♭7"),
  chord("9", "9", "Dominante com nona", [0, 4, 7, 10, 2], "1 · 3 · 5 · ♭7 · 9"),
  chord("maj9", "maj9", "Maior com nona", [0, 4, 7, 11, 2], "1 · 3 · 5 · 7 · 9"),
  chord("m9", "m9", "Menor com nona", [0, 3, 7, 10, 2], "1 · ♭3 · 5 · ♭7 · 9"),
  chord("69", "6/9", "Sexta com nona", [0, 4, 7, 9, 2], "1 · 3 · 5 · 6 · 9"),
  chord("7b9", "7(♭9)", "Dominante com nona menor", [0, 4, 7, 10, 1], "1 · 3 · 5 · ♭7 · ♭9"),
  chord("7s9", "7(♯9)", "Dominante com nona aumentada", [0, 4, 7, 10, 3], "1 · 3 · 5 · ♭7 · ♯9")
]);
