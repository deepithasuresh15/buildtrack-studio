# BuildTrack verification report

This report covers the verified portfolio demo and tests, not production certification.

## Verified environment and outcomes

- Windows, Node.js 24, npm; standalone SQLite demo.
- Vite production build: passed.
- Node API/integration tests: **19 passed, 0 failed**.
- Playwright desktop and mobile Chrome smoke: passed with no recorded JavaScript page errors.
- Live local app was also checked after the final backend restart: login, site overview, material search, and validation of the catalog route without creating data.

## Tested workflows

- JWT authentication, owner and project-scoped staff permissions, viewer read-only enforcement, self-registration, password hashing and duplicate/invalid input handling, throttling, two-way isolation, staff scoping, local persistence across restart.
- Attendance validation and duplicate prevention.
- Authorized searchable material catalog creation, common and custom items/units, duplicate name checks, isolated site access and zero-balance behavior.
- Material request approval, purchase order, partial and final goods receipts, excess-receipt rejection, inventory transactions and reorder alerts.
- Direct purchases and exact supplier invoice/PO/GRN matching, cumulative billing limit, cost reporting.
- Document revision and URL validation, site chat and project-scoped Socket.IO refresh.
- Site copilot lexical retrieval, source citations, unknown-question handling, authorization, mocked local/compatible model API contracts and fallback on missing/invalid citations.
- Accessible desktop and narrow-screen login, role picker, create-account and first-project flow, re-login, navigation, financial/operational dashboards, material dropdown and procurement flows, no horizontal overflow on tested mobile screens.

## Demo screenshot provenance

The images in docs/preview were captured from the real running application during the isolated Playwright test with a separate in-memory SQLite database and synthetic records. They are not UI mockups or actual customer information.

## Not verified

Live MySQL server operations, n8n receiver delivery, real Ollama or hosted LLM generation and dense embedding quality, production security, load, multi-process concurrency, and engineering/accounting certification. No actual site data, API keys or external deployment are included.

Run npm run build, npm test, and npm run test:ui to reproduce the build and tests; configure CHROMIUM_PATH for an installed compatible browser on Windows.
