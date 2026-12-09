import { noteAt, noteIndex } from "../data/notes.js";

export function buildScale(root, scaleDefinition) {
  const rootIndex = noteIndex(root);
  if (rootIndex < 0 || !scaleDefinition.intervals.length) return [];
  return scaleDefinition.intervals.map(interval => noteAt(rootIndex + interval));
}
