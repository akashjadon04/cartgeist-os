# PulseOps AI — Autonomous Commerce & Scoped MCP Agent Platform

> **Substantially diverged & rebranded by [Akash Jadon](https://akashworks.online)** · Based on [Ignitic](https://github.com/Ignitic-AI/ignitic) (see [`LICENSE`](LICENSE) & [`NOTICE`](NOTICE))

**PulseOps AI** is a full-stack multi-agent e-commerce & operations control plane uniting **15 specialist MCP agents**, **n8n Shopify & CRM workflow templates**, live **Human-in-the-Loop (HITL) financial approval gates**, **Scoped JSON-RPC 2.0 MCP governance (`/api/mcp`)**, **SHA-256 HMAC audit logging**, and an **automated reliability eval suite** — engineered to deploy seamlessly onto **Vercel Serverless** as a Single-Operator Sandbox while preserving full **Docker Compose (Go + Python FastAPI + FastMCP + Postgres + Redis + RabbitMQ + MongoDB + Neo4j)** compatibility for local self-hosting.

---

## What Changed From Upstream Ignitic

Per [`TRADEMARK.md`](TRADEMARK.md) ("Forks") and [`LICENSE`](LICENSE) / Apache License 2.0 Section 4:

1. **Complete Visual & Product Rebrand (`PulseOps AI`):** Custom vector emblems, updated metadata, sidebar, dashboards, and hero graphics for Akash Jadon's operator showcase.
2. **Vercel Serverless Native Backend (`/api/v1/[...path]` & `/api/mcp`):** Built a complete TypeScript serverless control plane & HTTP NDJSON agent streaming bridge (`apps/frontend/src/lib/serverless/runtime.ts`) so **every page (`/`, `/chat`, `/workflows`, `/agents_and_tools`, `/guardrails`, `/analytics`, `/secrets`, `/assets`, `/organization`)** executes live on Vercel Free Tier without requiring Go/Python/5 DB containers.
3. **Scoped MCP, Prompt-Injection Shield, HITL Queue & Evals (`/guardrails`):**
   - Blocks prompt-injection attacks before tool invocation.
   - Enforces scoped RBAC (`refund:execute`) on `/api/mcp` and pauses refunds/destructive actions &ge; **$100.00** in the HITL Approval Queue.
   - Records HMAC-SHA256 chained audit log entries and ships an automated eval suite (`npm test` & `/api/v1/evals`).
4. **Single-Operator Sandbox Access (`LICENSE` Clause `1.a` compliant):** Disabled open third-party multi-tenant SaaS signup; added **1-Click Launch Operator Sandbox** on `/signin` and `/signup`.

---

## Quick Start

### Vercel / Serverless Local Mode (Zero API Keys Required)

```bash
cd apps/frontend
npm install
npm test        # Runs Vitest unit + security/HITL/eval runtime tests
npm run build   # Builds full Next.js App Router + Serverless routes
npm run dev     # Starts live at http://localhost:3000
```

### Full Multi-Container Docker Stack (Go + FastAPI + FastMCP + n8n)

```bash
cp .env.example .env
docker compose up -d --build
```
