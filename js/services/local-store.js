// Acesso seguro ao localStorage.
// localStorage pode lançar erro (modo privado, cota cheia, bloqueado pelo usuário),
// então TODA leitura/escrita passa por try/catch e o app segue funcionando sem ele.
const PREFIX = "mt:v1:";

export function readJSON(key, fallback = null) {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key) {
  try {
    globalThis.localStorage?.removeItem(PREFIX + key);
  } catch {
    /* ignora */
  }
}
