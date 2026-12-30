# Ground

A market data and technical analysis prototype: Next.js frontend talking to an ASP.NET Core 8 API, which queues analysis jobs in Redis for Python workers writing OHLCV candles and indicators to TimescaleDB.

[Live frontend preview](https://pulse-web-psi.vercel.app)

## Architecture

```mermaid
flowchart LR
    W[Next.js web<br/>apps/web] -->|@ground/sdk| A[ASP.NET Core API<br/>apps/api]
    A -->|SELECT candles| DB[(Postgres + TimescaleDB)]
    A -->|LPUSH analysis_jobs| Q[(Redis)]
    Q -->|BRPOP| K[Python worker<br/>services/workers]
    K -->|missing bars| AL[Alpaca API]
    K -->|upsert candles + indicators| DB
```

• **Web & SDK (`apps/web`, `packages/sdk`, `packages/shared-types`):** Next.js App Router workspace consuming the API strictly through a typed SDK package.
• **API (`apps/api`):** ASP.NET Core minimal API (`/api/v1/...`, `/health`) serving candles from a TimescaleDB hypertable (`market_candles`, keyed on `(symbol, ts)`) and returning `202 Accepted` on `POST /api/v1/analysis/run` once Redis acknowledges the job (or `503` when the queue is disabled).
• **Worker (`services/workers/main.py`):** Python worker blocking on `BRPOP`, backfilling missing bars from Alpaca (20 s timeout), computing RSI and 20/50 period SMAs in pandas, and upserting idempotently (`ON CONFLICT (symbol, ts) DO UPDATE`) into TimescaleDB.

## Running locally

Requires Docker Compose, Node.js 20+, and npm 10+.

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
npm run compose:up          # TimescaleDB, Redis, ASP.NET Core API, Python worker
```

In a second terminal:

```bash
npm install
npm run dev:web             # http://localhost:3000/dashboard
```

Queue an analysis job against the API (`http://localhost:8080`):

```bash
curl -X POST http://localhost:8080/api/v1/analysis/run \
  -H "Content-Type: application/json" \
  -d '{"symbol":"AAPL","analysisType":"basic"}'
```

Set `ALPACA_API_KEY` and `ALPACA_SECRET_KEY` in `.env` if you want the worker to backfill missing market bars from Alpaca.

Tests:

```bash
dotnet test tests/Ground.Api.Tests
node --test packages/sdk/test/analysis.test.mjs
```

## Current status

Work in progress:

• **Working end to end:** TimescaleDB schema and hypertable setup, candle reads, Redis job queue, Python worker indicator math, and Alpaca backfill.
• **Still placeholder:** Dashboard/portfolio/alert screens (`PlaceholderPlatformService`) and JWT auth (`PlaceholderJwtMiddleware`).
• **Not built yet:** Worker crash recovery (reliable queue), automatic job retries, and historical analysis views in the UI.

Deployment notes live in [docs/vercel-deployment.md](docs/vercel-deployment.md) and [docs/render-free-cli-setup.md](docs/render-free-cli-setup.md).

## License

MIT. See [LICENSE](LICENSE).
