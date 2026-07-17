#!/usr/bin/env python3
"""
FRAMEWORK GUARD — enforces "extend the existing tests, don't replace them".

That rule in a rules file is an ASK: the model may ignore it. This makes it
a GUARANTEE.

COMPETING, NOT ADDITIONAL.
  A Playwright e2e layer in a Vitest repo is legitimate — different test TYPE.
  Adding Jest beside Vitest for unit tests is not. Blocking all additions
  would be wrong; we block only rivals for a slot that is already filled.

Config: .claude/framework-guard.json  (written by generate.py from the profile)
  {"unit": "vitest", "e2e": "playwright", "mocking": "vi.mock"}
"""
import json, os, sys

# Which packages compete for which test slot.
RIVALS = {
    "unit": {
        "vitest": ["jest", "mocha", "jasmine", "ava", "tape"],
        "jest": ["vitest", "mocha", "jasmine", "ava", "tape"],
        "mocha": ["jest", "vitest", "jasmine", "ava"],
        "pytest": ["nose", "nose2"],
        "junit5": ["testng"],
        "xunit": ["nunit", "mstest"],
        "rspec": ["minitest"],
    },
    "e2e": {
        "playwright": ["cypress", "selenium", "puppeteer", "webdriverio"],
        "cypress": ["playwright", "selenium", "puppeteer", "webdriverio"],
    },
    "mocking": {
        "vi.mock": ["sinon", "jest-mock", "testdouble"],
        "jest.mock": ["sinon", "testdouble"],
        "interfaces + hand-written fakes": ["gomock", "mockgen", "testify/mock"],
        "mockito": ["easymock", "jmockit"],
    },
}

MANIFESTS = ("package.json", "pyproject.toml", "requirements.txt", "pom.xml",
             "build.gradle", "build.gradle.kts", "go.mod", "Cargo.toml",
             "Gemfile")


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        return 0

    ti = data.get("tool_input") or {}
    path = ti.get("file_path", "")
    if not any(path.endswith(m) for m in MANIFESTS):
        return 0

    # The text being written / the replacement text of an edit.
    added = ti.get("content") or ti.get("new_string") or ""
    if not added:
        return 0
    low = added.lower()

    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or "."
    cfg_path = os.path.join(root, ".claude", "framework-guard.json")
    try:
        with open(cfg_path) as f:
            established = json.load(f)
    except Exception:
        return 0  # no fingerprint recorded -> nothing to protect

    for slot, incumbent in established.items():
        if not incumbent:
            continue
        for rival in RIVALS.get(slot, {}).get(incumbent, []):
            # crude but effective: the rival's name appearing in added text
            if rival.lower() in low and rival.lower() != incumbent.lower():
                print(
                    f"BLOCKED — this repo already uses '{incumbent}' for {slot} "
                    f"tests.\n"
                    f"Adding '{rival}' introduces a competing framework.\n\n"
                    f"Extend the existing {incumbent} tests instead.\n"
                    f"If a second framework is genuinely needed, that is a "
                    f"human decision and belongs in its own PR.",
                    file=sys.stderr,
                )
                return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
