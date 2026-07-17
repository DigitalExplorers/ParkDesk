# Claude Project Instructions

This repository uses `ac-start-project` AI-ready setup.

## Required Rules

Before making changes, follow these rule files:

- `.claude/rules/engineering.md`
- `.claude/rules/architecture.md`
- `.claude/rules/requirements.md`
- `.claude/rules/testing.md`
- `.claude/rules/code-review.md`
- `.claude/rules/security.md`
- `.claude/rules/documentation.md`
- `.claude/rules/git-workflow.md`
- `.claude/rules/sdlc-quality-gate.md`

When a rule conflicts with existing repository behavior, report the conflict and ask before changing the project.

## SDLC Workflow

Use these skills during normal development:

| Activity | Skill |
|---|---|
| Understand repository | `repository-onboarding` |
| Clarify requirement | `requirement-analysis` |
| Implement feature/change | `implement-ticket` |
| Fix defect | `fix-issue` |
| Add tests | `generate-tests` |
| Review code | `code-review` |
| Review security | `security-review` |
| Review tests | `test-review` |
| Review docs | `documentation-review` |
| Verify change | `verify-change` |
| Final required gate | `post-change-quality-gate` |

## Completion Rule

After feature work, bug fixes, refactors, or code/config changes, produce a final `Post-change SDLC Quality Gate` report before saying the work is complete.

## Safety

- Do not read or expose secrets.
- Do not deploy, push, publish, or run destructive commands without explicit approval.
- Do not claim tests/build/checks passed unless actually executed.
- Mark unknowns as Pending, Unknown, or Needs confirmation.

SDLC automation enabled: `True`.
