# 12 — Test Execution Report

## What was actually executed

| Run ID | Date/Time | Test Type | Command | Passed | Failed | Skipped | Result | Notes |
|---|---|---|---|---|---|---|---|---|
| RUN-01 | 2026-08-16 | Build verification | `npm run build` (run from repo root) | 1 | 0 | 0 | **PASS** | Vite 5.4.21, 2168 modules transformed, built in 2.26s. Output: `dist/index.html` (0.71 kB), `dist/assets/index-BzMtz6Um.css` (36.01 kB / 7.16 kB gzip), `dist/assets/index-m9W-zE3w.js` (**1,847.64 kB / 397.92 kB gzip**). Vite emitted its own built-in warning: chunks larger than 500 kB after minification, recommending dynamic `import()` or `manualChunks`. This warning is a real, tool-generated signal, not this audit's inference. |
| RUN-02 | 2026-08-16 | Repo hygiene check | `git status --short` (before and after RUN-01) | — | — | — | **1 unexpected diff found and reverted** | `dist/index.html` changed after the build (expected, since `dist/` is git-tracked despite `.gitignore`). Reverted via `git checkout -- dist/index.html` immediately after recording this result, per the audit rule against modifying the repository during discovery. |

## What was NOT executed, and why

| Test category | Status | Reason |
|---|---|---|
| Unit tests | **NOT EXECUTED** | No test framework is configured in this repository (`package.json` has no `vitest`/`jest`/etc.; zero `*.test.*`/`*.spec.*` files exist anywhere in the repo). There is nothing to run. |
| Integration tests | **NOT EXECUTED** | Same reason — no framework, no test files. |
| End-to-end tests | **NOT EXECUTED** | No Playwright/Cypress configuration exists. |
| Lint | **NOT EXECUTED** | No ESLint configuration exists in the repository (`eslint.config.*`/`.eslintrc*` both absent), so there is no lint command to run. |
| Type check | **NOT EXECUTED** | This is a pure JavaScript project — no `tsconfig.json`, no TypeScript files, so there is no type-check step to run. |
| API tests | **NOT EXECUTED** | No backend exists to send requests to, in this repository or anywhere else located on this machine during this audit (see [05-backend-audit.md](05-backend-audit.md)). |
| Live UI / manual browser walkthrough | **NOT EXECUTED** | This audit environment has no browser-automation tool available (no Playwright/Selenium/computer-use capability). Manual verification of rendered UI behavior (e.g., actually clicking the fake Payments modals to watch nothing happen) was therefore not possible; all corresponding findings in this report are based on direct source code reading — each is cited with an exact file:line reference and is treated as **"confirmed by code read"** rather than **"confirmed by execution"** throughout [11-test-cases.md](11-test-cases.md) and [07-fake-ui-register.md](07-fake-ui-register.md). This distinction is preserved deliberately per the audit brief's requirement to separate observed fact from inference — a code-read confirmation of "this button has no `onClick` prop" is about as reliable as an execution would be for that specific class of finding, but it is still not the same evidentiary category as watching the browser fail to respond to a click, and is labeled as such throughout. |
| `npm run dev` smoke boot | **NOT EXECUTED** | Would only confirm the dev server starts and serves `index.html`; without a browser tool to inspect the rendered SPA or console errors, this offers materially weaker evidence than the `npm run build` compile-and-bundle check already executed in RUN-01, which exercises the entire module graph (all 2168 modules) including code paths a dev-server boot alone would not touch. Not run, to avoid implying a stronger verification than was actually performed. |

## Detailed failures

No executed test run (RUN-01, RUN-02) produced a failure. The build succeeded and no unintended repository state changes were left behind.

The large set of **FAIL** entries in [11-test-cases.md](11-test-cases.md) (e.g., TC-PAY-005 through TC-PAY-009, TC-SEC-003, TC-CAT-003/004/005) are **not test executions** — they are static-analysis findings, confirmed by direct source code inspection with file:line citations, and are labeled "(confirmed by code read)" throughout rather than reported as passed/failed test runs. This distinction is maintained deliberately: this audit did not fabricate a green or red test suite that doesn't exist. Their detailed root cause, evidence, and recommended fix are tracked in [13-defect-register.md](13-defect-register.md) rather than duplicated here.

## Bottom line

This repository can currently prove exactly one thing about itself through execution: **it compiles and bundles successfully with Vite**, producing a working static SPA build with a code-splitting shortfall flagged by the build tool itself. Every other functional claim in this audit — both positive (e.g., "the Stripe charge flow is correctly wired") and negative (e.g., "the Convert-currency button does nothing") — is grounded in direct, cited source code reading rather than either test execution or manual browser verification, because neither a working backend nor a browser-automation tool was available in this audit environment. This should be treated as a documented limitation of this audit, not a claim that these findings are less reliable — file:line-cited code reading is a strong evidentiary standard for the specific classes of defect found here (missing handlers, unconditional success paths, localStorage-only persistence) — but it is a different evidentiary category from an executed, reproducible test run, and the two are not conflated anywhere in this report.
