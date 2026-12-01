# COCKPIT EXPERIENCE 2.0

Registro vivo da evolução visual e de experiência do **Cockpit Eleitoral**, com prioridade mobile-first e preservação integral da arquitetura, regras de negócio e contratos existentes.

---

## Direção Criativa

O Cockpit Eleitoral combina três pilares:

- **Intelligence** — clareza, precisão tipográfica e leitura imediata de dados (números tabulares).
- **Executive** — sobriedade, confiança e uso seletivo do amarelo como assinatura da marca.
- **Tech** — fluidez, microinterações discretas e ergonomia mobile para uso com uma mão.

---

## Sprint 01 — Fundação visual e experiência de acesso (Concluída — aguardando validação visual)

### Escopo entregue

1. **Fundação do Design System e tokens centralizados** (`--cx-*` em `src/app/globals.css`, extensão no `tailwind.config.ts` e espelho tipado em `src/lib/design-tokens.ts`).
2. **Tipografia 2.0** (`Plus Jakarta Sans` para títulos/marca/editorial + `Inter` para textos funcionais, formulários, indicadores e tabelas, com `.cx-tabular` para números tabulares).
3. **Componentes fundamentais reutilizáveis** em `src/components/ui/`.
4. **Experiência de abertura discreta** (`src/components/brand-intro.tsx`).
5. **Nova experiência de login** (`/login`, via `src/components/login-experience.tsx`).

> **Compatibilidade preservada:** todos os tokens legados (`graphite`, `yellow`, `ck.*`), `AuthShell`, `AuthForm`, `/cadastro`, `/pagamento`, `/planos` e os módulos internos (`/app/*`) foram mantidos intactos sem regressões visuais ou funcionais.

---

## Tokens Visuais Centralizados

### Cores

| Categoria | Token CSS | Classe Tailwind | Valor |
| --- | --- | --- | --- |
| Identidade | `--cx-carbon` | `carbon` | `#18191B` |
| Identidade | `--cx-gold` | `gold` | `#F2B900` |
| Identidade | `--cx-gold-hover` | `gold-hover` | `#FFC933` |
| Identidade | `--cx-cloud` | `cloud` | `#F5F6F8` |
| Identidade | `--cx-pure` | `pure` | `#FFFFFF` |
| Identidade | `--cx-slate` | `cx-slate` | `#69717D` |
| Identidade | `--cx-mist` | `mist` | `#E3E6EA` |
| Dark Surface | `--cx-dark-surface` | `cx-dark-surface` | `#222427` |
| Dark Elevated | `--cx-dark-elevated` | `cx-dark-elevated` | `#2C2E32` |
| Dark Border | `--cx-dark-border` | `cx-dark-border` | `#383A3D` |
| Dark Muted | `--cx-dark-muted` | `cx-dark-muted` | `#A5A8AD` |
| Semântica | `--cx-success` | `semantic-success` | `#087F5B` |
| Semântica | `--cx-error` | `semantic-error` | `#C93636` |
| Semântica | `--cx-info` | `semantic-info` | `#3169B3` |

> **Regra de uso:** o amarelo (`gold`) é reservado à assinatura da marca e ações primárias. Cores semânticas nunca devem expressar aprovação ou reprovação de candidatos ou partidos.

### Tipografia

- **Display / Marca / Editorial:** `font-display` (`Plus Jakarta Sans`)
- **UI / Formulários / Indicadores / Tabelas:** `font-ui` (`Inter`)
- **Números tabulares:** `.cx-tabular` (`font-variant-numeric: tabular-nums`)

| Nível | Token Tailwind | Tamanho / Peso |
| --- | --- | --- |
| Display | `text-cx-display` | `32px / 700` |
| Page title | `text-cx-page` | `24px / 700` |
| Section title | `text-cx-section` | `20px / 600` |
| Label | `text-cx-label` | `16px / 600` |
| Body | `text-cx-body` | `15px / 400` |
| Caption | `text-cx-caption` | `12px / 500` |

### Geometria, Espaçamento e Motion

- Unidade base: `4px` · Margem lateral mobile: `20px` (`px-5`) · Área mínima de interação: `48px` (`min-h-[48px]`).
- Raios: Cards `16px` (`rounded-cx-card`), Inputs `12px` (`rounded-cx-input`), Botões `12px–14px` (`rounded-cx-button` / `rounded-cx-button-lg`).
- Motion (`ease-cx-out`: `cubic-bezier(0.22, 1, 0.36, 1)`):
  - Feedback de toque: `120ms` (`duration-cx-press`)
  - Microinterações: `200ms` (`duration-cx-micro`)
  - Transições de interface: `250ms` (`duration-cx-ui`)
  - Entrada de elementos: `380ms` (`duration-cx-enter`)
- `prefers-reduced-motion: reduce` desativa animações de abertura e entrada.

---

## Componentes Fundamentais (`src/components/ui/`)

| Componente | Arquivo | Características principais |
| --- | --- | --- |
| `Button` | `src/components/ui/button.tsx` | Variantes `primary`, `secondary`, `ghost`, `danger`; `tone="light \| dark"`; geometria estável durante `loading` (sem salto de layout); altura mínima `48px` (`md`) / `52px` (`lg`). |
| `Input` | `src/components/ui/input.tsx` | Suporte a `label`, `hint`, `error`, `leftSlot`, `rightSlot`, `tone="light \| dark"`, autofill dark estilizado (`.cx-input-dark`) e `16px` em mobile para evitar zoom automático no iOS. |
| `PasswordInput` | `src/components/ui/password-input.tsx` | Toggle acessível de visibilidade (`Eye`/`EyeOff` de `lucide-react`) com `aria-label` e `aria-pressed`. |
| `IconButton` | `src/components/ui/icon-button.tsx` | Alvo de toque `48px` (`md`) ou `40px` (`sm`), `aria-label` obrigatório. |
| `Card` | `src/components/ui/card.tsx` | `rounded-cx-card` (`16px`), variantes `default`, `elevated`, `subtle`, `tone="light \| dark"`. |
| `Badge` | `src/components/ui/badge.tsx` | Variantes `neutral`, `gold`, `success`, `error`, `info`, com `cx-tabular`. |
| `Skeleton` | `src/components/ui/skeleton.tsx` | Placeholder discreto para temas claro e escuro, respeitando `prefers-reduced-motion`. |
| `LoadingState` | `src/components/ui/loading-state.tsx` | Estado padronizado de carregamento com `role="status"` e `aria-live="polite"`. |
| `EmptyState` | `src/components/ui/empty-state.tsx` | Estado vazio editorial com ícone, título, descrição e ação opcional. |
| `ErrorState` | `src/components/ui/error-state.tsx` | Estado de erro acessível (`role="alert"`) em modo completo ou compacto (usado no login). |

---

## Experiência de Abertura e Login

- **`BrandIntro` (`src/components/brand-intro.tsx`):** overlay não-bloqueante (`pointer-events-none`) de `760ms` em Carbon com animação sequencial das 3 barras em Gold e entrada suave de `Cockpit`. Executa uma vez por sessão (`sessionStorage`), não atrasa autenticação nem navegação e é omitido quando `prefers-reduced-motion: reduce` está ativo. Montado em `/login` e `/app` (`src/app/app/layout.tsx`).
- **`LoginExperience` (`src/components/login-experience.tsx`):** fundo Carbon `#18191B` com variação tonal discreta, marca `COCKPIT ELEITORAL` empilhada com as 3 barras ascendentes em Gold, gráfico analítico de série temporal em Gold sobre grade sutil, eyebrow `INTELIGÊNCIA ELEITORAL`, título editorial *"Uma nova forma de compreender a política."* (com destaque em Gold), campos de e-mail e senha com ícones `Mail`/`Lock`, formulário integrado sem card pesado, sem chips decorativos e sem link fictício de recuperação de senha (inexistente no backend). Preserva integralmente o contrato `supabase.auth.signInWithPassword` e o link real para `/planos`.

---

## Verificações Executadas (Sprint 01)

- `npx tsc --noEmit`: aprovado sem erros.
- `npm run lint`: aprovado sem erros ou novos avisos.
- `npm run build`: build de produção concluído com sucesso (todas as 15 rotas estáticas/dinâmicas geradas).
- Validação mobile-first em `320px`, `360px`, `390px` e `430px`: `scrollWidth === innerWidth` (zero scroll horizontal), inputs com `48px` e botão primário com `52px`.

---

## Sprint 01.1 — Refinamento visual do Login (Concluída — aguardando validação visual)

Refinamentos aplicados mantendo integralmente marca, tipografia, paleta, formulário, botão principal, link para `/planos` e contratos de autenticação:

1. **Nova assinatura gráfica (`TerritorialNetworkGraphic`):** substituição do gráfico de linha ascendente (estética financeira) por uma composição SVG responsiva e determinística (sem dependências externas) inspirada em inteligência territorial e redes de informação — malha fluida de partículas em Gold com fade nas bordas sobre Carbon, conexões finas entre nós distribuídos organicamente e um nó focal com anéis concêntricos discretos.
2. **Compactação vertical (~25%):** redução da altura da assinatura gráfica (`92px` no mobile, `76px` em telas de altura `<= 700px`, `112px` em `sm+`) e dos espaçamentos entre marca, gráfico, título e formulário, priorizando a visibilidade completa do formulário e do botão **"Entrar no Cockpit"** acima da dobra em celulares compactos.
3. **Rodapé discreto:** texto reduzido a *"Acesso autenticado"* (sustentado diretamente pelo fluxo Supabase Auth + middleware de sessão), com linhas sutis laterais no mobile, ícone discreto e posicionamento natural no fluxo (sem `position: fixed`, não interfere no teclado virtual).

---

## Sprint 02 — Home Experience & Mobile Navigation (Concluída — aguardando validação visual)

### Escopo entregue

1. **Home pós-login (`/app` via `src/components/home/home-experience.tsx`):**
   - Superfície predominantemente clara (`Cloud #F5F6F8`) com cards brancos (`Pure #FFFFFF`) e identidade Carbon & Gold preservada.
   - Ordem exata do mockup: Header minimalista claro (3 barras Gold + `COCKPIT ELEITORAL` + botão circular de perfil) → Recepção (*"Olá, vamos analisar?"* com `analisar?` em dourado acessível `--cx-gold-text: #8F6200`, contraste WCAG AA ≥ 4.9:1 sobre `Gold Soft` e `Cloud`) → Busca global → 4 Atalhos em linha única (`Resultados` em destaque Gold, `Comparar`, `Histórico`, `Cidades`) → Card editorial **Cenário 2026** → **Consultas recentes** → **Bottom Navigation** persistente.
   - No desktop (`lg+`), composição em 2 colunas equilibradas mantendo a navegação superior desktop no `AppShell`.
   - Entrada suave (`.cx-enter`) executada apenas uma vez por sessão (`sessionStorage`) e respeitando `prefers-reduced-motion`.

2. **Busca Global real (`src/components/home/global-search-bar.tsx` + `src/lib/services/busca-global-service.ts`):**
   - Consulta os endpoints reais autenticados já existentes (`/api/resultados/2026` e `/api/painel-cidade`), com cache em memória e busca tolerante a acentuação.
   - Resultados agrupados por **Candidatos**, **Cidades** e **Cargos**, com estados de carregamento, vazio e erro, além de botão para salvar consulta.

3. **Card editorial Cenário 2026 (`src/components/home/cenario-2026-card.tsx`):**
   - Fundo Carbon profundo com assinatura territorial abstrata em SVG (ondas de partículas + rede geográfica + nó focal concentrados à direita; lado esquerdo limpo e escuro para leitura). Sem fotografia de Brasília/Congresso ou símbolos partidários.
   - Encaminha para `/app/resultados` (base real de 2026).

4. **Consultas recentes e Salvos (`src/lib/services/user-activity-store.ts`):**
   - Persistência local (`localStorage`) isolada por `userId` com limpeza automática no logout.
   - Sem registros fictícios: exibe estado vazio *"Suas consultas recentes aparecerão aqui."* até haver interações reais.

5. **Bottom Navigation persistente (`src/components/mobile-bottom-nav.tsx`) e destinos reais:**
   - 4 itens no mobile (`md:hidden`): **Início** (`/app`), **Explorar** (`/app/explorar`), **Salvos** (`/app/salvos`) e **Conta** (`/app/conta`).
   - Safe-area inferior respeitada e espaçamento `pb-24` no conteúdo para evitar sobreposição.
   - Destaque ativo em `Gold Soft (#FFF5D6)` + `Gold Text (#B48000)`.

### Dependências e limitações registradas

- Os 4 módulos internos de análise (`/app/resultados`, `/app/comparativos`, `/app/evolucao`, `/app/cidade`) não foram alterados nesta sprint (conforme escopo); hoje eles controlam filtros por estado local e ainda não hidratam query params (`?municipio=`, `?candidato=`, `?cargo=`) enviados pela busca global ou consultas recentes. Essa hidratação está preparada nas URLs e fica prevista para a sprint de evolução dos módulos internos.
- O login (`/login`) permaneceu integralmente inalterado.

---

## Sprint 03 — Redesign da experiência de Resultados Eleitorais (Concluída — aguardando validação visual)

Princípio adotado: **"Primeiro a resposta. Depois os números. Por último, a profundidade."**

### Escopo entregue

1. **Header compacto e funcional (`/app/resultados`):**
   - No mobile: botão Voltar (`/app`), marca `COCKPIT ELEITORAL` com as 3 barras Gold, ação **Salvar consulta** (integrada a `user-activity-store.ts`) e **Compartilhar** (Web Share API com fallback para cópia de link + feedback visual).
   - Título editorial *"Resultados eleitorais"* + descrição *"Consulte o desempenho de candidatos e a distribuição dos votos."*

2. **Momento 01 — Consulta (seletor pesquisável unificado em bottom sheet):**
   - Estado inicial limpo (*"De quem você deseja consultar os resultados?"*) com **Eleição**, **Cargo** e um único campo pesquisável de **Candidato** (*"Buscar por nome, número ou partido"*), eliminando a redundância entre select e filtro separado.
   - **`CandidatePickerSheet` (`src/components/resultados/candidate-picker-sheet.tsx`):** bottom sheet no mobile (modal centralizado no `sm+`) com pesquisa instantânea tolerante a acentuação, foto oficial (`CandidatoAvatar`), nome, partido, número e cargo. Ao selecionar, carrega os resultados e recolhe os filtros automaticamente.
   - Orientação discreta abaixo do card (*"Conheça os resultados eleitorais — Consulte a votação, a presença nos municípios e os resultados por bairro e seção."*), sem gráficos vazios ou números zerados.
   - Após seleção: resumo compacto do contexto (`Ano`, `Cargo`, `Candidato`) com botão **"Alterar"** que expande suavemente os filtros.
   - Hidratação automática via `?cargo=` e `?candidato=` quando o usuário chega pela Busca Global da Home, Recentes ou Salvos.

3. **Momento 02 — Resposta:**
   - **`CandidateOverviewCard` (`src/components/resultados/candidate-overview-card.tsx`):** card único Carbon & Gold com grafismo de ondas douradas à direita, fotografia oficial (`CandidatoAvatar` com fallback de iniciais), identificação sem repetição de situação eleitoral, **Total de votos** em destaque Gold e indicadores agrupados (`Municípios com votos`, `Seções com votos`, `Média / seção`).
   - **`VoteDistributionCard` (`src/components/resultados/vote-distribution-card.tsx`):** síntese factual calculada dinamicamente (*"{Município} concentra X% dos votos registrados para o candidato."*), barra horizontal única (sem gráfico de rosca redundante), prévia dos principais municípios + agrupamento *"Outros (N municípios)"* e acesso direto ao ranking completo.

4. **Momento 03 — Exploração (`ExploreSection` + divulgação progressiva):**
   - **`ExploreSection` (`src/components/resultados/explore-section.tsx`):** três pontos de entrada claros (**Mapa eleitoral**, **Municípios**, **Bairros e seções**) em linhas compactas no mobile e grade 3 colunas no `sm+`.
   - Aprofundamento sob demanda preservando integralmente `MapaCoberturaMunicipios`, ranking completo com busca/ordenação/paginação e hierarquia territorial `município → bairro → seção` sem reiniciar a consulta.

5. **Estados tratados e refinamentos aplicados:**
   - `ResultadosSkeleton` durante o carregamento, `ErrorState` com ação *"Tentar novamente"*, estado de zero votos diferenciado de ausência de dados e fallback de avatar quando foto oficial não está disponível.
   - **Situação eleitoral com cores semânticas discretas e flexão de gênero (`src/lib/resultados-format.ts`):** verde discreto para *Eleito/Eleita*, dourado para *Suplente* e cinza neutro para *Não eleito/Não eleita*.
   - **Nomes territoriais naturalizados (`formatarNomeTerritorio`):** municípios e bairros exibidos em Title Case natural com preposições corretas (ex.: *Picos*, *Teresina*, *Castelo do Piauí*) em vez de caixa alta.
   - **Clareza de indicadores e numerais tabulares:** rótulo explícito *"Votos por seção com voto"* e `.cx-tabular` aplicado em todos os indicadores quantitativos.
   - **Integridade de denominadores verificada:** confirmada em `resumoGeral2026` e `resumirMunicipios2026` (`pctTotal = votosMunicipio / totalVotosCandidato`, `outrosPct = outrosVotos / totalVotosCandidato` fechando 100%, e `mediaSecao = votos / secoesComVoto`).

### Decisões de divergência em relação ao mockup

- **Sem gráfico de rosca redundante:** conforme diretriz da sprint, a distribuição dos votos utiliza apenas a síntese textual + barra horizontal de concentração + prévia dos principais municípios.
- **Filtros compactos adaptativos no mobile:** em vez de forçar 3 selects lado a lado em telas estreitas, após a consulta exibe-se um resumo compacto com expansão sob demanda (**"Alterar"**).
- **Cards de exploração empilhados no mobile:** em telas estreitas (`< sm`), **Mapa eleitoral**, **Municípios** e **Bairros e seções** são exibidos como linhas interativas confortáveis com área de toque `>= 68px`.

---

## Sprint 03.1 — Redesign do Mapa Eleitoral (Concluída e aprovada)

### Escopo entregue

1. **Classificação dinâmica Fisher-Jenks (`src/lib/jenks-breaks.ts`):**
   - Implementação pura em TypeScript (sem novas dependências externas) operando sobre valores positivos distintos ponderados por frequência.
   - Até 4 classes de intensidade dourada (`#FFF0BC`, `#FCDD70`, `#E5B000`, `#A97900`), reduzindo automaticamente quando há menos de 4 valores distintos e adaptando a paleta para manter contraste.
   - Separação explícita entre **Sem votos (`#E5E7EB`)** e **Sem dados** (padrão SVG hachurado `#cx-map-nodata`).
   - Intervalos inteiros sem lacunas e sem sobreposição, memorizados via `useMemo` e recalculados automaticamente a cada mudança de candidato.

2. **Mapa interativo protagonista (`src/components/mapa-cobertura-municipios.tsx`):**
   - Geometria territorial real preservada (`/api/geo/malha-municipios-pi`), fundo neutro `#F8F9FA`, limites discretos e transição suave de cores (`motion-reduce:transition-none`).
   - Controles discretos de **Zoom +**, **Zoom -** e **Centralizar**, além de arraste (pan) quando em zoom.
   - **Legenda dinâmica ("Intensidade de votação"):** faixas formatadas em `pt-BR`, diferenciação entre zero votos e ausência de dados, e texto auxiliar *"Escala ajustada à votação do candidato selecionado."* (sem expor jargão estatístico na UI).
   - **Interação com municípios:** toque/clique destaca o contorno do município em Carbon e abre um **bottom sheet compacto** com nome naturalizado, total de votos, percentual sobre o total do candidato, posição no ranking municipal, seções com votos e botão principal **"Ver resultados do município"** (direciona ao detalhamento preservando todo o contexto).

3. **Tela dedicada do Mapa Eleitoral (`src/components/resultados/mapa-eleitoral-view.tsx`):**
   - Aberta diretamente a partir de **Explore os resultados → Mapa eleitoral** preservando o candidato selecionado (sem exigir nova seleção).
   - Header padrão (Voltar, marca `COCKPIT ELEITORAL`, Salvar e Compartilhar), título *"Mapa eleitoral"*, contexto compacto do candidato com botão **"Alterar"** (abre `CandidatePickerSheet` e recalcula o mapa em tempo real) e resumo territorial unificado (municípios com votos / total + percentual de cobertura).

---

## Etapa 05 — Redesign do Ranking de Municípios (Concluída — aguardando validação visual)

### Escopo entregue

1. **Lógica de ranking, empates e concentração (`src/lib/ranking-municipios.ts`):**
   - `rankMunicipios`: atribui `posicaoOriginal` fixa pela votação original utilizando **Standard Competition Ranking** (`1, 2, 2, 4`) com desempate determinístico por nome alfabético (`pt-BR`) e código do município. Municípios com `0` votos ou `semDados` recebem `posicaoOriginal: null` (exibem `"—"`).
   - `calcularConcentracaoTop3`: calcula a participação dos até 3 municípios mais votados sobre o total de votos da consulta (nunca recalculada por busca textual e protegida contra divisão por zero), adaptando a frase para 1, 2 ou 3 municípios.
   - `filtrarEOrdenarRanking`: aplica os filtros `Com votos` (padrão), `Todos` e `Sem votos`, busca instantânea case/accent-insensitive em toda a base da consulta (`normalizeSearchText`), e as 5 ordenações (`Maior votação`, `Menor votação`, `Nome do município`, `Maior cobertura de seções`, `Menor cobertura de seções`) mantendo `posicaoOriginal` intacta e `semDados` sempre diferenciados de zero votos.

2. **Tela dedicada do Ranking de Municípios (`src/components/resultados/ranking-municipios-view.tsx`):**
   - **Header padrão:** Voltar, `COCKPIT ELEITORAL`, Salvar e Compartilhar; título **"Ranking de municípios"** e subtítulo *"Explore a votação em cada município."*, sem elementos decorativos.
   - **Card compacto escuro de contexto do candidato:** foto oficial (com fallback de iniciais), nome, partido e número, cargo, ano da eleição, total de votos destacado em dourado (`.cx-tabular`), municípios com votos em relação ao total e ação **"Alterar"** (abre `CandidatePickerSheet`).
   - **Card analítico único branco ("Concentração da votação"):** frase factual dinâmica com destaque tipográfico no percentual e barra horizontal proporcional exata.
   - **Busca, filtros e ordenação:** busca instantânea (*"Buscar município..."*), controle segmentado (`Com votos` | `Todos` | `Sem votos`) e botão compacto que abre bottom sheet de ordenação (5 opções).
   - **Lista agrupada em superfície branca única:** divisores discretos, 3 linhas organizadas para mobile (1ª linha: posição + nome sem truncar + votos tabulares; 2ª linha: percentual + cobertura de seções; 3ª linha: barra horizontal proporcional exata à fórmula `votos / totalVotosCandidato × 100`, sem normalizar pelo líder e sem largura mínima artificial), chevron de navegação e carregamento progressivo (40 itens + *"Ver todos os municípios"*).

3. **Integração e preservação de contexto (`src/components/resultados-panel.tsx`):**
   - Aberta ao tocar em **Municípios** (em *Explore os resultados*) ou **Ver ranking / Outros** (em *Distribuição dos votos*).
   - Ao tocar em um município, direciona ao detalhamento existente de bairros e seções preservando candidato, cargo, ano, busca, filtro, ordenação e posição de rolagem (`scrollY`).
   - Ao clicar em **"Voltar ao ranking"**, retorna à tela de Ranking restaurando filtros, ordenação e `scrollY`.

---

## Próxima Etapa (aguardando validação visual)

- Aprovação visual e funcional do Ranking de Municípios antes de avançar para os demais módulos.
