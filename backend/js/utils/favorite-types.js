// Registro dos TIPOS de favorito. Para suportar um novo conteúdo (acorde, progressão...)
// basta registrar um novo tipo aqui — o banco e o serviço de sincronização não mudam.
//
// Cada tipo sabe: construir o favorito a partir do estado atual (build),
// validar um payload vindo do servidor/cache antes de aplicá-lo (parse)
// e descrevê-lo na lista (describe).
import { SCALES } from "../../../frontend/js/data/scales-data.js";
import { TUNINGS } from "../../../frontend/js/data/tunings.js";
import { normalizePreferences } from "./validators.js";

export const FAVORITE_TYPES = {
  scale: {
    label: "Escala",

    /** config = { root, scaleId, tuningId, fretCount } → { type, key, title, payload } | null */
    build(config) {
      const c = normalizePreferences(config);
      if (c.scaleId === "all") return null; // "Todas as notas" não é uma escala favoritável
      return {
        type: "scale",
        key: `${c.root}:${c.scaleId}:${c.tuningId}`,
        title: `${c.root} ${SCALES[c.scaleId].name}`,
        payload: { root: c.root, scaleId: c.scaleId, tuningId: c.tuningId, fretCount: c.fretCount }
      };
    },

    /** Valida o payload; devolve a config aplicável ou null se estiver adulterado/obsoleto. */
    parse(payload) {
      const c = normalizePreferences(payload);
      const raw = payload ?? {};
      if (c.root !== raw.root || c.scaleId !== raw.scaleId || c.tuningId !== raw.tuningId) return null;
      if (c.scaleId === "all") return null;
      return { root: c.root, scaleId: c.scaleId, tuningId: c.tuningId, fretCount: c.fretCount };
    },

    describe(record) {
      const config = this.parse(record.payload);
      if (!config) return null;
      return `${TUNINGS[config.tuningId].label} · ${config.fretCount} casas`;
    }
  }
};

export function getFavoriteType(type) {
  return Object.hasOwn(FAVORITE_TYPES, type) ? FAVORITE_TYPES[type] : null;
}
