---
name: fix-issue
description: >
  Investigate and fix a bug safely, add regression coverage where feasible, then require the quality gate.
---

# Fix Issue

Use for defects, regressions, runtime errors, failed tests, or broken behavior.

Workflow:
1. Capture observed behavior and expected behavior.
2. Inspect logs, tests, source, and recent changes where available.
3. Identify likely root cause and affected area.
4. Propose a minimal fix.
5. Apply the fix.
6. Add or update regression tests where feasible.
7. Run relevant checks.
8. Finish by running `post-change-quality-gate`.

