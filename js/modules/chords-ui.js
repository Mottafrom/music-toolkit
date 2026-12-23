// Tela de acordes: (1) "ACORDE" nos detalhes da seleção e (2) painel do campo harmônico.
// Os textos entram na tela com textContent (nunca innerHTML).
import { identifyChords, buildHarmonicField } from "../theory/chords.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * @param {object} els  elementos da página
 * @param {() => void} onHighlightChange  chamado quando o usuário liga/desliga o destaque de um acorde no braço
 */
export function createChordsUI({ chordName, chordDetail, harmonicTitle, harmonicHint, harmonicGrid, clearHighlightButton }, onHighlightChange) {
  let highlight = null; // { key, notes: Set<string> }

  clearHighlightButton?.addEventListener("click", () => {
    highlight = null;
    onHighlightChange();
  });

  function renderChordResult({ notes, bass, mode }) {
    const distinct = new Set(notes);
    if (distinct.size < 2) {
      chordName.textContent = "—";
      chordDetail.textContent = "Escolha o modo de seleção Múltipla e clique em 3 ou mais notas para descobrir o acorde.";
      return;
    }
    const found = identifyChords(notes, bass, mode);
    if (!found.length) {
      chordName.textContent = "Sem nome conhecido";
      chordDetail.textContent = distinct.size < 3
        ? "Com 2 notas só reconheço o power chord (fundamental + quinta). Selecione mais uma nota."
        : "Nenhum acorde da minha lista tem exatamente essas notas.";
      return;
    }
    const [best, ...others] = found;
    chordName.textContent = best.name;
    const alternatives = others.slice(0, 3).map(c => c.name);
    chordDetail.textContent = `${best.typeName} · ${best.noteNames.join(" · ")}`
      + (alternatives.length ? ` · Também pode ser: ${alternatives.join(", ")}` : "");
  }

  function toggleHighlight(key, notes) {
    highlight = highlight?.key === key ? null : { key, notes: new Set(notes) };
    onHighlightChange();
  }

  function renderHarmonicField({ root, scaleId, definition, mode, speller }) {
    harmonicGrid.replaceChildren();
    harmonicTitle.textContent = `Campo harmônico de ${speller.root} ${definition.name}`;
    const field = buildHarmonicField(root, definition, mode);
    if (!field) {
      harmonicHint.textContent = scaleId === "all"
        ? "Escolha uma escala para ver os acordes que ela forma."
        : "O campo harmônico é montado com escalas de 7 notas (como Maior, Menor e os modos). Esta escala tem outro número de notas.";
      return;
    }
    harmonicHint.textContent = "Clique em um acorde para destacar suas notas no braço. Clique de novo para desligar.";

    for (const degree of field) {
      const card = el("article", "harmonic-card");
      card.append(el("span", "harmonic-roman", degree.roman));
      for (const [kind, chord, label] of [["triad", degree.triad, "Tríade"], ["seventh", degree.seventh, "Com sétima"]]) {
        const key = `${root}|${scaleId}|${degree.degree}|${kind}`;
        const button = el("button", `harmonic-chord ${kind}`);
        button.type = "button";
        button.setAttribute("aria-pressed", String(highlight?.key === key));
        button.setAttribute("aria-label", `${label}: ${chord.name ?? "sem nome"}, notas ${chord.noteNames.join(", ")}`);
        button.append(el("strong", "", chord.name ?? "?"), el("small", "", chord.noteNames.join(" · ")));
        button.addEventListener("click", () => toggleHighlight(key, chord.notes));
        card.append(button);
      }
      harmonicGrid.append(card);
    }
  }

  return {
    /** Atualiza tudo. Devolve as notas destacadas no braço (ou null). */
    update({ root, scaleId, definition, mode, speller, selection }) {
      if (highlight && !highlight.key.startsWith(`${root}|${scaleId}|`)) highlight = null; // mudou a escala: destaque some
      renderChordResult({ notes: selection.notes, bass: selection.bass, mode });
      renderHarmonicField({ root, scaleId, definition, mode, speller });
      if (clearHighlightButton) clearHighlightButton.hidden = !highlight;
      return highlight ? highlight.notes : null;
    }
  };
}
