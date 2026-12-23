import { parseMeter, groupStarts } from "../../theory/meter.js";

/** Motor de áudio do metrônomo. Usa o relógio do AudioContext para precisão. */
export class MetronomeAudioEngine {
  constructor({ onBeat } = {}) {
    this.audioContext = null;
    this.isPlaying = false;
    this.timerId = null;
    this.visualTimers = new Set();
    this.nextNoteTime = 0;
    this.currentBeat = 0;
    this.config = { bpm: 120, meter: "4/4", subdivision: "quarter" };
    this.onBeat = onBeat ?? (() => {});
    this.lookaheadMs = 25;
    this.scheduleAheadSeconds = 0.1;
  }

  async start() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Este navegador não oferece suporte à Web Audio API.");
    if (!this.audioContext) this.audioContext = new AudioContextClass();
    if (this.audioContext.state === "suspended") await this.audioContext.resume();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.currentBeat = 0;
    this.nextNoteTime = this.audioContext.currentTime + 0.05;
    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId !== null) window.clearInterval(this.timerId);
    this.timerId = null;
    for (const timer of this.visualTimers) window.clearTimeout(timer);
    this.visualTimers.clear();
    this.onBeat(-1, false);
  }

  updateConfig(nextConfig) {
    const meterChanged = nextConfig.meter && nextConfig.meter !== this.config.meter;
    this.config = { ...this.config, ...nextConfig };
    if (meterChanged && this.isPlaying && this.audioContext) {
      this.currentBeat = 0;
      this.nextNoteTime = this.audioContext.currentTime + 0.05;
    }
  }

  // Compasso atual já interpretado (aceita "4/4", "7/8", "7/8:2+2+3"...). Se vier algo inválido, usa 4/4.
  getMeter() {
    return parseMeter(this.config.meter) ?? parseMeter("4/4");
  }

  // Quantos "tempos" o BPM conta por compasso (nos compostos 6/8, 9/8, 12/8: um tempo = 3 colcheias).
  getBeatCount() {
    return this.getMeter().pulses;
  }

  getSubdivisionCount() {
    return ({ quarter: 1, eighth: 2, sixteenth: 4, triplet: 3 })[this.config.subdivision] ?? 1;
  }

  scheduler() {
    if (!this.audioContext || !this.isPlaying) return;
    while (this.nextNoteTime < this.audioContext.currentTime + this.scheduleAheadSeconds) {
      const beatIndex = this.currentBeat;
      const meter = this.getMeter();
      const isCompoundMeter = meter.compound;
      const starts = groupStarts(meter);
      const beatDuration = 60 / this.config.bpm;
      const subdivisionCount = this.getSubdivisionCount();

      if (isCompoundMeter) {
        // Nos compostos (6/8, 9/8, 12/8), cada pulso principal (semínima pontuada) tem três colcheias.
        // O BPM representa esses pulsos principais; os números exibidos são as colcheias.
        for (let eighth = 0; eighth < 3; eighth += 1) {
          const eighthStart = this.nextNoteTime + (beatDuration / 3) * eighth;
          for (let subdivision = 0; subdivision < subdivisionCount; subdivision += 1) {
            const noteTime = eighthStart + (beatDuration / 3 / subdivisionCount) * subdivision;
            const isMainAccent = beatIndex === 0 && eighth === 0 && subdivision === 0;
            const isSecondaryAccent = beatIndex > 0 && eighth === 0 && subdivision === 0;
            this.scheduleClick(noteTime, isMainAccent ? "strong" : isSecondaryAccent ? "medium" : "normal");
          }
          this.scheduleVisual(eighthStart, beatIndex * 3 + eighth, beatIndex === 0 && eighth === 0, beatIndex > 0 && eighth === 0);
        }
      } else {
        // Tempo 1 = acento forte. Com agrupamento (ex.: 7/8 = 2+2+3), o início de cada grupo = acento médio.
        const isAccent = beatIndex === 0;
        const isGroupStart = !isAccent && meter.groups !== null && starts.has(beatIndex);
        for (let subdivision = 0; subdivision < subdivisionCount; subdivision += 1) {
          const noteTime = this.nextNoteTime + (beatDuration / subdivisionCount) * subdivision;
          const kind = subdivision === 0 ? (isAccent ? "strong" : isGroupStart ? "medium" : "normal") : "normal";
          this.scheduleClick(noteTime, kind);
          if (subdivision === 0) this.scheduleVisual(noteTime, beatIndex, isAccent, isGroupStart);
        }
      }

      this.nextNoteTime += beatDuration;
      this.currentBeat = (this.currentBeat + 1) % this.getBeatCount();
    }
  }

  scheduleClick(time, accent = "normal") {
    const oscillator = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    const frequency = accent === "strong" ? 1450 : accent === "medium" ? 1150 : 950;
    const volume = accent === "strong" ? 0.8 : accent === "medium" ? 0.62 : 0.48;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    oscillator.connect(gain);
    gain.connect(this.audioContext.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.05);
  }

  scheduleVisual(time, beatIndex, isAccent, isSecondaryAccent = false) {
    const delay = Math.max(0, (time - this.audioContext.currentTime) * 1000);
    const timer = window.setTimeout(() => {
      this.visualTimers.delete(timer);
      if (this.isPlaying) this.onBeat(beatIndex, isAccent, isSecondaryAccent);
    }, delay);
    this.visualTimers.add(timer);
  }
}
