# COCKPIT

Plataforma SaaS de inteligência eleitoral — consulta e análise de resultados públicos, comparativos e evolução histórica.

Produto comercial independente do hub de mandato **Cockpit X**. Nesta fase compartilha o **mesmo projeto Supabase** e a **mesma fonte da aba Resultados** (payload Resultado 2026).

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- Supabase Auth (mesmo projeto do Cockpit X)
- Dados Resultado 2026: payload consolidado usado em `/dashboard/resumo-eleicoes/resultado-2026` no Cockpit

## Identidade visual

| Token | Hex | Uso |
| --- | --- | --- |
| Grafite | `#242629` | Marca, texto forte |
| Amarelo | `#F2B900` | CTA e destaques |
| Branco | `#FFFFFF` | Superfícies |
| Cinza claro | `#F6F7F8` | Fundo |
| Cinza médio | `#8B929B` | Textos secundários |

## Dados (mesmo banco / mesma fonte do Cockpit)

| Fonte | Uso |
| --- | --- |
| Supabase Auth | Login / sessão |
| `RESULTADO_SECAO_2026_PATH` → `resultado-secao-2026.json` | Payload da aba Resultados (2026) |
| Tabelas `votacao_secao_*` (futuro) | Histórico por seção já no Supabase |

Copie as variáveis do `.env.local` do Cockpit para este app (ver `.env.example`). **Não commitar secrets.**

Em desenvolvimento, o path padrão aponta para o arquivo irmão:

`../copilot 2026/data/resultado-secao-2026.json`

## Desenvolvimento

```bash
cd "/Users/robson/Documents/backup robson/cx-resultados"
cp .env.example .env.local   # preencher com as chaves do Cockpit
npm run dev -- -p 3001
```

Abre em [http://localhost:3001](http://localhost:3001).

## Roadmap desta base

1. **Casca comercial** — landing, planos, cadastro/login
2. **Resultados** — painel autenticado ligado ao payload do Cockpit
3. **Comparativos / evolução** — módulos do MVP
4. **Asaas** — cobrança e entitlements (etapa futura)

## Relação com o Cockpit X

- Cockpit X continua sendo o hub de mandato (Agenda, Atendimento, Radar, etc.).
- COCKPIT concentra a experiência comercial/analítica de resultados, sem carregar o restante do cockpit.
