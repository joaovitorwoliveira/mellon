# Mellon — Plano de deploy (teste solo: Railway + Cloudflare R2)

Objetivo: subir o Mellon rápido, sem VPS e sem comprar domínio, pra testar
sozinho por alguns dias antes de investir em infra. **Railway** hospeda backend
+ frontend + Postgres; **Cloudflare R2** guarda os arquivos (avatar, assets de
canvas). HTTPS sai de graça nos subdomínios `.up.railway.app` — então login com
GitHub e contexto seguro do navegador já funcionam.

Quando quiser escalar/ter domínio próprio, faz-se um plano de upgrade à parte.

## Decisões

| Tópico | Escolha |
| --- | --- |
| Hospedagem | Railway (3 serviços: Postgres, backend, frontend) |
| Object storage | Cloudflare R2 (free tier, S3-compatível) |
| Domínio / TLS | Subdomínios grátis do Railway, HTTPS automático |
| Custo | ~$5/mês no Railway + R2 free tier |
| Migrations | Automáticas (o `CMD` do Dockerfile roda `prisma migrate deploy`) |
| Email | Brevo (obrigatório pros fluxos de verificação/convite/reset) |

## Por que funciona sem mudar código

- Backend escuta em `process.env.PORT` — o Railway injeta a porta sozinho.
- O CORS do backend já sai de `FRONTEND_URL`.
- O frontend usa `VITE_API_URL` como base do REST **e** do socket.io. Apontando
  essa var pra URL pública do backend, REST + WebSocket funcionam direto (o
  proxy `/api` do nginx, que dependia da rede do docker-compose, não é usado).
- Postgres do Railway é conexão direta — não precisa de `DIRECT_URL`/pooler.

---

## A ordem importa (dependência circular de URLs)

Três URLs se referenciam. Resolva assim:

1. Cria os serviços **backend** e **frontend** no Railway e **gera o domínio de
   cada um** (botão "Generate Domain") — dá pra gerar antes do primeiro deploy.
2. Só então preenche as env vars cruzadas (`FRONTEND_URL`, `VITE_API_URL`,
   `GITHUB_CALLBACK_URL`) com os domínios já conhecidos.
3. Faz o deploy dos dois.

---

## Passo a passo

### 1. Cloudflare R2 ✅ (CORS pendente — passo 4)

1. [x] Cloudflare → R2 → **Create bucket**: nome `mellon`.
2. [x] R2 → **Manage R2 API Tokens** → **Create API Token**, permissão
   *Object Read & Write*, escopo no bucket `mellon`. Guarde:
   - **Access Key ID** → `S3_ACCESS_KEY`
   - **Secret Access Key** → `S3_SECRET_KEY`
   - **Endpoint** `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` → `S3_ENDPOINT`
     e `S3_PUBLIC_ENDPOINT` (as URLs assinadas batem aqui).
   - Validado server-side com `pnpm s3:smoke` (write/read/delete OK).
3. [ ] Bucket `mellon` → **Settings → CORS Policy** → adiciona (troca pela URL real
   do front depois do passo 4):
   ```json
   [
     {
       "AllowedOrigins": ["https://SEU-FRONTEND.up.railway.app"],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["*"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
   Sem isso o navegador não consegue fazer PUT/GET assinado (upload de avatar/
   canvas falha).

### 2. Railway — projeto + Postgres

1. Cria um projeto no Railway, conecta o repo do GitHub.
2. **+ New → Database → PostgreSQL**. O Railway expõe a var de referência
   `${{Postgres.DATABASE_URL}}` (usada no backend no passo seguinte).

### 3. Railway — serviço backend

1. **+ New → GitHub Repo** (mesmo repo) → serviço "backend".
2. Settings:
   - **Root Directory:** `/` (contexto do monorepo).
   - **Dockerfile Path:** `apps/backend/Dockerfile`.
   - **Networking → Generate Domain** (anota: `https://SEU-BACKEND.up.railway.app`).
3. **Variables** (ver [tabela](#env-vars-backend)). `DATABASE_URL` =
   `${{Postgres.DATABASE_URL}}`. **Não** setar `PORT` (o Railway injeta).
4. Migrations rodam sozinhas no start.

### 4. Railway — serviço frontend

1. **+ New → GitHub Repo** (mesmo repo) → serviço "frontend".
2. Settings:
   - **Root Directory:** `/`.
   - **Dockerfile Path:** `apps/frontend/Dockerfile`.
   - **Networking → Generate Domain** (`https://SEU-FRONTEND.up.railway.app`) e
     define a **porta alvo = 80** (o nginx da imagem escuta na 80).
3. **Variables:** `VITE_API_URL = https://SEU-BACKEND.up.railway.app`.
   O `Dockerfile` declara `ARG VITE_API_URL`, então o Railway injeta essa var no
   build e ela vai embutida nos assets estáticos.
4. Volta no backend e no CORS do R2 e preenche as URLs cruzadas
   (`FRONTEND_URL` = domínio do front; CORS do R2 = domínio do front).

### 5. GitHub OAuth App

GitHub → Settings → Developer settings → **OAuth Apps → New**:

- **Homepage URL:** `https://SEU-FRONTEND.up.railway.app`
- **Authorization callback URL:**
  `https://SEU-BACKEND.up.railway.app/auth/github/callback`

Copia Client ID/Secret pras vars `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`, e
seta `GITHUB_CALLBACK_URL` com a mesma URL de callback acima (senão o backend
usa `localhost`).

### 6. Brevo

- Cria conta, gera **API key** → `BREVO_API_KEY`.
- Verifica um remetente. Sem domínio, verifica um e-mail individual (deliver-
  ability pior, mas serve pro teste) → `MAIL_FROM_EMAIL`.

### 7. Deploy + verificação

- Dispara o deploy dos dois serviços (push na branch conectada, ou "Deploy").
- Confere logs do backend: `prisma migrate deploy` deve rodar antes do
  `node dist/main.js`.
- Abre `https://SEU-FRONTEND.up.railway.app`, cadastra um usuário, confere o
  e-mail de verificação, testa upload de avatar (valida o R2/CORS) e o login
  com GitHub.

---

## Env vars

### Backend

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `JWT_SECRET` | rand forte (`openssl rand -base64 48`) |
| `JWT_EXPIRES_IN` | `1d` |
| `FRONTEND_URL` | `https://SEU-FRONTEND.up.railway.app` |
| `S3_ENDPOINT` | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `S3_PUBLIC_ENDPOINT` | igual ao `S3_ENDPOINT` |
| `S3_REGION` | `auto` (R2) |
| `S3_BUCKET` | `mellon` |
| `S3_ACCESS_KEY` | Access Key ID do token R2 |
| `S3_SECRET_KEY` | Secret Access Key do token R2 |
| `S3_FORCE_PATH_STYLE` | `true` |
| `GITHUB_CLIENT_ID` | do OAuth App |
| `GITHUB_CLIENT_SECRET` | do OAuth App |
| `GITHUB_CALLBACK_URL` | `https://SEU-BACKEND.up.railway.app/auth/github/callback` |
| `BREVO_API_KEY` | chave Brevo |
| `MAIL_FROM_EMAIL` | remetente verificado no Brevo |
| `MAIL_FROM_NAME` | `Mellon` |
| `FEEDBACK_TO_EMAIL` | seu e-mail |
| `PORT` | **não setar** — Railway injeta |

### Frontend (build)

| Variável | Valor |
| --- | --- |
| `VITE_API_URL` | `https://SEU-BACKEND.up.railway.app` |

---

## Gotchas

- **Ordem das URLs:** gere os dois domínios do Railway antes de preencher
  `FRONTEND_URL`, `VITE_API_URL` e `GITHUB_CALLBACK_URL`.
- **`VITE_API_URL` é build-time:** mudou a URL do backend → precisa **rebuildar**
  o frontend (não basta trocar a var em runtime).
- **CORS do R2:** o `AllowedOrigins` tem que ser exatamente o domínio do front,
  senão upload de avatar/canvas falha silenciosamente no navegador.
- **Porta do frontend:** a imagem nginx escuta na 80 — defina a porta alvo = 80
  no serviço do Railway.
- **Migrations:** automáticas no start do backend; não precisa rodar à mão.

## Depois do teste (upgrade futuro)

- Domínio próprio (custom domain no Railway, grátis de configurar).
- Se o custo/limite do Railway apertar, migrar pra VPS (o repo já tem
  `docker-compose.yml` + Dockerfiles pra single-host) — vira outro plano.
