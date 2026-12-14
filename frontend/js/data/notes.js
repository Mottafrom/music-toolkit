export const CHROMATIC_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const ENHARMONIC = {
  "C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb"
};

export function noteAt(semitoneIndex) {
  return CHROMATIC_NOTES[((semitoneIndex % 12) + 12) % 12];
}

export function noteIndex(note) {
  return CHROMATIC_NOTES.indexOf(note);
}
