# Verification report — 2026-12-24

Environment: Node 24.24.0, Linux cloud computer. Vite production build successful (45 modules transformed). Tested SQLite demo database, not MySQL.

**API integration tests:** 12 passed, 0 failed (11 named workflow subtests plus parent suite). Checks include:
- actual production frontend served by Express, database health, valid/invalid login and protected endpoints;
- owner all-sites access, site isolation, viewer denied writes, owner-created staff assigned only to the selected site;
- staff attendance, duplicate and invalid worker rejection;
- direct staff material purchases update stock and recognized cost atomically; duplicate reference rejected;
- request → approval → PO, unauthorized/repeated approval/order rejection;
- partial receiving, over-receipt rejection/rollback, final stock receipt;
- exact PO/GRN/invoice match and cumulative billing limit, cost summaries;
- nonnegative stock and durable low-stock / GRN / direct-purchase outbox events;
- quality risk, document URL validation and revision uniqueness;
- authenticated Socket.IO project refresh and persisted chat.

**Browser smoke:** Passed in packaged headless Chromium using the actual production app. Signed in as engineer, entered attendance, entered material purchase, verified site dashboard spend, verified only own site selectable, signed in as owner, verified two accessible projects and exact site financial and attendance numbers on executive dashboard. No JavaScript page errors. Two actual screenshots in screenshots/.

The first browser attempts revealed label ambiguity and a test selector matching a hidden option; explicit accessible labels and narrower selector fixed them. The system chromium executable was incomplete; packaged Chromium enabled successful verification. An earlier full suite also passed before adding staff creation. No claim of bug-free operation.

**Not verified:** Windows/VS Code, optional live MySQL adapter, live n8n webhook receiver, production concurrency/security/load, file uploads, Ollama integration. See README limitations. No actual site data used or deployed.

## Local Windows verification - 25 December 2026
- Node v24.21.0, npm 11.19.0, Python 3.9.0, Git and VS Code 1.149.1 verified on Windows.
- npm ci: 133 packages installed, npm audit reported zero vulnerabilities at install time.
- Vite production build passed (46 modules).
- npm test: 14/14 passing, including site authorization, transaction workflows, retrieval, pasted document chunks, unknown questions, mock local embedding/chat API contract, missing/invalid citations, and external model endpoint rejection.
- Browser smoke passed using installed Windows Chrome in an isolated headless context: attendance, material purchase and cost, owner dashboard, and AI site copilot query + sources with no page errors. Screenshots are in screenshots/.
- Live Ollama models unavailable on the laptop; no live model generation or dense embedding quality is claimed. MySQL/n8n not exercised; no real construction records used. This is a local demo, not production-certified software.

- Final verification after adding explicit opt-in OpenAI-compatible API provider: Vite production build, 15/15 API tests, and Chrome smoke test all passed. API test uses in-memory mock transport (no real external network). Remote endpoint requires HTTPS, consent env toggle and environment API key; no credentials in source.
- Chrome launch regression verification: Windows HTTP/HTTPS scheme defaults were already ChromeHTML. The explicit launcher reused the running BuildTrack server, found installed Chrome, and passed its command entrypoint verification. Its start-if-needed branch also passed on an isolated temporary port with an in-memory database; only that diagnostic process was stopped. Headless Chrome rendered the BuildTrack login, and a visible Chrome window titled BuildTrack | Construction Management was verified after desktop idle detection. No global browser association changes were made.
## Visual redesign verification - Windows
- Charcoal/black and pastel blue styling, dedicated architecture-themed login, demo roles, account-access guidance, password label semantics, navigation icons, site progress/metric cards and responsive mobile navigation.
- Final Vite production build succeeded (48 modules). All 15 API tests passed with no backend changes. Chrome smoke succeeded on redesigned desktop and mobile: real sign-in, demo role picker, account access guidance, attendance, procurement, owner portfolio, site overview, AI copilot and mobile menu navigation; no JavaScript page errors or mobile horizontal overflow.
- Actual rendered screenshots (synthetic in-memory test data): screenshots/login.png, screenshots/site-overview.png, screenshots/owner-dashboard.png, screenshots/ai-copilot.png, screenshots/login-mobile.png, screenshots/site-mobile.png. Review before any external publication.
## Material catalog validation - Windows
Production build succeeded (50 modules), all 16 isolated API tests passed, and extended installed-Chrome smoke passed for common material selection, inline custom material with custom unit, duplicate prevention, searchable site catalog and inventory, role-specific request approval, PO/GRN/invoice matching by material, purchase reuse, and mobile search. No live DB records changed. Screenshots: screenshots/custom-material-form.png, screenshots/searchable-material-catalog.png.
## BuildTrack Studio final visual and catalog verification
- Final Vite build (52 modules) passed and all 16 API/integration tests passed.
- Installed desktop/mobile Chrome regression passed for login/demo/account access, attendance and purchases, owner/portfolio views, AI copilot, common and custom material/unit creation, duplicate protection, request approval, PO/GRN/invoice search/matching, and mobile search/navigation with no page errors.
- Inspected actual synthetic test-data screenshots of the detailed isometric login scene, site command center, executive portfolio, material search and responsive mobile screens. All charts are based on recorded values; no live database record was edited during test work.
