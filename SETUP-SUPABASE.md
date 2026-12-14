# Guia de configuração do backend (Supabase)

Este guia leva você do zero até o app funcionando com login, favoritos e sincronização.
Siga **na ordem** e valide cada passo antes de ir para o próximo.

> **O que foi e não foi testado:** o SQL foi executado em um PostgreSQL local com um
> ambiente que simula o Supabase (incluindo teste de segurança entre dois usuários), e a
> interface foi testada num navegador com um Supabase *simulado*. **Não foi testado contra
> um projeto Supabase real**, pois isso exige a sua conta. Por isso os passos 4 e 8
> abaixo são a validação real. Se algo falhar, copie a mensagem de erro e me envie.

---

## 1. O que mudou no projeto

**Arquivos NOVOS**

| Caminho | Para que serve |
|---|---|
| `backend/supabase/migrations/0001…0006_*.sql` | Cria o banco: tabelas, regras de segurança (RLS), triggers |
| `backend/supabase/tests/rls.test.sql` | Teste de segurança com 2 usuários fictícios |
| `backend/js/config/supabase-config.js` | **Você preenche**: URL e chave pública |
| `frontend/js/config/defaults.js` | Valores padrão do app em um lugar só |
| `frontend/js/session.js` | Liga a tela aos serviços; carregado de forma isolada pelo `app.js` |
| `backend/js/services/*.js` | Camada de serviços (auth, perfil, preferências, favoritos, sync, caches) |
| `frontend/js/modules/account-ui.js`, `favorites-ui.js` | Janela de conta e lista de favoritos |
| `frontend/js/modules/metronome-prefs.js` | Ponte entre o **metrônomo** e as preferências sincronizadas (não altera o código do metrônomo) |
| `backend/js/utils/*.js` | Validações, tradução de erros, tipos de favorito |
| `frontend/css/account.css` | Estilo da conta e dos favoritos |
| `tests/*.test.mjs`, `package.json` | Testes automáticos (opcional) |

**Arquivos ALTERADOS (só acréscimos, nada removido)**

| Arquivo | O que mudou |
|---|---|
| `frontend/index.html` | + link do `account.css`; + botão de conta e status no topo; + botão "Favoritar"; + painel "Meus favoritos" |
| `frontend/js/app.js` | + `getPreferences()`, `applyPreferences()`, uma chamada `notifyBackend()` no fim do `updateApp()`, um `watchMetronome(...)` logo após o `initMetronome()` e o carregamento da sessão. "Restaurar padrão" agora lê `defaults.js` (mesmos valores de antes) |

Esta versão foi montada **sobre o front com o metrônomo** (`frontend/css/metronome.css` e `frontend/js/modules/metronome/*`). Você pode usar a pasta inteira, ou aplicar só os itens acima na sua pasta atual.

**Não é preciso rodar nenhuma migration nova para o metrônomo:** as configurações dele (BPM, compasso e subdivisão) ficam na coluna `extra` (jsonb) de `user_preferences`, que já existe desde a migration `0003`.

---

## 2. Criar o projeto no Supabase

1. Entre em **supabase.com** → **New project**.
2. Nome `music-toolkit`; crie uma **senha do banco** e guarde-a fora do projeto.
3. Região: **South America (São Paulo)**. Aguarde ~2 minutos.

## 3. Criar o banco (rodar o SQL)

1. No painel: **SQL Editor → New query**.
2. Abra `backend/supabase/migrations/0001_helpers.sql`, copie **todo** o conteúdo, cole e clique em **Run**. Deve aparecer *Success*.
3. Repita **na ordem** com `0002`, `0003`, `0004`, `0005` e `0006`.
4. Confira em **Table Editor**: devem existir `profiles`, `user_preferences` e `favorites`, cada uma com o selo **RLS enabled**.

> Rodar a mesma migration duas vezes pode dar erro de "já existe": é esperado, só não repita.

## 4. Validar a segurança (RLS)

1. Em **SQL Editor → New query**, cole `backend/supabase/tests/rls.test.sql` e clique **Run**.
2. **Passou** = terminou sem erro. Em caso de falha aparece `FALHA: ...` dizendo o que vazou.
3. O teste roda dentro de `begin … rollback`: não deixa dados. Se der erro no meio, rode sozinho: `rollback;`.

O teste confirma, entre outras coisas, que o usuário A não enxerga nem altera dados do B, que visitante sem login não lê nada e que o limite de 500 favoritos funciona.

## 5. Configurar a autenticação

Em **Authentication**:

1. **URL Configuration**
   - **Site URL:** `http://127.0.0.1:5500` (porta do Live Server; confira a sua). A página fica em `http://127.0.0.1:5500/frontend/index.html`.
   - **Redirect URLs:** adicione `http://127.0.0.1:5500/**` e `http://localhost:5500/**`.
   - Sem isso, os links de e-mail (confirmar cadastro, recuperar senha) não voltam para o app.
2. **Sign In / Providers → Email**
   - Mantenha **Confirm email** *ligado* se quiser testar o fluxo real, ou *desligado* para testar rápido (religue antes de publicar).
   - Em segurança de senha, defina o **mínimo de 8 caracteres** (o app já exige 8).

## 6. Conectar o app

1. **Project Settings → API Keys**: copie a **Project URL** e a chave **publishable** (ou **anon**).
2. Abra `backend/js/config/supabase-config.js` e substitua os dois textos `COLE_AQUI...`.
3. **Nunca** use a `service_role`/secret key aqui.

## 7. Rodar

1. Abra a pasta do projeto no VS Code e rode `frontend/index.html` com **Live Server** (a raiz servida precisa ser a pasta do projeto, não só `frontend/`, porque a página importa arquivos de `backend/`). A URL precisa ser a mesma cadastrada no passo 5.
2. Abra o console (**F12**). Não deve haver erros em vermelho.

## 8. Checklist de validação real

- [ ] Clique em **Entrar → Criar conta**, cadastre-se. (Com confirmação ligada: clique no link do e-mail.)
- [ ] Ao entrar, o botão do topo mostra seu nome e o status vira **SINCRONIZADO**.
- [ ] Em **Table Editor → profiles** aparece uma linha com o seu id (criada pelo trigger).
- [ ] Clique **☆ Favoritar**: aparece em *Meus favoritos* e, em segundos, na tabela `favorites`.
- [ ] Mude a tônica/escala: a linha em `user_preferences` é atualizada.
- [ ] **Metrônomo:** mude BPM/compasso/subdivisão (ou use o Tap Tempo). Em segundos, `user_preferences.extra` mostra `{"metronome": {...}}`. Na janela anônima logada, os mesmos valores aparecem no metrônomo.
- [ ] **Sincronização:** abra uma janela anônima, entre com a mesma conta: favoritos e preferências aparecem. Favorite algo numa janela e veja surgir na outra.
- [ ] **Offline:** no F12 → Network → *Offline*; favorite algo (status "OFFLINE · ALTERAÇÕES PENDENTES"); volte *Online*: sobe sozinho.
- [ ] **Recuperar senha:** *Esqueci minha senha* → link no e-mail → tela "Nova senha".
- [ ] **Sair** limpa os favoritos locais; ao entrar de novo eles voltam.

---

## 9. Decisões técnicas (para você aprender)

**Local-first.** A tela lê e escreve num cache local (`localStorage`); o servidor é sincronizado por baixo. O app nunca "trava esperando a internet" e continua funcionando sem login, como antes.

**Tudo isolado.** O `frontend/js/app.js` carrega `session.js` com `import()` dinâmico dentro de `.catch`. Se o CDN cair ou o Supabase não estiver configurado, só a conta e a sincronização deixam de funcionar; o braço continua intacto.

**RLS + privilégios mínimos.** Cada tabela tem RLS ligado e 3–4 policies "só o dono". Além disso revogamos tudo do papel `anon` e concedemos só as colunas necessárias ao `authenticated`. São duas camadas: se uma policy for esquecida no futuro, o privilégio ainda barra.

**`(select auth.uid())`.** Escrito assim nas policies para o Postgres calcular uma vez por consulta, não por linha.

**Triggers com `security definer` + `search_path = ''`.** O trigger que cria o perfil precisa de poderes que o usuário novo não tem. Por isso revogamos a execução direta e travamos o `search_path`, que é a forma segura de fazer isso.

**Favoritos genéricos.** Uma tabela com `item_type` + `item_key` + `payload`. Para suportar acordes, basta registrar o tipo em `backend/js/utils/favorite-types.js`: **nenhum SQL novo**. O payload é validado antes de ser aplicado, porque vem de fora.

**Exclusão suave (lápide).** Remover um favorito marca `deleted_at` em vez de apagar a linha, para o aparelho que estava offline descobrir a remoção depois. Sem isso o item "ressuscitaria".

**Sincronização.** Favoritos: envia pendências, depois baixa novidades (a mudança local pendente vence a do mesmo item). Preferências: se há mudança local pendente da *mesma conta*, ela é enviada; senão a conta vence. O `updated_at` é carimbado pelo servidor, nunca pelo relógio do usuário. O Realtime só *avisa* que algo mudou e dispara um novo ciclo de sync, o que é mais robusto do que aplicar o evento direto.

**Metrônomo sem mexer nele.** A ponte `metronome-prefs.js` lê os controles do metrônomo e, para aplicar valores vindos de outro aparelho, preenche os controles e dispara os mesmos eventos (`input`/`change`) que o usuário dispararia. Assim o código do metrônomo atualiza áudio, indicadores e o próprio `localStorage` sozinho. Duas regras de bom senso: (1) só se aplica o que realmente mudou, e (2) **nada é alterado enquanto o metrônomo está tocando**; a mudança é aplicada na próxima sincronização depois que você parar. Durante a aplicação, o app ignora os próprios eventos para não "ecoar" os valores de volta ao servidor.

**Privacidade em aparelho compartilhado.** Ao sair, o cache local de favoritos é apagado (os dados continuam na conta). Antes de sair o app tenta enviar o que estiver pendente.

**Mensagens neutras.** "Recuperar senha" responde igual exista ou não a conta, para não revelar quem está cadastrado.

**`textContent`, nunca `innerHTML`, para dados.** Títulos de favoritos e nomes vêm de fora; inseri-los como HTML permitiria injeção de script (XSS).

---

## 10. Antes de publicar na internet

- [ ] Religar **Confirm email**.
- [ ] Trocar **Site URL** e **Redirect URLs** pelo domínio real (e remover os de localhost).
- [ ] Configurar **SMTP próprio** (o e-mail padrão do Supabase tem limite baixo de envios).
- [ ] Ativar **CAPTCHA** / proteção contra abuso em Authentication.
- [ ] Reexecutar `rls.test.sql` após qualquer mudança no banco.
- [ ] Conferir que `service_role` não está em nenhum arquivo nem no repositório.

## 11. Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Botão "Entrar" abre "Conta indisponível" | `backend/js/config/supabase-config.js` ainda com `COLE_AQUI` |
| `Invalid API key` | Chave copiada errada/com espaço |
| Link do e-mail abre página que não carrega o login | URL não está em **Redirect URLs** |
| `permission denied` / `42501` | Migration não rodou por completo; reexecute o teste de RLS |
| Favoritos não aparecem em outro aparelho em tempo real | Confira **Database → Publications → supabase_realtime** (tabelas `favorites` e `user_preferences`). O app também sincroniza ao voltar para a aba |
| "Sem conexão com o servidor" | Internet/CDN bloqueado; o app segue em modo local |

## 12. Limitações conhecidas e próximos passos

- O metrônomo guarda só as configurações (BPM, compasso, subdivisão), não o estado de execução (tocando/parado). Se outro aparelho mudar o andamento enquanto o seu toca, a mudança espera você parar.
- Conflitos: "último envio vence". Suficiente para dados pessoais de um usuário; se um dia houver edição colaborativa, será preciso outra estratégia.
- Lápides antigas não são limpas automaticamente (futuro: rotina `pg_cron`).
- `avatar_url` existe no perfil, mas ainda não há upload de imagem (futuro: Supabase Storage).
- Login social (Google/GitHub) não foi incluído; é configurado no painel e exige poucas linhas no `auth-service.js`.
- Já existia no projeto original (não alterado): o botão flutuante do metrônomo usa uma fonte diferente do resto (ele fica fora de `.app-shell`, onde a fonte é definida) e cobre o texto do rodapé no fim da página; a página rola horizontalmente em celulares estreitos (~390px) por causa da sidebar; e a versão aparece como "0.2" no README e na sidebar.

## 13. Testes automáticos (opcional)

Com Node 18+: `npm test` na pasta do projeto. Cobrem a lógica de sincronização (visitante→conta, dois aparelhos, remoção, offline, logout) e as validações.
