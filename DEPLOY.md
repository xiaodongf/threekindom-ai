# Deploying Three Kingdoms AI to Railway

This project runs as a **single full-stack Node.js service**: Express serves both the built Vite frontend (`dist/`) and the `/api/*` endpoints (accounts, solo cloud saves, multiplayer rooms + SSE, and LLM AI providers), backed by SQLite (`better-sqlite3`).

Railway automatically detects the root [`Dockerfile`](./Dockerfile) — no legacy `railway.json` / `railway.toml` is needed.

---

## Option 1: Deploy from GitHub (Railway Dashboard)

1. **Create a new Railway project**
   - Go to [railway.com](https://railway.com) -> **New Project** -> **Deploy from GitHub repo** and select this repository.
   - Railway will detect `Dockerfile` automatically and build both the frontend and server in a multi-stage container.

2. **Attach a Persistent Volume (Required for Saves, Accounts & Multiplayer Rooms)**
   - Without a volume, SQLite data resets on every redeploy.
   - Open your service -> **Volumes** (or right-click the service canvas -> **Add Volume**) and mount it at:
     ```
     /data
     ```
   - Railway automatically injects `RAILWAY_VOLUME_MOUNT_PATH=/data`. The server reads this automatically and stores SQLite at `/data/threekindoms.db` (and the container entrypoint ensures write permissions for the non-root `node` user).

3. **Configure Service Settings**
   Open your service -> **Settings** -> **Deploy**:
   - **Healthcheck Path**: `/api/health`
   - **Replicas**: `1` *(SQLite is single-node; do not run multiple replicas against one volume)*
   - **Deployment Overlap**: `0` *(prevents old and new containers from locking the same SQLite file concurrently during redeploys)*

4. **Set Environment Variables (Optional LLM Keys)**
   Open your service -> **Variables**. The game works immediately with zero API keys using the built-in heuristic AI, or you can configure any supported provider:

   | Variable | Required | Default | Description |
   | --- | --- | --- | --- |
   | `PORT` | Auto-set by Railway | `3001` | Bound automatically on `0.0.0.0` |
   | `RAILWAY_VOLUME_MOUNT_PATH` | Auto-set when Volume is attached | — | SQLite auto-uses `$RAILWAY_VOLUME_MOUNT_PATH/threekindoms.db` |
   | `DB_PATH` | Optional | Auto | Overrides the SQLite database file path if needed |
   | `AI_PROVIDER` | Optional | `auto` | `auto` \| `gemini` \| `openai` \| `anthropic` \| `heuristic` |
   | `GEMINI_API_KEY` | Optional | — | Google Gemini API key |
   | `GEMINI_MODEL` | Optional | `gemini-4-hydrogen` | Override default Gemini model |
   | `GEMINI_THINKING_LEVEL` | Optional | `low` | Gemini thinking level (`minimal`, `low`, `medium`, `high`) |
   | `OPENAI_API_KEY` | Optional | — | OpenAI or OpenAI-compatible API key |
   | `OPENAI_MODEL` | Optional | `gpt-4o-mini` | Override OpenAI model |
   | `OPENAI_BASE_URL` | Optional | `https://api.openai.com/v1` | Custom OpenAI-compatible endpoint (OpenRouter, DeepSeek, etc.) |
   | `ANTHROPIC_API_KEY` | Optional | — | Anthropic Claude API key |
   | `ANTHROPIC_MODEL` | Optional | `claude-sonnet-4-20250514` | Override Claude model |

5. **Expose a Public Domain**
   - Open your service -> **Settings** -> **Networking** -> **Public Networking** -> **Generate Domain** (or attach your custom domain).
   - Railway terminates HTTPS automatically, and the server detects `X-Forwarded-Proto: https` to mark session cookies `Secure`.

---

## Option 2: Deploy via Railway CLI

```bash
# 1. Install and log in
npm i -g @railway/cli
railway login

# 2. Initialize and link a new project in this repo
railway init

# 3. Attach a persistent volume for SQLite
railway volume add --mount-path /data

# 4. (Optional) Add an LLM API key
railway variable set GEMINI_API_KEY=your_key_here

# 5. Deploy using the root Dockerfile
railway up

# 6. Generate a public Railway URL
railway domain
```

After the first deploy, set **Healthcheck Path** to `/api/health` and **Deployment Overlap** to `0` in the Railway service settings (or manage project config with `railway config init`).

---

## Backups & Database Management

Because all accounts, solo saves, and multiplayer rooms live in a single SQLite file on the Railway volume (`/data/threekindoms.db`), you can download a backup anytime with the Railway CLI:

```bash
railway volume files download /data/threekindoms.db ./threekindoms-backup.db
```

---

## Testing the Production Container Locally

```bash
# Build the exact image Railway deploys
docker build -t threekindom-ai .

# Run it with a persistent Docker volume simulating Railway's /data mount
docker run --rm -p 3001:3001 \
  -e PORT=3001 \
  -e RAILWAY_VOLUME_MOUNT_PATH=/data \
  -v threekindom-data:/data \
  threekindom-ai
```

Then verify:
- App UI: `http://localhost:3001`
- Health endpoint: `http://localhost:3001/api/health` -> `{"ok":true,"service":"threekindom-ai","persistence":"sqlite"}`
