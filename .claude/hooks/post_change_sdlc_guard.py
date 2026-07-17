#!/usr/bin/env python3
"""Post-change SDLC guard for claude. RUNS the checks; never reads the message."""
from __future__ import annotations
import json, os, subprocess, sys

def _run(cmd):
    try:
        return subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, check=False).stdout.strip()
    except Exception:
        return ""

def changed_files():
    names = []
    for cmd in (["git","diff","--name-only","--diff-filter=ACMRT"], ["git","diff","--cached","--name-only","--diff-filter=ACMRT"], ["git","ls-files","--others","--exclude-standard"]):
        out = _run(cmd)
        if out:
            names.extend([x.strip() for x in out.splitlines() if x.strip()])
    ignored_prefixes = (".claude/", ".codex/", "project-docs/")
    ignored_exact = {"CLAUDE.md", "AGENTS.md", "project.yaml"}
    return [n for n in sorted(set(names)) if n not in ignored_exact and not n.startswith(ignored_prefixes)]

def _project_root(payload):
    return os.environ.get("CLAUDE_PROJECT_DIR") or payload.get("cwd") or _run(["git","rev-parse","--show-toplevel"]) or "."

def main():
    try:
        payload = json.load(sys.stdin) if not sys.stdin.isatty() else {}
    except Exception:
        payload = {}

    # LOOP GUARD — mandatory. Without it the gate can lock up the session.
    if payload.get("stop_hook_active"):
        return 0

    # Nothing to check on a planning turn.
    if payload.get("permission_mode") == "plan":
        return 0

    # Only gate when real source changed (docs/config edits are not gated).
    if not changed_files():
        return 0

    root = _project_root(payload)
    check = os.path.join(root, "scripts", "check.sh")
    if not os.path.isfile(check):
        # Fail OPEN, loudly: a missing check.sh is a setup bug, not a reason
        # to trap the user in a turn they cannot end.
        print("SDLC guard: scripts/check.sh not found — gate INACTIVE.", file=sys.stderr)
        return 0

    try:
        r = subprocess.run(["bash", check], capture_output=True, text=True, cwd=root, timeout=540)
    except subprocess.TimeoutExpired:
        print("SDLC guard: check.sh exceeded 9 minutes. A suite this slow cannot gate an agent loop; split fast checks into check.sh and move slow ones to CI.", file=sys.stderr)
        return 2
    except Exception as e:
        print(f"SDLC guard: could not run check.sh: {e}", file=sys.stderr)
        return 0  # fail open on our own error — never trap the user

    combined = (r.stdout or "") + (r.stderr or "")

    if r.returncode != 0:
        # exit 2 BLOCKS. exit 1 would be IGNORED.
        print("Checks FAILED. You are not done.\n\n" + combined[-3000:] + "\n\nFix these and finish. Do not report success.", file=sys.stderr)
        return 2

    # SUCCESS: the HARNESS reports the real results; the model may only comment.
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": "The harness executed scripts/check.sh and observed exit code 0. Actual results:\n\n" + combined[-1500:] + "\n\nAny validation summary must reflect only these observed results. Checks not listed above were not run."}}))
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
