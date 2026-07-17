#!/usr/bin/env python3
"""
FORMAT ON EDIT — PostToolUse on Write|Edit.

Formats every file the agent touches, so formatting never enters the diff or
the conversation. Never blocks: a formatter failure is not a correctness issue.
"""
import json, os, shlex, subprocess, sys


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        return 0

    path = (data.get("tool_input") or {}).get("file_path", "")
    if not path or not os.path.isfile(path):
        return 0

    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or "."
    try:
        with open(os.path.join(root, ".claude", "format-cmd.txt")) as f:
            fmt = f.read().strip()
    except Exception:
        return 0
    if not fmt:
        return 0

    try:
        subprocess.run(shlex.split(fmt) + [path], cwd=root,
                       capture_output=True, timeout=25)
    except Exception:
        pass  # never block on a formatter
    return 0


if __name__ == "__main__":
    sys.exit(main())
