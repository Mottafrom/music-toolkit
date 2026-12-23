import { initMetronome } from "./modules/metronome/index.js";
import { TUNINGS } from "./data/tunings.js";
import { SCALES, SCALE_GROUPS } from "./data/scales-data.js";
import { renderFretboard, getIntervalLabel, fitFretboard } from "./modules/fretboard.js";
import { updateScaleInfo } from "./modules/scales.js";
import { noteAt, noteIndex, CHROMATIC_NOTES } from "./data/notes.js";
import { createSpeller, describeNote } from "./theory/spelling.js";
import { lowestNote } from "./theory/chords.js";
import { createChordsUI } from "./modules/chords-ui.js";
import { APP_VERSION } from "./config/app-info.js";
import { DEFAULT_PREFERENCES } from "./config/defaults.js";
import { loadViewSettings, saveViewSettings } from "./config/view-settings.js";
import { readMetronomeSettings, applyMetronomeSettings, watchMetronome } from "./modules/metronome-prefs.js";

const elements = {
  root: document.querySelector("#root-select"),
  scale: document.querySelector("#scale-select"),
  tuning: document.querySelector("#tuning-select"),
  frets: document.querySelector("#fret-count"),
  accidental: document.querySelector("#accidental-select"),
  version: document.querySelector("#app-version"),
  boardStyle: document.querySelector("#board-style"),
  showDots: document.querySelector("#show-dots"),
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

// Versão mostrada na barra lateral (vem de js/config/app-info.js).
if (elements.version) elements.version.textContent = `Versão ${APP_VERSION}`;

// A lista de escalas é gerada a partir dos dados: escala nova = uma linha em scales-data.js.
function buildScaleOptions() {
  const select = elements.scale;
  select.replaceChildren(new Option(SCALES.all.name, "all"));
  for (const [groupId, label] of Object.entries(SCALE_GROUPS)) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const [id, definition] of Object.entries(SCALES)) {
      if (id !== "all" && definition.group === groupId) group.append(new Option(definition.name, id));
    }
    select.append(group);
  }
  select.value = DEFAULT_PREFERENCES.scaleId;
}
buildScaleOptions();

const selectedPositions = new Map();
let selectionMode = "single";

// Visual do braço: salvo só neste aparelho (não faz parte das preferências da conta).
const view = loadViewSettings();
elements.boardStyle.value = view.boardStyle;
elements.showDots.checked = view.showDots;

// Gancho do backend: começa vazio e só é substituído se o backend carregar com sucesso.
let notifyBackend = () => {};

// Lê o estado atual dos controles (usado para salvar preferências e favoritos).
function getPreferences() {
  return {
    root: elements.root.value,
    scaleId: elements.scale.value,
    tuningId: elements.tuning.value,
    fretCount: Number(elements.frets.value),
    scaleOnly: elements.scaleOnly.checked,
    selectionMode,
    accidental: elements.accidental.value,
    metronome: readMetronomeSettings()
  };
}

// Aplica preferências nos controles e re-renderiza (usado ao restaurar, sincronizar ou abrir um favorito).
function applyPreferences(prefs) {
  elements.root.value = prefs.root;
  elements.scale.value = prefs.scaleId;
  elements.tuning.value = prefs.tuningId;
  elements.frets.value = String(prefs.fretCount);
  elements.scaleOnly.checked = prefs.scaleOnly;
  elements.accidental.value = prefs.accidental;
  elements.selectionMode.value = prefs.selectionMode;
  selectionMode = prefs.selectionMode;
  if (selectionMode === "single" && selectedPositions.size > 1) {
    const last = [...selectedPositions.entries()].at(-1);
    selectedPositions.clear();
    selectedPositions.set(last[0], last[1]);
  }
  applyMetronomeSettings(prefs.metronome); // ignorado se for nulo ou se o metrônomo estiver tocando
  updateApp();
}

// Acordes: resultado nos detalhes da seleção + campo harmônico. Clicar num acorde destaca suas notas no braço.
const chordsUI = createChordsUI({
  chordName: document.querySelector("#chord-name"),
  chordDetail: document.querySelector("#chord-detail"),
  harmonicTitle: document.querySelector("#harmonic-title"),
  harmonicHint: document.querySelector("#harmonic-hint"),
  harmonicGrid: document.querySelector("#harmonic-grid"),
  clearHighlightButton: document.querySelector("#clear-chord-highlight")
}, () => updateApp());

// Escritor de notas atual (A# ou Bb?), recalculado a cada atualização da tela.
let speller = createSpeller(DEFAULT_PREFERENCES.root, SCALES[DEFAULT_PREFERENCES.scaleId], DEFAULT_PREFERENCES.accidental);

// Reescreve os nomes da lista de tônicas conforme a notação (ex.: "A# · Lá sustenido" ou "Bb · Si bemol").
function refreshRootLabels(definition) {
  for (const option of elements.root.options) {
    option.textContent = describeNote(createSpeller(option.value, definition, elements.accidental.value).root);
  }
}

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

  elements.selectedNote.textContent = speller.name(latest.note);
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
  speller = createSpeller(root, definition, elements.accidental.value);
  refreshRootLabels(definition);
  const notes = updateScaleInfo(root, definition, elements.noteList, elements.title, elements.formula, elements.semitones, speller);

  const visibleScale = elements.scale.value === "all" ? CHROMATIC_NOTES : notes;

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

  const tuningStrings = tuning.strings;
  const selectionList = [...selectedPositions.values()];
  const highlightNotes = chordsUI.update({
    root,
    scaleId: elements.scale.value,
    definition,
    mode: elements.accidental.value,
    speller,
    selection: {
      notes: selectionList.map(p => p.note),
      bass: lowestNote(tuningStrings, selectionList)
    }
  });

  renderFretboard(
    elements.board,
    tuning,
    Number(elements.frets.value),
    root,
    visibleScale,
    elements.scaleOnly.checked && elements.scale.value !== "all",
    { selectedPositions: new Set(selectedPositions.keys()), onNoteClick: handleNoteClick, spell: speller.name, showDots: elements.showDots.checked, highlightNotes }
  );
  elements.board.classList.toggle("fretboard-simple", elements.boardStyle.value === "simple");
  renderSelectionDetails();
  notifyBackend();
}

[elements.root, elements.scale, elements.tuning, elements.frets, elements.scaleOnly, elements.accidental]
  .forEach(control => control.addEventListener("change", updateApp));

[elements.boardStyle, elements.showDots].forEach(control => control.addEventListener("change", () => {
  saveViewSettings({ boardStyle: elements.boardStyle.value, showDots: elements.showDots.checked });
  updateApp();
}));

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
  elements.root.value = DEFAULT_PREFERENCES.root;
  elements.scale.value = DEFAULT_PREFERENCES.scaleId;
  elements.tuning.value = DEFAULT_PREFERENCES.tuningId;
  elements.frets.value = String(DEFAULT_PREFERENCES.fretCount);
  elements.scaleOnly.checked = DEFAULT_PREFERENCES.scaleOnly;
  elements.accidental.value = DEFAULT_PREFERENCES.accidental;
  selectedPositions.clear();
  updateApp();
});

elements.showAll.addEventListener("click", () => {
  elements.scaleOnly.checked = false;
  updateApp();
});

updateApp();

// O braço se ajusta quando a janela muda de tamanho (sem refazer tudo, só as medidas).
if (typeof ResizeObserver === "function") {
  new ResizeObserver(() => fitFretboard(elements.board)).observe(elements.board.parentElement);
}

// Inicializa o painel flutuante do metrônomo.
initMetronome();

// Avisa o backend quando o usuário mexe no metrônomo (BPM, compasso, subdivisão ou Tap Tempo).
// Precisa vir DEPOIS do initMetronome(), para o código do metrônomo atualizar a tela primeiro.
watchMetronome(() => notifyBackend());

// Backend (Supabase): carregado de forma dinâmica e isolada. Se falhar por qualquer motivo
// (sem internet, não configurado, erro no CDN), o app segue funcionando exatamente como antes.
import("./backend.js")
  .then(({ initBackend }) => initBackend({ getPreferences, applyPreferences }))
  .then(api => { notifyBackend = api.notifyPreferencesChange; })
  .catch(error => console.warn("[backend] indisponível; usando apenas o modo local.", error));
