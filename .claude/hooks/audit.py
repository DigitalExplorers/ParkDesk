#!/usr/bin/env python3
"""
AUDIT LOG — PostToolUse, no matcher, async.

The whole premise is walking away. Which means you need a way to COME BACK.
What ran overnight? What did it touch? What did it cost?

Configured with "async": true so it never blocks the agent loop.
"""
import json, os, sys, time


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        return 0

    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or "."
    log = os.path.join(root, ".claude", "audit.jsonl")

    ti = data.get("tool_input") or {}
    entry = {
        "ts": round(time.time()),
        "session": data.get("session_id"),
        "tool": data.get("tool_name"),
        "file": ti.get("file_path"),
        # truncate: an audit log is an index, not an archive
        "cmd": (ti.get("command") or "")[:200] or None,
    }
    try:
        os.makedirs(os.path.dirname(log), exist_ok=True)
        with open(log, "a") as f:
            f.write(json.dumps(entry) + "\n")
    except Exception:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
