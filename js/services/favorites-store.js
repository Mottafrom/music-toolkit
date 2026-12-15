// Cache LOCAL dos favoritos (localStorage). É a fonte que a interface lê e escreve:
// a tela nunca espera o servidor ("local-first"). O sync-service empurra as
// mudanças pendentes ("dirty") para o Supabase e puxa as mudanças de outros aparelhos.
//
// Cada registro: { type, key, title, payload, createdAt, updatedAt, deletedAt, dirty }
//  - dirty:     mudança local ainda não enviada ao servidor
//  - deletedAt: "lápide" — removido localmente, mas o servidor ainda precisa saber
import { readJSON, writeJSON } from "./local-store.js";

const STORAGE_KEY = "favorites";
export const MAX_ACTIVE_FAVORITES = 500; // o banco também impõe este limite

let state = null;
const listeners = new Set();

export const idOf = (type, key) => `${type}::${key}`;

function isValidRecord(r) {
  return r && typeof r.type === "string" && typeof r.key === "string" && typeof r.title === "string";
}

function load() {
  if (state) return state;
  const saved = readJSON(STORAGE_KEY, null);
  state = {
    ownerId: saved?.ownerId ?? null,
    cursor: saved?.cursor ?? null,
    items: new Map((saved?.items ?? []).filter(isValidRecord).map(r => [idOf(r.type, r.key), r]))
  };
  return state;
}

function persist() {
  const s = load();
  writeJSON(STORAGE_KEY, { ownerId: s.ownerId, cursor: s.cursor, items: [...s.items.values()] });
}

function emit(source) {
  for (const cb of listeners) cb({ source });
}

/** Apenas para testes: esquece o estado em memória (e relê do storage). */
export function _resetForTests() {
  state = null;
  listeners.clear();
}

export function subscribe(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function listFavorites() {
  return [...load().items.values()]
    .filter(r => !r.deletedAt)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(r => ({ ...r }));
}

export function isFavorite(type, key) {
  const r = load().items.get(idOf(type, key));
  return Boolean(r && !r.deletedAt);
}

export function addFavorite({ type, key, title, payload }) {
  const s = load();
  const id = idOf(type, key);
  const existing = s.items.get(id);
  if (!existing || existing.deletedAt) {
    const active = [...s.items.values()].filter(r => !r.deletedAt).length;
    if (active >= MAX_ACTIVE_FAVORITES) return { ok: false, reason: "limit" };
  }
  const now = new Date().toISOString();
  s.items.set(id, {
    type, key, title, payload,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
    dirty: true
  });
  persist();
  emit("local");
  return { ok: true };
}

export function removeFavorite(type, key) {
  const s = load();
  const id = idOf(type, key);
  const existing = s.items.get(id);
  if (!existing || existing.deletedAt) return false;
  const now = new Date().toISOString();
  s.items.set(id, { ...existing, deletedAt: now, updatedAt: now, dirty: true });
  persist();
  emit("local");
  return true;
}

/** Registros com mudanças ainda não enviadas (inclui lápides). */
export function getDirty() {
  return [...load().items.values()].filter(r => r.dirty).map(r => ({ ...r }));
}

/**
 * Marca como sincronizados os registros enviados com sucesso.
 * Se o usuário alterou o mesmo item DURANTE o envio (updatedAt mudou), ele continua "dirty".
 */
export function markSynced(pushed) {
  const s = load();
  for (const p of pushed) {
    const id = idOf(p.type, p.key);
    const current = s.items.get(id);
    if (!current || current.updatedAt !== p.updatedAt) continue;
    if (current.deletedAt) s.items.delete(id);
    else s.items.set(id, { ...current, dirty: false });
  }
  persist();
  emit("sync");
}

/**
 * Aplica linhas vindas do servidor.
 * Regra: se o item tem mudança local pendente, a mudança local vence (ela será enviada).
 */
export function mergeRemote(rows) {
  const s = load();
  let changed = false;
  for (const row of rows) {
    if (typeof row?.item_type !== "string" || typeof row?.item_key !== "string") continue;
    const id = idOf(row.item_type, row.item_key);
    if (!s.cursor || String(row.updated_at) > String(s.cursor)) s.cursor = row.updated_at;

    const local = s.items.get(id);
    if (local?.dirty) continue;

    if (row.deleted_at) {
      if (local) { s.items.delete(id); changed = true; }
    } else {
      s.items.set(id, {
        type: row.item_type,
        key: row.item_key,
        title: String(row.title ?? ""),
        payload: row.payload && typeof row.payload === "object" ? row.payload : {},
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        deletedAt: null,
        dirty: false
      });
      changed = true;
    }
  }
  persist();
  if (changed) emit("remote");
}

export function getCursor() {
  return load().cursor;
}

/** Associa o cache ao usuário logado. Se era de OUTRO usuário, descarta o cache dele. */
export function claimOwner(userId) {
  const s = load();
  if (s.ownerId && s.ownerId !== userId) {
    s.items.clear();
    s.cursor = null;
  }
  s.ownerId = userId;
  persist();
  emit("remote");
}

/** Logout: apaga o cache local para não vazar dados da conta em aparelho compartilhado. */
export function releaseOwner() {
  const s = load();
  s.items.clear();
  s.cursor = null;
  s.ownerId = null;
  persist();
  emit("remote");
}
