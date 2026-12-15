// =====================================================================
// Configuração do Supabase — PREENCHA os dois valores abaixo.
// Onde achar: Supabase → Project Settings → API (ou "API Keys").
//
// Estes dois valores são PÚBLICOS por design (ficam visíveis no navegador).
// O que protege seus dados é o RLS configurado no banco.
//
// NUNCA coloque aqui a "service_role" / "secret key". Ela ignora o RLS.
// =====================================================================

export const SUPABASE_URL = "COLE_AQUI_A_PROJECT_URL";      // ex.: https://abcdefgh.supabase.co
export const SUPABASE_KEY = "COLE_AQUI_A_PUBLISHABLE_OU_ANON_KEY"; // ex.: sb_publishable_...

// Enquanto os valores acima não forem preenchidos, o app continua
// funcionando normalmente em modo local (sem login e sem sincronização).
export function isSupabaseConfigured() {
  return (
    typeof SUPABASE_URL === "string" &&
    SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("COLE_AQUI") &&
    typeof SUPABASE_KEY === "string" &&
    SUPABASE_KEY.length > 20 &&
    !SUPABASE_KEY.includes("COLE_AQUI")
  );
}
