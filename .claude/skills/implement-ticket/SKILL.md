---
name: implement-ticket
description: >
  Implement a feature or existing feature change safely, then require the post-change quality gate.
---

# Implement Ticket

Use for feature implementation or existing feature changes.

Workflow:
1. Understand the ticket and acceptance criteria.
2. Inspect existing patterns.
3. Identify impacted files, APIs, data, tests, and docs.
4. Propose a small implementation plan.
5. Ask only blocking questions.
6. Make focused changes.
7. Add or update tests where behavior changes.
8. Update docs if behavior, setup, architecture, or workflow changes.
9. Run relevant checks when available.
10. Finish by running `post-change-quality-gate`.

Do not call the work complete without the quality-gate report.

