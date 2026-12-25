# BuildTrack Studio

**A construction operations and evidence-assistant platform for multi-site project teams.**

BuildTrack brings site progress, workforce, procurement, inventory, expenses and project intelligence into one role-aware workspace. It is a locally runnable portfolio demonstration with synthetic data, a React interface and a transactional API.

![BuildTrack Studio login screen](docs/preview/login.png)

> **Demo, not production software.** The default setup uses a local SQLite database and synthetic accounts. No paid AI service, cloud account or separate database is needed to run it.

## Screenshots

| Site command center | Executive portfolio |
| --- | --- |
| ![Site dashboard with real demo-data KPIs and evidence](docs/preview/site-dashboard.png) | ![Executive portfolio dashboard](docs/preview/executive-dashboard.png) |

![Searchable material catalog and purchase entry](docs/preview/material-catalog.png)

All screenshots were captured from the working app in a separate synthetic test database. They contain no real site or customer records.

## What it does

- **Multi-site project management:** owner portfolio dashboard, site assignment, project summaries, tasks, milestones and daily progress reports.
- **Workforce and attendance:** staff accounts and roles, trade records, attendance validation and site-level visibility.
- **Procurement and inventory:** searchable site material catalog with 49 optional construction templates, custom materials and units, purchase requests, manager approval, purchase orders, partial goods receipts, stock updates, direct purchases and three-way invoice matching. New catalog-only items start at zero stock, with manager-controlled reorder alerts.
- **Financial and operational analytics:** budget use, recognized cost, purchase commitments, material spend, attendance, task completion, progress and deterministic risk indicators.
- **Collaboration:** project-scoped chat and refresh events, revisioned document/drawing metadata, pasted document text, media links, quality/safety records and durable automation outbox events.
- **AI site copilot:** asks natural-language questions against authorized site records, retrieves relevant evidence and shows citations. The default mode runs offline; optional model providers can generate grounded responses.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, responsive CSS, SVG data visualization |
| API | Node.js, Express, REST |
| Data | SQLite via Node's built-in SQLite module; optional MySQL adapter |
| Security | JWT authentication, bcrypt password hashing, rate-limited registration/login, bidirectional workspace and project-scoped role authorization |
| Realtime | Socket.IO, project-scoped refresh events |
| AI / retrieval | Text chunking, BM25-style lexical retrieval, optional dense embeddings and local/compatible model generation |
| Tests | Node test runner, Playwright with Chrome/Chromium |

## Architecture

```mermaid
flowchart LR
    U["Owner / Manager / Engineer / Finance / Viewer"] --> UI["React + Vite UI"]
    UI -->|"REST + JWT"| API["Express API"]
    API --> RBAC["Project authorization and validation"]
    RBAC --> DB[("SQLite demo database")]
    RBAC -.-> MYSQL[("Optional MySQL adapter")]
    API <-->|"Socket.IO refresh"| UI
    DB --> DATA["Authorized records and document chunks"]
    DATA --> RET["BM25-style retrieval"]
    DATA -.-> EMB["Optional dense embeddings"]
    EMB --> RET
    RET --> SRC["Cited evidence response"]
    RET -.-> LLM["Optional local or configured LLM"]
    LLM --> CHECK["Citation validation and safe fallback"]
    CHECK --> SRC
    SRC --> UI
    DB -.-> OUT["Durable outbox / optional n8n webhook"]
```

Data access and stock/financial rules are enforced on the API, not just in the interface. The copilot cannot create or edit site records.

## Quick start

### Prerequisites

- Node.js **24 LTS** or compatible Node 24 release with built-in SQLite support.
- npm (included with Node.js).
- Google Chrome or Chromium only for the optional browser smoke test.

Clone or download this repository, open its root in a terminal, and run:

```bash
npm ci
npm run build
npm test
npm start
```

On Windows PowerShell, use `npm.cmd ci`, `npm.cmd run build`, `npm.cmd test` and `npm.cmd start` if script execution policy blocks the npm PowerShell wrapper.

The local UI and API share an origin: **http://localhost:5000**. Sign in through your browser. On Windows you can also double-click `Open-BuildTrack-in-Chrome.cmd` after installing dependencies and building, or use the **BuildTrack: Open in Chrome** VS Code task.

### Demo access

Use **Explore demo** on the login page to choose a role, then sign in. These accounts belong only to synthetic demonstration data.

| Role | Email | Access |
| --- | --- | --- |
| Owner / administrator | `admin@buildtrack.local` | All sites, accounts, projects and analytics |
| Site manager | `manager@buildtrack.local` | Assigned site, approvals, procurement and inventory |
| Site engineer | `engineer@buildtrack.local` | Assigned site, attendance, progress and direct purchases |
| Finance | `finance@buildtrack.local` | Assigned sites, invoices and expenses |
| Viewer | `viewer@buildtrack.local` | Read-only access to assigned site |

Default demo password: `BuildTrackDemo!2027`

The SQLite demonstration data is created locally on first startup. **Create account** now registers a local owner account in an isolated workspace.

## Create your own local account

![BuildTrack registration form](docs/preview/signup.png)

1. Choose **Create account** on the access screen. Enter your name, email, and a new unique password (at least 12 characters, at most 72 UTF-8 bytes). Confirm the password and click **Create my workspace**.
2. You are signed into a new workspace with no demo or other users' sites. Click **Create your first project**, then enter the site details.
3. Use Manage staff access to create staff accounts and assign only your own sites. Sign out and use your email/password under Login later. Accounts and records persist in the local SQLite database.

Registered owners have administrative rights only within their own workspace, not over demo sites or other registered accounts. Existing demo credentials and assigned staff roles stay available. Workspace membership is enforced server-side for listings, record reads and writes, dashboard, copilot and Socket.IO rooms. New-account passwords are bcrypt hashes; JWT sessions expire after eight hours, and login/registration attempts are rate-limited. Do not reuse a password from another service. This local prototype does not verify email addresses or provide password recovery, and should not be hosted publicly without security hardening. In non-demo mode self-registration is disabled unless the operator explicitly sets ALLOW_SIGNUP=true. New private workspaces cannot use remotely hosted AI providers or the shared legacy n8n webhook by default; offline and local-model functionality remain available.

## Try a complete workflow

1. Log in as an engineer and open **Material requests**. Search common items such as sand or pipes, or add a custom material and unit to the site's catalog.
2. Create a request with a quantity and reason.
3. Sign in as the site manager. Approve the request and create a purchase order referencing the request and vendor.
4. Record a goods receipt. The recognized stock increases exactly by the accepted quantity.
5. Sign in as finance and match a supplier invoice against the received PO balance and price.
6. Return as the owner. Check project costs, inventory and performance, or open the executive portfolio.
7. Open **AI site copilot** and ask, for example, `What is our material spend?`, `Which materials need restocking?` or `Summarize the latest daily progress report.` Inspect each source rather than assuming the answer is correct.

## AI concepts implemented

### Default offline mode

BuildTrack builds an authorized snapshot of the selected site: data-derived summaries, daily progress, material records, risks and document text. Pasted document text is chunked into overlapping windows; the name and revision remain attached to the chunks. BM25-style term matching ranks relevant evidence, and the UI presents source references. Financial totals and risk calculations are deterministic backend logic, not a language-model prediction.

This mode is labeled **Evidence only** because it does not call a generative model.

### Optional model and embedding providers

Copy `.env.example` to a private local `.env`. Default operation needs no configuration.

- **Ollama (local):** set `BT_AI_MODE=ollama`, `BT_CHAT_MODEL` and optionally `BT_EMBED_MODEL` to the names of installed models. `BT_OLLAMA_URL` defaults to a loopback endpoint. Model embeddings and cosine similarity may complement lexical retrieval.
- **OpenAI-compatible provider:** set `BT_AI_MODE=openai-compatible`, `BT_OPENAI_BASE_URL`, `BT_CHAT_MODEL` and optionally `BT_EMBED_MODEL`. Local loopback endpoints remain local. Hosted HTTPS endpoints are disabled unless `BT_ALLOW_REMOTE_AI=true` and a private `BT_OPENAI_API_KEY` are explicitly configured.

When model generation is enabled, the assistant asks for cited answers based on retrieved evidence. Unknown or missing citations, provider failures and invalid responses fall back to retrieved evidence. Citation checks do not guarantee factual accuracy.

**Validation status:** the default evidence mode and mocked local/compatible provider request contracts are covered by tests. Actual Ollama and hosted model generation, embedding quality and production evaluation have not been verified. Remote providers may receive candidate/source records and questions and may charge fees, so never enable them with confidential data unless appropriate authorization and data-handling requirements are met.

## Tests and verification

```bash
npm run build
npm test
npm run test:ui
```

The verified local test run passed **16 API/integration tests**, the Vite production build and the Playwright desktop/mobile Chrome smoke test. Tests use separate in-memory SQLite databases, not real project data.

Coverage includes login and access checks, staff account creation, duplicate attendance/material prevention, custom units, site isolation, inventory transactions, material request approval, partial receiving and invoice matching, costs, realtime refresh, document revision validation, copilot retrieval/citations, mocked model contracts and responsive navigation.

On Windows set `CHROMIUM_PATH` to the installed browser executable before `npm run test:ui`, for example:

```powershell
$env:CHROMIUM_PATH = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
npm.cmd run test:ui
```

The optional packaged Chromium fallback is intended for compatible Linux environments. See [TEST-REPORT.md](TEST-REPORT.md) for verified scope and limits.

## Repository structure

```text
src/                  React UI, login, dashboards, catalog and copilot
server/
  app.mjs             REST routes, project authorization, business workflows
  db.mjs              SQLite database and optional MySQL adapter
  model.mjs           Validation, data records, demo seed
  copilot.mjs         Evidence corpus, retrieval, provider integration and citations
tests/                API, catalog, copilot and real browser smoke tests
docs/preview/         Synthetic test-data screenshots
.env.example          Example configuration without credentials
```

## Security, privacy and limitations

- The server listens locally by default. Use only synthetic records in demo mode. Real deployment would require TLS, stronger account lifecycle controls, monitoring, backups, hardened infrastructure, independent security review, and load/concurrency tests.
- Real credentials, local `.env`, databases, logs, dependency files and build output must not be committed. The included password is a demo-only value. Non-demo setup requires a fresh database and explicitly configured owner credentials and JWT secret.
- The optional MySQL adapter and optional webhook delivery for tools such as n8n are implemented but were **not verified with a live MySQL server or n8n receiver**.
- Document/media management stores revisioned URLs, descriptions and optional pasted document text. It does not provide binary file hosting or automatic linked-document downloads.
- Risk indicators are transparent rule-based signals; not ML forecasts, engineering approval, safety certification or risk probabilities.
- Financial arithmetic is suitable for the demo, not certified accounting. Real deployments require a broader financial/security review.
- This is an iteratively developed **AI-assisted portfolio project**. AI assistance was used for implementation, debugging, design, documentation and tests. The project is intended for learning, demonstration and further code review; it does not claim production readiness or unaided authorship.

## Learning focus

Useful concepts to explore in the source: role-based access control, transactional inventory operations, idempotency/duplicate validation, SQL-backed analytics, structured data retrieval, document chunking, optional embedding search, grounded generation with citations, evaluation through integration tests, and responsive application design.
