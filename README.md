# CS Survey MVP (NPS + CSAT)

MVP full-stack usando **React + Vite + React Router** no frontend e **Supabase (Postgres/Auth/RLS + Edge Function)** no backend.

## Estrutura

- `db/001_schema.sql`: schema completo (clients, contacts, surveys, campaigns, survey_invites, responses, cases).
- `db/002_seed.sql`: templates padrão NPS e CSAT com condicionais.
- `db/003_rls.sql`: RLS para staff autenticado + RPC pública `public_get_invite(token)`.
- `supabase/functions/submit-response`: Edge Function pública para submissão segura por token.
- `web`: aplicação React.

## Configuração de ambiente

Crie `web/.env`:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon-key>
```

Para Edge Function, configurar no Supabase:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## Aplicar SQL no Supabase

No SQL Editor (nesta ordem):

1. `db/001_schema.sql`
2. `db/002_seed.sql`
3. `db/003_rls.sql`

## Rodar local

```bash
cd web
npm install
npm run dev
```

## Build/Lint

```bash
cd web
npm run lint
npm run build
```

## Deploy frontend

Pode usar Vercel/Netlify:

- Build command: `npm run build`
- Output dir: `dist`
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`

## Publicar Edge Function

```bash
supabase login
supabase link --project-ref <project-ref>
supabase functions deploy submit-response
supabase secrets set SUPABASE_URL=https://<project-ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

## CSV de importação (MVP)

Tela `/app/clients` aceita um arquivo único com cabeçalho:

```csv
client_name,tier,segment,contact_name,role,email,whatsapp,is_primary
Acme,mid,SaaS,Ana CS,Gerente,ana@acme.com,5511999999999,true
```

Validações:
- `whatsapp` apenas dígitos.
- `is_primary=true` respeita unicidade de principal por cliente (constraint no banco).

## Fluxo principal coberto

1. Login com Supabase Auth (`/login`).
2. CRUD básico de clientes/contatos e marcação de contato principal.
3. Templates NPS/CSAT.
4. Campanha + geração de invites com token único.
5. Botão WhatsApp (`wa.me`) e atualização de `sent_at/status=sent`.
6. Página pública `/r/:token` com LGPD mínimo + lógica condicional.
7. Envio de resposta pela Edge Function com bloqueio de duplicidade/expiração.
8. Criação automática de case para nota baixa.
9. Relatórios com NPS/CSAT/taxa de resposta e ranking por cliente/risco.
