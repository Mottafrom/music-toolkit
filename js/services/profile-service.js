// Perfil do usuário (tabela public.profiles). O RLS garante que só o próprio perfil é acessível.
import { supabase } from "./supabase-client.js";

const COLUMNS = "id, username, display_name, avatar_url, created_at, updated_at";

export async function getMyProfile(userId) {
  const { data, error } = await supabase.from("profiles").select(COLUMNS).eq("id", userId).maybeSingle();
  if (error) throw error;
  return data; // null se não existir
}

/** username vazio vira null (campo opcional); o banco garante formato e unicidade. */
export async function updateMyProfile(userId, { displayName, username }) {
  const patch = {
    display_name: displayName?.trim() || null,
    username: username?.trim() || null
  };
  const { data, error } = await supabase.from("profiles").update(patch).eq("id", userId).select(COLUMNS).single();
  if (error) throw error;
  return data;
}
