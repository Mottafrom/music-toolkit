import { MetronomeAudioEngine } from "./audio-engine.js";
import { parseMeter, formatMeter, cleanGroupsText, subdivisionLabels, describeMeter } from "../../theory/meter.js";
import { METRONOME_LIMITS } from "../../config/defaults.js";

const STORAGE_KEY = "music-toolkit-metronome-settings";
const BALLOON_KEY = "music-toolkit-metronome-balloon";
const DEFAULT_SETTINGS = { bpm: 120, meter: "4/4", subdivision: "quarter" };
const { bpmMin, bpmMax } = METRONOME_LIMITS;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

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

function loadBalloonPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(BALLOON_KEY));
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) return saved;
  } catch { /* sem posição salva: usa o canto */ }
  return null;
}

function saveBalloonPosition(position) {
  try { localStorage.setItem(BALLOON_KEY, JSON.stringify(position)); } catch { /* ignora */ }
}

export function initMetronome() {
  const widget = document.querySelector("#metronome-widget");
  const launcher = document.querySelector("#metronome-launcher");
  const panel = document.querySelector("#metronome-panel");
  const closeButton = document.querySelector("#metronome-close");
  const minimizeButton = document.querySelector("#metronome-minimize");
  const bpmInput = document.querySelector("#metronome-bpm");
  const bpmOutput = document.querySelector("#metronome-bpm-output");
  const bpmMinus = document.querySelector("#metronome-bpm-minus");
  const bpmPlus = document.querySelector("#metronome-bpm-plus");
  const meterSelect = document.querySelector("#metronome-meter");
  const customOption = document.querySelector("#metronome-meter-custom");
  const customBox = document.querySelector("#metronome-custom");
  const numeratorInput = document.querySelector("#metronome-numerator");
  const denominatorSelect = document.querySelector("#metronome-denominator");
  const groupsInput = document.querySelector("#metronome-groups");
  const customError = document.querySelector("#metronome-custom-error");
  const subdivisionSelect = document.querySelector("#metronome-subdivision");
  const startButton = document.querySelector("#metronome-start");
  const tapButton = document.querySelector("#metronome-tap");
  const beatsContainer = document.querySelector("#metronome-beats");
  const stageNote = document.querySelector("#metronome-stage-note");
  const balloon = document.querySelector("#metronome-balloon");
  const balloonBeats = document.querySelector("#metronome-balloon-beats");
  const balloonExpand = document.querySelector("#metronome-balloon-expand");

  if (![widget, launcher, panel, closeButton, bpmInput, bpmOutput, meterSelect, subdivisionSelect, startButton, tapButton, beatsContainer].every(Boolean)) {
    console.warn("Metrônomo: não foi possível encontrar todos os elementos da interface.");
    return;
  }
  const hasCustomMeter = Boolean(customOption && customBox && numeratorInput && denominatorSelect && groupsInput);
  const hasBalloon = Boolean(minimizeButton && balloon && balloonBeats && balloonExpand);

  // ---------- Estado inicial (o que estava salvo neste aparelho) ----------
  const settings = loadSettings();
  bpmInput.min = String(bpmMin);
  bpmInput.max = String(bpmMax);
  setBpmDisplay(clamp(Math.round(Number(settings.bpm)) || DEFAULT_SETTINGS.bpm, bpmMin, bpmMax));
  setMeterValue(parseMeter(settings.meter)?.canonical ?? DEFAULT_SETTINGS.meter);
  subdivisionSelect.value = settings.subdivision;

  function setBpmDisplay(bpm) {
    bpmInput.value = String(bpm);
    bpmOutput.value = String(bpm);
    bpmOutput.textContent = String(bpm);
  }

  // Seleciona o compasso na lista. Se não for um dos prontos, usa a opção "Personalizado".
  function setMeterValue(meterString) {
    const preset = [...meterSelect.options].find(option => option !== customOption && option.value === meterString);
    if (preset) {
      meterSelect.value = preset.value;
    } else if (hasCustomMeter) {
      customOption.value = meterString;
      customOption.selected = true;
    } else {
      meterSelect.value = DEFAULT_SETTINGS.meter;
    }
  }

  function fillCustomFields(meter) {
    numeratorInput.value = String(meter.numerator);
    denominatorSelect.value = String(meter.denominator);
    groupsInput.value = meter.groups ? meter.groups.join("+") : "";
  }

  const isCustomSelected = () => hasCustomMeter && meterSelect.selectedOptions[0] === customOption;

  // ---------- Indicadores de batida (painel e balão) ----------
  function currentMeter() {
    return parseMeter(meterSelect.value) ?? parseMeter(DEFAULT_SETTINGS.meter);
  }

  function updateBeatIndicators(meter) {
    const count = meter.numerator;
    const build = extraClass => Array.from({ length: count }, (_, index) =>
      `<span class="metronome-beat${extraClass}" data-beat="${index}">${extraClass ? "" : index + 1}</span>`
    ).join("");
    beatsContainer.innerHTML = build("");
    beatsContainer.dataset.count = count > 12 ? "many" : count > 6 ? "some" : "few";
    beatsContainer.setAttribute("aria-label", `${count} batidas visuais no compasso ${describeMeter(meter)}`);
    if (balloonBeats) {
      balloonBeats.innerHTML = build(" mini");
      balloonBeats.dataset.count = count > 12 ? "many" : count > 6 ? "some" : "few";
    }
  }

  function showBeat(index, isAccent = false, isSecondaryAccent = false) {
    for (const container of [beatsContainer, balloonBeats]) {
      container?.querySelectorAll(".metronome-beat").forEach((beat, beatIndex) => {
        beat.classList.toggle("active", beatIndex === index);
        beat.classList.toggle("accent", beatIndex === index && isAccent);
        beat.classList.toggle("secondary-accent", beatIndex === index && isSecondaryAccent);
      });
    }
  }

  function getConfig() {
    return { bpm: Number(bpmInput.value), meter: meterSelect.value, subdivision: subdivisionSelect.value };
  }

  function persistSettings() { saveSettings(getConfig()); }

  const engine = new MetronomeAudioEngine({ onBeat: showBeat });

  function updateMeterHelp(meter) {
    const labels = subdivisionLabels(meter);
    [...subdivisionSelect.options].forEach(option => {
      if (labels[option.value]) option.textContent = labels[option.value];
    });
    if (!stageNote) return;
    if (meter.compound) {
      stageNote.textContent = `${describeMeter(meter)}: os pulsos principais são ${Array.from({ length: meter.pulses }, (_, i) => i * 3 + 1).join(", ")}; o BPM indica esses pulsos.`;
    } else if (meter.groups) {
      stageNote.textContent = `${describeMeter(meter)}: o BPM conta cada tempo; o início de cada grupo é acentuado.`;
    } else {
      stageNote.textContent = "Pronto para começar. O primeiro tempo de cada compasso recebe o acento.";
    }
  }

  function refreshMeter() {
    const meter = currentMeter();
    updateBeatIndicators(meter);
    updateMeterHelp(meter);
    engine.updateConfig({ meter: meter.canonical });
  }

  engine.updateConfig(getConfig());
  if (isCustomSelected()) fillCustomFields(currentMeter());
  if (hasCustomMeter) customBox.hidden = !isCustomSelected();
  refreshMeter();

  // ---------- Painel: abrir, fechar, minimizar em balão ----------
  // Três modos: "closed" (só o botão), "open" (painel) e "balloon" (bolinha arrastável com o pulso).
  let mode = "closed";

  function resetPlayButton(message) {
    startButton.textContent = "▶ Iniciar";
    startButton.classList.remove("is-playing");
    if (stageNote) stageNote.textContent = message;
  }

  function setMode(next) {
    if (next === "closed") {
      engine.stop();
      resetPlayButton("O metrônomo está parado.");
    }
    mode = next;
    panel.hidden = next !== "open";
    widget.hidden = next === "balloon"; // no balão, o botão "Metrônomo" some
    if (balloon) balloon.hidden = next !== "balloon";
    launcher.setAttribute("aria-expanded", String(next === "open"));
    if (next === "open") closeButton.focus();
    else if (next === "closed") launcher.focus();
    else if (next === "balloon") { placeBalloon(); balloonExpand?.focus(); }
  }

  async function togglePlayback() {
    if (engine.isPlaying) {
      engine.stop();
      resetPlayButton("Metrônomo pausado.");
      return;
    }
    try {
      await engine.start();
      startButton.textContent = "Ⅱ Pausar";
      startButton.classList.add("is-playing");
      if (stageNote) stageNote.textContent = "Metrônomo em execução. Fechar o painel interrompe o áudio; minimizar mantém o som.";
    } catch (error) {
      if (stageNote) stageNote.textContent = error.message || "Não foi possível iniciar o áudio.";
    }
  }

  launcher.addEventListener("click", () => setMode(mode === "open" ? "closed" : "open"));
  closeButton.addEventListener("click", () => setMode("closed"));
  minimizeButton?.addEventListener("click", () => setMode("balloon"));
  balloonExpand?.addEventListener("click", () => setMode("open"));
  startButton.addEventListener("click", togglePlayback);

  // ---------- Velocidade ----------
  function applyBpm(bpm) {
    setBpmDisplay(clamp(Math.round(bpm), bpmMin, bpmMax));
    engine.updateConfig({ bpm: Number(bpmInput.value) });
    persistSettings();
  }

  bpmInput.addEventListener("input", () => applyBpm(Number(bpmInput.value)));

  // Botões − e +: 1 BPM por clique (10 com Shift). Disparam "input" como o controle deslizante.
  for (const [button, direction] of [[bpmMinus, -1], [bpmPlus, 1]]) {
    button?.addEventListener("click", event => {
      bpmInput.value = String(clamp(Number(bpmInput.value) + direction * (event.shiftKey ? 10 : 1), bpmMin, bpmMax));
      bpmInput.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  // ---------- Compasso ----------
  let internalChange = false; // true quando o próprio metrônomo dispara o "change" (não recarregar os campos)

  meterSelect.addEventListener("change", () => {
    if (hasCustomMeter) {
      customBox.hidden = !isCustomSelected();
      if (isCustomSelected() && !internalChange) {
        const known = parseMeter(customOption.value); // valor guardado ou vindo de outro aparelho
        if (known) { fillCustomFields(known); showCustomError(""); }
        else applyCustomFields();
      }
    }
    refreshMeter();
    persistSettings();
  });

  function showCustomError(message) {
    if (!customError) return;
    customError.textContent = message;
    customError.hidden = !message;
  }

  // Lê numerador, denominador e grupos; se for válido, vira o compasso atual.
  function applyCustomFields() {
    const numerator = Math.round(Number(numeratorInput.value));
    const groups = cleanGroupsText(groupsInput.value);
    const meter = parseMeter(`${numerator}/${denominatorSelect.value}${groups ? ":" + groups : ""}`);
    if (!meter) {
      const known = Number.isFinite(numerator) && numerator >= 1 && numerator <= 32;
      showCustomError(known && groups
        ? `Os grupos precisam somar ${numerator} (ex.: ${numerator === 7 ? "2+2+3" : "3+" + (numerator - 3 > 0 ? numerator - 3 : 1)}).`
        : "Use de 1 a 32 tempos e grupos no formato 2+2+3.");
      return false;
    }
    showCustomError("");
    customOption.value = formatMeter(meter);
    customOption.selected = true;
    internalChange = true;
    try { meterSelect.dispatchEvent(new Event("change", { bubbles: true })); } // avisa o backend também
    finally { internalChange = false; }
    return true;
  }

  if (hasCustomMeter) {
    [numeratorInput, groupsInput].forEach(input => input.addEventListener("input", applyCustomFields));
    denominatorSelect.addEventListener("change", applyCustomFields);
  }

  subdivisionSelect.addEventListener("change", () => {
    engine.updateConfig({ subdivision: subdivisionSelect.value });
    persistSettings();
  });

  // ---------- Tap Tempo ----------
  const tapTimes = [];
  tapButton.addEventListener("click", () => {
    const now = performance.now();
    if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes.length = 0;
    tapTimes.push(now);
    if (tapTimes.length > 5) tapTimes.shift();
    if (tapTimes.length >= 2) {
      const intervals = tapTimes.slice(1).map((time, index) => time - tapTimes[index]);
      const average = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
      applyBpm(60000 / average);
    }
  });

  // ---------- Balão: arrastar de um canto a outro ----------
  function placeBalloon(x, y) {
    const saved = x === undefined ? loadBalloonPosition() : { x, y };
    const width = balloon.offsetWidth;
    const height = balloon.offsetHeight;
    const margin = 8;
    const left = saved ? saved.x : window.innerWidth - width - 25; // 1ª vez: canto inferior direito
    const top = saved ? saved.y : window.innerHeight - height - 25;
    const position = {
      x: clamp(left, margin, Math.max(margin, window.innerWidth - width - margin)),
      y: clamp(top, margin, Math.max(margin, window.innerHeight - height - margin))
    };
    balloon.style.left = `${position.x}px`;
    balloon.style.top = `${position.y}px`;
    return position;
  }

  if (hasBalloon) {
    let drag = null;

    balloon.addEventListener("pointerdown", event => {
      if (event.button > 0 || event.target.closest("button")) return;
      const rect = balloon.getBoundingClientRect();
      drag = { pointerId: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
      balloon.setPointerCapture(event.pointerId);
      balloon.classList.add("is-dragging");
    });

    balloon.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      placeBalloon(event.clientX - drag.dx, event.clientY - drag.dy);
    });

    const endDrag = event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      drag = null;
      balloon.classList.remove("is-dragging");
      saveBalloonPosition({ x: parseFloat(balloon.style.left), y: parseFloat(balloon.style.top) });
    };
    balloon.addEventListener("pointerup", endDrag);
    balloon.addEventListener("pointercancel", endDrag);

    // Teclado: setas movem o balão (Shift = passo maior).
    balloon.addEventListener("keydown", event => {
      const step = event.shiftKey ? 48 : 12;
      const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
      if (!move) return;
      event.preventDefault();
      const position = placeBalloon(parseFloat(balloon.style.left) + move[0], parseFloat(balloon.style.top) + move[1]);
      saveBalloonPosition(position);
    });

    // Se a janela encolher, o balão não pode ficar fora da tela.
    window.addEventListener("resize", () => {
      if (mode === "balloon") placeBalloon(parseFloat(balloon.style.left), parseFloat(balloon.style.top));
    });
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && mode === "open") setMode("closed");
  });
}
