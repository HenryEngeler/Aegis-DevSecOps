# AGENTS.md — Deterministic Execution Rules for AI Coding Tools

These rules govern how AI-assisted coding tools (and human contributors) modify and
maintain this repository. All agents MUST follow them. When in doubt, `bun install`
and run the full quality gate suite before finishing.

## 1. Non-Negotiable Quality Gates

Every change that touches `src/` or build/pipeline configuration MUST pass ALL of the
following locally before being submitted:

1. `bun install --frozen-lockfile` — dependency graph is reproducible and locked.
2. `bun run typecheck` (`bun x tsc --noEmit`) — **zero** TypeScript errors.
3. `bun run lint` — **zero** ESLint errors AND **zero** warnings.
4. `bun run test` — all tests pass; never reduce coverage of `src/index.ts` below the
   current baseline (95%+ lines).
5. `bun run format:check` — formatting is deterministic.
6. `bun x gitleaks detect --source . --config .gitleaks.toml` — no leaked secrets.

If a quality gate fails, fix the root cause and re-run the suite. Do NOT weaken the
gate to make it pass (e.g., do not silence `no-console`, loosen `strict`, or turn an
error into a warning) unless the user explicitly authorizes the trade-off.

## 2. Editing Constraints

- **Strict TypeScript**: never use `any`, non-null assertions (`!`), `as` casts to
  bypass type checks, or index signatures that defeat `noUncheckedIndexedAccess`.
- **No placeholders**: never ship `TODO`, `FIXME`, `console.log` debug stubs, or
  empty `catch {}` blocks. Code must be complete and intentional.
- **Structured logging**: use `console.log`/`console.error` with JSON-shaped single
  lines only. Each log line MUST be parseable by an aggregator.
- **API surface**: do not alter the `/healthz`, `/livez`, `/readyz`, or `/metrics`
  contracts without updating tests and the README endpoint table in the same change.
- **Imports**: use `import type` for type-only imports. Keep `@/*` path aliases for
  intra-`src` imports.

## 3. Pipelines & Containers

- **No Docker-in-Docker**: container builds in CI use Kaniko — never introduce
  `docker:dind` or privileged services.
- **Multi-stage Dockerfile**: only the `builder` stage may hold toolchain/dev
  dependencies; the `runner` stage must be minimal and run as the non-root `bun` user.
- **Healthcheck**: the runner image MUST keep an explicit `HEALTHCHECK`.
- **Security**: every pipeline change must preserve the `security` stage and its
  Gitleaks + Trivy jobs. Do not disable, skip, or `allow_failure` these jobs.
- **Caching**: retain the Bun install-cache and `node_modules` cache keyed on
  `bun.lockb`.

## 4. Tests

- Every HTTP endpoint and behavior change MUST have accompanying tests in
  `src/index.test.ts` (or a co-located `*.test.ts`).
- Tests must exercise the request/response contract via `app.request(...)`.
- Never delete or disable a test to satisfy a coverage threshold; add real coverage.

## 5. Readme & Docs

- When endpoints, pipeline stages, or the security model change, update the README
  (badges, Mermaid diagram, operational instructions) in the SAME change.
- Keep documentation self-consistent with the actual `.gitlab-ci.yml` and `Dockerfile`.

## 6. Final Verification Checklist

Before declaring any task complete, run the complete gate in order and confirm:

```
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun run format:check
bun run test
```

Only after all pass, summarize what changed. Never commit unless explicitly requested.
