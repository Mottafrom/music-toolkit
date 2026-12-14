// Testes da lógica de sincronização (sem navegador e sem Supabase de verdade).
// Rodar:  npm test   (Node 18+)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Simula localStorage de DOIS aparelhos criando "navegadores" independentes.
function makeStorage() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

// Servidor falso em memória, com o mesmo contrato dos serviços reais.
function makeServer() {
  const rows = new Map(); // `${user}|${type}|${key}` -> row
  const prefs = new Map();
  let tick = 0;
  const listeners = new Set();
  const notify = () => listeners.forEach(cb => cb());
  const server = {
    online: true,
    prefsRow: u => prefs.get(u),
    rowsOf: u => [...rows.values()].filter(r => r.user_id === u),
    remote() {
      const guard = () => { if (!server.online) throw new TypeError("Failed to fetch"); };
      return {
        preferences: {
          fetch: async u => { guard(); return prefs.get(u) ?? null; },
          save: async (u, p) => { guard(); prefs.set(u, { ...p }); notify(); },
          subscribe: () => { const cb = () => {}; listeners.add(cb); return () => listeners.delete(cb); }
        },
        favorites: {
          fetchSince: async cursor => {
            guard();
            return [...rows.values()].filter(r => !cursor || r.updated_at >= cursor)
              .sort((a, b) => a.updated_at.localeCompare(b.updated_at)).map(r => ({ ...r }));
          },
          upsert: async (u, list) => {
            guard();
            for (const r of list) {
              const id = `${u}|${r.item_type}|${r.item_key}`;
              const prev = rows.get(id);
              rows.set(id, { ...r, user_id: u, created_at: prev?.created_at ?? "2026-01-01T00:00:00.000000+00:00",
                updated_at: `2026-01-01T00:00:${String(++tick).padStart(2, "0")}.000000+00:00` });
            }
            notify();
          },
          subscribe: () => () => {}
        }
      };
    }
  };
  return server;
}

// Cada "aparelho" precisa de módulos próprios (estado em memória separado) → import com query única.
let n = 0;
async function makeDevice(server) {
  globalThis.localStorage = makeStorage();
  const tag = `?d=${++n}`;
  const store = await import(`../backend/js/services/favorites-store.js${tag}`);
  const prefsStore = await import(`../backend/js/services/preferences-store.js${tag}`);
  // O sync-service importa os stores SEM query; para isolar, geramos uma cópia que aponta para os stores deste aparelho.
  const { readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const path = fileURLToPath(new URL("../backend/js/services/sync-service.js", import.meta.url));
  let code = readFileSync(path, "utf8")
    .replace('"./favorites-store.js"', JSON.stringify(new URL(`../backend/js/services/favorites-store.js${tag}`, import.meta.url).href))
    .replace('"./preferences-store.js"', JSON.stringify(new URL(`../backend/js/services/preferences-store.js${tag}`, import.meta.url).href))
    .replace('"../utils/validators.js"', JSON.stringify(new URL("../backend/js/utils/validators.js", import.meta.url).href))
    .replace('"../utils/errors.js"', JSON.stringify(new URL("../backend/js/utils/errors.js", import.meta.url).href));
  const sync = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

  let ui = { root: "E", scaleId: "minor", tuningId: "standard", fretCount: 12, scaleOnly: false, selectionMode: "single" };
  const statuses = [];
  const service = sync.createSyncService({
    remote: server.remote(),
    getCurrentPreferences: () => ui,
    applyRemotePreferences: p => { ui = { ...p }; },
    onStatus: s => statuses.push(s),
    env: { navigator: { onLine: true } }
  });
  return { store, prefsStore, service, statuses, getUi: () => ui, setUi: v => { ui = v; } };
}

const A = { id: "user-a" };
const fav = (key, title = key) => ({ type: "scale", key, title, payload: { root: "E" } });

test("favoritos de visitante sobem para a conta no login", async () => {
  const server = makeServer();
  const d = await makeDevice(server);
  d.store.addFavorite(fav("E:minor:standard"));          // criado como visitante
  await d.service.start(A);
  assert.equal(server.rowsOf("user-a").length, 1);
  assert.equal(d.store.getDirty().length, 0);
  assert.equal(d.statuses.at(-1), "synced");
});

test("dois aparelhos: favorito criado em um aparece no outro", async () => {
  const server = makeServer();
  const d1 = await makeDevice(server);
  await d1.service.start(A);
  d1.store.addFavorite(fav("A:dorian:standard"));
  await d1.service.syncNow();

  const d2 = await makeDevice(server);
  await d2.service.start(A);
  assert.deepEqual(d2.store.listFavorites().map(f => f.key), ["A:dorian:standard"]);
});

test("remoção propaga como lápide e não 'ressuscita'", async () => {
  const server = makeServer();
  const d1 = await makeDevice(server);
  const d2 = await makeDevice(server);
  await d1.service.start(A);
  await d2.service.start(A);

  d1.store.addFavorite(fav("C:major:standard"));
  await d1.service.syncNow();
  await d2.service.syncNow();
  assert.equal(d2.store.listFavorites().length, 1);

  d1.store.removeFavorite("scale", "C:major:standard");
  await d1.service.syncNow();
  await d2.service.syncNow();
  assert.equal(d2.store.listFavorites().length, 0);
  assert.equal(server.rowsOf("user-a")[0].deleted_at !== null, true);
});

test("offline: mudanças ficam pendentes e sobem ao reconectar", async () => {
  const server = makeServer();
  const d = await makeDevice(server);
  await d.service.start(A);
  server.online = false;
  d.store.addFavorite(fav("G:blues:standard"));
  await d.service.syncNow();
  assert.equal(d.statuses.at(-1), "offline");
  assert.equal(d.store.getDirty().length, 1);

  server.online = true;
  await d.service.syncNow();
  assert.equal(d.statuses.at(-1), "synced");
  assert.equal(d.store.getDirty().length, 0);
  assert.equal(server.rowsOf("user-a").length, 1);
});

test("preferências: conta com dados vence o estado local de visitante", async () => {
  const server = makeServer();
  const d1 = await makeDevice(server);
  d1.setUi({ root: "A", scaleId: "dorian", tuningId: "dropD", fretCount: 22, scaleOnly: true, selectionMode: "multiple" });
  await d1.service.start(A);                              // conta nova: envia o estado atual
  assert.equal(server.prefsRow("user-a").root, "A");

  const d2 = await makeDevice(server);                    // aparelho novo com padrões
  await d2.service.start(A);
  assert.equal(d2.getUi().scaleId, "dorian");
  assert.equal(d2.getUi().fretCount, 22);
});

test("preferências: mudança local pendente do próprio usuário é enviada, não sobrescrita", async () => {
  const server = makeServer();
  const d = await makeDevice(server);
  await d.service.start(A);
  d.prefsStore.set({ ownerId: "user-a", dirty: true, values: { root: "C", scaleId: "major", tuningId: "standard", fretCount: 12, scaleOnly: false, selectionMode: "single", accidental: "sharp" } });
  await d.service.syncNow();
  assert.equal(server.prefsRow("user-a").root, "C");
  assert.equal(d.prefsStore.get().dirty, false);
});

test("logout apaga o cache local de favoritos (aparelho compartilhado)", async () => {
  const server = makeServer();
  const d = await makeDevice(server);
  await d.service.start(A);
  d.store.addFavorite(fav("D:minor:standard"));
  await d.service.flush();
  d.service.stop();
  assert.equal(d.store.listFavorites().length, 0);
  assert.equal(server.rowsOf("user-a").length, 1);        // continua salvo na conta
  assert.equal(d.statuses.at(-1), "local");
});

test("limite de 500 favoritos ativos no cliente", async () => {
  const server = makeServer();
  const d = await makeDevice(server);
  for (let i = 0; i < 500; i++) assert.equal(d.store.addFavorite(fav(`k${i}`)).ok, true);
  assert.deepEqual(d.store.addFavorite(fav("k500")), { ok: false, reason: "limit" });
});

test("metrônomo: configurações vão para a conta e chegam a outro aparelho", async () => {
  const server = makeServer();
  const d1 = await makeDevice(server);
  d1.setUi({ ...d1.getUi(), metronome: { bpm: 90, meter: "6/8", subdivision: "eighth" } });
  await d1.service.start(A);
  assert.deepEqual(server.prefsRow("user-a").metronome, { bpm: 90, meter: "6/8", subdivision: "eighth" });

  const d2 = await makeDevice(server);
  await d2.service.start(A);
  assert.deepEqual(d2.getUi().metronome, { bpm: 90, meter: "6/8", subdivision: "eighth" });
});

test("metrônomo adulterado no servidor é saneado antes de chegar à tela", async () => {
  const server = makeServer();
  const d1 = await makeDevice(server);
  await d1.service.start(A);
  server.prefsRow("user-a").metronome = { bpm: 99999, meter: "9/9", subdivision: "drop table" };
  const d2 = await makeDevice(server);
  await d2.service.start(A);
  assert.deepEqual(d2.getUi().metronome, { bpm: 120, meter: "4/4", subdivision: "quarter" });
});
