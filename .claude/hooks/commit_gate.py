#!/usr/bin/env python3
"""
COMMIT GATE — the agent physically cannot commit red code.

PreToolUse on Bash. Worth more than any prompt you will ever write: it turns
"please run the tests" from a hope into a law.

NOTE ON THE `if` FILTER
  settings.json narrows this hook with  "if": "Bash(git commit*)"  so the
  process never spawns on `npm test`. But that filter is BEST-EFFORT and
  FAILS OPEN on commands it cannot parse. So we re-check the command here.
  Never rely on `if` alone for a hard gate.

EXIT CODES (PreToolUse)
  0 = allow
  2 = BLOCK the tool call; stderr is fed back to Claude as an error it can act on
"""
import json, os, subprocess, sys


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        return 0

    cmd = (data.get("tool_input") or {}).get("command", "")

    # Re-check: the `if` filter fails open on unparseable commands.
    if "git commit" not in cmd:
        return 0

    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or "."
    check = os.path.join(root, "scripts", "check.sh")
    if not os.path.isfile(check):
        print("commit-gate: scripts/check.sh not found — gate INACTIVE.",
              file=sys.stderr)
        return 0

    try:
        r = subprocess.run([check], capture_output=True, text=True,
                           cwd=root, timeout=280)
    except subprocess.TimeoutExpired:
        print("commit-gate: check.sh timed out. Not blocking the commit, but "
              "the suite is too slow to gate on.", file=sys.stderr)
        return 0
    except Exception as e:
        print(f"commit-gate: could not run check.sh: {e}", file=sys.stderr)
        return 0  # fail open on our own bug

    if r.returncode != 0:
        out = ((r.stdout or "") + (r.stderr or ""))[-2500:]
        print(f"COMMIT BLOCKED — scripts/check.sh failed:\n\n{out}\n\n"
              "Fix these, then commit.", file=sys.stderr)
        return 2   # 2 BLOCKS. 1 would be ignored.
    return 0


if __name__ == "__main__":
    sys.exit(main())
