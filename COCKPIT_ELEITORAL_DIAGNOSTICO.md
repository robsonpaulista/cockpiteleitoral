# COCKPIT ELEITORAL — Diagnóstico Técnico, Funcional e de Maturidade

**Data da análise:** 30/11/2026  
**Escopo avaliado:** Repositório `cx-resultados` (aplicação web **COCKPIT ELEITORAL**), incluindo código-fonte (`src/`), scripts de carga (`scripts/`), configurações de projeto, arquivos de dados/cache verificáveis e documentação de produto existente (`README.md`, `COCKPIT_Documentacao_Projeto_v01.pdf`, `COCKPIT_especificacao_landing_premium_Cursor.md`).  
**Finalidade:** Base factual para avaliação externa de produto, arquitetura, experiência do usuário e maturidade comercial.

> **Nota metodológica:** Todo o conteúdo abaixo deriva exclusivamente do código-fonte e artefatos efetivamente presentes no projeto. Funcionalidades documentadas apenas como intenção, placeholder ou texto comercial são explicitamente distinguidas das funcionalidades operacionais.

---

## 1. Visão geral do produto

### 1.1 Propósito, público-alvo e proposta de valor
O **COCKPIT ELEITORAL** (`package.json` → `cx-resultados`) é uma aplicação SaaS voltada à consulta e análise de resultados eleitorais públicos do TSE, estruturada como produto comercial independente do hub de gestão de mandato **Cockpit X** (conforme `README.md` e `COCKPIT_Documentacao_Projeto_v01.pdf`).

- **Propósito:** Permitir a exploração visual e analítica de resultados por cargo, candidato e recorte territorial (Estado → Município → Bairro → Seção eleitoral), além de comparativos seção a seção, evolução histórica entre pleitos e painel consolidado por município.
- **Público-alvo implícito/documentado:** Candidatos, equipes de campanha, assessorias políticas, consultores e analistas eleitorais que necessitam consultar desempenho eleitoral sem adotar um sistema completo de gestão de mandato.
- **Proposta de valor:** Interface limpa, responsiva (desktop e mobile) e orientada a recortes territoriais, eliminando planilhas manuais sobre bases públicas do TSE e entregando leitura rápida de desempenho, comparação direta entre candidaturas e histórico eleitoral.

### 1.2 Escopo atual e diferenciais
**Implementado e operacional no código atual:**
- **Landing page comercial** com demonstração interativa (dados ilustrativos), apresentação de funcionalidades, planos e FAQ (`src/app/page.tsx`, `src/app/planos/page.tsx`).
- **Autenticação via Supabase Auth** com cadastro, login e encerramento de sessão (`src/app/login/page.tsx`, `src/app/cadastro/page.tsx`, `src/components/auth-form.tsx`).
- **4 módulos analíticos autenticados:**
  1. **Resultados por seção** (`/app/resultados`) — drill-down Estado → Município → Bairro → Seção, gráfico de distribuição por município e mapa SVG do Piauí com cobertura municipal clicável.
  2. **Comparativos por seção** (`/app/comparativos`) — confronto de 2 a 4 candidatos seção a seção, faixas de diferença (votos, `%` da soma, `%` de referência), insights automáticos, marcação de seções (desktop) e exportação CSV.
  3. **Evolução histórica** (`/app/evolucao`) — comparação nominal de candidatos de 2026 com seus desempenhos em 2022 e 2024, com detalhamento por município.
  4. **Painel por cidade** (`/app/cidade`) — visão municipal unificada de 4 cargos (Dep. Estadual 2026, Dep. Federal 2026, Prefeito 2024, Vereador 2024) + ranking de partidos (2024/2026), filtro cruzado por partido, situação (`E/S/N`) e gaveta expansível de histórico eleitoral na cidade.

**Diferenciais técnicos observáveis no produto:**
- Granularidade real até a **seção eleitoral e local de votação** para deputados de 2026 no Piauí (`10.225` seções, `3.366` locais).
- **Pareamento nominal entre eleições** (`src/lib/evolucao-historica.ts`) sem depender de número de urna, combinando nome civil, nome de urna e normalização de títulos políticos.
- **Mapa territorial leve em SVG puro** (`src/components/mapa-cobertura-municipios.tsx`), sem dependência de bibliotecas pesadas de mapas, com drill-down direto por clique no município.
- **Proxy de fotos oficiais do TSE** (`src/lib/services/candidatos-foto.ts`) com leitura por faixa de bytes (ZIP local ou HTTP Range remoto na CDN do TSE), evitando extrair centenas de megabytes em disco.

### 1.3 Modelo comercial e planos de assinatura
Definido em `src/lib/plans.ts` e renderizado em `src/components/plan-cards.tsx`:

| Plano | ID | Mensal | Anual (equivalente mensal) | Desconto exibido | Proposta / destaques anunciados |
| --- | --- | --- | --- | --- | --- |
| **COCKPIT** | `cockpit` | R$ 129,90/mês | R$ 1.299/ano (R$ 108,25/mês) | −17% | Resultados eleitorais, Comparativos, Evolução eleitoral, Análises territoriais, Gráficos e indicadores, 1 usuário · web e mobile. |
| **COCKPIT PRO** *(Recomendado)* | `pro` | R$ 149,90/mês | R$ 1.499/ano (R$ 124,92/mês) | −17% | Tudo do COCKPIT + Relatórios prontos em PDF, Impressão dos relatórios, Layout e informações predefinidos, Geração a partir dos filtros da análise, 1 usuário · web e mobile. |

> **Atenção — lacuna comercial crítica:** A diferenciação entre planos existe **apenas na camada de copy e metadados de cadastro**. Não há integração de pagamento (Asaas é apenas stub/placeholder), não há validação de assinatura ativa (`entitlements`) e **não existe implementação de geração de relatórios em PDF nem modo de impressão** no código atual.

---

## 2. Arquitetura técnica

### 2.1 Stack tecnológica e dependências
Conforme `package.json`:

- **Framework:** Next.js `14.2.35` (App Router)
- **Biblioteca UI:** React `18` / `react-dom` `18`
- **Linguagem:** TypeScript `^5` (`strict: true`, target `ES2017`, `moduleResolution: "bundler"` em `tsconfig.json`)
- **Estilização:** Tailwind CSS `^3.4.1`, PostCSS `^8`
- **Ícones:** `lucide-react` `^1.75.0`
- **Autenticação:** `@supabase/supabase-js` `^2.119.0` e `@supabase/ssr` `^0.12.7`
- **Linting:** ESLint `^8` + `eslint-config-next` `14.2.35` (`.eslintrc.json`)
- **Dependências ausentes (relevante para o diagnóstico):** Não há bibliotecas de gráficos (gráficos são SVG/HTML próprios), não há biblioteca de mapas (mapa é SVG próprio), não há ORM/driver SQL, não há SDK de pagamento, não há biblioteca de geração de PDF, não há framework de testes e não há SDK de observabilidade/error tracking.

### 2.2 Frontend, backend, banco de dados e infraestrutura
- **Frontend:** Next.js App Router combinando Server Components finos (páginas e layouts) com Client Components (`'use client'`) que concentram estado, filtros, ordenação, agrupamento e renderização de gráficos/tabelas/mapa.
- **Backend (BFF):** Next.js Route Handlers (`src/app/api/**/route.ts`) com `export const dynamic = 'force-dynamic'`, delegando leitura e agregação de arquivos a módulos `*-store.ts` em `src/lib/services/`.
- **Banco de dados:** **Não há banco de dados de aplicação em uso no código.** O Supabase é utilizado exclusivamente para **autenticação** (`supabase.auth.*`). Todos os dados eleitorais, demográficos, geográficos e fotográficos são lidos diretamente do **sistema de arquivos local** (JSON, CSV e ZIP), com forte acoplamento à pasta irmã `../copilot 2026` do projeto Cockpit X.
- **Infraestrutura e deploy:**
  - `next.config.mjs` encontra-se vazio (`const nextConfig = {}`).
  - Não existem arquivos de CI/CD (`.github/`), `Dockerfile`, `vercel.json` ou scripts de provisionamento.
  - Em desenvolvimento, roda via `next dev -H 0.0.0.0 -p 3000` (`package.json`).
  - **Restrição arquitetural severa para deploy serverless/cloud:** A arquitetura atual depende de leitura de arquivos locais de dezenas/centenas de megabytes em `../copilot 2026` e `.cache/` e de cache em memória de processo Node.js, o que impede deploy direto em ambientes serverless stateless (como Vercel) sem refatoração prévia para storage/banco de dados ou empacotamento dedicado.

### 2.3 Organização de diretórios e responsabilidades

```text
cx-resultados/
├── scripts/                          # Scripts CLI offline de pré-processamento TSE
│   ├── build-evolucao-ano.mjs        # Agrega votacao_secao_{2022|2024}_PI.csv → .cache/evolucao-{ano}-pi.json
│   └── build-evolucao-2022.mjs       # Wrapper legado que invoca build-evolucao-ano.mjs 2022
├── .cache/                           # Caches locais gerados/symlinkados (ignorado pelo git)
│   ├── evolucao-2022-pi.json         # Base consolidada 2022 (gerada pelo script)
│   ├── evolucao-2024-pi.json         # Base consolidada 2024 (gerada pelo script)
│   └── foto_cand{2024,2026}_PI_div.zip # Symlinks locais para ZIPs do projeto irmão
├── src/
│   ├── middleware.ts                 # Gate de sessão Next.js (matcher limitado)
│   ├── app/
│   │   ├── layout.tsx, globals.css   # Fontes Google, metadata, tokens CSS e foco
│   │   ├── page.tsx                  # Landing page comercial
│   │   ├── planos/page.tsx           # Página dedicada de planos
│   │   ├── login/page.tsx            # Tela de login
│   │   ├── cadastro/page.tsx         # Tela de cadastro com plano/ciclo via query string
│   │   ├── pagamento/page.tsx        # Placeholder de checkout Asaas
│   │   ├── app/                      # Área autenticada (validada em app/layout.tsx)
│   │   │   ├── layout.tsx            # Auth check + AppShell
│   │   │   ├── page.tsx              # Redirect → /app/resultados
│   │   │   ├── resultados/page.tsx   # Módulo Resultados
│   │   │   ├── comparativos/page.tsx # Módulo Comparativos
│   │   │   ├── evolucao/page.tsx     # Módulo Evolução (aceita ?cargo=&numero=)
│   │   │   ├── cidade/page.tsx       # Módulo Painel por cidade
│   │   │   └── assinatura/page.tsx   # Placeholder de Minha assinatura
│   │   └── api/                      # 5 rotas REST internas (GET apenas)
│   │       ├── resultados/2026/route.ts
│   │       ├── evolucao/comparar/route.ts
│   │       ├── painel-cidade/route.ts
│   │       ├── geo/malha-municipios-pi/route.ts
│   │       └── candidatos-foto/[ano]/[sq]/route.ts
│   ├── components/                   # 22 componentes React (shells, marketing, painéis, gráficos, mapa)
│   └── lib/
│       ├── supabase/                 # client.ts, server.ts, middleware.ts
│       ├── services/                 # 15 arquivos: clients fetch (browser) + stores de arquivo (server)
│       └── *.ts                      # Regras de domínio: resultado-secao-2026, evolucao-historica,
│                                     # painel-cidade, comparativo-ui, partidos-tse, vagas-vereador,
│                                     # geo-malha-pi, plans
├── README.md
├── COCKPIT_Documentacao_Projeto_v01.pdf
├── COCKPIT_especificacao_landing_premium_Cursor.md
└── cockpit_landing_interativa.html   # Protótipo HTML avulso de referência da landing
```

### 2.4 APIs, serviços e integrações externas

#### Rotas de API internas (todas `GET` e `force-dynamic`)

| Rota | Arquivo | Parâmetros | Retorno principal | Cache / ETag |
| --- | --- | --- | --- | --- |
| `/api/resultados/2026` | `src/app/api/resultados/2026/route.ts` | Header `If-None-Match` | Payload completo 2026 (candidatos enriquecidos com `sq` e `situacao`, municípios, locais, seções) | `Cache-Control: private, no-cache`, `ETag`, `304` |
| `/api/evolucao/comparar` | `src/app/api/evolucao/comparar/route.ts` | `?id=<candidatoId2026>` | Resumo 2026, matches 2022 e 2024, variação por município e metadados | Sem headers de cache/ETag |
| `/api/painel-cidade` | `src/app/api/painel-cidade/route.ts` | `?municipio=<nome>` (opcional) | Sem param: lista de municípios; com param: 4 cargos + partidos 2024/2026 + histórico anexado | Sem headers de cache/ETag |
| `/api/geo/malha-municipios-pi` | `src/app/api/geo/malha-municipios-pi/route.ts` | Header `If-None-Match` | GeoJSON FeatureCollection dos 224 municípios do PI com `codarea`, `nm_mun`, `centroide` | `Cache-Control: private, max-age=3600, stale-while-revalidate=86400`, `ETag`, `304` |
| `/api/candidatos-foto/[ano]/[sq]` | `src/app/api/candidatos-foto/[ano]/[sq]/route.ts` | `ano` (`2024`\|`2026`), `sq` (10–14 dígitos) | Binário `image/jpeg` | `Cache-Control: public, max-age=604800` |

#### Serviços de cliente (`src/lib/services/`)
- `resultado-secao-2026.ts` → `fetchResultadoSecao2026()` (`cache: 'no-store'`)
- `evolucao.ts` → `fetchEvolucaoComparar(id)` (`cache: 'no-store'`)
- `painel-cidade.ts` → `fetchMunicipiosPainel()`, `fetchPainelCidade(municipio)` (`cache: 'no-store'`)
- `malha-municipios-pi.ts` → `fetchMalhaMunicipiosPi()` (`cache: 'force-cache'`)

#### Integrações externas efetivas vs. previstas
1. **Supabase Auth (ativa):** Autenticação de usuários via `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`. (`SUPABASE_SERVICE_ROLE_KEY` consta no `.env.example`, mas **não é utilizada** em nenhum arquivo de `src/`.)
2. **CDN oficial do TSE (ativa como fallback):** `https://cdn.tse.jus.br/estatistica/sead/eleicoes/eleicoes{ano}/fotos/foto_cand{ano}_{uf}_div.zip` acessada por HTTP `HEAD` / `Range` em `src/lib/services/candidatos-foto.ts` caso o ZIP local não exista ou esteja corrompido.
3. **Google Fonts (ativa):** `Plus_Jakarta_Sans` e `Space_Grotesk` via `next/font/google` (`src/app/layout.tsx`).
4. **Asaas (não integrada):** Apenas variáveis de ambiente comentadas em `.env.example` (`ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`) e mensagens de aviso nas telas `/pagamento` e `/app/assinatura`.

---

## 3. Inventário funcional

### 3.1 Páginas públicas e de autenticação

- **Landing Page (`/`, `src/app/page.tsx`):**
  - Hero escuro com demonstração interativa (`InteractiveProductDemo`, 3 abas com autoplay a cada 5,5s e aviso de valores ilustrativos).
  - Seção de funcionalidades (`InteractiveFeatureCards`, 4 cards interativos com mini-previews animados e dados fictícios).
  - Seção de experiência responsiva e trilha territorial (`Estado`, `Município`, `Bairro`, `Seção eleitoral`).
  - Seção institucional (`#sobre`), bloco de planos (`PlanCards` com toggle Mensal/Anual), FAQ com 3 perguntas (`<details>`) e rodapé (`SiteFooter`).
- **Planos (`/planos`, `src/app/planos/page.tsx`):** Página dedicada com `SiteHeader`, `PlanCards` e `SiteFooter`.
- **Login (`/login`, `src/app/login/page.tsx`):** E-mail e senha via `AuthForm` dentro de `AuthShell`; respeita `?next=...`.
- **Cadastro (`/cadastro`, `src/app/cadastro/page.tsx`):** Nome completo, e-mail, senha (mín. 6 caracteres), checkbox de aceite de termos, preservação de `?plano=` e `?ciclo=` no `user_metadata` e redirecionamento para `/pagamento` quando sessão é criada imediatamente.
- **Pagamento (`/pagamento`, `src/app/pagamento/page.tsx`):** Tela placeholder exibindo plano/ciclo escolhidos, aviso de que o checkout Asaas ainda não está ativo e botão `"Ir ao painel"` que libera acesso direto a `/app/resultados`.

### 3.2 Módulo 1 — Resultados por seção (`/app/resultados`)
**Arquivos:** `src/app/app/resultados/page.tsx`, `src/components/resultados-panel.tsx`, `src/components/resultados-analytics.tsx`, `src/components/mapa-cobertura-municipios.tsx`.

- **Filtros:** Cargo (`Todos os cargos` ou cargo específico) e Candidato (filtrado pelo cargo).
- **Hero + KPIs:** Card do candidato com foto (`CandidatoAvatar`), badge de situação (`E`/`S`/`N`), número, partido e descrição da situação; 3 KPIs: `Total de votos`, `Seções c/ voto` e `Média / seção c/ voto`.
- **Visualizações (exibidas no nível `municipio`):**
  - **Donut de distribuição (`ResultadosAnalytics`):** Top 3 municípios + fatia `Outros`, com total de votos no centro (`ComparativoDonut`).
  - **Mapa territorial (`MapaCoberturaMunicipios`):** SVG dos 224 municípios do Piauí coloridos de forma binária (amarelo = teve voto, cinza = sem voto), contador `X / 224`, tooltip nativo `<title>` com votos e clique para abrir o drill-down do município.
- **Drill-down territorial:** `Município → Bairro → Seção`, com botões de retorno `"Voltar aos municípios"` e `"Voltar aos bairros"`.
- **Busca, ordenação e paginação:**
  - Busca por nome/código (município), nome (bairro) ou local/seção/zona (seção).
  - Ordenação no desktop por todas as colunas visíveis; no mobile, `<select>` de ordenação existe **apenas no nível município**.
  - Paginação incremental (`PAGE_SIZE = 40`, botão `"Carregar mais"`).
- **Exportação:** Não implementada neste módulo.

### 3.3 Módulo 2 — Comparativos (`/app/comparativos`)
**Arquivos:** `src/app/app/comparativos/page.tsx`, `src/components/comparativos-panel.tsx`, `src/components/comparativo-secoes-2026.tsx`, `src/components/comparativo-donut.tsx`.

- **Seleção:** Compara de **2 a 4 candidatos** (o 1º é `REF`), com filtro opcional de município e filtro de cargo para escolha (permite adicionar candidatos de cargos distintos sem bloquear). Painel de filtros superior recolhível quando pronto.
- **Indicadores e gráficos:**
  - Card `"No filtro"` com avatar, barra proporcional, votos e `%` para cada candidato.
  - 3 cards resumo: `Vantagem no filtro`, `Seções analisadas` e `Empates`.
  - **Donut interativo de faixas (`ComparativoDonut`):** 3 modos de análise (`Em votos`, `% da soma`, `% de {REF}`), com 7 faixas clicáveis para multi-seleção; pílulas de faixas para parceiros adicionais e inputs de **faixa customizada (`mín.` / `máx.`)** para o par principal.
  - **Insights automáticos:** até 5 cards derivados do par principal (`%` seções com diferença > 50 votos, diferença mediana, líder em seções, bairro mais forte de cada um).
- **Filtros de seção:** Quem está à frente (todos, REF, parceiro, empate), busca normalizada (município, bairro, seção, local — não busca por zona) e filtro `"Ver só as marcadas"`.
- **Tabela agrupada (Bairro → Seções):**
  - Agrupamento por `município + bairro` com expansão individual ou em lote (`Expandir` / `Recolher`), auto-expansão durante busca/marcadas e paginação incremental (`PAGE_SIZE = 30` bairros).
  - **Marcação/favoritos (somente desktop):** checkboxes por bairro (com `indeterminate`) e por seção, gerando card amarelo consolidado com votos, saldo e razão das seções selecionadas.
  - **Exportação CSV:** Botão `"Exportar CSV"` gerando arquivo UTF-8 com BOM (`;`) de todas as seções que atendem aos filtros ativos.

### 3.4 Módulo 3 — Evolução histórica (`/app/evolucao`)
**Arquivos:** `src/app/app/evolucao/page.tsx`, `src/components/evolucao-panel.tsx`.

- **Deep-link:** Aceita `?cargo=&numero=` para pré-selecionar o candidato automaticamente (usado a partir da gaveta do Painel por cidade).
- **Seleção:** Filtros de cargo e candidato (base 2026).
- **Hero e KPIs:** Avatar, dados de 2026, chips de 2022/2024/2026, transparência do nome pareado e motivo do match (`nome civil`, `nome de urna` ou `nome`); 6 KPIs (`Votos 2022`, `Votos 2024`, `Votos 2026`, `Δ vs 2022`, `Δ vs 2024`, `Municípios +` com contagem de quedas).
- **Desempenho geral:** Barras horizontais comparando os 3 anos + 3 insights textuais automáticos (omitido se não houver match em 2022 nem 2024).
- **Variação por município:** Busca por nome, filtro de variação (`Todos`, `Em alta`, `Em queda`, `Iguais`), ordenação rápida (`Nome`, `Maior → menor`, `Menor → maior`) e por colunas no desktop (`Município`, `2022`, `2024`, `2026`, `Δ 22→26`, `Δ %`), mini-barra tripartida por município e paginação incremental (`PAGE_SIZE = 40`).
- **Exportação:** Não implementada.

### 3.5 Módulo 4 — Painel por cidade (`/app/cidade`)
**Arquivos:** `src/app/app/cidade/page.tsx`, `src/components/painel-cidade-panel.tsx`.

- **Seleção:** `<select>` com os 224 municípios disponíveis.
- **Hero e KPIs:** Card do município (nome e código UE) + 4 KPIs: `Líder federal 2026`, `Líder estadual 2026`, `Prefeito 2024` (nome em destaque, votos como subtítulo) e `Vereadores eleitos` (contagem + candidaturas com voto).
- **5 quadros simultâneos** (grid de 5 colunas em `xl+`, 2 em `md`, 1 no mobile):
  1. `Dep. estadual 2026` (com `%` da cidade no total estadual do candidato e situação `E/S/N`)
  2. `Dep. federal 2026` (com `%` da cidade no total estadual do candidato e situação `E/S/N`)
  3. `Prefeito 2024` (com situação `E/S/N`)
  4. `Vereador 2024` (com situação `E/S/N`)
  5. `Por partido` (toggle `2024` / `2026`, barra de share, `%`, votos e contagem de eleitos)
- **Interações:**
  - **Filtro cruzado por partido:** clicar em um partido filtra simultaneamente os 4 quadros de candidatos.
  - **Histórico eleitoral em todos os cargos:** anel e ponto amarelo no avatar indicam participação em pleitos anteriores; **duplo clique** na linha abre gaveta (`GavetaHistorico`) com total de eleições disputadas, contagem de eleito/suplente/não eleito, cards empilhados por ano exibindo **votos na cidade filtrada**, situação (`E/S/N`) e botão `"Abrir em Evolução"`.
  - **Paginação:** `POR_PAGINA = 12` com botões `Ant.` / `Próx.` em cada um dos 5 quadros.

### 3.6 Módulo 5 — Minha assinatura (`/app/assinatura`)
**Arquivo:** `src/app/app/assinatura/page.tsx`.
- Tela placeholder estática sem dados dinâmicos, informando que plano, ciclo, status, renovação e cobranças entrarão após integração com Asaas.

### 3.7 Fluxos de navegação e interação
- **Público:** `/` ↔ `/planos` → `/cadastro?plano=...&ciclo=...` → `/pagamento?plano=...&ciclo=...` → `/app/resultados` (ou `/login` → `/app/resultados`).
- **Autenticado (`AppShell`):** Topbar fixa com dropdown `Resultados` (Resultados, Comparativos, Evolução), link direto `Painel Eleitoral Cidade`, link `Assinatura`, exibição do e-mail do usuário e botão `Sair`.
- **Cross-module:** Painel por cidade → Gaveta de histórico → `"Abrir em Evolução"` (`/app/evolucao?cargo=...&numero=...`). *(Nota: funcional apenas para candidatos de 2026; ver seção 10.2.)*

### 3.8 Funcionalidades exclusivas de cada plano
- **Anunciado em `src/lib/plans.ts`:** O plano `COCKPIT PRO` diferencia-se do `COCKPIT` exclusivamente por **relatórios prontos em PDF e impressão a partir dos filtros da análise**.
- **Implementado no código:** **Nenhuma diferenciação efetiva.** Todos os usuários autenticados acessam exatamente os mesmos 4 módulos, sem verificação de plano ou pagamento, e o recurso de PDF/impressão do plano PRO não existe no projeto.

---

## 4. Inteligência eleitoral

### 4.1 Origem e abrangência dos dados
Todas as bases derivam de arquivos públicos do **TSE** (e malha/demografia IBGE) previamente consolidados no projeto irmão `../copilot 2026` ou processados pelos scripts locais:

| Base / Arquivo | Origem | Abrangência verificada |
| --- | --- | --- |
| `../copilot 2026/data/resultado-secao-2026.json` | TSE · votação por seção (carga 06/10/2026, gerado em 12/10/2026) | **Piauí (PI)** · 1º turno · **224 municípios**, **3.366 locais**, **10.225 seções**, **303 candidatos** (158 Dep. Federal, 145 Dep. Estadual) |
| `../copilot 2026/data/votacao-deputados-2026-municipio.json` | TSE · votação nominal 2026 + `consulta_cand` | **PI** · 224 municípios · 303 candidatos · 28.555 registros município×candidato · situações: 33 `ELEITO POR QP`, 7 `ELEITO POR MÉDIA`, 113 `SUPLENTE`, 150 `NÃO ELEITO` |
| `.cache/evolucao-2022-pi.json` (de `votacao_secao_2022_PI.csv`) | TSE · votação por seção 2022 (`762.794` linhas lidas) | **PI** · **357 candidatos** (166 Dep. Federal, 191 Dep. Estadual) agregados por município |
| `.cache/evolucao-2024-pi.json` (de `votacao_secao_2024_PI.csv`) | TSE · votação por seção 2024 (`504.685` linhas lidas) | **PI** · **8.275 candidatos** (486 Prefeito, 7.789 Vereador) agregados por município |
| `../copilot 2026/consulta_cand_{2022,2024,2026}_PI.csv` | TSE · `consulta_cand` (`DS_SIT_TOT_TURNO`) | **PI** · 433 linhas (2022), 8.978 linhas (2024), 402 linhas (2026) |
| `../copilot 2026/data/demografia-municipios-piaui.json` | Censo IBGE 2022 / estimativas | **PI** · 224 municípios (usado para fallback de vagas de vereador) |
| `../copilot 2026/lib/geo/malha-municipios-pi.json` + `municipios-ibge-pi.json` | IBGE (UF 22, resolução baixa) | **PI** · 224 polígonos municipais (100% de correspondência nominal com os 224 municípios TSE) |
| `.cache/foto_cand{2024,2026}_PI_div.zip` (+ CDN TSE) | TSE · DivulgaCand | **PI** · fotos 2024 (249 MB) e 2026 (2,2 MB); 2022 não habilitado na rota |

### 4.2 Eleições, cargos e territórios disponíveis
- **Território único atualmente:** Estado do **Piauí (PI)** — 224 municípios. Embora existam variáveis como `CANDIDATOS_FOTO_UF` e `GEO_PI_DIR`, nomes de rotas (`/api/geo/malha-municipios-pi`), stores e arquivos de cache estão explicitamente acoplados ao Piauí.
- **Eleições e cargos:**
  - **2026 (1º turno):** Deputado Federal e Deputado Estadual (por seção, bairro, local e município). Não inclui Presidente, Governador ou Senador.
  - **2024 (municipal):** Prefeito e Vereador (agregado por município; sem detalhe por bairro/seção no COCKPIT).
  - **2022 (geral):** Deputado Federal e Deputado Estadual (agregado por município; apenas para evolução e histórico).

### 4.3 Importação, tratamento e atualização dos dados do TSE
- **Não existe pipeline automatizado ou agendado dentro do COCKPIT.**
- Os arquivos principais de 2026 (`resultado-secao-2026.json`, `votacao-deputados-2026-municipio.json`) e demografia/geo são produzidos **externamente** no projeto `copilot 2026` e apenas consumidos via filesystem.
- Os caches históricos de 2022 e 2024 são gerados manualmente via CLI: `npm run build:evolucao` (`scripts/build-evolucao-ano.mjs`), que faz streaming `latin1` dos CSVs do TSE (`;`), lê colunas por **índice posicional fixo** (`13, 14, 17, 19, 20, 21, 23`), filtra `CD_CARGO ∈ {6, 7, 11, 13}`, descarta votos `<= 0`, `sq` inválido e números de legenda/branco/nulo (`95, 96, 97`), e agrega por `${cargo}|${sq}` + município normalizado.
- **Ressalva técnica no importador:** `scripts/build-evolucao-ano.mjs` **não filtra `NR_TURNO`**. Caso um CSV contenha 2º turno (ex.: eleições majoritárias com segundo turno), votos de 1º e 2º turno seriam somados no total do candidato.

### 4.4 Metodologia de cálculos e indicadores
- **Resultados por seção (`src/lib/resultado-secao-2026.ts`):**
  - `mediaSecao`: `secoesComVoto > 0 ? votos / secoesComVoto : 0` (média apenas sobre seções com ao menos 1 voto, aplicada no resumo geral, por município e por bairro).
  - `pctTotal`: `(votosMunicipio / votosTotaisCandidato) * 100`.
  - `pctMunicipio`: `(votosBairro / votosCandidatoNoMunicipio) * 100`.
  - `pctBairro`: `(votosSecao / votosCandidatoNoBairro) * 100`.
  - Fallbacks textuais: `'SEM BAIRRO INFORMADO'` e `'Local não identificado'`.
- **Painel por cidade (`src/lib/painel-cidade.ts`, `src/lib/services/painel-cidade-store.ts`):**
  - `% da cidade no total do candidato` (`pctCidadeNoTotal`): `(votosNaCidade / votosTotaisNoEstado) * 100` (calculado para Dep. Federal e Dep. Estadual 2026).
  - **Situação (`E/S/N`):** Prioriza `DS_SIT_TOT_TURNO` oficial dos CSVs `consulta_cand_{ano}_PI.csv` (e campo `situacao` do JSON 2026). Para 2024, existe fallback heurístico (`mapaSituacaoMunicipal2024` + `vagasVereadorPorPopulacao` em `src/lib/vagas-vereador.ts`, baseado nas faixas populacionais da CF/88 art. 29, IV), que trata vereadores como ranking majoritário puro — ignorando quociente eleitoral/partidário caso o CSV oficial não cubra algum `sq`.
  - **Partidos (`src/lib/partidos-tse.ts`):** Mapeia 31 prefixos numéricos de 2 dígitos para siglas e normaliza variações (`REPUBLICANOS`, `PODE`, `PCDOB`), agregando votos e contagem de eleitos.
- **Comparativos (`src/lib/resultado-secao-2026.ts`):**
  - Para cada seção e par `(REF, Parceiro)`: `saldo = geral - parceiro`, `diferenca = |saldo|`, `margemPct = (diferenca / (geral + parceiro)) * 100`, `razaoPct = geral > 0 ? (parceiro / geral) * 100 : (parceiro > 0 ? Infinity : null)`.
  - Diferença mediana calculada sobre o vetor ordenado de `diferenca` das seções filtradas com voto (`comparativo-secoes-2026.tsx`).

### 4.5 Comparativos entre candidatos
Suporta de 2 a 4 candidaturas simultâneas com o 1º candidato como referência (`REF`), confrontando seção a seção e consolidando no nível de bairro. Permite recorte por município, 3 regimes de faixas de diferença, faixa numérica customizada, filtro de liderança/empate, marcação de subconjuntos de seções e exportação CSV. **Limitação:** quando há 3 ou 4 candidatos, os cards `Vantagem no filtro`, `Empates`, o Donut principal, a faixa customizada e os 5 `Principais insights` avaliam apenas o par principal (`candidato 0` vs `candidato 1`), e a coluna `Dif.` na tabela só aparece quando há exatamente 2 candidatos.

### 4.6 Histórico e evolução eleitoral
Cruza cada candidato de 2026 com as bases de 2022 (gerais) e 2024 (municipais), expondo totais e variações absolutas/percentuais. No Painel por cidade, o histórico também é anexado a candidatos de 2024 (comparando-os com 2022) exibindo a votação específica do município filtrado.

**Defeito lógico identificado em `src/lib/evolucao-historica.ts` (linha 414):**
Na função `compararMunicipiosEvolucao`, a variação principal por município usa:
`const principal = votos2022 > 0 || munis2022.length === 0 ? vs22 : vs24`
Quando um candidato **não disputou em 2022** (`munis2022.length === 0`), mas disputou em 2024, a expressão avalia `true` e força `vs22` (comparando com zero, resultando em `pct: null`) em vez de usar `vs24`. Além disso, a interface (`src/components/evolucao-panel.tsx`) mantém cabeçalho fixo `Δ 22→26` e não permite alternar a tabela para exibir `delta2024`/`pct2024` (embora a API já retorne esses campos).

### 4.7 Análises territoriais
- **Drill-down hierárquico** Estado → Município → Bairro → Seção/Local em `/app/resultados`.
- **Mapa SVG de presença municipal** em `/app/resultados` (coloração binária com/sem voto; sem escala de intensidade por faixa de votos, sem zoom/pan e sem camada de bairros/lat-lng, embora `resultado-secao-2026.json` possua `lat`/`lng` em 3.328 dos 3.366 locais).
- **Recorte por município e bairro** em `/app/comparativos`.
- **Visão 360º de uma cidade** em `/app/cidade` (4 cargos + share partidário).

### 4.8 Identificação de candidatos entre diferentes eleições
Implementada em `src/lib/evolucao-historica.ts` (`scoreMatchHistorico` / `encontrarMatchHistorico`):
- Nunca usa número de urna nem `SQ_CANDIDATO` (que muda por eleição).
- Normaliza acentos/pontuação, remove stopwords (`de, da, do, das, dos, e`), filtra tokens `< 3` caracteres, remove 23 títulos políticos/profissionais (`cel, coronel, dr, prof, pastor, delegado`, etc.) do alvo e define 29 `TOKENS_FRACOS` (sobrenomes/prenomes comuns como `silva`, `santos`, `maria`, `jose`).
- Hierarquia de matching com limiar mínimo `score >= 70` (bônus `+6` para mesmo cargo, teto `100`):
  1. Nome civil exato (`96+`, avaliado antes do filtro de âncoras para cobrir nomes de urna artísticos).
  2. Gate de âncoras obrigatórias.
  3. Prefixo/contido de nome civil confirmado (`96+`).
  4. Urna exata/contida com confirmação pelo nome civil para tokens extras (`88+` para 1 token; `94+` para `>= 2` tokens).
  5. Filtro anti-prenome divergente (evita falso positivo tipo `"Francisca Ana Paula"` vs `"Ana Paula"`).
  6. Match parcial por interseção (`>= 1` sobrenome forte, `>= 2` tokens comuns, `ratio >= 0.55`).
  7. Primeiro + último token do nome civil com sobrenome forte (`82+`).
- **Limitações conhecidas:** Sem chave única de pessoa (como CPF/título eleitoral, ausente nas bases públicas de seção), homônimos empatam no score e prevalece o candidato mais votado. Adicionalmente: (a) títulos políticos são removidos do alvo, mas não do texto histórico (`nHist`), podendo prejudicar matches quando o título aparece no registro antigo; (b) em `painel-cidade-store.ts`, candidatos de 2024 não têm `nomeCivil` separado no cache `evolucao-2024-pi.json`, usando `cand.urna` como fallback.

### 4.9 Relatórios e exportações
- **Implementado:** Exportação **CSV** apenas em **Comparativos** (`secoesComparadasParaCsv2026` + `baixarCsv`), com separador `;`, UTF-8 BOM e todas as colunas de votos, saldos, margem `%` e razão `%` para as seções filtradas.
- **Não implementado:** Exportação CSV em Resultados, Evolução ou Painel por cidade; relatórios em **PDF** e modo de **impressão** anunciados no plano `COCKPIT PRO`.

---

## 5. Banco de dados

### 5.1 Estado real: ausência de banco relacional na aplicação
Uma inspeção completa em `src/` e `scripts/` confirma que **não existe nenhuma tabela SQL, migration, ORM ou chamada `.from()` / `.rpc()` do Supabase Database** no projeto atual. O Supabase é utilizado exclusivamente para **Auth**.

A documentação conceitual (`COCKPIT_Documentacao_Projeto_v01.pdf`, seção 8) propõe um modelo relacional futuro (`users/profiles`, `plans`, `subscriptions`, `payments`, `webhook_events`, `entitlements`) e o `README.md` menciona futuras tabelas `votacao_secao_*` no Supabase, mas **nenhuma dessas tabelas está implementada ou integrada** neste repositório.

### 5.2 Fontes de dados efetivas e volumes verificáveis

| Arquivo | Formato | Tamanho | Registros verificados | Relacionamento / Chave de junção |
| --- | --- | --- | --- | --- |
| `resultado-secao-2026.json` | JSON | 7,51 MB | 303 candidatos, 224 municípios, 3.366 locais, 10.225 seções | Seção `v[i]` → `candidatos[i]`; `m` → `municipios.codigo`; `l` → `locais.id` |
| `votacao-deputados-2026-municipio.json` | JSON | 391 KB | 303 candidatos, 224 municípios, 28.555 tuplas `[m, c, votos]` | Chave `cargo\|numero` para enriquecer `sq`, `situacao` e `nomeCivil` |
| `.cache/evolucao-2022-pi.json` | JSON | 1,72 MB | 357 candidatos (762.794 linhas CSV lidas) | Pareamento nominal + `municipios.nome` normalizado |
| `.cache/evolucao-2024-pi.json` | JSON | 1,49 MB | 8.275 candidatos (504.685 linhas CSV lidas) | `sq` para situação; pareamento nominal + `municipios.nome` normalizado |
| `consulta_cand_{2022,2024,2026}_PI.csv` | CSV (`latin1`) | 245 KB / 5,13 MB / 225 KB | 433 / 8.978 / 402 linhas | `SQ_CANDIDATO` → `DS_SIT_TOT_TURNO` |
| `demografia-municipios-piaui.json` | JSON | 433 KB | 224 municípios | Nome normalizado (`normalizeMunicipioKey`) |
| `malha-municipios-pi.json` + `municipios-ibge-pi.json` | GeoJSON + JSON | 98 KB + 9 KB | 224 features / 224 municípios | `codarea` (IBGE) → `nm_mun` → join por nome normalizado com TSE |
| `foto_cand{2024,2026}_PI_div.zip` | ZIP (symlinks) | 249 MB / 2,2 MB | Não contado integralmente (índice lido sob demanda) | `F{UF}{sq}_div.jpg` |

### 5.3 Índices, otimizações e estratégias de consulta
- **Não há índices de banco de dados.** Todas as consultas são feitas via `JSON.parse`, streaming de CSV e varreduras em memória (`Array.filter`, `Array.find`, `Map`).
- Alguns stores criam mapas `Map` em memória no primeiro acesso (`candidatos-sq-store.ts`, `candidatos-identidade-2026-store.ts`, `demografia-municipios-store.ts`, `consulta-cand-situacao-store.ts`, índice do Central Directory em `candidatos-foto.ts`).
- Outras operações críticas permanecem sem indexação (ver seção 9.3), como buscas de municípios em arrays de candidatos de 2024 e o matching nominal completo em `painel-cidade-store.ts`.

### 5.4 Integridade e consistência dos dados
- **Códigos municipais incompatíveis entre fontes:** O TSE usa códigos próprios de 5 dígitos (ex.: `10006`) enquanto a malha/demografia IBGE usa códigos de 7 dígitos (`2200053`), com sobreposição `0` por código. O projeto resolve o vínculo via `normalizeMunicipioKey(nome)` — atualmente com **224/224 (100%) de correspondência** no Piauí, mas frágil para expansão a outros estados com grafias divergentes ou homônimos interestaduais.
- **Triplicação de leitura da mesma fonte:** `votacao-deputados-2026-municipio.json` é lido e parseado separadamente por 3 stores (`votacao-deputados-2026-store.ts`, `candidatos-sq-store.ts` e `candidatos-identidade-2026-store.ts`).
- **Ausência de `nomeCivil` no cache 2024:** `evolucao-2024-pi.json` armazena apenas `urna` (pois `votacao_secao` do TSE não contém nome civil), reduzindo a precisão do pareamento de candidatos 2024 ↔ 2022.
- **Fallback heurístico com potencial inconsistência parcial:** Em `linhas2024NoMunicipio` (`src/lib/services/painel-cidade-store.ts`), se apenas um subconjunto dos candidatos de um município não possuir situação oficial (`semSit`), o fallback marca `semSit[0]` como `'ELEITO'`, podendo gerar duplicidade de eleito em cenários de cobertura parcial do CSV.

---

## 6. Design e experiência do usuário

### 6.1 Design system, paleta, tipografia e componentes
Definido em `tailwind.config.ts`, `src/app/globals.css` e `src/app/layout.tsx`:

- **Paleta:** Grafite (`#242629`, `#1E2023`, `#2C2F33`), Amarelo assinatura (`#F2B900`, `#FFC933`, `#FFF6D6`), Neutros `ck` (`#F6F7F8` fundo, `#FFFFFF` superfícies, `#8B929B` texto secundário, `#E3E5E8` bordas).
- **Tipografia:** `Plus Jakarta Sans` (`--font-plus-jakarta`) para interface e `Space Grotesk` (`--font-brand`) para a marca `COCKPIT ELEITORAL`, com uso extensivo de `tabular-nums` para alinhamento numérico.
- **Tokens:** `rounded-ck` (`16px`), `shadow-ck`, `max-w-shell` (`1120px` no marketing; `1400px`/`1680px` na área logada), `:focus-visible` com outline amarelo `2px` e suporte a `prefers-reduced-motion`.
- **Componentes reutilizáveis:** `CockpitMark`, `SiteHeader`, `SiteFooter`, `AuthShell`, `AuthForm`, `AppShell`, `PlanCards`, `CandidatoAvatar`, `ComparativoDonut`, `MapaCoberturaMunicipios`, `InteractiveProductDemo`, `InteractiveFeatureCards`.

### 6.2 Responsividade desktop e mobile
O aplicativo implementa layouts distintos para desktop e mobile em todos os módulos:
- **Navegação:** Menu hambúrguer no mobile em `SiteHeader` e `AppShell`; dropdown `Resultados` + links diretos no desktop (`AppShell`).
- **Autenticação (`AuthShell`):** Split 2 colunas no desktop; canvas escuro contínuo no mobile com overrides CSS (`.auth-form-surface` em `globals.css`).
- **Listas e tabelas:** Padrão tipográfico unificado recentemente — listas de candidato em `14px/12px`, rankings geográficos em `13px/11px`, tabelas desktop em `13px` (`thead 11px`).
- **Assimetrias mobile observadas:**
  - **Comparativos:** sem checkboxes de marcação de seções no mobile; lista de bairros recolhida atrás do botão `"Explorar bairros"`.
  - **Resultados:** ordenação mobile disponível apenas no nível `municipio` (ausente em `bairro` e `secao`).
  - **Evolução:** ordenação mobile restrita a `Nome` e `delta` (sem ordenação por `2022`, `2024`, `2026` ou `Δ %`).
  - **Painel por cidade:** abertura da gaveta de histórico por `onDoubleClick` (sem botão dedicado no mobile após remoção da seta), com menor descobribilidade em telas touch e risco de conflito com zoom/toque na foto do avatar.

### 6.3 Navegação, estados de carregamento, erros e ausência de dados
- **Cobertura de estados:** Todos os 4 painéis autenticados tratam explicitamente estados de carregamento (`loading`), erro (`erro`) e ausência de seleção/resultados (`vazio`), incluindo estados independentes para o mapa SVG em Resultados.
- **Acessibilidade e microinterações com lacunas:**
  - Linhas `<tr>` clicáveis em Resultados e de duplo clique no desktop em Painel por cidade não possuem suporte a teclado (`tabIndex` / `onKeyDown` / botão interno).
  - Em `ResultadosAnalytics`, `ComparativoDonut` renderiza a legenda como `<button>` com hover visual mesmo sem `onToggle`, simulando interatividade inexistente.
  - Em `CandidatoAvatar`, o estado `falhou` não reseta quando `sq`/`ano` mudam (em componentes sem `key`, um erro de foto impede exibir fotos dos próximos candidatos selecionados) e o preview flutuante no desktop não acompanha nem fecha durante scroll.
  - `MapaCoberturaMunicipios` depende de `<title>` SVG nativo para tooltip, pouco funcional em dispositivos touch.

### 6.4 Landing page e ambiente autenticado
- **Landing page (`/`):** Acabamento visual consistente com a identidade COCKPIT, demonstração interativa funcional sem login e transparência sobre dados ilustrativos. Há divergência leve entre os tokens da especificação `COCKPIT_especificacao_landing_premium_Cursor.md` (que sugere `DM Sans` e `#F7C300`) e o código efetivo (`Plus Jakarta Sans` e `#F2B900`).
- **Ambiente autenticado (`/app/*`):** Coeso visualmente com a landing (topbar grafite, cards brancos, acentos amarelos). Em `/app/resultados`, `/app/comparativos`, `/app/evolucao` e `/app/cidade` a experiência é funcional e densa em dados; em `/app/assinatura`, ainda é apenas um placeholder.

---

## 7. Segurança e confiabilidade

### 7.1 Autenticação e autorização
- **Autenticação:** Baseada em Supabase Auth (`@supabase/ssr`) com `signInWithPassword`, `signUp` e `signOut`. Sessão validada via `supabase.auth.getUser()` (validação segura contra o servidor Auth, não apenas leitura local de cookie).
- **Lacunas no fluxo de autenticação:**
  - **Open redirect potencial no login:** Em `src/components/auth-form.tsx`, `nextPath` oriundo de `?next=` é passado diretamente a `router.replace(nextPath || '/app/resultados')` sem verificar se é caminho interno relativo (ex.: começando com `/` e não `//`).
  - **Recuperação de senha ausente:** A mensagem de erro em cadastro duplicado sugere `"Faça login ou recupere a senha."`, mas não existe rota nem fluxo de `resetPasswordForEmail`.
  - **Sem RBAC / papéis:** Não há distinção de perfis (usuário padrão vs. administrador).

### 7.2 Controle de acesso por assinatura
- **Não implementado.** Qualquer usuário com conta Supabase Auth válida (inclusive usuários compartilhados do projeto **Cockpit X**, já que ambos compartilham o mesmo projeto Supabase conforme `README.md`) acessa integralmente todas as rotas `/app/*` e APIs protegidas, sem verificação de assinatura ativa, adimplência ou plano contratado.

### 7.3 Proteção das APIs

| Rota | Middleware (`src/middleware.ts`) | Checagem na rota (`getUser()`) | Risco / Observação |
| --- | --- | --- | --- |
| `/app/*` | Protegida (redirect `/login`) | Protegida (`src/app/app/layout.tsx`) | Proteção adequada de sessão; sem check de assinatura |
| `/api/resultados/2026` | Protegida (`401`) | Protegida (`401`) | Dupla chamada `getUser()` por requisição |
| `/api/evolucao/comparar` | Protegida (`401`) | Protegida (`401`) | Dupla chamada `getUser()` por requisição |
| `/api/painel-cidade` | Protegida (`401`) | **Ausente** | Depende exclusivamente do middleware (sem defesa em profundidade) |
| `/api/geo/malha-municipios-pi` | **Fora do matcher** | Protegida (`401`) | Não atualiza cookies de sessão via `updateSession` |
| `/api/candidatos-foto/[ano]/[sq]` | **Fora do matcher** | **Ausente** | **Pública** (aceita apenas `2024`\|`2026` e `sq` de 10–14 dígitos; sem rate limit, pode atuar como proxy aberto para a CDN do TSE caso ZIP local falhe) |
| `/pagamento` | **Fora do matcher** | **Ausente** | Página pública acessível sem login |

**Outras lacunas de segurança de API/HTTP:**
- Ausência de rate limiting em todas as rotas (especialmente crítico em `/api/painel-cidade`, intensiva em CPU, e `/api/candidatos-foto/[ano]/[sq]`, pública).
- `next.config.mjs` não configura cabeçalhos de segurança HTTP (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`).

### 7.4 LGPD e privacidade
- **Termos de uso e Política de privacidade:** **Não publicados.** No rodapé (`src/components/site-footer.tsx`), `Termos` e `Privacidade` são `<span>` inertes sem link. No cadastro (`src/components/auth-form.tsx`), o checkbox afirma `"documentos finais em publicação"` e **o aceite não é persistido** no Supabase nem registrado com data/versão.
- **Direitos do titular (LGPD):** Não há banner/política de cookies, indicação de controlador/DPO, nem fluxo de exclusão de conta ou exportação de dados pessoais do usuário.
- **Dados eleitorais:** Os resultados exibidos são dados públicos oficiais do TSE (candidatos e votações agregadas por seção/município), sem exposição de dados sensíveis de eleitores.

### 7.5 Logs, monitoramento e tratamento de erros
- **Observabilidade ausente:** Não há uma única chamada de logging estruturado (nem mesmo `console.error`) em `src/`, nem integração com Sentry, Datadog, OpenTelemetry, Vercel Analytics ou `src/instrumentation.ts`.
- **Error boundaries ausentes:** Não existem `src/app/error.tsx` nem `src/app/global-error.tsx`.
- **Tratamento de erros nas APIs:** Blocos `try/catch` retornam JSON `{ error: msg }` com status `400`/`401`/`404`/`500`/`503`. Contudo, erros internos de filesystem (`ENOENT` ou mensagens com caminhos internos) podem vazar diretamente na string `error` nas rotas `/api/resultados/2026`, `/api/painel-cidade` e `/api/geo/malha-municipios-pi`.

---

## 8. Operação comercial

### 8.1 Cadastro e onboarding
- Fluxo implementado: escolha de plano/ciclo na landing ou `/planos` → `/cadastro?plano=...&ciclo=...` → `supabase.auth.signUp` (salvando `full_name`, `plan_id`, `billing_cycle` em `user_metadata`).
- Se a confirmação de e-mail estiver ativa no Supabase, mostra aviso para verificar e-mail; se desativada, redireciona para `/pagamento`.
- Não há onboarding guiado dentro do app nem persistência do plano em tabela própria.

### 8.2 Demonstração pública
- Implementada na landing page (`InteractiveProductDemo` e `InteractiveFeatureCards`) sem necessidade de cadastro e sem chamadas ao backend.
- Utiliza **100% dados fictícios/hardcoded** com aviso explícito (`"Valores ilustrativos para demonstração da interface, não são resultados oficiais."`). Não há modo sandbox/trial autenticado com dados reais limitados.

### 8.3 Pagamentos e assinaturas
- **Não implementado.** A rota `/pagamento` é um placeholder informativo sem checkout Asaas, sem criação de cliente/cobrança, sem seleção de método de pagamento (PIX/cartão/boleto) e sem webhooks. O botão principal leva diretamente para `/app/resultados`.

### 8.4 Renovação e cancelamento
- **Não implementado.** A página `/app/assinatura` não exibe plano atual, status, vigência, faturas ou botão de cancelamento. Não há rotina de cobrança recorrente, inadimplência, período de tolerância ou suspensão automática.

### 8.5 Gestão administrativa
- **Não implementado.** Não existem telas de backoffice, listagem de assinantes, gestão de planos, liberação manual de acesso, métricas SaaS (MRR/churn) ou painel de carga/atualização de bases eleitorais.

---

## 9. Performance e escalabilidade

### 9.1 Cache e paginação
- **Server-side:** Caches em memória por processo Node.js com invalidação por `mtimeMs` na maioria dos stores (`resultado-secao-2026-store.ts`, `votacao-deputados-2026-store.ts`, `candidatos-sq-store.ts`, `candidatos-identidade-2026-store.ts`, `evolucao-ano-store.ts`, `demografia-municipios-store.ts`, `malha-municipios-pi-store.ts`).
- **Caches sem invalidação:** `consulta-cand-situacao-store.ts` (cache permanente; inclusive cacheia `Map` vazio se o CSV faltar na 1ª chamada) e `cacheSituacao2024` em `painel-cidade-store.ts`.
- **Sem cache de resposta:** `carregarPainelCidade()`, `listarMunicipiosPainel()` e `GET /api/evolucao/comparar` recalculam tudo a cada requisição.
- **HTTP cache anulado no cliente:** `/api/resultados/2026` implementa `ETag` e `304`, mas `fetchResultadoSecao2026()` envia `{ cache: 'no-store' }`, forçando o download integral de **~7,5 MB** a cada carregamento de página.
- **Paginação:** Client-side em todos os módulos — `40` itens (`Resultados`, `Evolução`), `30` bairros (`Comparativos`) e `12` linhas por quadro (`Painel por cidade`). O cliente recebe sempre o conjunto completo antes de paginar.

### 9.2 Otimização de consultas
- Operações de filtro/ordenação/agrupamento nos componentes React usam `useMemo`, evitando recomputação em re-renders não relacionados.
- `candidatos-foto.ts` deduplica leitura do Central Directory do ZIP via cache de `Promise` (single-flight) e lê apenas a faixa de bytes do JPEG solicitado.

### 9.3 Gargalos conhecidos
1. **Matching $O(N \times M)$ por requisição em `/api/painel-cidade`:** Em municípios grandes (ex.: Teresina), `anexarHistoricoEvolucao` compara centenas de candidatos de 2026 e 2024 contra 357 candidatos de 2022 e 8.275 de 2024 **a cada request**, podendo executar ~2,5 milhões de chamadas de `scoreMatchHistorico` (com normalização Unicode, regex e alocação de `Set`) sem cache por município e sem pré-normalização dos alvos históricos.
2. **Varreduras lineares repetidas em `painel-cidade-store.ts`:** Recalcula totais estaduais de 2026 (28.555 tuplas) duas vezes por chamada e percorre 8.275 candidatos de 2024 com `municipios.find(...)` a cada cidade consultada.
3. **Transferência integral de 7,5 MB em `/api/resultados/2026`:** Por causa de `cache: 'no-store'` e ausência de filtro server-side por candidato, todo acesso a Resultados, Comparativos ou Evolução baixa todas as 10.225 seções × 303 candidatos para o navegador.
4. **I/O síncrono e repetitivo em fotos e CSV:** `candidatos-foto.ts` usa `zlib.inflateRawSync` (bloqueia o event loop) e faz 2 `open/read/close` (ou 2 HTTP Ranges) por foto sem cachear o JPEG extraído; `consulta-cand-situacao-store.ts` usa `fs.existsSync` e parseia CSV de 5,1 MB na primeira chamada.
5. **Dupla validação de sessão Supabase:** `/api/resultados/2026` e `/api/evolucao/comparar` fazem 2 round-trips de rede ao Supabase Auth por requisição (middleware + handler).

### 9.4 Capacidade de expansão territorial e histórica
- **Expansão para outros estados (além do PI):** **Baixa no estado atual.**
  - Um único estado médio (PI) já gera `7,5 MB` em um JSON carregado integralmente no browser. Estados grandes (ex.: SP, MG, BA, RJ) tornariam inviável o modelo de JSON monolítico client-side.
  - Rotas, stores e arquivos têm `PI` hardcoded (`/api/geo/malha-municipios-pi`, `evolucao-{ano}-pi.json`, `consulta_cand_{ano}_PI.csv`, `demografia-municipios-piaui.json`).
  - O join TSE ↔ IBGE por nome normalizado sem UF quebrará em escala nacional devido a municípios homônimos entre estados.
- **Expansão histórica (mais pleitos, ex.: 2018, 2020, 2028):** **Média-baixa.** O tipo `AnoEvolucaoHistorica = 2022 | 2024` e os componentes de UI (`EvolucaoPanel`, `PainelCidadePanel`) assumem colunas e anos fixos (`2022`, `2024`, `2026`). Suportar N eleições exigirá modelo dinâmico por pleito em banco de dados e indexação pré-calculada de vínculos entre candidaturas.

---

## 10. Qualidade e maturidade

### 10.1 Testes existentes
- **Nenhum teste automatizado existe no projeto.** Não há testes unitários, de integração ou E2E, nem configuração de Jest, Vitest ou Playwright em `package.json`.
- Verificações disponíveis limitam-se a `tsc --noEmit` e `npm run lint`.

### 10.2 Dívidas técnicas e bugs identificados no código
1. **Ordenação inoperante na tela em Comparativos (`src/components/comparativo-secoes-2026.tsx:394-404`, `942-970`):** O `<select>` de ordenação de seções (`ordem`) ordena `ordenadas`, mas `gruposOrdenados` reordena grupos e seções usando `sortKeyBairro`/`sortDirBairro`, sobrescrevendo o `<select>` na UI (afetando apenas o CSV exportado).
2. **Link `"Abrir em Evolução"` quebrado para candidatos de 2024 (`src/components/painel-cidade-panel.tsx:210` × `src/components/evolucao-panel.tsx:70-81`):** A gaveta gera deep-link `?cargo=&numero=` para Prefeito/Vereador 2024, mas `EvolucaoPanel` só procura na lista de deputados 2026, resultando em tela sem candidato selecionado.
3. **Inversão lógica na variação principal de Evolução (`src/lib/evolucao-historica.ts:414`):** Candidatos sem base em 2022 mas com base em 2024 caem na comparação contra zero (`vs22`) em vez de `vs24`.
4. **Reset ausente de `falhou` em `CandidatoAvatar` (`src/components/candidato-avatar.tsx:71`):** Se um candidato sem foto dispara `onError` em um avatar reutilizado sem `key` (ex.: Hero de Resultados e Evolução), candidatos subsequentes continuam exibindo iniciais.
5. **Código morto / arquivos órfãos:**
   - `src/components/hero-product-mock.tsx` (não importado em lugar nenhum; estilos `.hero-bar` e `.hero-col` em `globals.css` sem uso).
   - `src/components/app-placeholder.tsx` (não importado em lugar nenhum).
   - `cockpit_landing_interativa.html` (protótipo estático avulso na raiz).
   - `src/lib/services/evolucao-2022-store.ts` e `scripts/build-evolucao-2022.mjs` (wrappers deprecated).
   - `SortKeyMunicipio`/`SortKeyBairro` incluem `mediaSecao` e `SortKeySecao` inclui `zona` em `resultados-panel.tsx` sem controles correspondentes na UI.
6. **Pequenos bugs visuais:**
   - `MetricCard` em `evolucao-panel.tsx:399-409` colore o travessão `'—'` de verde quando `!m22`/`!m24` e `votos2026 > 0`.
   - Clicar nos cabeçalhos `SortBtn` da tabela desktop em `EvolucaoPanel` não reseta `visiveis` para `PAGE_SIZE`.
   - `maxBar` em `EvolucaoPanel` calcula a escala usando apenas a fatia paginada visível, alterando barras ao carregar mais linhas.
   - `partidos-tse.ts` não normaliza `'UNIAO'` (sem acento) para `'UNIÃO'`.
   - `'araujo'` duplicado no `Set` `TOKENS_FRACOS` (`evolucao-historica.ts`).
7. **Versionamento pendente:** `git status` indica que praticamente toda a implementação atual (`src/app/api`, `src/app/app`, `src/components`, `src/lib`, `scripts`) ainda está não commitada na branch `main`.

### 10.3 Funcionalidades incompletas
- Fluxo de checkout e assinatura (`/pagamento`, `/app/assinatura`).
- Controle de entitlements/planos (`cockpit` vs `pro`).
- Relatórios em PDF e impressão (prometidos no plano `COCKPIT PRO`).
- Recuperação de senha no login.
- Páginas legais (Termos de uso e Política de privacidade) e registro de consentimento LGPD.
- Paridade de recursos mobile (marcação de seções em Comparativos; ordenação completa em Resultados/Evolução).

### 10.4 Dados simulados, mocks e placeholders
- **Mocks intencionais (demonstração):** `InteractiveProductDemo` e `InteractiveFeatureCards` na landing page usam dados 100% fictícios (explicitamente sinalizados como ilustrativos).
- **Placeholders operacionais:** `/pagamento` (`src/app/pagamento/page.tsx`), `/app/assinatura` (`src/app/app/assinatura/page.tsx`), links inertes de `Termos` e `Privacidade` (`src/components/site-footer.tsx`).
- **Dados reais (não simulados):** Todos os 4 módulos autenticados (`/app/resultados`, `/app/comparativos`, `/app/evolucao`, `/app/cidade`) operam sobre bases reais do TSE/IBGE para o Piauí.

### 10.5 Riscos conhecidos
- **Comercial / Receita:** Qualquer usuário cadastrado entra gratuitamente no produto completo sem pagar; usuários do Cockpit X herdam acesso automático pelo mesmo Supabase Auth.
- **Jurídico / LGPD:** Coleta de dados pessoais no cadastro sem Termos/Privacidade acessíveis e sem persistência de consentimento; anúncio de recurso (`PDF/impressão` no plano PRO) ainda inexistente.
- **Operacional / Deploy:** Forte acoplamento físico ao diretório irmão `../copilot 2026` impede deploy isolado em produção.
- **Segurança:** Open redirect potencial em `?next=`, endpoint público de fotos sem rate limit, falta de headers de segurança HTTP e ausência total de logs/monitoramento.
- **Confiabilidade analítica:** Bug na variação principal 2024→2026 em Evolução, `<select>` de ordenação sem efeito visual em Comparativos e ausência de filtro `NR_TURNO` no script de carga de evolução.

### 10.6 Limitações atuais
- Restrito ao estado do **Piauí (PI)**.
- Resultados por seção disponíveis apenas para **Deputado Federal e Deputado Estadual de 2026 (1º turno)**.
- Sem fotos de 2022 na rota de imagens.
- Sem banco de dados próprio ou pipeline automatizado de ingestão TSE.
- Sem suite de testes, CI/CD ou observabilidade.

---

## 11. Matriz de funcionalidades

Classificações adotadas: **Implementada** · **Parcialmente implementada** · **Simulada** · **Planejada** · **Não implementada** · **Não foi possível verificar**.

| Módulo | Funcionalidade | Status | Plano de acesso | Arquivos ou componentes responsáveis | Limitações conhecidas |
| --- | --- | --- | --- | --- | --- |
| Marketing | Landing page comercial responsiva | Implementada | Público | `src/app/page.tsx`, `src/components/site-header.tsx`, `src/components/site-footer.tsx` | Links `Termos` e `Privacidade` no rodapé são inertes |
| Marketing | Demonstração interativa de produto (3 cenas + 4 cards) | Simulada | Público | `src/components/interactive-product-demo.tsx`, `src/components/interactive-feature-cards.tsx` | 100% dados ilustrativos hardcoded, sem consulta a bases reais |
| Marketing | Página de planos e alternância mensal/anual | Implementada | Público | `src/app/planos/page.tsx`, `src/components/plan-cards.tsx`, `src/lib/plans.ts` | Diferenciação de recursos do plano PRO não existe no produto |
| Autenticação | Cadastro e login via Supabase Auth | Parcialmente implementada | Público | `src/app/login/page.tsx`, `src/app/cadastro/page.tsx`, `src/components/auth-form.tsx`, `src/lib/supabase/*` | Sem recuperação de senha; `?next=` sem validação contra open redirect; aceite de termos não persistido |
| Autenticação | Proteção de rotas `/app/*` e APIs | Parcialmente implementada | Autenticado | `src/middleware.ts`, `src/lib/supabase/middleware.ts`, `src/app/app/layout.tsx`, `src/app/api/**` | `/api/candidatos-foto` é pública; `/api/painel-cidade` não valida na rota; `/api/geo` fora do middleware; sem validação de assinatura |
| Comercial | Checkout e cobrança Asaas | Não implementada | Todos (previsto) | `src/app/pagamento/page.tsx`, `.env.example` | Tela placeholder; botão libera acesso direto ao painel sem pagar |
| Comercial | Gestão de assinatura (status, renovação, cancelamento) | Não implementada | Todos (previsto) | `src/app/app/assinatura/page.tsx` | Tela placeholder estática; sem webhooks, faturas ou cancelamento |
| Comercial | Controle de acesso por plano (entitlements) | Não implementada | COCKPIT / PRO | `src/lib/plans.ts`, `src/components/auth-form.tsx` | `plan_id` salvo só em `user_metadata` e nunca verificado |
| Comercial | Gestão administrativa / backoffice | Não implementada | Admin (previsto) | — | Nenhuma rota, papel de admin ou tela de gestão |
| Resultados | Consulta por cargo e candidato (2026) | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/app/app/resultados/page.tsx`, `src/components/resultados-panel.tsx`, `src/app/api/resultados/2026/route.ts` | Apenas Dep. Federal e Estadual 2026 do PI; baixa ~7,5 MB com `cache: 'no-store'` |
| Resultados | Drill-down Município → Bairro → Seção | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/resultados-panel.tsx`, `src/lib/resultado-secao-2026.ts` | Ordenação mobile apenas no nível município; linhas desktop sem navegação por teclado |
| Resultados | KPIs e situação do candidato (E/S/N) | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/resultados-panel.tsx`, `src/lib/services/candidatos-sq-store.ts` | `CandidatoAvatar` não reseta estado `falhou` ao trocar candidato |
| Resultados | Gráfico donut de distribuição por município | Parcialmente implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/resultados-analytics.tsx`, `src/components/comparativo-donut.tsx` | Exibido apenas no nível município; legenda usa `<button>` sem ação ao clicar |
| Resultados | Mapa SVG de cobertura territorial (PI) | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/mapa-cobertura-municipios.tsx`, `src/app/api/geo/malha-municipios-pi/route.ts`, `src/lib/services/malha-municipios-pi-store.ts` | Apenas Piauí; coloração binária (sem gradiente de votos); tooltip nativo `<title>` fraco no mobile |
| Comparativos | Confronto de 2 a 4 candidatos seção a seção | Parcialmente implementada | COCKPIT / PRO (atual: qualquer logado) | `src/app/app/comparativos/page.tsx`, `src/components/comparativos-panel.tsx`, `src/components/comparativo-secoes-2026.tsx` | `<select>` de ordenação não altera a lista na UI; com 3–4 candidatos, KPIs/donut/insights cobrem só par 0×1 |
| Comparativos | Faixas de diferença (votos, %, razão) e donut filtrável | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/comparativo-secoes-2026.tsx`, `src/components/comparativo-donut.tsx`, `src/lib/resultado-secao-2026.ts` | Faixa customizada aplica-se somente ao parceiro 1 |
| Comparativos | Marcação/favoritos de bairros e seções | Parcialmente implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/comparativo-secoes-2026.tsx` | Disponível apenas no desktop (inexistente no mobile) |
| Comparativos | Exportação CSV das seções filtradas | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/lib/resultado-secao-2026.ts`, `src/lib/comparativo-ui.ts`, `src/components/comparativo-secoes-2026.tsx` | Disponível apenas no módulo Comparativos |
| Evolução | Comparação histórica 2022 → 2024 → 2026 | Parcialmente implementada | COCKPIT / PRO (atual: qualquer logado) | `src/app/app/evolucao/page.tsx`, `src/components/evolucao-panel.tsx`, `src/app/api/evolucao/comparar/route.ts`, `src/lib/evolucao-historica.ts` | Bug na variação principal quando sem 2022 e com 2024; tabela fixa em `Δ 22→26`; sem filtro para 2024→2026 |
| Evolução | Deep-link `?cargo=&numero=` | Parcialmente implementada | COCKPIT / PRO (atual: qualquer logado) | `src/app/app/evolucao/page.tsx`, `src/components/evolucao-panel.tsx` | Funciona para deputados 2026; falha para links oriundos de Prefeito/Vereador 2024 |
| Painel por cidade | Quadros 2026/2024 (4 cargos) + ranking de partidos | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/app/app/cidade/page.tsx`, `src/components/painel-cidade-panel.tsx`, `src/app/api/painel-cidade/route.ts`, `src/lib/services/painel-cidade-store.ts` | Sem cache por município; matching $O(N \times M)$ a cada requisição |
| Painel por cidade | Filtro cruzado por partido | Implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/painel-cidade-panel.tsx`, `src/lib/partidos-tse.ts` | Pequena falha de normalização `UNIAO` vs `UNIÃO` |
| Painel por cidade | Marcador e gaveta de histórico eleitoral (votos na cidade + E/S/N) | Parcialmente implementada | COCKPIT / PRO (atual: qualquer logado) | `src/components/painel-cidade-panel.tsx`, `src/lib/painel-cidade.ts`, `src/lib/services/consulta-cand-situacao-store.ts` | Abertura só por duplo clique (baixa descobribilidade touch); link Evolução quebrado para 2024; cache CSV sem invalidação |
| Mídia | Fotos oficiais de candidatos (ZIP local + CDN TSE) | Implementada | Público (sem auth) | `src/app/api/candidatos-foto/[ano]/[sq]/route.ts`, `src/lib/services/candidatos-foto.ts`, `src/components/candidato-avatar.tsx` | Endpoint público sem rate limit; `inflateRawSync`; apenas 2024 e 2026 |
| Relatórios | Relatórios prontos em PDF e impressão | Planejada / Não implementada | COCKPIT PRO (anunciado) | `src/lib/plans.ts` (apenas texto promocional) | Nenhuma implementação de PDF ou layout de impressão no código |
| Simulação | Simulador de chapas | Planejada | Futuro (não definido) | `COCKPIT_Documentacao_Projeto_v01.pdf` | Citado apenas na documentação conceitual v0.1 |
| Dados / ETL | Script CLI de consolidação histórica (2022/2024) | Parcialmente implementada | Interno (CLI) | `scripts/build-evolucao-ano.mjs`, `scripts/build-evolucao-2022.mjs` | Manual; índices CSV fixos; não filtra `NR_TURNO`; depende de arquivos em `../copilot 2026` |
| Legal / Compliance | Termos de uso, Privacidade e gestão LGPD | Não implementada | Público / Todos | `src/components/site-footer.tsx`, `src/components/auth-form.tsx` | Documentos não existem; consentimento não é gravado |
| Qualidade | Testes automatizados e CI/CD | Não implementada | Interno | — | Nenhum teste unitário/E2E nem pipeline de CI |
| Observabilidade | Logs estruturados, monitoramento e error boundaries | Não implementada | Interno | — | Zero logging/telemetria e ausência de `error.tsx` |

---

## 12. Diagnóstico consolidado

### 12.1 Pontos fortes
- **Produto analítico concreto e coeso:** Os 4 módulos principais (`/app/resultados`, `/app/comparativos`, `/app/evolucao`, `/app/cidade`) já funcionam sobre dados reais do TSE com profundidade analítica relevante (até seção eleitoral, faixas de diferença, mapa municipal e histórico multi-pleito).
- **Identidade visual consistente e baixa dependência externa:** Design system limpo (grafite, amarelo, branco), tipografia numérica cuidadosa e visualizações (donut, barras, mapa SVG) construídas sem bibliotecas pesadas.
- **Engenharia pragmática para mídia e geografia:** Leitura de fotos via Range em ZIPs oficiais do TSE e mapa SVG de ~98 KB com 100% de cobertura dos 224 municípios do Piauí.
- **Base TypeScript estrita:** `tsconfig.json` em modo `strict`, separação clara entre `lib/` (domínio), `lib/services/` (dados/HTTP) e `components/` (UI).

### 12.2 Pontos frágeis
- **Inexistência de monetização operacional:** Sem Asaas, sem banco de assinaturas/entitlements, sem bloqueio de acesso gratuito e sem o recurso de PDF/impressão que diferencia o plano `COCKPIT PRO`.
- **Acoplamento severo ao ambiente local (`../copilot 2026`):** A aplicação não é autossuficiente para deploy em produção/nuvem; lê JSONs/CSVs/ZIPs diretamente de uma pasta irmã.
- **Gargalos estruturais de escala:** Download de `7,5 MB` sem cache no cliente em `/api/resultados/2026` e matching $O(N \times M)$ sem cache a cada requisição em `/api/painel-cidade`.
- **Lacunas de segurança, conformidade e confiabilidade:** Ausência de Termos/Privacidade reais e registro LGPD, zero testes automatizados, zero observabilidade/error boundaries, open redirect potencial em `?next=` e inconsistências de proteção entre APIs.
- **Bugs funcionais pontuais em análises:** Ordenação sobrescrita na UI em Comparativos, inversão lógica de variação 2024→2026 em Evolução e deep-link de Evolução quebrado para candidatos de 2024.

### 12.3 Pendências técnicas e funcionais prioritárias
1. **Para viabilizar operação comercial (go-live):**
   - Implementar banco de dados relacional (ex.: tabelas Supabase com RLS para `profiles`, `subscriptions`, `payments`, `webhook_events`, `entitlements`).
   - Integrar checkout e webhooks idempotentes do **Asaas**, removendo a liberação irrestrita em `/pagamento` e implementando `/app/assinatura`.
   - Implementar verificação server-side de assinatura ativa (separando também o controle de acesso de contas do Cockpit X).
   - Publicar **Termos de Uso e Política de Privacidade**, persistir consentimento LGPD e adicionar fluxo de recuperação de senha.
   - Implementar **relatórios em PDF / impressão** prometidos no plano `COCKPIT PRO` (ou ajustar a oferta comercial antes do lançamento).
2. **Para viabilizar produção estável e escalável:**
   - Desacoplar dados da pasta `../copilot 2026` (migrar bases para PostgreSQL/Supabase ou object storage com pipeline reproduzível).
   - Corrigir `cache: 'no-store'` em `fetchResultadoSecao2026`, cachear `carregarPainelCidade` e pré-indexar/pré-computar o pareamento histórico.
   - Padronizar proteção de APIs (incluir `/api/geo/*` no middleware, adicionar defesa em profundidade em `/api/painel-cidade`, avaliar proteção/rate-limit em `/api/candidatos-foto`, validar `?next=` para caminhos relativos e configurar headers de segurança em `next.config.mjs`).
   - Adicionar logging estruturado, error tracking, `error.tsx`/`global-error.tsx` e cobertura mínima de testes automatizados (começando pelas regras de cálculo e pareamento em `src/lib/`).
3. **Correções funcionais e de UX de curto prazo:**
   - Corrigir a condição de variação `vs22`/`vs24` em `src/lib/evolucao-historica.ts:414` e permitir alternar 2022/2024 na tabela de Evolução.
   - Resolver conflito entre o `<select>` `ordem` e `sortKeyBairro` em `src/components/comparativo-secoes-2026.tsx`.
   - Tratar ou ocultar o link `"Abrir em Evolução"` para candidatos exclusivamente de 2024 no Painel por cidade.
   - Resetar `falhou` em `CandidatoAvatar` quando `sq`/`ano` mudarem e adicionar `NR_TURNO` no `scripts/build-evolucao-ano.mjs`.
   - Remover código morto (`hero-product-mock.tsx`, `app-placeholder.tsx`) e commitar a base no repositório Git.

### 12.4 Roadmap existente (documentado no projeto)
Conforme `README.md` e `COCKPIT_Documentacao_Projeto_v01.pdf`:

| Etapa / Item no roadmap documentado | Estado real observado |
| --- | --- |
| 1. Casca comercial (landing, planos, cadastro, login) | Implementada (pendentes Termos/Privacidade e recuperação de senha) |
| 2. Resultados (painel autenticado ligado ao payload 2026) | Implementada (com mapa SVG de cobertura municipal) |
| 3. Comparativos e Evolução histórica (módulos do MVP) | Implementadas com ajustes pendentes (bugs de sort/variação e paridade mobile) |
| 4. Painel municipal (evolução prevista na doc v0.1) | Implementado (`/app/cidade`) |
| 5. Relatórios (PDF/impressão — plano PRO) | Não implementado |
| 6. Asaas — cobrança, webhooks, entitlements e Minha Assinatura | Não implementado (apenas placeholders e env vars comentadas) |
| 7. Migração de dados históricos para tabelas `votacao_secao_*` no Supabase | Não implementado (base permanece em arquivos locais) |
| 8. Simulador de chapas (módulo futuro citado na doc v0.1) | Planejado / não iniciado |
