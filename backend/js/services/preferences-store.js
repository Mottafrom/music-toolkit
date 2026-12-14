// Cache LOCAL das preferências (última configuração usada neste aparelho).
//   ownerId: id do usuário dono destes valores (null = visitante)
//   dirty:   há mudança local ainda não enviada ao servidor
//   values:  preferências normalizadas
import { readJSON, writeJSON } from "./local-store.js";

const STORAGE_KEY = "preferences";
const EMPTY = { ownerId: null, dirty: false, values: null };

let state = null;

function load() {
  if (!state) state = { ...EMPTY, ...(readJSON(STORAGE_KEY, null) ?? {}) };
  return state;
}

export function get() {
  return { ...load() };
}

export function set(patch) {
  state = { ...load(), ...patch };
  writeJSON(STORAGE_KEY, state);
}

/** Apenas para testes. */
export function _resetForTests() {
  state = null;
}
