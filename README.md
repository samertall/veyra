# Veyra

Agentic process automation: describe a business process, review the generated workflow, and run it with human approvals, guardrails and a tamper-evident audit trail.

**Stack:** Next.js 15 (App Router), TypeScript, Postgres (optional), jose + bcryptjs auth, 5 languages (EN, AR with RTL, ES, RU, UK), light/dark theme.

## Features
- Describe-to-workflow builder (offline rule engine, upgraded by Claude when `ANTHROPIC_API_KEY` is set)
- Step types: HTTP, set variables, condition (with arithmetic), approval, extract (regex), AI, notify, wait; retries and on-error fallback
- Human-in-the-loop approvals: runs pause, persist state and resume where they stopped
- Guardrails: approval before write requests, host allowlist, SSRF protection, PII redaction, step limits
- Hash-chained audit trail with verification, CSV export and JSON evidence pack
- Dry-run simulator, explainable 0-100 risk score, drift detection, ROI dashboard
- Webhook triggers (`POST /api/hooks/<token>`), hourly/daily schedules via `/api/cron`
- Industry template library and a guest demo workspace

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```
Without `DATABASE_URL` Veyra uses a non-persistent in-memory store. Set `DATABASE_URL` to any Postgres (Neon, Supabase); the `docs` table is created automatically.

## Environment
| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | Signs session cookies (required in production) |
| `DATABASE_URL` | Postgres connection string |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | Real AI steps and workflow generation |
| `CRON_SECRET` | Protects `/api/cron` |

## Scheduling
`vercel.json` registers a daily cron (Hobby plan limit). Call `/api/cron` hourly from an external scheduler with `Authorization: Bearer $CRON_SECRET` for hourly workflows.
