# MUSIC TOOLKIT

Ferramenta de consulta musical feita com **HTML, CSS e JavaScript puro** (sem build, sem framework). Hoje tem um **Fretboard Explorer** (braço de guitarra interativo) e um **Metrônomo** flutuante. Opcionalmente, conta e sincronização entre aparelhos via **Supabase**.

**Versão atual: 0.9.0**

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
- Escolha de **tônica** e **escala** (22 escalas, em grupos): Básicas (Maior, Menor natural, Pentatônicas, Blues), Modos (Dórico, Frígio, Lídio, Mixolídio, Lócrio) e Menos comuns (Menor harmônica e melódica, Frígio dominante, Lídio dominante, Super-lócria, Húngara menor, Harmônica dupla, Tons inteiros, Diminuta, Hirajoshi, In-sen, Iwato), ou "Todas as notas". A lista é gerada de `js/data/scales-data.js`.
- Destaque da tônica e das notas da escala; opção de **mostrar só as notas da escala**.
- **Seleção** de posições (única ou múltipla), com destaque da mesma nota em outras oitavas.
- Painel de detalhes: nota, corda, casa, intervalo e se pertence à escala.
- **Notação** das notas (0.8.2): Automático, ♯ Sustenidos ou ♭ Bemóis.
- **Visual do braço** (0.8.3): **Madeira** ou **Simples** (fundo branco, linhas pretas, estilo diagrama), com opção **Marcações das casas** (bolinhas em 3, 5, 7, 9, 12 duplo, 15, 17, 19, 21 e 24 duplo, numa faixa abaixo das cordas). Fica salvo só neste aparelho (`js/config/view-settings.js`).
- **Acorde pelas notas selecionadas** (0.9.0): no modo de seleção **Múltipla**, clique em notas do braço e o app diz o acorde (ex.: C E G Bb → **C7**). Se a nota mais grave não é a fundamental, mostra a inversão (**C/E**) e lista nomes alternativos (Am7 ou C6). Reconhece 27 tipos (maior, menor, 7, maj7, m7, dim, aug, sus, add9, 9, 7(♭9)...), com a notação escolhida.
- **Campo harmônico** (0.9.0): para escalas de 7 notas, mostra os 7 graus com tríade e acorde com sétima (C Dm Em F G Am Bdim; Cmaj7 Dm7...), numeração romana e as notas de cada acorde. Clique em um acorde para **destacar suas notas no braço**.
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
- **BPM de 40 a 500**, com controle deslizante e botões − / + (1 BPM por clique; Shift = 10) e Tap Tempo.
- **Compassos prontos:** 2/4, 3/4, 4/4, 5/4, 7/4, 2/2, 3/8, 6/8, 9/8, 12/8, 5/8 (3+2) e 7/8 (2+2+3).
- **Compasso personalizado:** de 1 a 32 tempos, figura 2, 4, 8 ou 16 e **grupos** opcionais (ex.: 11/8 = 3+3+3+2). O 1º tempo é o acento forte e o início de cada grupo, o acento médio.
- O BPM vale para a figura do compasso (4 = semínima, 8 = colcheia...). Em 6/8, 9/8 e 12/8 (sem grupos) o BPM vale para a semínima pontuada, com acentos nos pulsos principais.
- Subdivisões: semínimas, colcheias, semicolcheias e tercinas (os nomes se adaptam ao compasso).
- **Modo balão:** o botão **–** minimiza o painel para uma bolinha com só o desenho do pulso. O som continua. A bolinha **arrasta** para qualquer canto (também com as setas do teclado) e a posição fica salva neste aparelho. Com ele minimizado nada é editável: clique em ⤢ para reabrir. O botão × fecha o painel e para o som.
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
│   ├── metronome.css           Metrônomo flutuante e balão
│   ├── chords.css              Acorde da seleção e campo harmônico
│   └── account.css             Botão de conta, favoritos e janela de login
│
├── js/
│   ├── app.js                  Orquestra a tela (controles, braço, seleção)
│   ├── backend.js              Liga o app ao Supabase (carregado de forma isolada)
│   ├── config/                 defaults.js, app-info.js (versão), view-settings.js, supabase-config.js
│   ├── data/                   notes.js, scales-data.js, chords-data.js, tunings.js
│   ├── theory/                 scale-engine.js, spelling.js (♯/♭), chords.js, meter.js (compassos)
│   ├── modules/                fretboard, scales, chords-ui, account-ui, favorites-ui,
│   │                           metronome-prefs e metronome/ (interface, balão e motor de áudio)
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
| 0.8.3 | Visual **Simples** do braço e **marcações das casas**. |
| 0.9.0 | **Acorde pelas notas selecionadas**, **campo harmônico**, 12 escalas novas, **metrônomo** com 500 BPM, compassos personalizados e **modo balão**; braço se ajusta à largura da tela; versão da barra lateral e fonte do metrônomo corrigidas. Nenhum SQL novo. |

---

## Próximas etapas

Já feito: visual Madeira/Simples, notação ♯/♭, acorde pela seleção, campo harmônico, escalas novas, 500 BPM, compassos personalizados e balão do metrônomo.

Ideias para as próximas rodadas:

1. **Favoritos de acordes** e do campo harmônico (basta registrar um tipo em `js/utils/favorite-types.js`).
2. Acordes com 11ª e 13ª e mais inversões.
3. Sincronizar o visual do braço e a posição do balão pela conta (hoje ficam só neste aparelho).
4. Páginas próprias para Scales, Chords e Music Theory (a barra lateral ainda mostra "Em breve" em duas delas).
5. Opcional: reorganizar em `frontend/` e `backend/` e escrever uma documentação mais didática.

---

## Limitações conhecidas

- **O Supabase ainda não foi testado em um projeto real.** O backend foi validado com um banco PostgreSQL simulado e com testes de navegador usando um Supabase falso. Rode o teste de segurança (`rls.test.sql`) e os testes de login no seu projeto antes de confiar nele.
- O braço se ajusta à largura da tela. Com 24 casas, as notas precisam de pelo menos ~20 px por casa, então abaixo de ~950 px de largura (celulares e tablets pequenos) o braço ainda rola na horizontal. Com 12 casas ele cabe até no celular.
- Em celulares, a página tem rolagem horizontal pela barra lateral (já existia na versão original).
- O som do metrônomo a 500 BPM com subdivisões é rápido e os cliques se sobrepõem; é esperado.
- O campo harmônico só existe para escalas de 7 notas. Pentatônicas, Blues, Tons inteiros, Diminuta e as japonesas mostram um aviso.
