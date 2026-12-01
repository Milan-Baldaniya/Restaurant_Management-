---
trigger: always_on
description: Consult and maintain the graphify knowledge graph at graphify-out/ for codebase architecture questions and on every structural change.
---

## graphify

This project has a graphify knowledge graph at `graphify-out/`.

Rules:
- **Query before raw searches**: For codebase or architecture questions, when `graphify-out/graph.json` exists, always query `graphify-out/graph.json` before falling back to raw codebase searches (`grep`/file scans). First run `graphify query "<question>"` (CLI) or `query_graph` (MCP). Use `graphify path "<A>" "<B>"` / `shortest_path` for relationships and `graphify explain "<concept>"` / `get_node` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` / `get_section` returns that section's text, so the `.md` need not be opened. These return a scoped subgraph, usually much smaller than `GRAPH_REPORT.md` or raw grep output.
- If `graphify-out/wiki/index.md` exists, navigate it instead of reading raw files.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when `query`/`path`/`explain` do not surface enough context.
- **Mandatory update on every structural change**: You MUST update the Graphify knowledge graph on **every structural change** in the project — including creating, renaming, moving, or deleting routes (`src/app/`), components, hooks, stores, modules, config files (`next.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `package.json`), SQL migrations/database schema (`supabase/migrations/*.sql`), database/RLS/architecture documentation (`docs/`), or folder restructures:
  - For code-only AST changes: run `graphify update .` (no LLM API cost; use `graphify update . --force` if files/nodes were removed or restructured).
  - For `docs/`-only changes, `docs/` + code changes, or `supabase/migrations/*.sql` schema changes: run `/graphify . --update` inside the agent session (or `graphify extract .` when an external LLM key is set, plus `graphify extract . --postgres <DSN>` when syncing live database schema) alongside `graphify update .`, so documentation entities, migration schemas, cross-references, and directory structure remain synchronized in `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, and `graphify-out/graph.html`.
