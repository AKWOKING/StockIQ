---
trigger: always_on
---

# StockIQ Global Agent Rules

## Project Context
You are building StockIQ — a bilingual (French/English) AI-powered inventory
management PWA for medium businesses in Cameroon.

## Tech Stack (STRICT - do not deviate)
- Frontend: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL (use parameterised queries ALWAYS - never string concat)
- ORM/Migrations: node-postgres with raw SQL migrations
- Auth: JWT (access 15min) + refresh tokens (7 days) + bcryptjs
- Offline: IndexedDB (idb library) + Background Sync API
- AI: Anthropic Claude API (backend only - NEVER expose API key to frontend)
- i18n: react-i18next with /locales/en/ and /locales/fr/
- Monorepo: pnpm workspaces — /apps/web, /apps/api, /packages/shared

## Code Standards
- TypeScript strict mode ON — no 'any' types
- All currency in XAF (CFA Franc) format
- Every UI string must have both en and fr translation keys
- Zod validation on ALL API inputs
- Write tests alongside feature code (Vitest for frontend, Jest for backend)
- Never commit secrets — use .env files, check .gitignore before file creation

## Agent Behaviour
- Always ask for review before running database migrations
- Always ask for review before git commits
- Run 'pnpm install' not 'npm install'
- After creating any file, confirm it compiles without TypeScript errors
- When stuck, explain what you tried before asking for direction