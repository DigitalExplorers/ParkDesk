# ADR 0001: Adopt AI-ready Repository Standard

| Field | Value |
|---|---|
| Status | Draft |
| Source | Generated from repository inspection |
| Confidence | Partial |
| Human review required | Yes |

## Status

Proposed

## Context

The team wants repository-level guidance and reusable workflows so developers and AI coding agents follow consistent SDLC practices when working on this project.

## Decision

Adopt an AI-ready repository setup using the selected profile `claude`.

## Scope

- Project instructions
- Focused rules
- Reusable SDLC skills
- Evidence-based project documentation
- Optional post-change quality-gate automation

## Consequences

Positive:
- More consistent implementation, review, security, testing, documentation, and verification behavior.

Trade-offs:
- Generated docs require owner review.
- Hooks require team trust and may need tool-specific review.

## Revisit Conditions

- The team changes AI tool policy.
- Claude/Codex hook or skill behavior changes.
- Project commands or architecture materially change.
