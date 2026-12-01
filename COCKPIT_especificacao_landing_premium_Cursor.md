# COCKPIT — Especificação de atualização da landing page premium

**Versão:** 1.1 · **Destino:** implementação no Cursor · **Escopo:** landing page comercial responsiva (desktop e mobile).

## 1. Objetivo

Evoluir a landing page já existente para um acabamento **premium, tecnológico e clean**, preservando a experiência interativa e a identidade COCKPIT. Não redesenhar o produto do zero. A primeira dobra deve apresentar o software como protagonista e permitir que o visitante experimente três visualizações sem cadastro.

## 2. Identidade visual aprovada

- **Marca:** COCKPIT (sem “X”).
- **Paleta:** grafite profundo `#17191B`, grafite secundário `#25282B`, amarelo assinatura `#F7C300`, fundo claro `#F6F6F4`, branco `#FFFFFF`, texto escuro `#191B1E`.
- **Fontes:** `Space Grotesk` para marca, títulos e números; `DM Sans` para interface e textos corridos. Carregar fontes com estratégia adequada ao projeto (por exemplo, `font-display: swap`).
- **Linguagem:** alto contraste, espaço negativo, bordas discretas, cantos moderadamente arredondados, sombras profundas apenas onde fizerem sentido. Amarelo para interações e pontos de atenção; evitar grandes blocos amarelos ou aparência pastel.
- **Ícones:** biblioteca linear consistente; evitar emojis como ícones definitivos.

## 3. Mudanças por componente

### 3.1 Cabeçalho
- Altura desktop de referência: **88 px**; mobile **72 px**.
- Logo COCKPIT com letras mais espaçadas (`letter-spacing` próximo de `0.09em`) e barras amarelas com movimento sutil.
- Links: Experiência, Funcionalidades, Planos.
- CTA “Conhecer planos” no desktop: **contorno amarelo sobre grafite**, invertendo para preenchimento amarelo no hover.
- Mobile: menu acessível com abertura/fechamento e links para âncoras da página.

### 3.2 Hero / primeira dobra
- Fundo grafite com **radial gradient discreto**; detalhe de grid geométrico muito suave e círculos concêntricos de baixa opacidade no lado direito.
- Layout desktop: texto à esquerda, demonstração do produto à direita. Mobile: empilhar texto, CTAs e demonstração, sem rolagem horizontal.
- Eyebrow “PLATAFORMA DE DADOS ELEITORAIS”, com filete amarelo.
- Headline: **“Dados que você pode explorar.”**, destacando “explorar.” em amarelo.
- Texto: “Resultados, comparativos e território em uma plataforma visual. Descubra as informações por trás de cada recorte.”
- CTAs: “Explorar demonstração” (amarelo preenchido) e “Conhecer planos” (outline).
- Aumentar presença tipográfica: título desktop até aproximadamente **82 px**; mobile responsivo aproximadamente **46–65 px**. Ajustar line-height e quebras para não cortar palavras.
- Não usar vídeo genérico de tecnologia: a demonstração do próprio COCKPIT é o foco.

### 3.3 Demonstração interativa do software
- Painel com acabamento de dispositivo: borda em gradiente metálico sutil, raio de aproximadamente **23 px**, sombra profunda e moldura externa translúcida.
- No desktop, leve perspectiva 3D, removida no mobile para preservar legibilidade.
- Três abas: **Resultados**, **Comparativos**, **Território**.
- Alternância automática a cada **5,5 segundos**, pausada quando a aba é selecionada manualmente ou reiniciada de forma previsível. Não mudar de aba se a página estiver oculta.
- Permitir seleção manual a qualquer momento. Animação de troca: fade + deslocamento vertical curto (cerca de **450 ms**).
- Gráficos de barras animam do zero até o valor (cerca de **1,2 s**).
- Selo “INTERATIVO” e legenda visível: **“Valores ilustrativos para demonstração da interface.”**
- Manter nomes e números da demo apenas como dados de exemplo, sem apresentá-los como resultados oficiais.
- A demonstração não depende de login nem faz chamadas ao banco de produção.

### 3.4 Faixa de atributos após o hero — NOVA
Inserir uma faixa branca, separada do hero por borda suave, com três atributos:

**01 Dados oficiais** · **02 Visualização interativa** · **03 Desktop + mobile**

- Tipografia pequena, precisa, com numeração dourado-amarelada (`#BD9200`).
- Desktop: três itens distribuídos horizontalmente.
- Mobile: permitir quebra natural de linha, sem reduzir a legibilidade.
- Esta faixa é **informativa**, não um menu ou botão.

### 3.5 Seção de funcionalidades
- Headline: **“Da visão geral ao detalhe, sem perder o contexto.”**
- Três módulos: Resultados, Comparativos, Território.
- Cards brancos com borda neutra, raio em torno de **22 px**, respiro generoso e ícone em superfície discreta.
- Hover desktop: elevação curta (`translateY(-6px)`), sombra leve e filete amarelo superior. Mobile não deve depender de hover.
- Evitar textos longos e excesso de ícones.

### 3.6 Seção multiplataforma
- Fundo grafite escuro com gradiente discreto.
- Headline: **“O mesmo produto. A melhor leitura em cada tela.”**
- Apresentar visualmente o percurso de exploração territorial (Estado → Município → Bairro → Seção) e texto curto sobre a adaptação para desktop/mobile.
- Blocos interativos com feedback visual suave no desktop; nenhum conteúdo essencial pode depender desse efeito.

### 3.7 Seção de assinatura
- Manter **duas modalidades conceituais**:
  1. **Plataforma:** todas as telas de consulta e exploração.
  2. **Plataforma + relatórios:** mesmas telas, acrescidas de PDF/planilhas e recursos de relatório.
- Destaque discreto para a segunda modalidade (borda amarelo-ouro e etiqueta pequena “MAIS RECURSOS”).
- **Não fixar preços não aprovados**. Qualquer valor usado no protótipo deve estar marcado como ilustrativo e ser substituído por dados reais do sistema.
- **1 assinatura = 1 usuário**, com acesso em múltiplos dispositivos.
- No produto final, o CTA deve iniciar o fluxo de cadastro/checkout integrado ao Asaas; **não simular cobrança real** nesta landing demonstrativa.

### 3.8 Rodapé
- Fundo `#181A1C`, logo COCKPIT e informações essenciais. Evitar excesso de links ou efeitos.

## 4. Responsividade e UX

- Referências de breakpoint: até **520 px** (mobile compacto), até **850 px** (tablet/coluna única), acima disso (desktop). Adaptar à estrutura real do projeto.
- Em mobile: hero e demo em uma coluna; CTAs podem ocupar largura total; nenhuma tabela ou cartão deve ultrapassar a viewport.
- Manter botões com área de toque confortável (mínimo prático ~44 px de altura).
- Navegação por âncoras com rolagem suave; respeitar `prefers-reduced-motion`.
- Manter foco visível para navegação por teclado; abas com semântica adequada (`tablist`, `tab`, `aria-selected`, painel associado), navegação por teclado e anúncios acessíveis quando pertinente.
- Animações devem ser leves e baseadas em `transform`/`opacity`, evitando jank e alterações de layout.
- Para `prefers-reduced-motion: reduce`, desativar autoplay e movimentos decorativos, mas preservar acesso às três abas.
- A experiência deve ser funcional em iOS Safari, Android Chrome e navegadores desktop atuais.

## 5. Critérios de aceite

1. Primeira dobra premium em grafite/amarelo, com título e demo legíveis em 360 px e 1440 px.
2. Sem overflow horizontal no mobile.
3. Demo alterna entre Resultados, Comparativos e Território por toque/clique.
4. Transições e barras animadas funcionam sem prejudicar leitura; autoplay respeita movimento reduzido e visibilidade da aba.
5. Faixa de três atributos aparece entre hero e funcionalidades.
6. Cards de funcionalidades e assinatura seguem a nova hierarquia visual.
7. Todas as informações demonstrativas são identificadas como ilustrativas.
8. Botões de assinatura não executam cobrança antes da integração real.
9. Contraste, foco e alvos de toque revisados.
10. Nenhum componente do produto interno (dashboard autenticado) é alterado sem necessidade.

## 6. Notas de implementação para o Cursor

**Importante:** a versão HTML premium foi produzida como **protótipo visual**, e parte das regras CSS acrescentadas usa nomes de classes diferentes dos existentes no HTML base. Ao portar para o projeto, **não copiar cegamente o CSS de override**: reconciliar os seletores com os componentes reais. Exemplos de nomes do protótipo base: `.wrap`, `.heroGrid`, `.links`, `.navbtn`, `.logo`, `.buttons`, `.btn`, `.ghost`, `.screen`, `.chrome`, `.content`, `.demoTop`, `.graphTitle`, `.bar`, `.split`, `.premium-strip`.

Aplicar os estilos na estrutura real (React/Next/Vite etc.) conforme o repositório, preferencialmente com componentes separados: `Header`, `Hero`, `InteractiveDemo`, `FeatureStrip`, `Features`, `ResponsiveExperience`, `Pricing`, `Footer`. Evitar dependências desnecessárias. Preservar lógica e conteúdo já existentes, alterando prioritariamente apresentação, responsividade e acessibilidade.

### Prompt de execução sugerido para o Cursor

> Leia este documento e examine os componentes atuais da landing page COCKPIT. Implemente a evolução visual premium descrita, mantendo a identidade grafite/branco/amarelo, a demo de três abas, a responsividade desktop/mobile e as animações acessíveis. Preserve rotas e integrações existentes. Não invente preços, recursos implementados ou dados oficiais. Reconcile os seletores CSS com a estrutura real do projeto; não copie regras inoperantes do protótipo. Ao concluir, liste os arquivos alterados e como testar cada critério de aceite.

## 7. Fora do escopo desta atualização

- Alterar módulos internos do sistema autenticado.
- Implementar Asaas ou configurar pagamentos reais.
- Definir preços finais.
- Integrar dados reais do TSE à demo.
- Criar campanhas, segmentação de público ou recomendações eleitorais.

## 8. Referências de protótipo

- `cockpit_landing_interativa.html`: versão anterior.
- `cockpit_landing_premium.html`: evolução visual usada como referência.

**Status:** especificação de design e experiência pronta para desenvolvimento; não equivale a uma implementação validada em produção.
