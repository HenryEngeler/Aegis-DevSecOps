# Aegis DevSecOps Template

An enterprise-grade, GitLab CI/CD **Golden Path** reference repository that doubles as a hands-on learning sandbox for DevSecOps, platform engineering, and modern containerized delivery.

---

## Purpose & Learning Objectives

This repository serves as an **architectural sandbox and learning project** designed to explore enterprise-grade DevSecOps standards, automated quality gates, and platform engineering patterns hands-on.

Rather than reading about best practices in isolation, this template lets you see—and run—the exact same quality gates, security scanners, and delivery patterns that production platform teams rely on. Every file is real, wired end-to-end, and executable. The goal is to bridge theoretical CI/CD concepts with practical, production-grade implementation details.

Each objective below maps to a concrete, working implementation in this repository rather than an abstract principle:

* **Supply Chain Security:** Implementing parallel static analysis, secret detection (Gitleaks), and vulnerability management (Trivy) directly within delivery workflows — so that dependencies, configuration, and embedded credentials are scrutinized on every commit, not as a post-hoc audit. The `security` stage runs these scans in parallel and fails the pipeline on `CRITICAL`/`HIGH` findings, enforcing a shift-left mindset by default.

* **Privilege Isolation:** Building container images in unprivileged CI runners using Kaniko to eliminate Docker-in-Docker (`dind`) security risks — demonstrating how to achieve fast, cached, reproducible image builds without granting a runner the kernel-level access that DinD requires. This is a realistic alternative for organizations that restrict privileged runners.

* **Modern Runtime Performance:** Benchmarking and implementing lightweight, high-throughput microservices using Bun and Hono — exploring a TypeScript stack whose runtime and framework are designed for low startup latency, low memory overhead, and high request throughput, exposing Prometheus metrics so those characteristics can be measured rather than assumed.

* **Observability & Health Monitoring:** Designing standardized Kubernetes-compatible health probes (`/livez`, `/readyz`) and exposing Prometheus runtime metrics (`/metrics`) — following the ecosystem conventions orchestrators expect, so this service could be dropped into a cluster that already standardizes on `/livez` and `/readyz` liveness/readiness semantics.

* **Golden Path Standardization:** Modeling reusable pipeline patterns that reduce friction and enforce quality standards across engineering teams — the central idea that a single, well-defined "golden path" lets developers ship safely by default, while platform teams gain a consistent, auditable, and maintainable template to propagate.

The repository is intentionally small in surface area (a single Hono service) so you can focus on the pipeline, container, and security mechanics rather than being distracted by a large application codebase. Modify the service, watch the pipeline react, and iterate — that is the sandbox in action.

---

## Repository Layout

```
.
├── src/
│   ├── index.ts              # Hono server with /healthz, /livez, /readyz, /metrics
│   └── index.test.ts         # Bun test suite for HTTP endpoints
├── .gitlab-ci.yml            # Multi-stage DevSecOps pipeline definition
├── Dockerfile                # Multi-stage build (distroless/minimal Alpine final stage)
├── .gitleaks.toml            # Custom Gitleaks rule configuration
├── .eslintrc.json            # Strict TypeScript linting rules
├── package.json              # Bun dependencies, scripts, and type definitions
├── tsconfig.json             # Strict TypeScript configuration
├── README.md                 # This documentation
└── AGENTS.md                 # Deterministic execution rules for AI coding tools
```

---

## Pipeline Architecture

```mermaid
flowchart LR
    A[Commit / Merge Request] --> B[Validate]
    B --> B1[ESLint]
    B --> B2[tsc --noEmit]
    B1 --> C[Test]
    B2 --> C
    C --> C1[Bun test w/ Coverage]
    C1 --> D[Security]
    D --> D1[Gitleaks - Secret Scan]
    D --> D2[Trivy FS - Vulnerabilities]
    D1 --> E[Package]
    D2 --> E
    E --> E1[Kaniko Build & Push]
    E1 --> F[Release]
    F --> F1[GitLab Release]
    F1 --> G[Container Registry]
```

**Quality gates:** a pipeline cannot advance to the next stage until every job in the current stage passes. Secrets, vulnerabilities, and misconfigurations fail the build. This creates a linear, auditable progression from code to registry where regressions are caught as early as possible.

---

## Repository Status

| Build                                | Test                                | Vulnerability Scan                                |
|--------------------------------------|-------------------------------------|---------------------------------------------------|
| [![pipeline status](https://gitlab.example.com/aegis-devsecops-template/badges/main/pipeline.svg)](https://gitlab.example.com/aegis-devsecops-template/-/commits/main) | [![coverage report](https://gitlab.example.com/aegis-devsecops-template/badges/main/coverage.svg)](https://gitlab.example.com/aegis-devsecops-template/-/commits/main) | [![vulnerability report](https://gitlab.example.com/aegis-devsecops-template/badges/main/vulnerability.svg)](https://gitlab.example.com/aegis-devsecops-template/-/security/vulnerability_report) |

> Replace `gitlab.example.com/aegis-devsecops-template` with your project's namespace and `main` with your default branch.

---

## The Service

A minimal `Hono` application exposing readiness and observability endpoints:

| Endpoint   | Purpose                                                |
|------------|--------------------------------------------------------|
| `/healthz` | General health summary with timestamp                  |
| `/livez`   | Process liveness probe (uptime) for orchestrators      |
| `/readyz`  | Readiness probe including deployed Git revision        |
| `/metrics` | Prometheus text exposition (request counters, uptime) |

Structured JSON logging is emitted to stdout/stderr for log aggregation.

---

## Operating Locally

### Prerequisites

- [Bun](https://bun.sh) `>= 1.x`
- (Optional) A container runtime to build the image

### Install, Run, and Develop

```bash
# Install locked dependencies
bun install

# Run in development with hot-reload
bun run dev

# Start the production entrypoint
bun run start
```

The server listens on `http://localhost:3000` by default (override with `PORT`).
Try it:

```bash
curl http://localhost:3000/healthz
curl http://localhost:3000/readyz
curl http://localhost:3000/livez
curl http://localhost:3000/metrics
```

### Quality Gates (local)

```bash
# Zero-warning lint
bun run lint

# Strict TypeScript typecheck
bun run typecheck        # alias: bun x tsc --noEmit

# Tests with coverage
bun run test

# Format verification
bun run format:check
```

---

## Building the Container

The `Dockerfile` is a **multi-stage build**:

1. **`builder`** — `mcr.microsoft.com/bun:1` installs dependencies, runs typecheck,
   lint, and produces build artifacts.
2. **`runner`** — minimal `alpine:3.20` runtime running as the non-root `bun` user,
   copying only the required artifacts, with an explicit `HEALTHCHECK`.

```bash
# Build locally
docker build -t aegis-devsecops-template:local .

# Run the built image
docker run --rm -p 3000:3000 aegis-devsecops-template:local

# Verify the container healthcheck
docker inspect --format '{{json .State.Health}}' aegis-devsecops-template:local
```

---

## Triggering CI/CD Pipelines

Commits and merge requests to the default branch automatically trigger the pipeline.

```bash
# Create a feature branch
git checkout -b feat/my-change

# Commit and push to open a Merge Request
git add .
git commit -m "feat: add capability"
git push -u origin feat/my-change
```

The pipeline additionally releases when a semver tag is pushed:

```bash
git tag v1.0.0
git push origin v1.0.0
```

### Pipeline Overview

| Stage     | Jobs                                     | Purpose                                        |
|-----------|------------------------------------------|------------------------------------------------|
| `validate`| `lint`, `typecheck`                      | Enforce code quality before anything else      |
| `test`    | `unit-test`                              | Automated tests with coverage                  |
| `security`| `secret-scan`, `vulnerability-scan`      | Parallel Gitleaks + Trivy FS scanning          |
| `package` | `build-image`                            | Kaniko build & push to `$CI_REGISTRY_IMAGE`    |
| `release` | `publish-release`                        | Create GitLab release from version tags        |

### Caching

Bun's install cache (`~/.bun/install/cache`) and `node_modules` are cached across jobs
and keyed on `bun.lockb`, cutting install time on subsequent pipelines.

---

## Security Model

- **Secret scanning**: Gitleaks with a custom `.gitleaks.toml` extending the default
  ruleset (registry tokens, GitLab job/trigger tokens, API keys, private keys).
- **Dependency & config scanning**: Trivy filesystem scan across
  `vuln,secret,misconfig,license` scanners, failing on `CRITICAL`/`HIGH`.
- **Safe container build**: Kaniko builds without Docker-in-Docker.
- **Least privilege**: runtime image runs as non-root `bun` user.

---

## Learning Path

If you are using this as a sandbox, a suggested progression:

1. Run the service and confirm all health and metrics endpoints locally.
2. Run each local quality gate to see precisely what fails your build.
3. Push a change with a dummy secret in a commit and watch Gitleaks fail the pipeline.
4. Add an intentionally vulnerable dependency and watch Trivy flag it.
5. Modify the Dockerfile or pipeline and re-run the stages to observe the effect.

This hands-on loop is where the theoretical concepts become practical.

---

## License

MIT