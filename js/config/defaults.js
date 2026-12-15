// Fonte ÚNICA dos valores padrão do app.
// Antes, estes valores estavam duplicados no HTML (selected) e no botão
// "Restaurar padrão". Agora o app.js e o backend leem daqui.

// Metrônomo (mesmos valores e limites de js/modules/metronome/index.js).
export const DEFAULT_METRONOME = Object.freeze({ bpm: 120, meter: "4/4", subdivision: "quarter" });
export const METRONOME_LIMITS = Object.freeze({ bpmMin: 40, bpmMax: 240 });
export const METRONOME_METERS = Object.freeze(["2/4", "3/4", "4/4", "6/8"]);
export const METRONOME_SUBDIVISIONS = Object.freeze(["quarter", "eighth", "sixteenth", "triplet"]);

export const DEFAULT_PREFERENCES = Object.freeze({
  root: "E",
  scaleId: "minor",
  tuningId: "standard",
  fretCount: 12,
  scaleOnly: false,
  selectionMode: "single",
  accidental: "sharp", // reservado: exibição futura com bemóis (flat)
  metronome: DEFAULT_METRONOME
});

export const FRET_OPTIONS = Object.freeze([12, 15, 22, 24]);
export const SELECTION_MODES = Object.freeze(["single", "multiple"]);
export const ACCIDENTALS = Object.freeze(["sharp", "flat"]);
