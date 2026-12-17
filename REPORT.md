# Automated Testing Pipeline Report

**Student ID:** 202310507

## 1. First defect found, exposing test, and fix
In `OrderService.java`, two defects violated the README business rules and were both exposed on the first `mvn clean test` run:
- `zeroQuantityIsRejected` failed because `OrderService.checkout()` checked `if (quantity < 0)` instead of `if (quantity <= 0)`, so a quantity of `0` was accepted without throwing `IllegalArgumentException`.
- `subtotalExactlyHundredHasNoDiscount` failed (`expected: <100.0> but was: <90.0>`) because `applyDiscount()` checked `if (subtotal >= 100)` instead of `if (subtotal > 100)`.

**Fix:** Changed both conditions to `if (quantity <= 0)` and `if (subtotal > 100)` in `OrderService.java`. After the fix, all 8 unit tests passed.

## 2. Fastest and slowest feedback levels
- **Local runs:**
  - Unit tests (`OrderServiceTest`, 8 tests): **0.788 s** (Maven total: **4.642 s**) — fastest
  - API tests (`orders.spec.js`, 6 tests, backend already running): **896 ms**
  - UI tests (`order-form.spec.js`, 2 tests, with Chromium): **4.0 s** — slowest
- **GitHub Actions CI (green run #1):**
  - `unit-tests`: **26 s** — fastest
  - `api-tests`: **33 s**
  - `ui-tests`: **54 s** — slowest
  - Total pipeline duration: **2 m 28 s**

## 3. Why UI tests run last (and what happens if reversed)
UI tests are the slowest and heaviest level because they install Chromium and Linux dependencies, launch a real browser, start the Spring Boot backend, and interact with the rendered page. Running `unit-tests` and `api-tests` first lets the pipeline **fail fast** on cheaper checks. For example, when `/api/orders` was broken intentionally, `unit-tests` passed in **18 s**, `api-tests` failed in **19 s**, and `ui-tests` never started (**0 s**), finishing the whole run in **41 s**. Reversing the order would waste time installing Chromium and running browser tests before catching simple logic or API failures.

## 4. What had to change so tests run on the pipeline
Locally, the backend was started manually on `http://localhost:8080` and Chromium was already cached. On GitHub Actions (`.github/workflows/ci.yml`), each job runs on a clean Ubuntu VM, so we had to:
- Check out the repo and install Java 25 (with Maven cache) and Node 22 (with npm cache).
- Install Playwright packages with `npm ci` and Chromium with OS dependencies via `npx playwright install --with-deps chromium`.
- Start `mvn spring-boot:run` in the background and poll `http://localhost:8080/` with `curl -sf` until the server responds before running Playwright API/UI tests.
- Upload `e2e/playwright-report` as an artifact when `ui-tests` fails (`if: failure()`).

## 5. An unexpected failure and its cause
On the very first GitHub Actions run, `unit-tests` failed before running any tests because Maven Central returned **HTTP `429 Too Many Requests`** while downloading `spring-boot-starter-parent:3.5.0` from the shared runner IP. Re-running the workflow on a fresh runner resolved the rate limit and all three jobs turned green. Locally, Windows PowerShell's `Set-Content -Encoding UTF8` also added a UTF-8 BOM (`\ufeff`) at the start of `OrderServiceTest.java`, causing a compilation error until the file was rewritten without BOM.