import { TUNINGS } from "./data/tunings.js";
import { SCALES } from "./data/scales-data.js";
import { renderFretboard } from "./modules/fretboard.js";
import { updateScaleInfo } from "./modules/scales.js";

const elements = {
  root: document.querySelector("#root-select"),
  scale: document.querySelector("#scale-select"),
  tuning: document.querySelector("#tuning-select"),
  frets: document.querySelector("#fret-count"),
  scaleOnly: document.querySelector("#scale-only"),
  board: document.querySelector("#fretboard"),
  noteList: document.querySelector("#note-list"),
  title: document.querySelector("#scale-title"),
  formula: document.querySelector("#formula"),
  semitones: document.querySelector("#semitones"),
  reset: document.querySelector("#reset-button"),
  showAll: document.querySelector("#show-all")
};

function updateApp() {
  const root = elements.root.value;
  const definition = SCALES[elements.scale.value];
  const tuning = TUNINGS[elements.tuning.value];
  const notes = updateScaleInfo(root, definition, elements.noteList, elements.title, elements.formula, elements.semitones);

  // Na opção "Todas as notas", usamos o conjunto cromático apenas para manter o braço completo.
  const visibleScale = elements.scale.value === "all"
    ? ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    : notes;

  renderFretboard(
    elements.board,
    tuning,
    Number(elements.frets.value),
    root,
    visibleScale,
    elements.scaleOnly.checked && elements.scale.value !== "all"
  );
}

[elements.root, elements.scale, elements.tuning, elements.frets, elements.scaleOnly]
  .forEach(control => control.addEventListener("change", updateApp));

elements.reset.addEventListener("click", () => {
  elements.root.value = "E";
  elements.scale.value = "minor";
  elements.tuning.value = "standard";
  elements.frets.value = "12";
  elements.scaleOnly.checked = false;
  updateApp();
});

elements.showAll.addEventListener("click", () => {
  elements.scaleOnly.checked = false;
  updateApp();
});

updateApp();
