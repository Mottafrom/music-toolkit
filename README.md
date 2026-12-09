# MUSIC TOOLKIT — versão 0.1

Primeiro protótipo de uma ferramenta de consulta musical, desenvolvido com HTML, CSS e JavaScript puro.

## Como executar

1. Extraia a pasta `music-toolkit`.
2. Abra a pasta no VS Code.
3. Recomendado: execute `index.html` com a extensão **Live Server**.
4. Também é possível abrir o `index.html` diretamente em um navegador moderno, pois o projeto usa módulos JavaScript.

## O que já funciona

- Interface dark responsiva.
- Braço horizontal de guitarra com seis cordas.
- Afinações E Standard, Drop D e Eb Standard.
- 12, 15, 22 ou 24 casas.
- Cálculo automático das notas por corda e casa.
- Seleção de tônica e escalas.
- Destaque da tônica e das notas da escala.
- Opção para ocultar notas que não pertencem à escala.
- Exibição das notas, fórmula e distâncias em semitons.

## Estrutura

- `js/data`: dados musicais.
- `js/theory`: cálculos e regras de teoria.
- `js/modules`: funcionalidades da interface.
- `css`: estilos separados por responsabilidade.

## Próximas melhorias

1. Melhorar a geometria visual do braço e adicionar marcadores de casas.
2. Adicionar escolha entre sustenidos e bemóis (enarmonia).
3. Incluir intervalos e graus diretamente no braço.
4. Criar biblioteca de acordes e campo harmônico.
5. Adicionar suporte a outros instrumentos.

> Observação: a versão inicial usa nomes de notas com sustenidos como padrão. A grafia teórica correta com bemóis será adicionada na próxima etapa.
