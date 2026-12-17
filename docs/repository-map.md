# Mapa do Repositório — Contagem de Culto INA VLNT

> Atualizado em: 2026-12-16 | Objetivo: guia rápido para humanos e agentes editarem no lugar certo.

## Visão Geral & Stack
- **O que faz:** PWA para registro de frequência de cultos e voluntários por campus da INA VLNT, com histórico, gráficos analíticos e gestão de equipe por perfil (`admin`, `global_viewer`, `campus_leader`, `volunteer_coordinator`).
- **Stack principal:** React 19, TypeScript 5.8, Vite 6 (`vite-plugin-pwa`), Tailwind CSS 3, React Router 7 (`HashRouter`), Recharts 3, Supabase (`@supabase/supabase-js`), Vitest 4, deploy na Vercel (`vercel.json`).

## Mapa de Pastas (código-fonte na raiz, sem `src/`)
- `App.tsx` / `index.tsx` / `index.html`: entrada do app, roteamento (`HashRouter`), `ProtectedRoute` e script anti-flash de tema.
- `types.ts`: interfaces centrais (`Campus`, `Preacher`, `VolunteerArea`, `VolunteerBreakdown`, `Report`, `AppState`).
- `context/`:
  - `AuthContext.tsx`: sessão Supabase, carga de `role` e `assignedCampusId` via RPC `get_my_role`.
  - `StoreContext.tsx`: estado global e CRUD no Supabase (`campuses`, `preachers`, `reports`, `volunteer_areas`).
  - `ThemeContext.tsx`: alternância `light`/`dark` persistida em `localStorage`.
- `lib/`:
  - `supabase.ts`: cliente Supabase inicializado com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
  - `utils.ts`: formatação de horário de culto (`MANHÃ`/`NOITE`) e cores por campus.
- `pages/`:
  - `Login.tsx`: autenticação e-mail/senha (`signInWithPassword`).
  - `Dashboard.tsx`: visão geral, resumo do último culto, cards de campus e abertura do `AnalyticsModal`.
  - `CampusDetails.tsx`: lista de relatórios filtrados por campus.
  - `ReportForm.tsx`: criação/edição/exclusão de relatório de culto e detalhamento de voluntários.
  - `History.tsx`: histórico agrupado em acordeão (`Ano → Mês → Data`).
  - `Settings.tsx`: gestão de preletores, áreas de voluntários e exportação CSV (rota restrita a `admin`).
  - `TeamManagement.tsx`: gestão de cargos/campus/área via RPC `get_users_management` e tabela `user_roles`.
  - `VolunteerPortal.tsx`: portal isolado (`/volunteers`) para coordenadores de voluntários (`volunteer_coordinator`) lançarem apenas a própria área (ex.: Mídia, Kids, Áudio) via RPCs `get_my_volunteer_portal_data` e `upsert_my_volunteer_submission`.
- `components/`:
  - `ui/`: `Card.tsx`, `NeoButton.tsx`, `CounterInput.tsx`.
  - `charts/`: `AnalyticsModal.tsx`, `ExecutiveSummaryCards.tsx`, `WeeklyTrendChart.tsx`, `DemographicsPie.tsx`.
  - `VolunteerModal.tsx`: modal de contagem por área de voluntários.
- `tests/`: setup do Vitest (`tests/setup.ts`) e testes automatizados.
- `docs/`: documentação de arquitetura e este mapa.

## Fluxos Críticos
1. **Autenticação e Permissões:**
   - Login em `pages/Login.tsx` → sessão gerenciada em `context/AuthContext.tsx` → perfil obtido via RPC `get_my_role`.
   - Autorização real deve ser garantida no servidor via **Supabase RLS** nas tabelas `reports`, `user_roles`, `preachers`, `volunteer_areas` e `campuses`, além da função `SECURITY DEFINER` `get_users_management()` para gestão de equipe.
2. **Registro e Edição de Relatórios:**
   - `pages/ReportForm.tsx` + `components/VolunteerModal.tsx` → `addReport`/`updateReport`/`deleteReport` em `context/StoreContext.tsx` → tabela `public.reports`.
3. **Leitura, Histórico e Análises:**
   - `context/StoreContext.tsx` carrega dados no login → consumidos por `Dashboard.tsx`, `CampusDetails.tsx`, `History.tsx` e `components/charts/AnalyticsModal.tsx`.

## Variáveis de Ambiente (apenas nomes, nunca valores)
- `VITE_SUPABASE_URL` — URL do projeto Supabase (pública no cliente, lida em `lib/supabase.ts`).
- `VITE_SUPABASE_ANON_KEY` — chave pública `anon` do Supabase (protegida por RLS no servidor, lida em `lib/supabase.ts`).

## Comandos de Qualidade (Gates Determinísticos)
- Typecheck: `npx tsc --noEmit`
- Testes: `npm run test:run`
- Cobertura: `npm run test:coverage`
- Build: `npm run build`
- *(Pendente adicionar `npm run lint` com ESLint em `package.json`.)*

## Convenções & Armadilhas Conhecidas
- **Segurança/RLS:** RLS habilitado nas 5 tabelas (`reports`, `user_roles`, `preachers`, `volunteer_areas`, `campuses`) com políticas `TO authenticated`, acesso `anon` revogado e funções `SECURITY DEFINER` com `search_path = ''` (helper interno em `private.get_my_role_data()`). Sempre validar permissões no servidor, nunca apenas escondendo botões no React.
- **Rotas protegidas:** `ProtectedRoute` em `App.tsx` valida login e `allowedRoles` (`['admin']` em `/settings` e `/team`).
- **Importação em `Settings.tsx`:** botão de importação *stub* removido até que exista persistência real em lote no Supabase; exportação CSV mantida.
- **Segredos no Git:** `.gitignore` blindado contra `.env`, `auth.txt`, `env_url.txt`, `env_key.txt` e `emergency_disable_security.sql`; nunca versionar credenciais ou dumps sensíveis.
