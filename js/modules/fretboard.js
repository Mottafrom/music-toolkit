import { noteIndex, noteAt } from "../data/notes.js";

const INTERVAL_NAMES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

export function getIntervalLabel(note, root) {
  const distance = (noteIndex(note) - noteIndex(root) + 12) % 12;
  return INTERVAL_NAMES[distance];
}

export function renderFretboard(container, tuning, fretCount, root, scaleNotes, scaleOnly, options = {}) {
  const { selectedPositions = new Set(), onNoteClick = () => {}, spell = note => note, showDots = false, highlightNotes = null } = options;
  const rootIndex = noteIndex(root);
  const scaleSet = new Set(scaleNotes);
  container.style.setProperty("--fret-count", fretCount);
  container.innerHTML = "";
  container.classList.toggle("has-chord-highlight", Boolean(highlightNotes?.size));

  const markerPositions = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21, 24]);
  for (let fret = 0; fret <= fretCount; fret++) {
    if (fret === 0 || markerPositions.has(fret)) {
      const label = document.createElement("span");
      label.className = "fret-number";
      const col = fret + 1;
      label.style.left = `calc(43px + (100% - 43px) * ${(col - 0.5) / (fretCount + 1)})`;
      label.textContent = fret;
      container.append(label);
    }
  }

  // Faixa de bolinhas abaixo das cordas (3, 5, 7, 9, 12 duplo, 15, 17, 19, 21, 24 duplo).
  // Ficam antes das cordas no HTML, como os números das casas, para não atrapalhar a grade.
  if (showDots) {
    for (let fret = 1; fret <= fretCount; fret++) {
      if (!markerPositions.has(fret)) continue;
      const center = `calc(43px + (100% - 43px) * ${(fret + 0.5) / (fretCount + 1)})`;
      const offsets = fret % 12 === 0 ? [-7, 7] : [0]; // 12 e 24: duas bolinhas
      for (const offset of offsets) {
        const dot = document.createElement("span");
        dot.className = "fret-dot";
        dot.style.left = `calc(${center} + ${offset}px)`;
        dot.setAttribute("aria-hidden", "true");
        container.append(dot);
      }
    }
  }

  tuning.strings.forEach((openNote, stringIndex) => {
    const stringNumber = 6 - stringIndex;
    const label = document.createElement("div");
    label.className = "string-label";
    label.textContent = `${stringNumber}ª`;
    container.append(label);

    const openIndex = noteIndex(openNote);
    for (let fret = 0; fret <= fretCount; fret++) {
      const currentNote = noteAt(openIndex + fret);
      const positionId = `${stringNumber}-${fret}`;
      const cell = document.createElement("div");
      cell.className = `fret-cell${fret === 0 ? " open-string" : ""}`;

      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "note-marker";
      marker.textContent = spell(currentNote);
      marker.dataset.position = positionId;
      marker.dataset.note = currentNote;
      marker.setAttribute("aria-label", `Nota ${spell(currentNote)}, ${stringNumber}ª corda, casa ${fret}`);
      marker.setAttribute("aria-pressed", selectedPositions.has(positionId) ? "true" : "false");

      const isRoot = noteIndex(currentNote) === rootIndex;
      const isInScale = scaleSet.has(currentNote);
      if (isRoot) marker.classList.add("root");
      else if (isInScale) marker.classList.add("in-scale");
      else marker.classList.add("outside");

      if (scaleOnly && !isInScale) marker.classList.add("hidden");
      if ([...selectedPositions].some(id => {
        const [selectedString, selectedFret] = id.split("-").map(Number);
        return noteAt(noteIndex(tuning.strings[6 - selectedString]) + selectedFret) === currentNote;
      })) marker.classList.add("same-note");
      if (selectedPositions.has(positionId)) marker.classList.add("selected");
      if (highlightNotes?.has(currentNote)) marker.classList.add("chord-tone");

      marker.title = `${spell(currentNote)} · ${stringNumber}ª corda · casa ${fret} · intervalo ${getIntervalLabel(currentNote, root)}`;
      marker.addEventListener("click", () => onNoteClick({
        id: positionId,
        note: currentNote,
        stringNumber,
        fret,
        interval: getIntervalLabel(currentNote, root),
        inScale: isInScale,
        isRoot
      }));
      cell.append(marker);
      container.append(cell);
    }
  });
  fitFretboard(container);
}

/**
 * Ajusta a largura mínima das casas (e o tamanho das bolinhas) ao espaço disponível,
 * para o braço caber na tela sem rolagem horizontal sempre que possível.
 * Largura mínima de uma casa: 20px (abaixo disso as notas ficam pequenas demais para tocar).
 */
export function fitFretboard(container) {
  const scroll = container.parentElement;
  if (!scroll || !scroll.clientWidth) return;
  const fretCount = Number(container.style.getPropertyValue("--fret-count")) || 12;
  const available = scroll.clientWidth - 4; // o contêiner tem 2px de folga de cada lado
  const cell = Math.min(47, Math.max(20, Math.floor((available - 46) / (fretCount + 1))));
  container.style.setProperty("--cell-min", `${cell}px`);
  container.style.setProperty("--marker", `${Math.min(27, cell - 6)}px`);
}
