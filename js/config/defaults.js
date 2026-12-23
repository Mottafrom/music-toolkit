// Fonte ÚNICA dos valores padrão do app.
// Antes, estes valores estavam duplicados no HTML (selected) e no botão
// "Restaurar padrão". Agora o app.js e o backend leem daqui.

// Metrônomo (mesmos valores e limites de js/modules/metronome/index.js).
export const DEFAULT_METRONOME = Object.freeze({ bpm: 120, meter: "4/4", subdivision: "quarter" });
export const METRONOME_LIMITS = Object.freeze({ bpmMin: 40, bpmMax: 500 });
// Compassos prontos da lista. Qualquer outro compasso válido (veja theory/meter.js) também é aceito.
export const METRONOME_METERS = Object.freeze(["2/4", "3/4", "4/4", "5/4", "7/4", "2/2", "3/8", "6/8", "9/8", "12/8", "5/8:3+2", "7/8:2+2+3"]);
export const METRONOME_SUBDIVISIONS = Object.freeze(["quarter", "eighth", "sixteenth", "triplet"]);

export const DEFAULT_PREFERENCES = Object.freeze({
  root: "E",
  scaleId: "minor",
  tuningId: "standard",
  fretCount: 12,
  scaleOnly: false,
  selectionMode: "single",
  accidental: "auto", // como escrever as notas: "auto" (correto por escala), "sharp" (A#) ou "flat" (Bb)
  metronome: DEFAULT_METRONOME
});

export const FRET_OPTIONS = Object.freeze([12, 15, 22, 24]);
export const SELECTION_MODES = Object.freeze(["single", "multiple"]);
export const ACCIDENTALS = Object.freeze(["auto", "sharp", "flat"]);
