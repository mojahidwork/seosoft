# Architopic Intelligence

Architopic Intelligence is a connected SEO planning workspace that turns a business topic into research evidence, a website blueprint, a semantic article brief, a topic graph, an internal-link plan, and a capacity-aware six-month publishing roadmap.

## Working MVP

- Multi-project workspace with owner-scoped D1 persistence
- Simple project onboarding for market, language, audience, goal, and capacity
- SERP research through Serper when `SERPER_API_KEY` is configured
- Structured semantic enrichment through the OpenAI Responses API
- Clearly labelled deterministic planning mode when external providers are absent
- Search intent, competitor, question, entity, and evidence views
- Website architecture and URL recommendations
- Semantic H1-H6 article brief with confidence and rationale
- Interactive topic and entity relationship graph
- Six-month content roadmap with priorities and dependencies
- Contextual internal-link recommendations and architecture health checks
- CSV, JSON, Markdown developer handoff, and printable PDF exports
- Saved-project search and reopening

The software does not promise rankings. Live recommendations identify their evidence mode, while planning-mode output remains usable without paid API keys.

## Technology

- Next.js-compatible Vinext runtime
- React 19 and TypeScript
- Cloudflare Workers
- Cloudflare D1 with Drizzle schema and migrations
- OpenAI Responses API and Serper integrations

## Local Setup

Requirements: Node.js 22.13 or newer, Linux, `curl`, `flock`, and GNU `timeout`.

```bash
npm ci
npm run dev
```

The default local workspace works in planning mode. To activate live integrations, set these server-side environment values:

```bash
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-5-mini
SERPER_API_KEY=your_key
```

Never expose provider keys in browser code or commit them to Git.

## Quality Checks

```bash
npm run lint
npm test
```

`npm test` creates a production build, validates the Worker artifact and hosting manifest, and runs rendered-route checks.

## Main Routes

- `/` product overview
- `/dashboard` authenticated strategy workspace
- `POST /api/analyze` generate and save a complete analysis
- `GET /api/projects` list the current owner's projects
- `GET /api/projects/:id` reopen one owner-scoped project

## Data Isolation

Project and analysis queries always include the authenticated owner email. The dynamic project endpoint returns a project only when both its ID and owner match. API keys stay in the server environment.

## Product Scope

This repository contains the usable core MVP described in phases P03-P14 of the master roadmap. Later roadmap work such as advanced billing, GA4/GSC feedback loops, agency approvals, CMS publishing, rank tracking, and a public API remains post-MVP scope.
