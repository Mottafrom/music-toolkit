// Preferências no servidor (tabela public.user_preferences, 1 linha por usuário).
import { supabase } from "./supabase-client.js";

// As configurações de ferramentas (ex.: metrônomo) ficam na coluna "extra" (jsonb),
// para novas ferramentas não exigirem nova migration. O sync-service valida o conteúdo.
const COLUMNS = "root, scale_id, tuning_id, fret_count, scale_only, selection_mode, accidental, extra, updated_at";

const fromRow = r => ({
  root: r.root,
  scaleId: r.scale_id,
  tuningId: r.tuning_id,
  fretCount: r.fret_count,
  scaleOnly: r.scale_only,
  selectionMode: r.selection_mode,
  accidental: r.accidental,
  metronome: r.extra?.metronome
});

export async function fetchPreferences(userId) {
  const { data, error } = await supabase.from("user_preferences").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data) : null;
}

/** Upsert: cria a linha na primeira vez e atualiza nas seguintes. */
export async function savePreferences(userId, prefs) {
  const { error } = await supabase.from("user_preferences").upsert(
    {
      user_id: userId,
      root: prefs.root,
      scale_id: prefs.scaleId,
      tuning_id: prefs.tuningId,
      fret_count: prefs.fretCount,
      scale_only: prefs.scaleOnly,
      selection_mode: prefs.selectionMode,
      accidental: prefs.accidental,
      extra: { metronome: prefs.metronome }
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}

/** Avisa quando OUTRO aparelho altera as preferências. Devolve a função para cancelar. */
export function subscribeToPreferences(userId, onChange) {
  const channel = supabase
    .channel(`prefs:${userId}`)
    .on("postgres_changes",
      { event: "*", schema: "public", table: "user_preferences", filter: `user_id=eq.${userId}` },
      () => onChange())
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}
