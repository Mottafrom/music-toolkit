import { MetronomeAudioEngine } from "./audio-engine.js";

const STORAGE_KEY = "music-toolkit-metronome-settings";
const DEFAULT_SETTINGS = { bpm: 120, meter: "4/4", subdivision: "quarter" };

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...DEFAULT_SETTINGS, ...(saved ?? {}) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); }
  catch (error) { console.warn("Não foi possível salvar as preferências do metrônomo.", error); }
}

export function initMetronome() {
  const launcher = document.querySelector("#metronome-launcher");
  const panel = document.querySelector("#metronome-panel");
  const closeButton = document.querySelector("#metronome-close");
  const bpmInput = document.querySelector("#metronome-bpm");
  const bpmOutput = document.querySelector("#metronome-bpm-output");
  const meterSelect = document.querySelector("#metronome-meter");
  const subdivisionSelect = document.querySelector("#metronome-subdivision");
  const startButton = document.querySelector("#metronome-start");
  const tapButton = document.querySelector("#metronome-tap");
  const beatsContainer = document.querySelector("#metronome-beats");
  const stageNote = document.querySelector("#metronome-stage-note");

  if (![launcher, panel, closeButton, bpmInput, bpmOutput, meterSelect, subdivisionSelect, startButton, tapButton, beatsContainer].every(Boolean)) {
    console.warn("Metrônomo: não foi possível encontrar todos os elementos da interface.");
    return;
  }

  const settings = loadSettings();
  bpmInput.value = String(Math.min(240, Math.max(40, Number(settings.bpm) || 120)));
  meterSelect.value = settings.meter;
  subdivisionSelect.value = settings.subdivision;
  bpmOutput.value = bpmInput.value;
  bpmOutput.textContent = bpmInput.value;

  function updateBeatIndicators(meter) {
    const count = meter === "6/8" ? 6 : Number(meter.split("/")[0]);
    beatsContainer.innerHTML = Array.from({ length: count }, (_, index) =>
      `<span class="metronome-beat${index === 0 ? "" : ""}" data-beat="${index}">${index + 1}</span>`
    ).join("");
    beatsContainer.setAttribute("aria-label", `${count} batidas visuais no compasso ${meter}`);
  }

  function getConfig() {
    return { bpm: Number(bpmInput.value), meter: meterSelect.value, subdivision: subdivisionSelect.value };
  }

  function persistSettings() { saveSettings(getConfig()); }

  function showBeat(index, isAccent = false, isSecondaryAccent = false) {
    beatsContainer.querySelectorAll(".metronome-beat").forEach((beat, beatIndex) => {
      beat.classList.toggle("active", beatIndex === index);
      beat.classList.toggle("accent", beatIndex === index && isAccent);
      beat.classList.toggle("secondary-accent", beatIndex === index && isSecondaryAccent);
    });
  }

  const engine = new MetronomeAudioEngine({ onBeat: showBeat });
  engine.updateConfig(getConfig());
  updateBeatIndicators(meterSelect.value);
  updateMeterHelp(meterSelect.value);

  function updateMeterHelp(meter) {
    const isSixEight = meter === "6/8";
    const labels = isSixEight
      ? { quarter: "Colcheias", eighth: "Semicolcheias", sixteenth: "Fusas", triplet: "Tercinas" }
      : { quarter: "Semínimas", eighth: "Colcheias", sixteenth: "Semicolcheias", triplet: "Tercinas" };
    [...subdivisionSelect.options].forEach(option => {
      if (labels[option.value]) option.textContent = labels[option.value];
    });
    if (!stageNote) return;
    stageNote.textContent = isSixEight
      ? "6/8: conte 1–2–3, 4–5–6. Os pulsos principais são 1 e 4; o BPM indica esses dois pulsos."
      : "Pronto para começar. O primeiro tempo de cada compasso recebe o acento.";
  }

  function setPanelOpen(isOpen) {
    if (!isOpen) engine.stop();
    panel.hidden = !isOpen;
    launcher.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) closeButton.focus();
    else launcher.focus();
    if (!isOpen) {
      startButton.textContent = "▶ Iniciar";
      startButton.classList.remove("is-playing");
      if (stageNote) stageNote.textContent = "O metrônomo está parado.";
    }
  }

  async function togglePlayback() {
    if (engine.isPlaying) {
      engine.stop();
      startButton.textContent = "▶ Iniciar";
      startButton.classList.remove("is-playing");
      if (stageNote) stageNote.textContent = "Metrônomo pausado.";
      return;
    }
    try {
      await engine.start();
      startButton.textContent = "Ⅱ Pausar";
      startButton.classList.add("is-playing");
      if (stageNote) stageNote.textContent = "Metrônomo em execução. Fechar o painel interrompe o áudio.";
    } catch (error) {
      if (stageNote) stageNote.textContent = error.message || "Não foi possível iniciar o áudio.";
    }
  }

  launcher.addEventListener("click", () => setPanelOpen(panel.hidden));
  closeButton.addEventListener("click", () => setPanelOpen(false));
  startButton.addEventListener("click", togglePlayback);

  bpmInput.addEventListener("input", () => {
    bpmOutput.value = bpmInput.value;
    bpmOutput.textContent = bpmInput.value;
    engine.updateConfig({ bpm: Number(bpmInput.value) });
    persistSettings();
  });

  meterSelect.addEventListener("change", () => {
    updateBeatIndicators(meterSelect.value);
    updateMeterHelp(meterSelect.value);
    engine.updateConfig({ meter: meterSelect.value });
    persistSettings();
  });

  subdivisionSelect.addEventListener("change", () => {
    engine.updateConfig({ subdivision: subdivisionSelect.value });
    persistSettings();
  });

  const tapTimes = [];
  tapButton.addEventListener("click", () => {
    const now = performance.now();
    if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes.length = 0;
    tapTimes.push(now);
    if (tapTimes.length > 5) tapTimes.shift();
    if (tapTimes.length >= 2) {
      const intervals = tapTimes.slice(1).map((time, index) => time - tapTimes[index]);
      const average = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
      const bpm = Math.min(240, Math.max(40, Math.round(60000 / average)));
      bpmInput.value = String(bpm);
      bpmOutput.value = String(bpm);
      bpmOutput.textContent = String(bpm);
      engine.updateConfig({ bpm });
      persistSettings();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) setPanelOpen(false);
  });
}
