// Autenticação: cadastro, login, logout, recuperação de senha, exclusão de conta.
// Só este arquivo fala com supabase.auth. A interface (account-ui.js) chama estas funções.
import { supabase } from "./supabase-client.js";

// Para onde os links dos e-mails (confirmar cadastro / recuperar senha) devem voltar.
// Precisa estar na lista "Redirect URLs" do painel do Supabase (veja SETUP-SUPABASE.md).
const redirectUrl = () => `${location.origin}${location.pathname}`;

export async function signUp({ email, password, displayName }) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { display_name: displayName?.trim() || null }, // o trigger do banco copia para profiles
      emailRedirectTo: redirectUrl()
    }
  });
  if (error) throw error;
  // Com "Confirm email" ligado, não vem sessão: a pessoa precisa clicar no link do e-mail.
  return { user: data.user, needsEmailConfirmation: !data.session };
}

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data.user;
}

export async function signOut() {
  // scope "local": encerra só ESTE aparelho (o padrão "global" derrubaria todos os outros).
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}

export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl() });
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user ?? null;
}

/**
 * Escuta mudanças de sessão: INITIAL_SESSION, SIGNED_IN, SIGNED_OUT,
 * TOKEN_REFRESHED, USER_UPDATED, PASSWORD_RECOVERY.
 * O setTimeout evita um deadlock conhecido: dentro deste callback NÃO se deve
 * chamar outros métodos do supabase de forma síncrona.
 */
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    setTimeout(() => callback(event, session?.user ?? null), 0);
  });
  return () => data.subscription.unsubscribe();
}

/** Apaga a própria conta (função SQL delete_my_account, migration 0006). */
export async function deleteMyAccount() {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) throw error;
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
}
