import { buildScale } from "../theory/scale-engine.js";

export function updateScaleInfo(root, definition, noteList, title, formula, semitones, speller) {
  const notes = buildScale(root, definition);
  title.textContent = `${speller.root} ${definition.name}`;
  noteList.innerHTML = "";

  const displayNotes = definition.intervals.length ? notes : [];
  displayNotes.forEach((note, index) => {
    const pill = document.createElement("span");
    pill.className = `note-pill${index === 0 ? " root" : ""}`;
    pill.textContent = speller.name(note);
    noteList.append(pill);
  });
  if (!displayNotes.length) {
    const hint = document.createElement("span");
    hint.className = "muted-copy";
    hint.textContent = "Todas as 12 notas cromáticas estão visíveis no braço.";
    noteList.append(hint);
  }

  formula.textContent = definition.formula;
  semitones.textContent = definition.semitones.length
    ? `Distâncias: ${definition.semitones.join(" · ")} semitons`
    : "Visualização cromática: todas as notas da oitava.";
  return notes;
}
