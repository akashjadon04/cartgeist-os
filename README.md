<div align="center">

# CartGeist OS

**Autonomous Multi-Agent Commerce & Scoped MCP Control Plane (`15` Specialists · `n8n` Bridge · `$100` HITL Caps · SHA-256 HMAC Audit Ledger)**

[![CartGeist OS CI](https://github.com/akashjadon04/cartgeist-os/actions/workflows/ci.yml/badge.svg)](https://github.com/akashjadon04/cartgeist-os/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-059669.svg)](LICENSE)
[![Built by Akash Jadon](https://img.shields.io/badge/Author-Akash%20Jadon-141413.svg)](https://akashworks.online)

<br/>

<img src="assets/hero.svg" alt="CartGeist OS — 15 Specialist Agents & Scoped MCP Control Plane" width="100%" />

</div>

---

## Overview

**CartGeist OS** is a clean-slate MIT Next.js 15 / TypeScript AI Agent Engineering platform built by [Akash Jadon](https://akashworks.online). It unifies **15 domain-specialist agents**, a **Scoped JSON-RPC 2.0 MCP Server (`/api/mcp`)**, an **`n8n` workflow importer & webhook test runner**, a **Prompt Injection Shield**, **$100 Human-in-the-Loop (HITL) financial guardrails**, a **chained SHA-256 HMAC Audit Ledger**, and **continuous regression evals** inside a responsive operator console.

---

## Scoped MCP & HITL Policy Architecture

<img src="assets/mcp-loop.svg" alt="CartGeist OS Scoped MCP Security and Human-in-the-Loop Governance Flow" width="100%" />

---

## Core Engineering Highlights

| Module | Capability | Source |
|---|---|---|
| **Multi-Agent Supervisor** | Intelligently routes across 15 domain agents; short-circuits arithmetic/general chat without spurious commerce tool calls; optional OpenRouter/OpenAI BYOK | `src/lib/agent-engine.ts` |
| **Scoped MCP Server** | HTTP JSON-RPC 2.0 (`/api/mcp`) exposing 46+ tools (`read`, `write`, `guarded` RBAC enforcement) | `src/lib/mcp.ts` |
| **n8n Workflow Studio** | Parses pasted/imported `n8n` node JSON, visualizes graphs, triggers live webhook simulations & exposes active workflows as MCP tools | `src/lib/n8n.ts` |
| **Prompt Shield & HITL Caps** | Blocks secret exfiltration/system-override injections and pauses payouts >= `$100` in Guardrails Queue | `src/lib/guardrails.ts` |
| **Cryptographic Audit Chain** | Pure TypeScript FIPS 180-4 SHA-256 + RFC 2104 HMAC digest chaining with tamper detection | `src/lib/hmac.ts` |
| **State Synchronization** | Client `localStorage` persistence + serverless workspace sync (`/api/v1/workspace`) with optional Upstash Redis (`UPSTASH_REDIS_REST_*`) | `src/lib/server-store.ts` |
| **Full 12-Route Console** | `/`, `/chat`, `/chat/[chatId]`, `/shared/chat/[token]`, `/workflows`, `/agents_and_tools`, `/guardrails`, `/secrets`, `/assets`, `/analytics`, `/organization`, `/profile`, `/signin`, `/signup` | `src/app/` |

---

## Quickstart

```bash
git clone https://github.com/akashjadon04/cartgeist-os.git
cd cartgeist-os
npm install
npm run typecheck
npm run lint
npm test
npm run dev
```

Open `http://localhost:3000` -> click **Launch Operator Sandbox (Akash Jadon)** -> run multi-agent chats, import `n8n` flows, test scoped MCP calls, approve pending `$640` HITL requests, or plug in an optional OpenRouter/OpenAI key under **Operator Profile**.

---

<p align="center">
  Built from scratch under MIT License by <a href="https://akashworks.online"><strong>Akash Jadon</strong></a>
</p>
