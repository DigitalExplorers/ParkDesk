---
paths:
  - "backend/**"
  - "frontend/**"
---

# Testing — this repo's ACTUAL conventions

Frameworks:  unit: vitest
Location:    __tests__/ directories
Mocking:     vi.mock
Helpers:     none
Run all:     npm test
Run one:     npx vitest run {file}   ← use this while iterating

## RULE — Extend. Do not replace.

This repo uses **unit: vitest**. Reuse it.
- Behavior changed? UPDATE the existing test for that behavior.
- Never add a new test beside a now-stale one.
- Never introduce a competing framework for a test type already
  covered. (A hook blocks this; do not try to work around it.)
- Mocking is `vi.mock`. Do not bring in a rival.

## Business-logic paths — a bug here costs money or leaks data

- `frontend/src/components/auth/**`

**Any change to these paths MUST bring a test.**

## RULE — Test-first. Mechanically.

1. Write the test.
2. **RUN IT. Confirm it FAILS.**
3. Then implement.
4. Confirm it passes.
5. **Run `./scripts/mutate-check.sh <impl> <test>`** — break the code,
   confirm the test goes red.

Why this is not optional:

> If you write the code and then write its test, the test asserts what
> your code DOES — bug included. It goes green. The bug is now
> notarized: whoever fixes it later will 'break the test'.
>
> **A test that is green before the code exists asserts nothing.**
> **A test you have never seen fail is not a test.**

## RULE — Never weaken a test to make a change pass.

Do not delete, skip, `.only`, `xit`, or comment out a failing test.
If a test fails, either the code is wrong or the test is wrong — say
which, and why. CI enforces this and will fail the build.
