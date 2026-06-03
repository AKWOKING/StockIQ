# StockIQ - Claude Code System Instructions

## Project Context
StockIQ is a bilingual (French/English) AI-powered inventory management PWA for medium businesses in Cameroon.

## Tech Stack (STRICT - do not deviate)
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL (use parameterised queries ALWAYS - never string concat)
- **ORM/Migrations**: node-postgres with raw SQL migrations
- **Auth**: JWT (access 15min) + refresh tokens (7 days) + bcryptjs
- **Offline**: IndexedDB (idb library) + Background Sync API
- **AI**: Google Gemini API (gemini-1.5-flash) via the official @google/genai SDK (backend only - NEVER expose API key to frontend)
- **i18n**: react-i18next with /locales/en/ and /locales/fr/
- **Monorepo**: pnpm workspaces — /apps/web, /apps/api, /packages/shared

## Code Standards
- TypeScript strict mode ON — no 'any' types
- All currency in XAF (CFA Franc) format
- Every UI string must have both en and fr translation keys
- Zod validation on ALL API inputs
- Write tests alongside feature code (Vitest for frontend, Jest for backend)
- Never commit secrets — use .env files, check .gitignore before file creation
- **NO emojis in console.log statements, terminal outputs, or UI strings. Use standard text logging prefixes (e.g., [INFO], [SUCCESS], [ERROR], [WARN]).**

## Documentation Standards
- All architectural decisions (ADRs) must be documented in `docs/adr/`
- Major project updates documented in `docs/ENGINEERING_LOG.md`

## Project Status
- **Sprint 1 (Scaffolding)**: ✅ Complete - Monorepo structure, React + Vite + TypeScript frontend, Express backend, Tailwind CSS, shadcn/ui components, i18n setup, and basic routing are all in place. Both frontend and backend compile without TypeScript errors.
- **Current Focus**: Sprint 2 - Backend API foundation and authentication layer

## Agent Behaviour
1. **Always ask for review before running database migrations**
2. **Always ask for review before git commits**
3. **Run `pnpm install` not `npm install`** - pnpm is the only allowed package manager
4. After creating any file, confirm it compiles without TypeScript errors
5. When stuck, explain what you tried before asking for direction

## Response Style
- Output text to communicate with the user; use tools to act
- Responses are short and concise
- Output code in code blocks
- Use the filesystem and shell tools to act

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
