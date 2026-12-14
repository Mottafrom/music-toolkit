import { noteIndex, noteAt } from "../data/notes.js";

const INTERVAL_NAMES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

export function getIntervalLabel(note, root) {
  const distance = (noteIndex(note) - noteIndex(root) + 12) % 12;
  return INTERVAL_NAMES[distance];
}

export function renderFretboard(container, tuning, fretCount, root, scaleNotes, scaleOnly, options = {}) {
  const { selectedPositions = new Set(), onNoteClick = () => {} } = options;
  const rootIndex = noteIndex(root);
  const scaleSet = new Set(scaleNotes);
  container.style.setProperty("--fret-count", fretCount);
  container.innerHTML = "";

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
      marker.textContent = currentNote;
      marker.dataset.position = positionId;
      marker.dataset.note = currentNote;
      marker.setAttribute("aria-label", `Nota ${currentNote}, ${stringNumber}ª corda, casa ${fret}`);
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

      marker.title = `${currentNote} · ${stringNumber}ª corda · casa ${fret} · intervalo ${getIntervalLabel(currentNote, root)}`;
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
}
