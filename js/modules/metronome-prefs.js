// Ponte entre o METRÔNOMO e o sistema de preferências (backend).
//
// O metrônomo (js/modules/metronome/) NÃO foi alterado. Esta ponte usa só a tela dele:
//   • LER:     lê os valores dos controles (#metronome-bpm, -meter, -subdivision);
//   • APLICAR: preenche os controles e dispara os MESMOS eventos que o usuário dispararia
//              ("input" / "change"), então o código do metrônomo atualiza áudio, indicadores
//              e o próprio localStorage dele sozinho;
//   • OBSERVAR: escuta esses controles para avisar quando algo mudou.
// Sem nenhum DOM do metrônomo na página, tudo vira "não faz nada" (sem erro).
import { DEFAULT_METRONOME } from "../config/defaults.js";

const byId = id => document.getElementById(id);

function controls() {
  const bpm = byId("metronome-bpm");
  const meter = byId("metronome-meter");
  const subdivision = byId("metronome-subdivision");
  if (!bpm || !meter || !subdivision) return null;
  return { bpm, meter, subdivision, tap: byId("metronome-tap") };
}

export function readMetronomeSettings() {
  const el = controls();
  if (!el) return { ...DEFAULT_METRONOME };
  return { bpm: Number(el.bpm.value), meter: el.meter.value, subdivision: el.subdivision.value };
}

/** O botão ganha a classe "is-playing" enquanto o metrônomo toca (veja metronome/index.js). */
export function isMetronomePlaying() {
  return Boolean(byId("metronome-start")?.classList.contains("is-playing"));
}

// Seleciona o compasso na lista. Se não houver um pronto igual, usa a opção "Personalizado"
// (marcada com data-custom no HTML), que passa a valer exatamente esse compasso.
function selectMeter(select, meter) {
  const preset = [...select.options].find(option => !("custom" in option.dataset) && option.value === meter);
  if (preset) { select.value = preset.value; return true; }
  const custom = select.querySelector("option[data-custom]");
  if (!custom) return false;
  custom.value = meter;
  custom.selected = true;
  return true;
}

/**
 * Aplica configurações vindas de fora (outro aparelho, favorito...).
 * - Só mexe no que realmente mudou (evita reiniciar compasso à toa).
 * - Não altera nada enquanto o metrônomo está tocando: mudar andamento/compasso no meio
 *   da prática seria desagradável. Devolve false nesse caso (será aplicado numa próxima sincronização).
 */
export function applyMetronomeSettings(settings) {
  const el = controls();
  if (!el || !settings) return false;
  if (isMetronomePlaying()) return false;

  const current = readMetronomeSettings();
  if (settings.bpm !== current.bpm) {
    el.bpm.value = String(settings.bpm);
    el.bpm.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (settings.meter !== current.meter) {
    if (selectMeter(el.meter, settings.meter)) el.meter.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (settings.subdivision !== current.subdivision) {
    el.subdivision.value = settings.subdivision;
    el.subdivision.dispatchEvent(new Event("change", { bubbles: true }));
  }
  return true;
}

/** Chama onChange quando o usuário mexe no metrônomo. Chame DEPOIS de initMetronome(). */
export function watchMetronome(onChange) {
  const el = controls();
  if (!el) return;
  el.bpm.addEventListener("input", onChange);
  el.meter.addEventListener("change", onChange);
  el.subdivision.addEventListener("change", onChange);
  // O Tap Tempo muda o BPM por código, sem disparar "input": escutamos o clique também.
  el.tap?.addEventListener("click", onChange);
}
