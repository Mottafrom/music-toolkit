// Visual do braço (Madeira/Simples e bolinhas das casas).
// Fica salvo SÓ NESTE APARELHO (localStorage), não vai para a conta: é gosto de cada tela.
// Tudo em try/catch porque o navegador pode bloquear o localStorage (janela privada, por exemplo).

const KEY = "music-toolkit:view";
export const BOARD_STYLES = Object.freeze(["wood", "simple"]);
export const DEFAULT_VIEW = Object.freeze({ boardStyle: "wood", showDots: false });

export function loadViewSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      boardStyle: BOARD_STYLES.includes(raw?.boardStyle) ? raw.boardStyle : DEFAULT_VIEW.boardStyle,
      showDots: raw?.showDots === true
    };
  } catch {
    return { ...DEFAULT_VIEW };
  }
}

export function saveViewSettings(view) {
  try { localStorage.setItem(KEY, JSON.stringify(view)); } catch { /* sem armazenamento: segue sem salvar */ }
}
