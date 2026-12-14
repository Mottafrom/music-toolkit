// Favoritos no servidor (tabela public.favorites). Quem usa isto é o sync-service;
// a interface conversa com o cache local (favorites-store.js), nunca direto com o servidor.
import { supabase } from "./supabase-client.js";

const COLUMNS = "item_type, item_key, title, payload, deleted_at, created_at, updated_at";
const PAGE_SIZE = 500;

/** Linhas alteradas desde o cursor (inclui lápides). cursor null = tudo. */
export async function fetchFavoritesSince(cursor) {
  const all = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase
      .from("favorites")
      .select(COLUMNS)
      .order("updated_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (cursor) query = query.gte("updated_at", cursor); // gte: reprocessar a borda é inofensivo (idempotente)
    const { data, error } = await query;
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return all;
}

/** Envia vários favoritos de uma vez. Conflito em (user_id, item_type, item_key) = atualiza. */
export async function upsertFavorites(userId, rows) {
  const payload = rows.map(r => ({ ...r, user_id: userId }));
  const { error } = await supabase.from("favorites").upsert(payload, { onConflict: "user_id,item_type,item_key" });
  if (error) throw error;
}

export function subscribeToFavorites(userId, onChange) {
  const channel = supabase
    .channel(`favorites:${userId}`)
    .on("postgres_changes",
      { event: "*", schema: "public", table: "favorites", filter: `user_id=eq.${userId}` },
      () => onChange())
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}
