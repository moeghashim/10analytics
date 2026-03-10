# 10analytics

Generative analytics starter built in the `10analytics` repo.

## Stack

- Next.js App Router web app
- AI SDK chat transport and streaming UI parts
- Tinybird-inspired analytics resources and routing
- Shared TypeScript core package for schema, query routing, formatting, and evals
- CLI package for import, schema sync, eval, and deploy workflows

## Setup

```bash
npm install
npm run check
npm test
npm run agent:check
```

## Workspaces

- `apps/web`: chat-first analytics web app
- `packages/core`: shared analytics engine
- `packages/cli`: operator workflows
- `tinybird/`: datasource, pipe, fixture, and deployment resources

## Commands

```bash
npm run dev
npm run build
npm run check
npm test
npx analytics eval run
```
