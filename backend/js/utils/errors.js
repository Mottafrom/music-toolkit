// Tradução de erros técnicos para mensagens humanas em português.
// Nunca mostramos o erro bruto ao usuário (pode vazar detalhes internos);
// ele vai só para o console, para você depurar.

export function isNetworkError(err) {
  const msg = String(err?.message ?? "");
  return (
    err?.name === "AuthRetryableFetchError" ||
    err instanceof TypeError ||
    /failed to fetch|networkerror|network request failed|load failed/i.test(msg) ||
    err?.status === 0
  );
}

const AUTH_MESSAGES = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).",
  user_already_exists: "Já existe uma conta com este e-mail.",
  email_exists: "Já existe uma conta com este e-mail.",
  weak_password: "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.",
  same_password: "A nova senha precisa ser diferente da atual.",
  over_request_rate_limit: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  over_email_send_rate_limit: "Limite de e-mails atingido. Aguarde alguns minutos.",
  signup_disabled: "Novos cadastros estão desativados.",
  validation_failed: "Dados inválidos. Confira os campos.",
  session_not_found: "Sua sessão expirou. Entre novamente.",
  user_not_found: "Conta não encontrada."
};

export function translateAuthError(err) {
  if (!err) return "";
  if (isNetworkError(err)) return "Sem conexão com o servidor. Verifique sua internet.";
  if (err.code && AUTH_MESSAGES[err.code]) return AUTH_MESSAGES[err.code];
  const msg = String(err.message ?? "").toLowerCase();
  if (msg.includes("invalid login")) return AUTH_MESSAGES.invalid_credentials;
  if (msg.includes("already registered")) return AUTH_MESSAGES.user_already_exists;
  if (msg.includes("rate limit")) return AUTH_MESSAGES.over_request_rate_limit;
  return "Não foi possível concluir a operação. Tente novamente.";
}

export function translateDbError(err) {
  if (!err) return "";
  if (isNetworkError(err)) return "Sem conexão com o servidor. Verifique sua internet.";
  if (err.code === "23505") return "Este valor já está em uso.";
  if (err.code === "23514") return "Algum valor informado é inválido.";
  if (err.code === "54000" || /favorites_limit_reached/.test(err.message ?? "")) {
    return "Você atingiu o limite de 500 favoritos.";
  }
  if (err.code === "42501" || err.code === "PGRST301") return "Sem permissão para esta ação. Entre novamente.";
  return "Não foi possível salvar. Tente novamente.";
}
