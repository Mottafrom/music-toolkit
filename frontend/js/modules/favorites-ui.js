// Interface de favoritos: botão "☆ Favoritar" e a lista "Meus favoritos".
// Conversa SOMENTE com o cache local (favorites-store); a sincronização acontece por baixo.
// Todo texto vindo de dados (título, tipo) entra via textContent — nunca innerHTML —
// para que um favorito adulterado não consiga injetar HTML/script.
import * as store from "../../../backend/js/services/favorites-store.js";
import { FAVORITE_TYPES, getFavoriteType } from "../../../backend/js/utils/favorite-types.js";

export function createFavoritesUI({ toggleButton, listEl, countEl, hintEl, getConfig, applyConfig }) {
  const currentFavorite = () => FAVORITE_TYPES.scale.build(getConfig());

  function setHint(text) {
    if (hintEl) hintEl.textContent = text;
  }

  function refreshButton() {
    if (!toggleButton) return;
    const fav = currentFavorite();
    if (!fav) {
      toggleButton.disabled = true;
      toggleButton.textContent = "☆ Favoritar";
      toggleButton.setAttribute("aria-pressed", "false");
      toggleButton.title = "Escolha uma escala para poder favoritar";
      return;
    }
    const active = store.isFavorite(fav.type, fav.key);
    toggleButton.disabled = false;
    toggleButton.textContent = active ? "★ Favoritado" : "☆ Favoritar";
    toggleButton.setAttribute("aria-pressed", String(active));
    toggleButton.title = active ? "Remover esta configuração dos favoritos" : "Salvar esta configuração nos favoritos";
  }

  function buildItem(item) {
    const type = getFavoriteType(item.type);
    const config = type?.parse(item.payload) ?? null;

    const li = document.createElement("li");
    li.className = "favorite-item";

    const info = document.createElement("div");
    info.className = "favorite-info";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const meta = document.createElement("small");
    meta.textContent = type && config
      ? `${type.label} · ${type.describe(item)}`
      : "Conteúdo de um tipo não suportado nesta versão";
    info.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "favorite-actions";
    if (config) {
      const apply = document.createElement("button");
      apply.type = "button";
      apply.className = "mini-button";
      apply.textContent = "Aplicar";
      apply.setAttribute("aria-label", `Aplicar ${item.title}`);
      apply.addEventListener("click", () => applyConfig(config));
      actions.append(apply);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "mini-button danger";
    remove.textContent = "Remover";
    remove.setAttribute("aria-label", `Remover ${item.title} dos favoritos`);
    remove.addEventListener("click", () => store.removeFavorite(item.type, item.key));
    actions.append(remove);

    li.append(info, actions);
    return li;
  }

  function render() {
    const items = store.listFavorites();
    if (countEl) countEl.textContent = `${items.length} ${items.length === 1 ? "item" : "itens"}`;
    if (!listEl) return;
    listEl.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "favorites-empty muted-copy";
      empty.textContent = "Nenhum favorito ainda. Escolha uma escala e clique em “☆ Favoritar”.";
      listEl.append(empty);
      return;
    }
    listEl.append(...items.map(buildItem));
  }

  toggleButton?.addEventListener("click", () => {
    const fav = currentFavorite();
    if (!fav) return;
    if (store.isFavorite(fav.type, fav.key)) {
      store.removeFavorite(fav.type, fav.key);
      return;
    }
    const result = store.addFavorite(fav);
    if (!result.ok) setHint("Você atingiu o limite de 500 favoritos. Remova algum para adicionar outro.");
  });

  store.subscribe(() => { render(); refreshButton(); });
  render();
  refreshButton();

  return { refresh: refreshButton, render, setHint };
}
