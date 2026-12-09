import { noteIndex, noteAt } from "../data/notes.js";

export function renderFretboard(container, tuning, fretCount, root, scaleNotes, scaleOnly) {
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
    const label = document.createElement("div");
    label.className = "string-label";
    label.textContent = `${6 - stringIndex}ª`;
    container.append(label);

    const openIndex = noteIndex(openNote);
    for (let fret = 0; fret <= fretCount; fret++) {
      const currentNote = noteAt(openIndex + fret);
      const cell = document.createElement("div");
      cell.className = `fret-cell${fret === 0 ? " open-string" : ""}`;

      const marker = document.createElement("span");
      marker.className = "note-marker";
      marker.textContent = currentNote;

      const isRoot = noteIndex(currentNote) === rootIndex;
      const isInScale = scaleSet.has(currentNote);
      if (isRoot) marker.classList.add("root");
      else if (isInScale) marker.classList.add("in-scale");
      else marker.classList.add("outside");

      if (scaleOnly && !isInScale) marker.classList.add("hidden");
      marker.title = `${currentNote} · ${6 - stringIndex}ª corda · casa ${fret}`;
      cell.append(marker);
      container.append(cell);
    }
  });
}
