// Orquestra a sincronização entre o cache local e o Supabase.
// Este arquivo NÃO importa o Supabase: recebe os "remotos" por injeção
// (veja backend.js). Isso o torna testável (tests/) e substituível.
//
// Estratégia (simples e previsível):
//   FAVORITOS   → 1) envia o que mudou localmente  2) baixa o que mudou no servidor
//                 (mudança local pendente vence a remota do mesmo item)
//   PREFERÊNCIAS→ se há mudança local pendente DESTE usuário, envia;
//                 senão o servidor vence (a conta é a fonte da verdade);
//                 se a conta ainda não tem preferências, envia as atuais.
//   TEMPO REAL  → eventos do Realtime só disparam um novo ciclo de sync
//                 (mais robusto do que aplicar o payload do evento direto).
import * as favoritesStore from "./favorites-store.js";
import * as prefsStore from "./preferences-store.js";
import { normalizePreferences } from "../utils/validators.js";
import { isNetworkError } from "../utils/errors.js";

/**
 * @param {object} deps
 * @param {{preferences:{fetch,save,subscribe}, favorites:{fetchSince,upsert,subscribe}}} deps.remote
 * @param {() => object} deps.getCurrentPreferences  lê o estado atual da interface
 * @param {(prefs:object) => void} deps.applyRemotePreferences  aplica preferências vindas do servidor
 * @param {(status:string, detail?:any) => void} [deps.onStatus]  'local'|'syncing'|'synced'|'offline'|'error'
 */
export function createSyncService({ remote, getCurrentPreferences, applyRemotePreferences, onStatus = () => {}, env = globalThis }) {
  let user = null;
  let current = null;        // promessa do ciclo em andamento
  let rerun = false;         // chegou outro pedido durante o ciclo
  let timer = null;
  let unsubscribers = [];
  let lastRunAt = 0;

  const toRow = r => ({ item_type: r.type, item_key: r.key, title: r.title, payload: r.payload, deleted_at: r.deletedAt });

  async function pushPreferences(u) {
    const snapshot = prefsStore.get();
    const values = normalizePreferences(snapshot.values);
    await remote.preferences.save(u.id, values);
    const after = prefsStore.get();
    // só limpa o "dirty" se nada mudou durante o envio
    if (JSON.stringify(after.values) === JSON.stringify(snapshot.values)) {
      prefsStore.set({ ownerId: u.id, dirty: false });
    }
  }

  async function syncPreferences(u) {
    const local = prefsStore.get();
    if (local.dirty && local.ownerId === u.id && local.values) {
      await pushPreferences(u);
      return;
    }
    const row = await remote.preferences.fetch(u.id);
    if (row) {
      applyRemotePreferences(normalizePreferences(row));
    } else {
      prefsStore.set({ ownerId: u.id, dirty: true, values: normalizePreferences(getCurrentPreferences()) });
      await pushPreferences(u);
    }
  }

  async function syncFavorites(u) {
    const dirty = favoritesStore.getDirty();
    if (dirty.length) {
      await remote.favorites.upsert(u.id, dirty.map(toRow));
      favoritesStore.markSynced(dirty);
    }
    const rows = await remote.favorites.fetchSince(favoritesStore.getCursor());
    favoritesStore.mergeRemote(rows);
  }

  function syncNow() {
    if (!user) return Promise.resolve();
    if (current) {
      rerun = true;
      return current;
    }
    const u = user;
    current = (async () => {
      onStatus("syncing");
      try {
        await syncPreferences(u);
        await syncFavorites(u);
        lastRunAt = Date.now();
        onStatus("synced");
      } catch (err) {
        const offline = isNetworkError(err) || env.navigator?.onLine === false;
        onStatus(offline ? "offline" : "error", err);
      } finally {
        current = null;
        if (rerun) {
          rerun = false;
          void syncNow();
        }
      }
    })();
    return current;
  }

  function scheduleSync(ms = 300) {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; void syncNow(); }, ms);
  }

  function stopRealtime() {
    for (const off of unsubscribers) { try { off(); } catch { /* ignora */ } }
    unsubscribers = [];
  }

  // Mudanças LOCAIS nos favoritos disparam sync (as remotas não, para não entrar em loop).
  const offStore = favoritesStore.subscribe(({ source }) => {
    if (source === "local") scheduleSync(300);
  });

  const onOnline = () => { void syncNow(); };
  const onOffline = () => { if (user) onStatus("offline"); };
  const onVisible = () => {
    if (env.document?.visibilityState === "visible" && Date.now() - lastRunAt > 10_000) void syncNow();
  };
  env.addEventListener?.("online", onOnline);
  env.addEventListener?.("offline", onOffline);
  env.document?.addEventListener?.("visibilitychange", onVisible);

  return {
    /** Chamado quando há um usuário logado. É seguro chamar várias vezes. */
    async start(u) {
      if (user?.id === u.id) return syncNow();
      stopRealtime();
      user = u;
      favoritesStore.claimOwner(u.id);
      try {
        unsubscribers = [
          remote.preferences.subscribe(u.id, () => scheduleSync(300)),
          remote.favorites.subscribe(u.id, () => scheduleSync(300))
        ];
      } catch (err) {
        console.warn("[sync] Realtime indisponível; seguindo sem tempo real.", err);
      }
      return syncNow();
    },

    /** Logout: para tudo e apaga o cache da conta neste aparelho. */
    stop() {
      clearTimeout(timer);
      timer = null;
      stopRealtime();
      user = null;
      favoritesStore.releaseOwner();
      prefsStore.set({ ownerId: null, dirty: false });
      onStatus("local");
    },

    /** Envia o que estiver pendente antes de sair (melhor esforço). */
    async flush() {
      clearTimeout(timer);
      if (current) await current;
      await syncNow();
    },

    syncNow,
    scheduleSync,

    destroy() {
      offStore();
      clearTimeout(timer);
      stopRealtime();
      env.removeEventListener?.("online", onOnline);
      env.removeEventListener?.("offline", onOffline);
      env.document?.removeEventListener?.("visibilitychange", onVisible);
    }
  };
}
