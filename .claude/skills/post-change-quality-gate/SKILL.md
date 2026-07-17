---
name: post-change-quality-gate
description: >
  Run the mandatory final SDLC gate after feature work, bug fixes, refactors, or existing feature changes.
---

# Post-change SDLC Quality Gate

Use after any feature implementation, existing feature change, bug fix, refactor, or code/config change.

Required output:

## Post-change SDLC Quality Gate

### 1. Change Summary
- Files changed
- Type of change
- User request addressed

### 2. Code Review
- Status: Passed / Warning / Blocked
- Findings by severity

### 3. Security Review
- Status: Passed / Warning / Blocked
- Findings and sensitive areas reviewed

### 4. Test Review
- Status: Passed / Warning / Blocked
- Tests added/updated/run/skipped

### 5. Documentation Review
- Status: Passed / Warning / Blocked / Not applicable
- Docs updated or reason not required

### 6. Verification
- Commands run
- Commands not run
- Failures
- Manual checks required

### 7. Final Decision
Choose one: Ready for PR, Needs fixes, or Blocked.

Do not hide warnings. Do not claim checks passed unless executed.

