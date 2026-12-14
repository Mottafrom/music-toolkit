# MUSIC TOOLKIT

Plataforma de ferramentas musicais para estudar guitarra. A versão atual mostra um braço interativo (notas, escalas e afinações) e um metrônomo. Conta, favoritos e sincronização entre aparelhos entram quando o [Supabase](https://supabase.com) está configurado; sem essa configuração, o app continua funcionando só neste aparelho.

O código está separado em duas pastas para ficar fácil de estudar e de crescer, sem um servidor Node inventado só para “parecer backend”.

## Tecnologias

- HTML, CSS e JavaScript no navegador (módulos ES). Não há etapa de build.
- Web Audio API no metrônomo.
- `localStorage` para preferências e favoritos neste aparelho.
- Supabase (PostgreSQL, login e Realtime) como backend, quando configurado. O navegador fala com ele direto, com a chave pública. Quem protege os dados é o Row Level Security no banco.
- Node.js 18+ apenas para os testes (`npm test`). O app em si não precisa de Node.

## Como instalar e executar

1. Abra a pasta `music-toolkit` (a raiz do projeto, não só `frontend/`).
2. Sirva essa pasta com um servidor local. Módulos JavaScript não funcionam ao abrir o arquivo direto no disco.
   - **Live Server** (VS Code / Cursor): clique com o botão direito em `frontend/index.html` → Open with Live Server. A URL fica parecida com `http://127.0.0.1:5500/frontend/index.html`.
   - Ou, na raiz do projeto: `npx serve .` e abra o caminho `/frontend/`.
3. O braço e o metrônomo já funcionam. Login e sincronização pedem o guia [SETUP-SUPABASE.md](SETUP-SUPABASE.md).

O servidor precisa ser a **raiz do projeto**. A página importa arquivos de `backend/`. Se o servidor apontar só para `frontend/`, esses imports quebram.

Testes automáticos (opcional): `npm test` na raiz.

## Estrutura de pastas

```
music-toolkit/
├── frontend/                 Interface: o que a pessoa vê e clica
│   ├── index.html            Página única da aplicação
│   ├── css/                  Estilos, um arquivo por assunto
│   └── js/
│       ├── app.js            Liga os controles do braço e atualiza a tela
│       ├── session.js        Liga a tela a conta, favoritos e sincronização
│       ├── config/           Valores padrão (tônica, escala, metrônomo)
│       ├── data/             Catálogos: notas, escalas e afinações
│       ├── theory/           Cálculo da escala (sem mexer na tela)
│       └── modules/          Cada ferramenta da interface
│           ├── fretboard.js
│           ├── scales.js
│           ├── metronome/
│           ├── metronome-prefs.js
│           ├── account-ui.js
│           └── favorites-ui.js
├── backend/                  Dados da conta e o banco. Não é um servidor Node
│   ├── js/
│   │   ├── config/           URL e chave pública do Supabase
│   │   ├── services/         Login, perfil, preferências, favoritos, sync e cache local
│   │   └── utils/            Validação, erros e tipos de favorito
│   └── supabase/
│       ├── migrations/       SQL do banco, na ordem 0001 → 0006
│       └── tests/            Teste de segurança (RLS)
├── tests/                    Testes de validação e de sincronização
├── package.json              Só o comando npm test
└── SETUP-SUPABASE.md         Como criar o projeto no Supabase
```

### O que cada pasta faz

| Pasta | Responsabilidade |
|---|---|
| `frontend/` | HTML, CSS e o JavaScript que desenha o braço, o metrônomo, a conta e os favoritos. |
| `frontend/js/data` | Listas musicais. É a única cópia de notas, escalas e afinações. |
| `frontend/js/theory` | Regras de cálculo. `scale-engine.js` monta a escala; `scales.js` só mostra o resultado. |
| `frontend/js/modules` | Uma ferramenta por arquivo. O metrônomo tem pasta própria (`index.js` + `audio-engine.js`). |
| `frontend/js/session.js` | Ponte. Restaura preferências, mostra favoritos e, se o Supabase existir, inicia o login. |
| `backend/js/services` | Fala com o Supabase e guarda cópia no `localStorage`. A tela não chama o banco direto. |
| `backend/js/utils` | Confere se um dado vindo da rede ou do cache é aceitável antes de aplicar na tela. |
| `backend/supabase` | O backend de verdade hoje: tabelas, regras de segurança e teste de RLS. |
| `tests/` | Roda no Node, sem navegador e sem Supabase real. |

## Como o frontend fala com o backend

Não existe API própria neste repositório. O fluxo é:

1. `frontend/js/app.js` desenha o braço e o metrônomo sozinho.
2. No final, ele carrega `session.js` com `import()` dentro de `.catch`. Se isso falhar, o braço continua.
3. `session.js` lê os controles (`getPreferences`) e devolve valores vindos de outro aparelho (`applyPreferences`).
4. Os serviços em `backend/js/services` gravam no `localStorage` e, com o Supabase configurado, enviam e recebem da conta do usuário.
5. A validação em `backend/js/utils` usa os catálogos de `frontend/js/data`, para não haver duas listas de escalas.

Enquanto `backend/js/config/supabase-config.js` estiver com `COLE_AQUI`, o app fica em modo local: favoritos e ajustes só neste aparelho.

## Guia rápido para navegar no código

Abra a pasta do que você quer entender. O nome do arquivo diz a função.

| Quero… | Abra |
|---|---|
| Ver a página | `frontend/index.html` |
| Mudar cor, espaço ou tipografia | `frontend/css/` (`variables.css` tem as cores; `fretboard.css` e `metronome.css` são das ferramentas) |
| Entender o clique no braço | `frontend/js/modules/fretboard.js` e `frontend/js/app.js` |
| Mudar como a nota de cada casa é calculada | `frontend/js/data/notes.js` |
| Adicionar ou corrigir uma escala | `frontend/js/data/scales-data.js` e a opção correspondente em `frontend/index.html` |
| Mexer no som ou no compasso do metrônomo | `frontend/js/modules/metronome/` |
| Ver por que o 6/8 soa diferente | `frontend/js/modules/metronome/audio-engine.js` |
| Corrigir login ou sincronização | `backend/js/services/` |
| Corrigir “valor inválido virou o padrão” | `backend/js/utils/validators.js` |
| Mudar tabelas ou permissões | `backend/supabase/migrations/` |

`app.js` é o lugar da tela do braço. `session.js` é o lugar da conta. Evite colocar regra de banco dentro de `fretboard.js`, e evite desenhar HTML dentro de `backend/js/services`.

## Como adicionar uma funcionalidade

1. **Algo visual de uma ferramenta que já existe** (por exemplo um novo controle do braço): HTML em `frontend/index.html`, estilo no CSS daquela ferramenta, lógica no módulo correspondente e, se mudar o que é salvo, o campo em `frontend/js/config/defaults.js` e em `validators.js`.
2. **Nova ferramenta musical** (acordes, campo harmônico, outro instrumento): novo módulo em `frontend/js/modules/`, catálogo em `frontend/js/data/` se forem dados, e um link na navegação do `index.html`. A sidebar já reserva Scales, Chords e Music Theory.
3. **Algo que precisa de conta ou banco** (favorito de acorde, nova preferência): serviço em `backend/js/services`, tipo em `backend/js/utils/favorite-types.js` quando for favorito, e SQL novo em `backend/supabase/migrations/` só se a tabela ainda não servir. Favoritos de acordes não precisam de SQL novo: a tabela já é genérica (`item_type` + `item_key`).
4. **Servidor próprio no futuro** (se um dia o navegador não puder falar com o banco direto): crie esse servidor dentro de `backend/`, sem mover a interface. Os módulos de `frontend/js/modules` devem continuar recebendo dados prontos, não SQL.

## Funcionalidades que já existem

- Braço horizontal de 6 cordas, com 12, 15, 22 ou 24 casas.
- Afinações E Standard, Drop D e Eb Standard.
- Escalas (maior, menor natural, pentatônicas, blues e modos), com opção de mostrar só as notas da escala.
- Seleção única ou múltipla, destaque da mesma nota em outras casas, painel com intervalo e relação com a escala.
- Metrônomo: 40–240 BPM, compassos 2/4, 3/4, 4/4 e 6/8, subdivisões, acento, indicador visual e Tap Tempo. No 6/8 o pulso são dois tempos principais (semínimas pontuadas) e as batidas visuais são as seis colcheias, com acento em 1 e acento secundário em 4.
- Favoritos e preferências neste aparelho.
- Com Supabase: cadastro, login, perfil, sincronização de preferências (incluindo o metrônomo) e de favoritos.

A grafia padrão das notas é com sustenido. Bemóis na interface ainda não existem (`accidental` está reservado nos padrões).

## O que esta arquitetura deixa pronto, sem implementar agora

- Biblioteca maior de escalas e de acordes.
- Campo harmônico e ferramentas de composição.
- Outros instrumentos (o braço hoje assume 6 cordas em `tunings.js`).
- Favoritos de outros tipos, pelo registro em `favorite-types.js`.
- Banco, cadastro e sincronização: o esqueleto Supabase já está em `backend/supabase` e `backend/js/services`. Falta a sua conta no painel, seguindo o SETUP.
- Um servidor de API separado, se no futuro o acesso direto ao Supabase deixar de ser suficiente.

## Dependências

Nenhuma dependência instalada por `npm` para rodar o app. O cliente do Supabase é carregado no navegador a partir de `https://esm.sh/@supabase/supabase-js@2.58.0` (`backend/js/services/supabase-client.js`), só quando a URL e a chave foram preenchidas.

Para os testes: Node.js 18 ou mais novo. `package.json` não lista pacotes; `npm test` usa o test runner do próprio Node.
