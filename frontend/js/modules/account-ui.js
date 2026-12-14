// Interface de conta: botão no topo + janela (<dialog>) com as telas
// Entrar · Criar conta · Recuperar senha · Nova senha · Minha conta.
//
// Usamos o elemento nativo <dialog>: ele já entrega foco preso dentro da janela,
// fechar com Esc e acessibilidade para leitores de tela, sem biblioteca.
// O HTML abaixo é ESTÁTICO (sem dados de usuário); tudo que vem de dados
// (e-mail, nome) é inserido com textContent/value.
import { validateEmail, validatePassword, validateUsername, validateDisplayName } from "../../../backend/js/utils/validators.js";
import { translateAuthError, translateDbError } from "../../../backend/js/utils/errors.js";

const TEMPLATE = `
<div class="dialog-card">
  <header class="dialog-header">
    <h2 id="account-dialog-title">Entrar</h2>
    <button type="button" class="icon-button dialog-close" aria-label="Fechar">×</button>
  </header>
  <p class="dialog-message" role="alert" hidden></p>

  <p class="muted-copy" data-view="unavailable" hidden>
    O servidor ainda não está configurado. Preencha <code>backend/js/config/supabase-config.js</code>
    com a URL e a chave pública do seu projeto Supabase (veja o arquivo <code>SETUP-SUPABASE.md</code>).
    Enquanto isso o app funciona normalmente, salvando tudo só neste aparelho.
  </p>

  <form data-view="login" novalidate>
    <label class="form-field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
    <label class="form-field"><span>Senha</span><input name="password" type="password" autocomplete="current-password" required></label>
    <button class="btn btn-primary" type="submit">Entrar</button>
    <div class="dialog-links">
      <button type="button" class="link-button" data-goto="signup">Criar conta</button>
      <button type="button" class="link-button" data-goto="reset">Esqueci minha senha</button>
    </div>
  </form>

  <form data-view="signup" novalidate hidden>
    <label class="form-field"><span>Nome de exibição (opcional)</span><input name="displayName" type="text" maxlength="50" autocomplete="nickname"></label>
    <label class="form-field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
    <label class="form-field"><span>Senha (mín. 8 caracteres)</span><input name="password" type="password" autocomplete="new-password" required></label>
    <label class="form-field"><span>Repita a senha</span><input name="confirm" type="password" autocomplete="new-password" required></label>
    <button class="btn btn-primary" type="submit">Criar conta</button>
    <div class="dialog-links"><button type="button" class="link-button" data-goto="login">Já tenho conta</button></div>
  </form>

  <form data-view="reset" novalidate hidden>
    <p class="muted-copy">Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>
    <label class="form-field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
    <button class="btn btn-primary" type="submit">Enviar link</button>
    <div class="dialog-links"><button type="button" class="link-button" data-goto="login">Voltar</button></div>
  </form>

  <form data-view="recovery" novalidate hidden>
    <p class="muted-copy">Escolha sua nova senha.</p>
    <label class="form-field"><span>Nova senha (mín. 8 caracteres)</span><input name="password" type="password" autocomplete="new-password" required></label>
    <label class="form-field"><span>Repita a nova senha</span><input name="confirm" type="password" autocomplete="new-password" required></label>
    <button class="btn btn-primary" type="submit">Salvar nova senha</button>
  </form>

  <div data-view="account" hidden>
    <p class="account-email muted-copy"></p>
    <p class="account-sync muted-copy" role="status"></p>
    <form data-form="profile" novalidate>
      <label class="form-field"><span>Nome de exibição</span><input name="displayName" type="text" maxlength="50" autocomplete="nickname"></label>
      <label class="form-field"><span>Nome de usuário (3–20: a–z, 0–9, _)</span><input name="username" type="text" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
      <button class="btn btn-primary" type="submit">Salvar perfil</button>
    </form>
    <button type="button" class="btn btn-ghost" data-action="signout">Sair desta conta</button>
    <details class="danger-zone">
      <summary>Excluir minha conta</summary>
      <p class="muted-copy">Isso apaga permanentemente seu perfil, suas preferências e seus favoritos em todos os aparelhos. Não dá para desfazer.</p>
      <form data-form="delete" novalidate>
        <label class="form-field"><span>Digite EXCLUIR para confirmar</span><input name="confirm" type="text" autocomplete="off"></label>
        <button class="btn btn-danger" type="submit">Excluir definitivamente</button>
      </form>
    </details>
  </div>
</div>`;

const TITLES = {
  unavailable: "Conta indisponível",
  login: "Entrar",
  signup: "Criar conta",
  reset: "Recuperar senha",
  recovery: "Nova senha",
  account: "Minha conta"
};

const SYNC_LABELS = {
  local: "LOCAL WORKSPACE",
  syncing: "SINCRONIZANDO…",
  synced: "SINCRONIZADO",
  offline: "OFFLINE · ALTERAÇÕES PENDENTES",
  error: "ERRO DE SINCRONIZAÇÃO"
};

const SYNC_DESCRIPTIONS = {
  local: "Dados salvos apenas neste aparelho.",
  syncing: "Sincronizando seus dados…",
  synced: "Tudo sincronizado com sua conta.",
  offline: "Sem conexão. Suas alterações serão enviadas quando a internet voltar.",
  error: "Não foi possível sincronizar agora. Tentaremos novamente."
};

class FormError extends Error {}

/**
 * @param {object} deps
 * @param {HTMLElement} deps.button     botão da conta no topo
 * @param {HTMLElement} [deps.syncText] texto do status de sincronização
 * @param {HTMLElement} [deps.syncDot]  bolinha do status
 * @param {object|null} deps.actions    funções que falam com o servidor; null = backend indisponível
 */
export function createAccountUI({ button, syncText, syncDot, actions }) {
  const dialog = document.createElement("dialog");
  dialog.className = "account-dialog";
  dialog.setAttribute("aria-labelledby", "account-dialog-title");
  dialog.innerHTML = TEMPLATE;
  document.body.append(dialog);

  const $ = selector => dialog.querySelector(selector);
  const views = [...dialog.querySelectorAll("[data-view]")];
  const titleEl = $("#account-dialog-title");
  const messageEl = $(".dialog-message");

  let user = null;
  let profile = null;
  let syncStatus = "local";
  let syncError = null;

  // ---------- mensagens e telas ----------
  function showMessage(text, kind = "error") {
    messageEl.textContent = text;
    messageEl.dataset.kind = kind;
    messageEl.hidden = !text;
  }

  function showView(name) {
    for (const el of views) el.hidden = el.dataset.view !== name;
    titleEl.textContent = TITLES[name];
    showMessage("");
    if (name === "account") renderAccount();
  }

  function openDialog(view) {
    showView(view);
    if (!dialog.open) dialog.showModal();
    dialog.querySelector(`[data-view="${view}"] input`)?.focus();
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener("close", () => {
    // Limpa campos (principalmente senhas) ao fechar.
    dialog.querySelectorAll("form").forEach(f => f.reset());
    showMessage("");
  });
  dialog.addEventListener("click", e => { if (e.target === dialog) closeDialog(); }); // clique no fundo
  $(".dialog-close").addEventListener("click", closeDialog);
  dialog.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => showView(b.dataset.goto)));

  // ---------- helpers de formulário ----------
  function onSubmit(form, handler, translate = translateAuthError) {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      showMessage("");
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      try {
        await handler(new FormData(form));
      } catch (err) {
        if (err instanceof FormError) showMessage(err.message);
        else { console.warn("[conta]", err); showMessage(translate(err)); }
      } finally {
        submit.disabled = false;
      }
    });
  }

  const fail = message => { throw new FormError(message); };
  const text = (data, name) => String(data.get(name) ?? "");

  // ---------- telas ----------
  onSubmit($('[data-view="login"]'), async data => {
    const email = text(data, "email");
    const password = text(data, "password");
    validateEmail(email) && fail(validateEmail(email));
    if (!password) fail("Informe sua senha.");
    await actions.signIn({ email, password });
    closeDialog();
  });

  onSubmit($('[data-view="signup"]'), async data => {
    const email = text(data, "email");
    const password = text(data, "password");
    const displayName = text(data, "displayName");
    validateDisplayName(displayName) && fail(validateDisplayName(displayName));
    validateEmail(email) && fail(validateEmail(email));
    validatePassword(password) && fail(validatePassword(password));
    if (password !== text(data, "confirm")) fail("As senhas não conferem.");
    const result = await actions.signUp({ email, password, displayName });
    if (result.needsEmailConfirmation) {
      showView("login");
      showMessage(`Quase lá! Se o endereço ${email.trim()} for válido, enviamos um link de confirmação. Clique nele e depois entre aqui.`, "success");
    } else {
      closeDialog();
    }
  });

  onSubmit($('[data-view="reset"]'), async data => {
    const email = text(data, "email");
    validateEmail(email) && fail(validateEmail(email));
    await actions.requestPasswordReset(email);
    // Mensagem neutra de propósito: não revela se o e-mail tem conta (evita enumeração de usuários).
    showMessage("Se existir uma conta com este e-mail, você receberá o link em instantes.", "success");
  });

  onSubmit($('[data-view="recovery"]'), async data => {
    const password = text(data, "password");
    validatePassword(password) && fail(validatePassword(password));
    if (password !== text(data, "confirm")) fail("As senhas não conferem.");
    await actions.updatePassword(password);
    closeDialog();
  });

  onSubmit($('[data-form="profile"]'), async data => {
    const displayName = text(data, "displayName");
    const username = text(data, "username").trim().toLowerCase();
    validateDisplayName(displayName) && fail(validateDisplayName(displayName));
    validateUsername(username) && fail(validateUsername(username));
    try {
      profile = await actions.updateProfile(user.id, { displayName, username });
    } catch (err) {
      console.warn("[perfil]", err);
      fail(translateDbError(err));
    }
    refreshButton();
    showMessage("Perfil salvo.", "success");
  });

  onSubmit($('[data-form="delete"]'), async data => {
    if (text(data, "confirm").trim() !== "EXCLUIR") fail("Digite EXCLUIR (em maiúsculas) para confirmar.");
    await actions.deleteAccount();
    closeDialog();
  }, translateDbError);

  $('[data-action="signout"]').addEventListener("click", async () => {
    try {
      await actions.signOut();
      closeDialog();
    } catch (err) {
      console.warn("[logout]", err);
      showMessage(translateAuthError(err));
    }
  });

  // ---------- estado visível ----------
  function refreshButton() {
    if (!user) {
      button.textContent = "Entrar";
      button.setAttribute("aria-label", "Entrar ou criar conta");
      return;
    }
    const name = profile?.display_name || profile?.username || (user.email ?? "Conta").split("@")[0];
    button.textContent = name;
    button.setAttribute("aria-label", `Minha conta: ${name}`);
  }

  function renderAccount() {
    $(".account-email").textContent = user?.email ?? "";
    $(".account-sync").textContent = syncError && syncStatus === "error"
      ? `${SYNC_DESCRIPTIONS.error} (${translateDbError(syncError)})`
      : SYNC_DESCRIPTIONS[syncStatus];
    const form = $('[data-form="profile"]');
    form.elements.displayName.value = profile?.display_name ?? "";
    form.elements.username.value = profile?.username ?? "";
  }

  button.addEventListener("click", () => {
    if (!actions) openDialog("unavailable");
    else openDialog(user ? "account" : "login");
  });
  button.hidden = false;
  refreshButton();

  return {
    setUser(nextUser, nextProfile = null) {
      user = nextUser;
      profile = nextProfile;
      refreshButton();
      if (dialog.open && !nextUser) closeDialog();
      else if (dialog.open && !dialog.querySelector('[data-view="account"]').hidden) renderAccount();
    },
    setProfile(nextProfile) {
      profile = nextProfile;
      refreshButton();
      if (dialog.open && !dialog.querySelector('[data-view="account"]').hidden) renderAccount();
    },
    setSyncStatus(status, detail = null) {
      syncStatus = status;
      syncError = detail;
      if (syncText) syncText.textContent = SYNC_LABELS[status] ?? SYNC_LABELS.local;
      if (syncDot) syncDot.dataset.state = status;
      if (dialog.open && !dialog.querySelector('[data-view="account"]').hidden) renderAccount();
    },
    showRecovery() {
      openDialog("recovery");
    },
    showLoginMessage(message, kind = "success") {
      openDialog("login");
      showMessage(message, kind);
    }
  };
}
