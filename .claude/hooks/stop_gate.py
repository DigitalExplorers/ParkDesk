#!/usr/bin/env python3
"""
STOP GATE — the agent cannot end its turn while the build is red.

This is the single hook that most enables walking away.

=============================================================================
WHY THIS REPLACES A REPORT-CHECKING HOOK
=============================================================================
A hook that checks whether the assistant's final message CONTAINS a
"quality gate report" gates on the model CLAIMING it did the work.

A model that fabricates results will also fabricate the report the hook is
looking for. You cannot ask a witness to certify their own testimony.

So this hook never reads the assistant's message. It RUNS the checks itself
and gates on the exit code.

  BEFORE:  model writes report  ->  hook checks a report exists
  AFTER:   hook runs checks     ->  hook writes report  ->  model may comment

=============================================================================
THREE FACTS THAT SILENTLY KILL THIS HOOK
=============================================================================
1. EXIT 2 BLOCKS. EXIT 1 DOES NOT.
   Exit 1 is treated as a non-blocking error: Claude ends the turn anyway.
   A hook that exits 1 looks installed, runs on every turn, and does nothing.

2. stop_hook_active MUST BE CHECKED.
   Blocked -> Claude continues -> finishes -> hook fires again -> ...
   Without the guard this can loop until the session quota is exhausted.
   The gate therefore gets exactly ONE push-back per stretch of work.
   That is a deliberate trade: a slightly weaker gate that cannot lock you
   out of your own session.

3. EXIT CODE AND JSON OUTPUT ARE MUTUALLY EXCLUSIVE.
   JSON is parsed only on exit 0. If you exit 2, any JSON you printed is
   discarded. Pick one path or the other — never both.
=============================================================================
"""

import json
import os
import subprocess
import sys

TAIL = 3000  # chars of output fed back to the agent


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        # A hook that cannot parse its input must not block the user.
        return 0

    # --- 1. LOOP GUARD. Mandatory. See fact 2 above. ----------------------
    if data.get("stop_hook_active", False):
        return 0

    # --- 2. Nothing to check on a planning turn. --------------------------
    if data.get("permission_mode") == "plan":
        return 0

    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or "."
    check = os.path.join(root, "scripts", "check.sh")

    if not os.path.isfile(check):
        # Fail OPEN, loudly. A missing check.sh is a setup bug, not a reason
        # to trap the user in a turn they cannot end.
        print("stop-gate: scripts/check.sh not found — gate INACTIVE.",
              file=sys.stderr)
        return 0

    try:
        r = subprocess.run(
            [check], capture_output=True, text=True, cwd=root, timeout=540,
        )
    except subprocess.TimeoutExpired:
        print("stop-gate: check.sh exceeded 9 minutes.\n"
              "A suite this slow cannot gate an agent loop — the agent must "
              "iterate. Split the fast checks into check.sh and move the slow "
              "ones to CI.", file=sys.stderr)
        return 2
    except Exception as e:  # noqa: BLE001
        print(f"stop-gate: could not run check.sh: {e}", file=sys.stderr)
        return 0  # fail open — never trap the user on our own bug

    combined = (r.stdout or "") + (r.stderr or "")

    # --- 3. FAILURE: exit 2. NOT exit 1. ---------------------------------
    if r.returncode != 0:
        print(
            "Checks FAILED. You are not done.\n\n"
            f"{combined[-TAIL:]}\n\n"
            "Fix these and finish. Do not report success.",
            file=sys.stderr,
        )
        return 2

    # --- 4. SUCCESS: the HOOK writes the report, not the model. ----------
    # This is what makes "never claim unverified success" structurally
    # impossible rather than merely requested.
    #
    # Factual statements, NOT imperatives framed as system commands — text
    # that reads like an out-of-band instruction can trip prompt-injection
    # defenses and be surfaced to the user instead of used as context.
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "Stop",
            "additionalContext": (
                "The harness executed scripts/check.sh and observed exit code 0. "
                "These are the actual results:\n\n"
                f"{combined[-1500:]}\n\n"
                "Any summary of validation should reflect only these observed "
                "results. Checks not listed above were not run."
            ),
        }
    }))
    return 0


if __name__ == "__main__":
    sys.exit(main())
