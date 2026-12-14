// Liga a página aos serviços de conta, favoritos e sincronização.
// É carregado de forma DINÂMICA pelo app.js:
//     import("./session.js").then(...).catch(...)
// Assim, se a internet/CDN falhar ou o Supabase não estiver configurado,
// o braço e o metrônomo continuam funcionando.
//
// Este arquivo fica no frontend porque mexe na tela. A conversa com o
// banco fica em backend/js/services.
//
// Responsabilidades:
//   1. restaurar as últimas preferências deste aparelho;
//   2. ligar a interface de favoritos (funciona sempre, mesmo sem login);
//   3. se o Supabase estiver configurado: login, perfil e sincronização.
import { isSupabaseConfigured } from "../../backend/js/config/supabase-config.js";
import { DEFAULT_PREFERENCES } from "./config/defaults.js";
import * as prefsStore from "../../backend/js/services/preferences-store.js";
import { createSyncService } from "../../backend/js/services/sync-service.js";
import { normalizePreferences } from "../../backend/js/utils/validators.js";
import { createAccountUI } from "./modules/account-ui.js";
import { createFavoritesUI } from "./modules/favorites-ui.js";

const byId = id => document.getElementById(id);

/**
 * @param {object} app
 * @param {() => object} app.getPreferences       lê os controles da tela
 * @param {(prefs:object) => void} app.applyPreferences  aplica preferências nos controles e re-renderiza
 */
export async function initBackend({ getPreferences, applyPreferences }) {
  // "accidental" (sustenido/bemol) ainda não tem controle na tela; é só repassado.
  let accidental = DEFAULT_PREFERENCES.accidental;
  const uiPreferences = () => ({ ...normalizePreferences(getPreferences()), accidental });

  let currentUserId = null;
  let sync = null;
  let lastSerialized = null;
  let applying = false; // true enquanto aplicamos algo vindo de fora (não é uma edição do usuário)

  // 1) Preferências deste aparelho --------------------------------------------------------
  const saved = prefsStore.get();
  if (saved.values) {
    const restored = normalizePreferences(saved.values);
    accidental = restored.accidental;
    // O metrônomo já restaura os próprios ajustes (localStorage dele): não os aplicamos aqui,
    // para um valor antigo nunca sobrescrever o que ele guardou.
    applyPreferences({ ...restored, metronome: null });
  }
  lastSerialized = JSON.stringify(uiPreferences()); // a tela é a verdade do momento

  // 2) Favoritos (sempre disponíveis, em modo local) -------------------------------------
  const favoritesUI = createFavoritesUI({
    toggleButton: byId("favorite-button"),
    listEl: byId("favorites-list"),
    countEl: byId("favorites-count"),
    hintEl: byId("favorites-hint"),
    getConfig: getPreferences,
    applyConfig: config => applyPreferences({ ...uiPreferences(), ...config })
  });
  if (byId("favorite-button")) byId("favorite-button").hidden = false;

  // 3) Serviços remotos (só se configurado e carregável) ---------------------------------
  let services = null;
  if (isSupabaseConfigured()) {
    try {
      const [auth, profile, prefs, favs] = await Promise.all([
        import("../../backend/js/services/auth-service.js"),
        import("../../backend/js/services/profile-service.js"),
        import("../../backend/js/services/preferences-service.js"),
        import("../../backend/js/services/favorites-service.js")
      ]);
      services = { auth, profile, prefs, favs };
    } catch (err) {
      console.warn("[backend] Não foi possível carregar o Supabase (sem internet?). Modo local ativo.", err);
    }
  }

  const accountButton = byId("account-button");
  let accountUI = null;

  const hints = {
    unavailable: "Favoritos salvos apenas neste aparelho. Configure o Supabase para sincronizar entre aparelhos.",
    guest: "Você está usando favoritos locais. Entre na sua conta para sincronizá-los entre seus aparelhos.",
    signedIn: "Favoritos sincronizados com a sua conta."
  };
  favoritesUI.setHint(services ? hints.guest : hints.unavailable);

  // Aplica preferências vindas do servidor sem gerar eco (não reenvia o que acabou de receber).
  function applyRemotePreferences(prefs) {
    accidental = prefs.accidental;
    if (JSON.stringify(prefs) !== lastSerialized) {
      applying = true; // durante isto, as notificações da tela NÃO contam como edição do usuário
      try { applyPreferences(prefs); } finally { applying = false; }
    }
    // Registra o que REALMENTE ficou na tela (o metrônomo pode ter ficado de fora se estava tocando).
    lastSerialized = JSON.stringify(uiPreferences());
    prefsStore.set({ ownerId: currentUserId, dirty: false, values: prefs });
  }

  if (services) {
    sync = createSyncService({
      remote: {
        preferences: {
          fetch: services.prefs.fetchPreferences,
          save: services.prefs.savePreferences,
          subscribe: services.prefs.subscribeToPreferences
        },
        favorites: {
          fetchSince: services.favs.fetchFavoritesSince,
          upsert: services.favs.upsertFavorites,
          subscribe: services.favs.subscribeToFavorites
        }
      },
      getCurrentPreferences: uiPreferences,
      applyRemotePreferences,
      onStatus: (status, detail) => {
        if (detail) console.warn("[sync]", status, detail);
        accountUI?.setSyncStatus(status, detail);
      }
    });
  }

  // 4) Interface de conta ------------------------------------------------------------------
  if (accountButton) {
    const actions = services && {
      signIn: services.auth.signIn,
      signUp: services.auth.signUp,
      requestPasswordReset: services.auth.requestPasswordReset,
      updatePassword: services.auth.updatePassword,
      updateProfile: services.profile.updateMyProfile,
      deleteAccount: services.auth.deleteMyAccount,
      signOut: async () => {
        try { await sync.flush(); } catch { /* melhor esforço: sair é mais importante */ }
        await services.auth.signOut();
      }
    };
    accountUI = createAccountUI({
      button: accountButton,
      syncText: byId("sync-status"),
      syncDot: byId("sync-dot"),
      actions: actions || null
    });
  }

  // 5) Sessão: reage a login/logout/recuperação de senha ----------------------------------
  if (services) {
    services.auth.onAuthChange(async (event, user) => {
      if (user && user.id !== currentUserId) {
        currentUserId = user.id;
        accountUI?.setUser(user, null);
        favoritesUI.setHint(hints.signedIn);
        services.profile.getMyProfile(user.id)
          .then(p => accountUI?.setProfile(p))
          .catch(err => console.warn("[perfil] não foi possível carregar", err));
        await sync.start(user);
      } else if (!user && currentUserId) {
        currentUserId = null;
        sync.stop();
        accountUI?.setUser(null);
        favoritesUI.setHint(hints.guest);
      }
      if (event === "PASSWORD_RECOVERY") accountUI?.showRecovery();
    });
  }

  // 6) Chamado pelo app.js a CADA re-renderização --------------------------------------------
  function notifyPreferencesChange() {
    favoritesUI.refresh();
    if (applying) return;
    const prefs = uiPreferences();
    const serialized = JSON.stringify(prefs);
    if (serialized === lastSerialized) return;
    lastSerialized = serialized;
    prefsStore.set({ ownerId: currentUserId, dirty: true, values: prefs });
    sync?.scheduleSync(800); // espera o usuário parar de mexer nos controles
  }

  return { notifyPreferencesChange };
}
