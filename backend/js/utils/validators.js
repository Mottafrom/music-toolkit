// Validação no cliente. Serve para UX (mensagens claras) e para NÃO confiar cegamente
// em dados vindos do servidor/cache. A validação que realmente protege fica no banco
// (constraints + RLS) — esta aqui é a primeira camada, não a única.
// Os catálogos musicais ficam no frontend (fonte única). A validação importa de lá
// para não existir uma segunda lista de notas, escalas ou afinações.
import { CHROMATIC_NOTES } from "../../../frontend/js/data/notes.js";
import { SCALES } from "../../../frontend/js/data/scales-data.js";
import { TUNINGS } from "../../../frontend/js/data/tunings.js";
import {
  DEFAULT_PREFERENCES, DEFAULT_METRONOME, METRONOME_LIMITS, METRONOME_METERS, METRONOME_SUBDIVISIONS,
  FRET_OPTIONS, SELECTION_MODES, ACCIDENTALS
} from "../../../frontend/js/config/defaults.js";

// Object.hasOwn evita que chaves como "__proto__" ou "constructor" passem como IDs válidos.
const hasId = (obj, id) => typeof id === "string" && Object.hasOwn(obj, id);

/** Configurações do metrônomo sempre válidas (campo inválido → padrão). A ordem das chaves é fixa. */
export function normalizeMetronome(input) {
  const src = input && typeof input === "object" ? input : {};
  const d = DEFAULT_METRONOME;
  const bpm = Math.round(Number(src.bpm));
  return {
    bpm: bpm >= METRONOME_LIMITS.bpmMin && bpm <= METRONOME_LIMITS.bpmMax ? bpm : d.bpm,
    meter: METRONOME_METERS.includes(src.meter) ? src.meter : d.meter,
    subdivision: METRONOME_SUBDIVISIONS.includes(src.subdivision) ? src.subdivision : d.subdivision
  };
}

/** Recebe qualquer objeto e devolve preferências sempre válidas (campo inválido → padrão). */
export function normalizePreferences(input) {
  const src = input && typeof input === "object" ? input : {};
  const d = DEFAULT_PREFERENCES;
  const frets = Number(src.fretCount);
  return {
    root: CHROMATIC_NOTES.includes(src.root) ? src.root : d.root,
    scaleId: hasId(SCALES, src.scaleId) ? src.scaleId : d.scaleId,
    tuningId: hasId(TUNINGS, src.tuningId) ? src.tuningId : d.tuningId,
    fretCount: FRET_OPTIONS.includes(frets) ? frets : d.fretCount,
    scaleOnly: typeof src.scaleOnly === "boolean" ? src.scaleOnly : d.scaleOnly,
    selectionMode: SELECTION_MODES.includes(src.selectionMode) ? src.selectionMode : d.selectionMode,
    accidental: ACCIDENTALS.includes(src.accidental) ? src.accidental : d.accidental,
    metronome: normalizeMetronome(src.metronome)
  };
}

export function validateEmail(value) {
  const email = String(value ?? "").trim();
  if (!email) return "Informe seu e-mail.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return "E-mail inválido.";
  return null;
}

export function validatePassword(value) {
  const pwd = String(value ?? "");
  if (pwd.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (pwd.length > 72) return "A senha pode ter no máximo 72 caracteres.";
  return null;
}

export function validateUsername(value) {
  const name = String(value ?? "").trim();
  if (!name) return null; // username é opcional
  if (!/^[a-z0-9_]{3,20}$/.test(name)) {
    return "Usuário: 3 a 20 caracteres, só letras minúsculas, números e _.";
  }
  return null;
}

export function validateDisplayName(value) {
  const name = String(value ?? "").trim();
  if (!name) return null; // opcional
  if (name.length > 50) return "O nome pode ter no máximo 50 caracteres.";
  return null;
}
