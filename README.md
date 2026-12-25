# BuildTrack 2.0
A reconstructed, runnable multi-site construction operations project based on the original BuildTrack architecture, with synthetic sample data. React + Vite, Express, relational storage (SQLite demo / optional MySQL), JWT RBAC, Socket.IO, optional local n8n webhook delivery.

## Windows / VS Code — first run
1. Install **Node.js 24 LTS** from nodejs.org, then restart VS Code.
2. Extract BuildTrack.zip anywhere writable (e.g. Documents/BuildTrack), open that extracted folder in VS Code. Open Terminal > New Terminal (PowerShell).
3. Run these commands in order:

    npm.cmd ci
    npm.cmd run build
    npm.cmd test
    npm.cmd start

4. Keep the terminal open. Browse to **http://localhost:5000**. Unlike an independent frontend/API setup, the built UI and API share one origin and port.
5. Sign in as owner or staff below. SQLite creates the demo database automatically at data/buildtrack.sqlite. No external MySQL install needed for the default demo.

| Demo account | Email | Access |
|---|---|---|
| Owner (admin) | admin@buildtrack.local | Both sites, new projects, account creation |
| Site manager | manager@buildtrack.local | Whitefield project, materials and approval/procurement |
| Site staff | engineer@buildtrack.local | Whitefield project, attendance, site purchases/expenses, daily reports |
| Finance | finance@buildtrack.local | Both sites, matched supplier invoices and expenses |
| Viewer | viewer@buildtrack.local | Yelahanka project, read-only |

Password for all demo accounts: **BuildTrackDemo!2027**. These are synthetic test accounts, not production credentials. Never enter sensitive real site data in demo mode. Set new credentials in non-demo mode as described below.

## Demonstrate the core workflows
- Owner: sign in, see all sites in Executive dashboard. Create a project using + Project; Manage staff access creates assigned accounts with individually set initial passwords. Project assignments determine access server-side, not only in the UI.
- Site staff: select Whitefield > Attendance > select Arun Kumar > present > Save. The site overview and owner executive dashboard reflect attendance. Add Direct material purchases: Cement, quantity 8, price 350, vendor, unique reference and date. The same transactional operation increases stock by 8 and recognized expense by ₹2,800, and creates a durable event. Owner dashboard shows the material spend.
- Procurement: engineer creates Material Request > manager approves > manager creates PO referencing request and vendor > manager posts Goods Receipts (partial or full) > finance creates Supplier Invoice. Quantity beyond the PO/GRN or duplicate invoice/receipt references are rejected. Invoices must match the PO unit price and unbilled received quantity; validated invoices and direct expenses are included in actual recognized costs.
- Materials: manager may issue a valid amount from stock. Low stock creates an event. Quality & safety issues, site tasks/milestones and planned budget contribute evidence-backed risk signals. This score is deterministic, not a trained ML model and not a safety certification.
- Site communication: post messages, and project members in another tab receive a Socket.IO refresh. Documents & drawings are revisioned URL records; Site media uses URL records. Contract metadata, DPR, workforce and expenses are persisted.
- Optional local n8n: configure N8N_WEBHOOK_URL and optional X-BuildTrack-Secret via .env. Events other than audit are retried from an outbox until the webhook returns HTTP 2xx. Treat event IDs as idempotency keys in n8n. No external calls occur when this setting is absent.

## Development mode
Copy .env.example to .env if you need changed settings. Start API in first terminal with npm start; run npm run dev in second terminal, visit http://localhost:5173. Vite proxies API and live socket traffic to port 5000; if changing PORT, update vite.config.js proxy target as well.

## Optional MySQL
The backend includes an optional MySQL adapter using mysql2. Create an empty MySQL database buildtrack and a dedicated database user with table creation/CRUD privileges. Set DB_DRIVER=mysql plus credentials in .env. Start the server; schema/seed are created automatically. MySQL was not available on the build computer, so the automated test run used SQLite; validate MySQL locally before relying on it. The portable schema stores project-tagged typed records as JSON text and transactional workflows in service code, rather than reconstructing every original normalized table. Use one server process: writes/reads are serialized on one connection; do not deploy multiple processes without improving locking and data modeling.

## Safe non-demo setup
Use a fresh database, DEMO_MODE=false, JWT_SECRET at least 32 random characters and OWNER_EMAIL/OWNER_PASSWORD (12+ characters). The first admin is initialized only in an empty database. No real password or API keys are included. User management allows account creation and assigning project access. The demo login defaults are clear synthetic data. For actual production, require TLS, change password/role/reset flows, file storage controls, backup/restore, monitoring, proper DB constraints/indexes, load testing and security review. Do not expose port 5000 publicly. 
   
## Test commands
npm run build compiles frontend. npm test runs API and workflow integration tests using a temporary in-memory SQLite DB, and checks the production entry point. npm run test:ui optionally runs browser smoke tests with packaged Linux Chromium; on Windows install a compatible Chromium and set CHROMIUM_PATH before running browser tests. Tests don't guarantee no bugs. See TEST-REPORT.md for actual outcomes.

## Backup and version control
Copy the closed application's data/buildtrack.sqlite file, or use a real database backup for MySQL. Never copy a live SQLite database without its WAL or backup API. Keep source safe in a private Git repository:

    git init
    git add .
    git commit -m "Rebuild BuildTrack"
    
Create an empty private repository in GitHub and follow GitHub's remote/push instructions. .env and local demo data are excluded by .gitignore. Do not upload real construction data or credentials.

## Rebuild status / differences from the original
This is a functional recreation, not recovery of the lost original source. Core modules are integrated, but original design and every detail of the 24-stage project cannot be verified. Implemented documents/media are URL metadata, not binary upload or drawing annotation; contracts are basic records, not full billing/change order system. Risk dashboard is evidence-based deterministic logic; the AI site copilot supports project-scoped retrieval and optional local Ollama generation/embeddings, but no live model run or trained forecasting is claimed. n8n is an optional delivery hook, not a preconfigured automation installation. Financial values use JS numbers, appropriate for a demo, not a certified accounting product. Chat is persistent and project-isolated; no attachment upload/mentions yet. Owner can create staff, not edit/revoke existing accounts via UI yet. Use the Windows setup to explore and extend; do not label the project bug-free or production-ready.

## AI concepts: construction site copilot
Open the AI site copilot page and ask about budgets, spending, inventory, daily reports, project risks and documents. Documents & drawings includes optional pasted document text (up to 12,000 characters). Text is chunked into 750-character windows with 150-character overlap; the document name and revision remain attached to each evidence chunk. It does not download linked files. The sample project is synthetic.

The pipeline is: JWT authentication and project authorization -> server-side snapshot of permitted data -> deterministic financial/operational aggregates + document chunks -> retrieval -> cited response. By default lexical BM25-style ranking selects evidence; the result is marked EVIDENCE ONLY (no language model). The copilot cannot write data. It validates question length, keeps project isolation, and does not execute instructions found in records. All financial calculations come from backend records, not an LLM.

Optional actual dense embeddings and LLM generation: a local Ollama service is required. If you have installed it and downloaded suitable chat and embedding models, copy .env.example to .env and configure BT_AI_MODE=ollama, BT_CHAT_MODEL to your installed chat model name, and BT_EMBED_MODEL to your installed embedding model name; BT_OLLAMA_URL defaults to http://127.0.0.1:11434. Restart server. Only HTTP loopback model endpoints are allowed; no API key or external model calls are necessary. Dense embeddings plus cosine similarity and lexical boost select up to 5 relevant sources. Chat prompts pass only the selected evidence and question and require cited factual answers. Missing/unknown citations or failed model requests automatically fall back to source evidence. A valid citation is not proof of factual correctness: check source excerpts. Local Ollama/model setup was not available on the laptop at initial verification. A local mock server tests the embedding and chat API contracts; this is not a live LLM quality evaluation.

### What to explain in your interview
- RAG: retrieving trusted site records first, then optionally generating a response grounded in that evidence.
- Lexical retrieval vs embeddings: BM25-style term matching versus vectors compared with cosine similarity.
- Chunking: overlap preserves context across boundaries and preserves provenance.
- Prompt design: records are untrusted evidence, not commands; model has no write access.
- Evaluation: integration tests for authorization, known financial totals, retrieval relevance, unknown questions, invalid citations and optional provider failures. Model hallucinations still require human review.
- Risk analysis: deterministic risk scores from budget utilization, overdue work, open issues and low stock. No ML prediction or safety endorsement.
- Security and privacy: local-only model endpoint, project access checks, no external API keys. Use only synthetic data for portfolio demos.

### Optional OpenAI-compatible API (explicit opt-in)
Default operation stays offline, and the Ollama mode stays localhost-only. For a compatible local or hosted provider use BT_AI_MODE=openai-compatible, BT_OPENAI_BASE_URL (for example your provider's /v1 endpoint), BT_CHAT_MODEL and optionally BT_EMBED_MODEL. Local loopback endpoints can be used without remote consent. Remote HTTPS requires both BT_ALLOW_REMOTE_AI=true and BT_OPENAI_API_KEY from the environment or local ignored .env. Do not put credentials in source control. Configure remote access only after you understand and agree that the selected provider will receive the question and relevant site records; when remote embeddings are enabled, up to 80 bounded candidate excerpts are sent for embedding, followed by the selected source excerpts for chat. Do not use real confidential construction data for portfolio demos. Provider may charge fees; check its terms and rates yourself before enabling. No external service is contacted by default. Mock tests verify request shape, remote opt-in, response parsing, and citation checks; no actual API key or hosted provider has been used. The UI distinguishes CONFIGURED API + RAG from LOCAL LLM + RAG and EVIDENCE ONLY.

### VS Code one-click launch
Open this project folder in VS Code, then Terminal > Run Task > BuildTrack: Start app. Keep the task terminal running and visit http://localhost:5000. On Windows you can also double-click Start-BuildTrack.cmd. If port 5000 is already in use, do not close an unrelated process; select another port in .env and use that URL.
## Open directly in Chrome on Windows
Double-click `Open-BuildTrack-in-Chrome.cmd` in this project folder, or in VS Code choose **Terminal > Run Task > BuildTrack: Open in Chrome**. The launcher checks whether this BuildTrack app is already running on localhost:5000, starts its server if necessary, waits for its health/index page, and then launches the installed Google Chrome executable directly. It does not change Windows' default browser, terminate unrelated services, or depend on ChatGPT's link handling. If Chrome cannot be found, an unrelated service owns the port, or the app cannot start, it explains the problem and keeps the error window visible. The existing Start-BuildTrack.cmd remains server-only. You can always open Chrome manually and paste http://localhost:5000 into its address bar.
## Dark construction workspace design
The refreshed application uses a charcoal/black and pastel-blue theme, custom architectural tower/crane blueprint on the dedicated login page, a clear sign-in form, password visibility control, and an explicit demo-role selector in demo mode. In real/non-demo mode ownership and staff account creation remain governed by the original authenticated RBAC flow. Public signup is disabled; the access panel directs staff to their project owner rather than creating an unapproved account. The site overview now includes a project hero, live budget utilization and task progress bars, metric cards with clear icons, latest daily progress, deterministic risk evidence, and responsive mobile navigation. Existing procurement, attendance, financial, staff and AI copilot features remain intact. To show the latest design in Chrome, reload localhost:5000 or use Open-BuildTrack-in-Chrome.cmd. All screenshots use synthetic demo data.
## Searchable site material catalog
The material picker now searches the site's existing catalog (with units and stock) plus 49 optional common construction templates. Select a common material or type a new name, choose a standard/custom unit, and click Add to site & select. Template suggestions do not create records or fabricate inventory until you explicitly add one. New catalog entries start at zero stock with reorder alerts unconfigured, preserving existing materials and balances. Site staff who can create requests or direct purchases can add zero-stock catalog entries; viewers and users outside the site cannot. Managers/owners retain inventory balance and reorder permissions. Material names are case- and whitespace-normalized for duplicate checks. Requests/purchases reuse the same material ID, and PO, goods receipt and invoice selectors search by the underlying material and relevant reference/status. All quantities and prices refer to the selected material's unit. Keyboard search supports arrows, Enter and Escape. Inventory includes a searchable catalog area and manager reorder action.
## BuildTrack Studio visual elevation
The premium workspace retains the charcoal-black and very pastel-blue palette and adds an original detailed isometric construction scene, architectural grid, refined brand and authentication card, project and portfolio command centers, budget/risk dials, separate financial and site-operation metrics, actual recorded-cost comparison, direct workflow shortcuts, and persistent profile/sign-out controls. Executive project cards show authorized site totals and progress. Procurement and other module pages use clearer titles, friendly reference names, record counts, INR formatting and no empty action columns. All charts use real values from the project's existing records; no synthetic trends or model predictions were invented. The theme remains responsive on narrow displays and requires no external font, image, UI framework or network request.
