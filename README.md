# MUSIC TOOLKIT

Ferramenta de consulta musical feita com **HTML, CSS e JavaScript puro** (sem build, sem framework). Hoje tem um **Fretboard Explorer** (braço de guitarra interativo) e um **Metrônomo** flutuante. Opcionalmente, conta e sincronização entre aparelhos via **Supabase**.

**Versão atual: 0.8.2**

---

## Sumário

1. [Como executar](#como-executar)
2. [O que o app faz](#o-que-o-app-faz)
3. [Backend e sincronização](#backend-e-sincronização-supabase)
4. [Estrutura de pastas](#estrutura-de-pastas)
5. [Decisões técnicas](#decisões-técnicas)
6. [Testes](#testes)
7. [Histórico de versões](#histórico-de-versões)
8. [Próximas etapas](#próximas-etapas)
9. [Limitações conhecidas](#limitações-conhecidas)

---

## Como executar

1. Extraia a pasta `music-toolkit` e abra no VS Code.
2. Clique com o botão direito em `index.html` → **Open with Live Server**.
3. Use um servidor local (como o Live Server) e **não** abra o arquivo direto no navegador: o projeto usa módulos JavaScript (`import`), que o navegador bloqueia em `file://`.

Não precisa instalar nem configurar nada para usar o app. Sem Supabase, tudo funciona **no modo local**: preferências e favoritos ficam salvos só neste navegador.

---

## O que o app faz

### Fretboard Explorer
- Braço horizontal de guitarra com 6 cordas e 12, 15, 22 ou 24 casas.
- Afinações: E Standard, Drop D e Eb Standard.
- Escolha de **tônica** e **escala**: Maior, Menor natural, Pentatônicas, Blues e os modos Dórico, Frígio, Lídio, Mixolídio e Lócrio (ou "Todas as notas").
- Destaque da tônica e das notas da escala; opção de **mostrar só as notas da escala**.
- **Seleção** de posições (única ou múltipla), com destaque da mesma nota em outras oitavas.
- Painel de detalhes: nota, corda, casa, intervalo e se pertence à escala.
- **Notação** das notas (novo na 0.8.2): Automático, ♯ Sustenidos ou ♭ Bemóis.
- **Favoritos** ("Meus favoritos"): salve uma combinação de tônica + escala e reabra com um clique.
- "Restaurar padrão" volta tudo ao início.

### Notação das notas (♯ / ♭ / Automático)
Uma mesma nota tem dois nomes (A# e Bb são o mesmo som). O seletor **Notação** escolhe como escrever:

| Modo | Fá maior aparece como |
|---|---|
| **Automático** (padrão) | F G A **Bb** C D E (nome correto para cada escala) |
| **♯ Sustenidos** | F G A **A#** C D E |
| **♭ Bemóis** | F G A **Bb** C D E |

Vale para o braço, a lista de notas, os detalhes, o título e a lista de tônicas. Por dentro, as notas continuam sempre guardadas em sustenido, então favoritos e banco de dados não são afetados. O cálculo fica em `js/theory/spelling.js`.

### Metrônomo
- Painel flutuante com motor de áudio (Web Audio API) e agendamento antecipado dos cliques.
- BPM de 40 a 240, ajustável durante a execução.
- Compassos 2/4, 3/4, 4/4 e 6/8 (no 6/8 o BPM representa os dois pulsos principais, e os tempos 1 e 4 são acentuados).
- Subdivisões: semínimas, colcheias, semicolcheias e tercinas.
- Indicador visual, Tap Tempo e acento na primeira batida.
- O navegador pode pedir um clique em **Iniciar** para liberar o áudio.

---

## Backend e sincronização (Supabase)

O backend é **opcional**. Ele adiciona:

- cadastro, login e recuperação de senha;
- perfil do usuário;
- **preferências** por usuário (tônica, escala, afinação, casas, notação e ajustes do metrônomo);
- **favoritos** (escalas hoje; acordes e outros tipos podem ser adicionados depois);
- **sincronização entre aparelhos**, inclusive em tempo real;
- segurança com **RLS** (Row Level Security): cada pessoa só enxerga e altera os próprios dados.

**Guia passo a passo de configuração: [SETUP-SUPABASE.md](SETUP-SUPABASE.md).** Resumo: criar o projeto no Supabase, rodar os 7 arquivos SQL em ordem, rodar o teste de segurança, configurar as URLs de autenticação e colar a URL e a chave pública em `js/config/supabase-config.js`.

### Regras de segurança (importante)
- No projeto entram **apenas** a URL do projeto e a chave **publishable/anon**.
- **Nunca** coloque a chave `service_role`/secret no código: ela ignora o RLS.
- O que protege os dados é o RLS no banco, não esconder a chave.

### Como a sincronização funciona
- **Local primeiro:** a tela sempre lê e grava no cache do navegador (`localStorage`). O app nunca espera a internet.
- O `sync-service` envia as mudanças pendentes e baixa as novas do servidor.
- Remover um favorito é uma "lápide" (`deleted_at`), para que aparelhos que estavam offline também fiquem sabendo.
- A hora de atualização (`updated_at`) é carimbada pelo servidor.
- O Realtime apenas avisa que há novidade e dispara um novo ciclo de sincronização.
- Preferências: se você mexeu localmente, a sua mudança é enviada; caso contrário, o servidor vence.
- O metrônomo é sincronizado por uma "ponte" (`metronome-prefs.js`), sem alterar o código dele, e uma mudança vinda de outro aparelho nunca altera o andamento enquanto ele toca.
- Ao sair da conta, o cache local de favoritos é apagado (privacidade em aparelhos compartilhados).

---

## Estrutura de pastas

```
music-toolkit/
├── index.html                  Página única do app
├── README.md                   Este arquivo
├── SETUP-SUPABASE.md           Guia de configuração do Supabase
├── package.json                Só para rodar os testes (npm test)
│
├── css/                        Estilos, um arquivo por responsabilidade
│   ├── reset.css  variables.css  layout.css  components.css
│   ├── fretboard.css           Braço da guitarra
│   ├── metronome.css           Metrônomo flutuante
│   └── account.css             Botão de conta, favoritos e janela de login
│
├── js/
│   ├── app.js                  Orquestra a tela (controles, braço, seleção)
│   ├── backend.js              Liga o app ao Supabase (carregado de forma isolada)
│   ├── config/                 defaults.js (valores padrão) e supabase-config.js
│   ├── data/                   notes.js, scales-data.js, tunings.js
│   ├── theory/                 scale-engine.js (notas da escala) e spelling.js (♯/♭)
│   ├── modules/                fretboard, scales, account-ui, favorites-ui,
│   │                           metronome-prefs e metronome/ (motor de áudio)
│   ├── services/               supabase-client, auth, profile, preferences, favorites,
│   │                           caches locais e sync-service
│   └── utils/                  validators, errors e favorite-types
│
├── supabase/
│   ├── migrations/             0001 a 0007 (rodar em ordem no SQL Editor)
│   └── tests/rls.test.sql      Teste de segurança com dois usuários
│
└── tests/                      Testes automáticos (npm test)
```

A pasta `_original/` (se existir) guarda a versão inicial, só como referência, e pode ser apagada.

---

## Decisões técnicas

- **Sem build:** HTML + ES Modules direto no navegador, rodando com Live Server.
- **O app original não depende do backend:** `backend.js` é carregado por `import()` dinâmico com `.catch`. Se o Supabase não estiver configurado ou estiver fora do ar, o app segue funcionando.
- **Dados musicais em um só lugar:** notas, escalas e afinações ficam em `js/data`; valores padrão em `js/config/defaults.js`.
- **Notas internas sempre em sustenido:** a grafia (A# ou Bb) só muda na exibição, então o banco e os favoritos não precisam mudar.
- **Favoritos genéricos:** a tabela `favorites` usa `item_type`, `item_key` e `payload` (jsonb). Um tipo novo (por exemplo, acorde) é registrado em `js/utils/favorite-types.js`, sem mudar o SQL.
- **Configurações de ferramentas em `extra` (jsonb):** o metrônomo usa `extra.metronome`, sem precisar de nova coluna.
- **Segurança no banco:** RLS em todas as tabelas, permissões mínimas (`anon` sem acesso), funções `security definer` com `search_path` fixo, limite de 500 favoritos ativos e limite de tamanho do payload.
- **Segurança no front:** dados do usuário entram na tela com `textContent` (nunca `innerHTML`) e a biblioteca do Supabase é fixada em uma versão exata.

---

## Testes

```bash
npm test
```

Roda os testes unitários (validações e lógica de sincronização) com o Node.js (versão 18 ou mais nova). O teste de segurança do banco fica em `supabase/tests/rls.test.sql` e é executado no SQL Editor do Supabase (ele não deixa dados, porque termina em `rollback`).

---

## Histórico de versões

| Versão | O que mudou |
|---|---|
| 0.2 | Fretboard Explorer: braço, afinações, escalas, seleção de notas. |
| 0.3 | Metrônomo flutuante (Web Audio), compassos, subdivisões, Tap Tempo e ajuste do 6/8. |
| 0.8.0 | Backend Supabase: conta, perfil, preferências, favoritos, sincronização e RLS. |
| 0.8.1 | Correção do braço: as cordas apareciam em "escada" e sobrava uma 7ª linha; a moldura agora acompanha 22 e 24 casas. |
| 0.8.2 | Seletor de **Notação** (Automático, ♯, ♭) e migração `0007_accidental_auto.sql`. |

---

## Próximas etapas

Combinadas, na ordem:

1. **Visual do braço:** modo **Madeira** (atual) e modo **Simples** (fundo branco, linhas pretas, estilo diagrama), com opção de **bolinhas de marcação das casas** (3, 5, 7, 9, 12 duplo, 15, 17, 19, 21, 24 duplo). *Falta confirmar onde ficam as bolinhas (no meio do braço ou numa faixa abaixo das cordas).*
2. **Identificar acorde pelas notas selecionadas** (ex.: C E G Bb → C7).
3. **Escalas menos comuns** (Hirajoshi, super-lócria etc.) e gerar as opções do seletor a partir dos dados, para que cada escala nova exija uma edição só.
4. **Metrônomo (adiado):** até 500 BPM, compassos e divisões personalizados, e integração visual com o resto do app.
5. Módulos de acordes e campo harmônico; favoritos de acordes.
6. Opcional: reorganizar em `frontend/` e `backend/` e escrever uma documentação mais didática.

---

## Limitações conhecidas

- **O Supabase ainda não foi testado em um projeto real.** O backend foi validado com um banco PostgreSQL simulado e com testes de navegador usando um Supabase falso. Rode o teste de segurança (`rls.test.sql`) e os testes de login no seu projeto antes de confiar nele.
- Em telas menores que ~1500 px, o braço com 24 casas precisa de rolagem horizontal interna.
- Em celulares, a página tem rolagem horizontal pela barra lateral (já existia na versão original).
- O texto da barra lateral ainda mostra "Versão 0.2".
- O botão do metrônomo usa fonte diferente do resto e pode cobrir o rodapé no fim da página.
