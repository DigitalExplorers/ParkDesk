# Developer Onboarding

| Field | Value |
|---|---|
| Status | Draft |
| Source | Generated from repository inspection |
| Confidence | Partial |
| Human review required | Yes |

## 1. Start Here

Read project instructions first:

- `CLAUDE.md` if using Claude Code
- `AGENTS.md` if using Codex
- `project.yaml` for machine-readable project metadata

## 2. Detected Setup

| Item | Value | Status |
|---|---|---|
| Package manager | npm | Detected or pending |
| Technologies | Vite | Partial |
| Agent setup | claude | Selected |

## 3. Commands

- `npm dev`: detected but not executed
- `npm start`: detected but not executed
- `npm test`: detected but not executed
- `npm lint`: detected but not executed
- `npm build`: detected but not executed
- `npm typecheck`: detected but not executed

## 4. Normal Development Workflow

1. Understand requirement.
2. Use `requirement-analysis` if scope is unclear.
3. Use `implement-ticket` for features or `fix-issue` for defects.
4. Add/update tests and docs when needed.
5. Run `post-change-quality-gate` before completion.

## 5. Human Review Required

- Confirm project owners.
- Confirm commands.
- Confirm architecture overview.
- Confirm release and deployment process.
