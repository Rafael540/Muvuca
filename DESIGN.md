---
version: "alpha"
name: Muvuca
description: "Biblioteca pessoal, serena e visual para links e prompts."
colors:
  primary: "#18181B"
  on-primary: "#FAFAFA"
  accent: "#A3E635"
  accent-hover: "#84CC16"
  on-accent: "#1A2E05"
  background: "#FAFAFA"
  surface: "#FFFFFF"
  surface-muted: "#F4F4F5"
  foreground: "#18181B"
  muted: "#71717A"
  border: "#E4E4E7"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  dark-background: "#09090B"
  dark-surface: "#18181B"
  dark-surface-muted: "#27272A"
  dark-foreground: "#FAFAFA"
  dark-muted: "#A1A1AA"
  dark-border: "#3F3F46"
typography:
  display:
    fontFamily: "Geist Sans"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  heading:
    fontFamily: "Geist Sans"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist Sans"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "Geist Mono"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
  pixel-label:
    fontFamily: "Geist Pixel"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1
rounded:
  sm: "0.375rem"
  md: "0.625rem"
  lg: "0.875rem"
  full: "9999px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  6: "1.5rem"
  8: "2rem"
  12: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "2.5rem"
    padding: "0 1rem"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "1rem"
  app-shell-light:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
  app-shell-dark:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-foreground}"
  card-dark:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-foreground}"
    rounded: "{rounded.lg}"
    padding: "1rem"
  control-dark:
    backgroundColor: "{colors.dark-surface-muted}"
    textColor: "{colors.dark-foreground}"
    rounded: "{rounded.md}"
  metadata-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  metadata-dark:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-muted}"
  divider-light:
    backgroundColor: "{colors.border}"
  divider-dark:
    backgroundColor: "{colors.dark-border}"
  destructive-button:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-danger}"
    rounded: "{rounded.md}"
---

## Overview

Muvuca é uma galeria editorial para memória digital: calma, precisa e convidativa à exploração. A referência é uma estante bem curada, não um dashboard corporativo. O Lime 400 é um sinal de ação e foco, não uma tinta de fundo predominante. A interface se apoia em neutros zinc, grandes áreas de respiro e tipografia nítida.

## Colors

O modo claro usa fundo quase branco e cards brancos; o escuro usa zinc profundo, nunca preto puro em excesso. `accent` aparece em CTA primário, seleção, foco e pequenos indicadores. Não use Lime para texto em fundo claro: `on-accent` é o texto escuro de contraste. Tags podem usar tons suaves, mas cor nunca é o único portador de significado.

## Typography

Geist Sans é a voz principal. Geist Mono serve domínio, data, URL abreviada e metadados. Geist Pixel é reservado a micro-rótulos decorativos ou de estado; não usar em conteúdo longo, controles essenciais ou texto menor que 12 px. Títulos de card têm no máximo duas linhas; descrições, três.

## Layout

Conteúdo em `max-width: 1440px`, margem lateral responsiva de 16 px (mobile), 24 px (tablet) e 32 px (desktop). A área de trabalho tem sidebar de 248 px no desktop e drawer no mobile. A galeria usa grid fluido: mínimo de card 240 px, gap 16 px, uma coluna no mobile. Cabeçalho é compacto, sticky e contém busca, alternância de tema e ação de adicionar.

Ordem de leitura: navegação de tags, cabeçalho contextual, filtros/classificação, galeria. Em tela pequena, priorizar busca e ação de adicionar; filtros ficam em sheet/drawer. Respeitar `prefers-reduced-motion`.

## Elevation & Depth

A profundidade é discreta: cards repousam com borda `border` e sem sombra no estado normal. No hover, use `translateY(-2px)` e sombra suave; no foco, não mova o elemento sem manter um anel de foco de 2 px em Lime com offset. Dialogs e sheets têm overlay zinc translúcido e superfície elevada. Nunca empilhe sombras pesadas.

## Shapes

Cards e superfícies usam `lg`; inputs, botões e menus usam `md`; badges de tag usam `full`. Ícones Lucide em traço de 1.75–2 px. Thumbnails usam proporção 16:10, borda leve e fallback de monograma/domínio — não há bloco cinza sem intenção.

## Components

- **AppShell:** sidebar de tags, header global e área de conteúdo. Mantém o contexto sem poluir a tela.
- **SearchCommand:** input amplo com ícone, atalho visível e resultados agrupados por itens/tags. Debounce e `aria-live` para a contagem.
- **TagTree:** árvore com disclosure, contador de rollup e menu contextual. Seleção combina fundo suave, ícone e texto; não apenas cor.
- **LibraryCard:** thumbnail/fallback, título, domínio ou rótulo `PROMPT`, descrição, tags e menu. Card inteiro abre o destino/visualização; menu não deve acionar navegação.
- **PromptCard:** variante sem thumbnail obrigatória, trecho em Geist Mono e botão explícito de copiar com feedback de sucesso.
- **ItemEditor:** dialog ou sheet com campos mínimos, validação inline e separação clara entre salvar e cancelar.
- **ImportStepper:** escolher arquivo, revisar árvore/duplicatas, confirmar, resultado. Cada etapa possui loading, erro recuperável e sucesso verificável.
- **EmptyState:** ilustração geométrica mínima, frase específica ao contexto e uma ação única. Exemplos: biblioteca vazia, tag sem itens, busca sem resultado.
- **Skeletons:** replicam a geometria de sidebar, busca e cards; não usar spinner sozinho para carregamentos de página.
- **Feedback:** toast para ações breves e alert inline para erro. Erros explicam como continuar, sem detalhes internos.

Use componentes shadcn/ui como base (Button, Input, Dialog, Sheet, DropdownMenu, Command, Tooltip, Skeleton, Toast/Sonner, Alert, Badge, Tabs e Select), customizados pelos tokens acima. Componentes novos devem manter API pequena, estados disabled/loading/error e atributos ARIA adequados.

## Do's and Don'ts

**Faça:** preserve espaço em branco; use contraste AA; revele complexidade só quando necessária; deixe o estado atual e a próxima ação evidentes; use skeleton + mensagens de erro que permitam tentativa novamente.

**Não faça:** gradientes chamativos, glassmorphism, bordas excessivas, dashboards com métricas, sidebars cheias de ícones sem rótulo, texto Lime em superfícies claras, ou animações que atrasem a tarefa. Não invente elementos fora do escopo do PRD.
