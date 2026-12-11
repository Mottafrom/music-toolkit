import { initMetronome } from "./modules/metronome/index.js";
import { TUNINGS } from "./data/tunings.js";
import { SCALES } from "./data/scales-data.js";
import { renderFretboard, getIntervalLabel } from "./modules/fretboard.js";
import { updateScaleInfo } from "./modules/scales.js";
import { noteAt, noteIndex } from "./data/notes.js";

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
  showAll: document.querySelector("#show-all"),
  selectionMode: document.querySelector("#selection-mode"),
  clearSelection: document.querySelector("#clear-selection"),
  selectedNote: document.querySelector("#selected-note"),
  selectedPosition: document.querySelector("#selected-position"),
  selectedInterval: document.querySelector("#selected-interval"),
  selectedScaleStatus: document.querySelector("#selected-scale-status"),
  selectedCount: document.querySelector("#selected-count")
};

const selectedPositions = new Map();
let selectionMode = "single";

function renderSelectionDetails() {
  const selected = [...selectedPositions.values()];
  const latest = selected.at(-1);

  if (!latest) {
    elements.selectedNote.textContent = "Nenhuma nota selecionada";
    elements.selectedPosition.textContent = "Clique em uma nota no braço para ver os detalhes.";
    elements.selectedInterval.textContent = "—";
    elements.selectedScaleStatus.textContent = "—";
    elements.selectedCount.textContent = "0 posições";
    return;
  }

  elements.selectedNote.textContent = latest.note;
  elements.selectedPosition.textContent = `${latest.stringNumber}ª corda · ${latest.fret}ª casa`;
  elements.selectedInterval.textContent = `${latest.interval} · ${latest.isRoot ? "Tônica" : "intervalo em relação à tônica"}`;
  elements.selectedScaleStatus.textContent = latest.inScale ? "Pertence à escala selecionada" : "Fora da escala selecionada";
  elements.selectedCount.textContent = `${selected.length} ${selected.length === 1 ? "posição selecionada" : "posições selecionadas"}`;
}

function handleNoteClick(noteData) {
  if (selectionMode === "single") {
    selectedPositions.clear();
    selectedPositions.set(noteData.id, noteData);
  } else if (selectedPositions.has(noteData.id)) {
    selectedPositions.delete(noteData.id);
  } else {
    selectedPositions.set(noteData.id, noteData);
  }
  updateApp();
}

function updateApp() {
  const root = elements.root.value;
  const definition = SCALES[elements.scale.value];
  const tuning = TUNINGS[elements.tuning.value];
  const notes = updateScaleInfo(root, definition, elements.noteList, elements.title, elements.formula, elements.semitones);

  const visibleScale = elements.scale.value === "all"
    ? ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    : notes;

  // Atualiza os dados das posições selecionadas quando afinação ou escala mudam.
  for (const [id, oldData] of selectedPositions) {
    const [stringNumber, fret] = id.split("-").map(Number);
    const openNote = tuning.strings[6 - stringNumber];
    const currentNote = noteAt(noteIndex(openNote) + fret);
    const inScale = visibleScale.includes(currentNote);
    selectedPositions.set(id, {
      ...oldData,
      note: currentNote,
      stringNumber,
      fret,
      inScale,
      isRoot: currentNote === root,
      interval: getIntervalLabel(currentNote, root)
    });
  }

  renderFretboard(
    elements.board,
    tuning,
    Number(elements.frets.value),
    root,
    visibleScale,
    elements.scaleOnly.checked && elements.scale.value !== "all",
    { selectedPositions: new Set(selectedPositions.keys()), onNoteClick: handleNoteClick }
  );
  renderSelectionDetails();
}

[elements.root, elements.scale, elements.tuning, elements.frets, elements.scaleOnly]
  .forEach(control => control.addEventListener("change", updateApp));

elements.selectionMode.addEventListener("change", () => {
  selectionMode = elements.selectionMode.value;
  if (selectionMode === "single" && selectedPositions.size > 1) {
    const last = [...selectedPositions.entries()].at(-1);
    selectedPositions.clear();
    selectedPositions.set(last[0], last[1]);
  }
  updateApp();
});

elements.clearSelection.addEventListener("click", () => {
  selectedPositions.clear();
  updateApp();
});

elements.reset.addEventListener("click", () => {
  elements.root.value = "E";
  elements.scale.value = "minor";
  elements.tuning.value = "standard";
  elements.frets.value = "12";
  elements.scaleOnly.checked = false;
  selectedPositions.clear();
  updateApp();
});

elements.showAll.addEventListener("click", () => {
  elements.scaleOnly.checked = false;
  updateApp();
});

updateApp();

// Inicializa o painel flutuante do metrônomo.
initMetronome();
