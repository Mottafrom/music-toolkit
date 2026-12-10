# MUSIC TOOLKIT — versão 0.2

Ferramenta de consulta musical desenvolvida com HTML, CSS e JavaScript puro. O projeto combina aprendizado de desenvolvimento web com a construção de um produto de portfólio.

## Como executar

1. Extraia a pasta `music-toolkit`.
2. Abra a pasta no VS Code.
3. Execute `index.html` com a extensão **Live Server** (recomendado).
4. O projeto utiliza módulos JavaScript ES Modules; por isso, prefira um servidor local em vez de abrir o arquivo diretamente.

## Funcionalidades

- Interface dark responsiva.
- Braço horizontal de guitarra com seis cordas.
- Afinações E Standard, Drop D e Eb Standard.
- Opções de 12, 15, 22 ou 24 casas.
- Cálculo automático das notas por corda e casa.
- Seleção de tônica e escalas.
- Destaque da tônica e das notas da escala.
- Opção para mostrar somente notas da escala.
- Seleção única ou múltipla de posições no braço.
- Destaque de outras posições que possuem a mesma nota (oitavas).
- Painel com nota, corda, casa, intervalo e relação com a escala.
- Limpeza da seleção sem alterar a configuração musical.

## Estrutura

- `js/data`: dados musicais (notas, afinações e escalas).
- `js/theory`: cálculos e regras de teoria musical.
- `js/modules`: funcionalidades da interface.
- `css`: estilos separados por responsabilidade.

## Próximas etapas planejadas

1. Ampliar a biblioteca de escalas e seus dados teóricos.
2. Desenvolver módulos de acordes e campo harmônico.
3. Adicionar favoritos com armazenamento local (`localStorage`).
4. Conectar os módulos e refinar a experiência de uso.
5. Avaliar futuramente um banco de dados e sincronização entre dispositivos.

> Observação: a versão atual utiliza sustenidos como grafia padrão. A representação enarmônica com bemóis será uma melhoria futura.
