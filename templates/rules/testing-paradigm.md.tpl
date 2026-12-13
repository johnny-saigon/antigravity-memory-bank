---
trigger: model_decision
description: "Apply whenever writing unit, non-regression, contract, native bridge, or E2E tests, fixing BUG-* tickets, or gating TestFlight and production releases."
---
# Behavioral & Warm `N → N+1` Testing Paradigm (`.agents/rules/testing-paradigm.md`)

To prevent regressions from passing green test suites and reaching TestFlight or production, all repositories in the Antigravity fleet MUST enforce these 4 non-negotiable testing invariants:

## 1. Ban "Grep-as-E2E" (`fs.readFileSync().toContain()` Is Never Behavioral Proof)
- Static source-string checks (`readFileSync(...).toContain(...)`) verify **prebuild/config generation only**.
- They MUST be explicitly labeled **`Prebuild Static Config Guard`** and MUST NEVER be labeled `E2E`, `Integration`, or counted toward the Mandatory Dual-Test Invariant for `BUG-*` tickets.

## 2. Mandatory Red-First & Warm `N → N+1` Stateful Verification
- **Red-First Proof**: Before applying a bug fix, the new test must execute the real runtime code path and **fail (Red)** on the buggy behavior.
- **Warm `N → N+1` Sequences**: Do NOT rely exclusively on cold `N = 1` tests where `beforeEach()` wipes all stores, caches, pasteboards, or routes. Every stateful flow (Share Extensions, Auth/OAuth refresh, Upload/Scan routes, Offline queues, Calendar/API sync) MUST include a sequential **`Op 1 → Complete → Warm Op 2`** test on the **same persistent session/runtime** verifying zero stale-state carry-over.
- **Extract Orchestration from UI Glue**: Move stateful lifecycle logic out of untestable `useEffect` / view closures into pure executable controllers (`*Controller` / state machines) backed by faithful in-memory transports.

## 3. Compile & Execute Native Bridges With Real Platform Toolchains
- Native bridge code (iOS Swift, Android Kotlin, Rust/Go workers) MUST be compiled and tested with its real platform toolchain (`swift test` / `xcodebuild test` / `gradle test` / `cargo test`) locally AND inside CI (`ci_post_clone.sh` / GitHub Actions)—never verified solely via Node.js regexes.

## 4. Pre-Release Simulator & Browser Smoke Gate
- **iOS / Mobile Releases**: Always pass the local Pre-TestFlight gate (`npm run gate:testflight`: strict typecheck + stateful unit suite + native `swift test` + `xcrun simctl` / `.maestro/` Simulator smoke flow) BEFORE triggering Xcode Cloud or EAS TestFlight builds.
- **Web Releases**: Always verify root viewport (`html`/`body`), compiled bundle output (`dist/`), and live API health probes before closing `BUG-*` or `FEAT-*` tickets.
