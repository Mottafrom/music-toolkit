// Compassos do metrônomo: "4/4", "7/8", ou com agrupamento "7/8:2+2+3".
//
// Formato:  NUMERADOR/DENOMINADOR  e, opcionalmente, ":" + grupos separados por "+".
//   • numerador   1 a 32  (quantos tempos há no compasso)
//   • denominador 2, 4, 8 ou 16 (qual figura é "um tempo": 4 = semínima, 8 = colcheia...)
//   • grupos      como o compasso é "contado" (7/8 = 2+2+3). O 1º tempo de cada grupo é acentuado.
//
// O BPM vale para a figura do denominador. Exceção: 6/8, 9/8 e 12/8 SEM grupos são
// "compostos" (pulsos de 3 colcheias), então o BPM vale para a semínima pontuada.

export const DENOMINATORS = Object.freeze([2, 4, 8, 16]);
export const MAX_NUMERATOR = 32;

const METER_PATTERN = /^(\d{1,2})\/(\d{1,2})(?::(\d{1,2}(?:\+\d{1,2})+))?$/;

/** "7/8:2+2+3" -> objeto, ou null se for inválido (nunca lança erro). */
export function parseMeter(value) {
  if (typeof value !== "string") return null;
  const match = value.match(METER_PATTERN);
  if (!match) return null;
  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  if (numerator < 1 || numerator > MAX_NUMERATOR || !DENOMINATORS.includes(denominator)) return null;

  let groups = null;
  if (match[3]) {
    groups = match[3].split("+").map(Number);
    const sum = groups.reduce((total, size) => total + size, 0);
    if (groups.some(size => size < 1) || sum !== numerator) return null;
  }

  const compound = !groups && denominator === 8 && numerator >= 6 && numerator % 3 === 0;
  return {
    numerator,
    denominator,
    groups,
    compound,
    pulses: compound ? numerator / 3 : numerator, // quantos "tempos" o BPM conta por compasso
    canonical: formatMeter({ numerator, denominator, groups })
  };
}

export function formatMeter({ numerator, denominator, groups }) {
  return `${numerator}/${denominator}${groups ? ":" + groups.join("+") : ""}`;
}

/** Posições (0, 2, 4...) onde começa cada grupo. Sem grupos: só o tempo 1. */
export function groupStarts(meter) {
  const starts = new Set([0]);
  if (meter.groups) {
    let position = 0;
    for (const size of meter.groups) { starts.add(position); position += size; }
  }
  return starts;
}

/** Texto amigável: "7/8 (2+2+3)". */
export function describeMeter(meter) {
  return `${meter.numerator}/${meter.denominator}${meter.groups ? ` (${meter.groups.join("+")})` : ""}`;
}

const FIGURES = ["Mínimas", "Semínimas", "Colcheias", "Semicolcheias", "Fusas", "Semifusas"];

/** Nomes da lista "Subdivisão": dependem da figura que recebe o clique. */
export function subdivisionLabels(meter) {
  // Compostos clicam a cada colcheia; os demais, a cada figura do denominador.
  const base = meter.compound ? 2 : { 2: 0, 4: 1, 8: 2, 16: 3 }[meter.denominator];
  return {
    quarter: FIGURES[base],
    eighth: FIGURES[Math.min(base + 1, FIGURES.length - 1)],
    sixteenth: FIGURES[Math.min(base + 2, FIGURES.length - 1)],
    triplet: "Tercinas"
  };
}

/** Lê o texto dos grupos digitado pelo usuário ("2 2 3", "2,2,3", "2+2+3") e devolve "2+2+3" ou "". */
export function cleanGroupsText(text) {
  return String(text ?? "").trim().replace(/[\s,;+]+/g, "+").replace(/^\+|\+$/g, "");
}
