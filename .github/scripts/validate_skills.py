#!/usr/bin/env python3
"""
Validate every skills/*/SKILL.md against the Agent Skills spec (agentskills.io) and our own rules:
  - YAML frontmatter present and well-formed, with only the spec's six fields
    (claude.ai and the Skills API refuse any other key)
  - name: 1-64 chars, lowercase letters, digits and single hyphens, matching the folder
  - description: 1-1024 chars; compatibility: up to 500 chars; license present (ours)
  - metadata: a map of strings
  - body under 500 lines; every relative link points at a file that exists
"""
import re
import sys
from pathlib import Path

import yaml

ALLOWED = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
NAME = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
LINK = re.compile(r"\]\(([^)#\s]+)(?:#[^)]*)?\)")


def split(text: str):
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return None, None
    try:
        end = next(i for i, line in enumerate(lines[1:], 1) if line.strip() == "---")
    except StopIteration:
        return None, None
    return yaml.safe_load("\n".join(lines[1:end])), lines[end + 1:]


def validate(path: Path) -> list[str]:
    fm, body = split(path.read_text())
    if not isinstance(fm, dict):
        return ["missing or malformed YAML frontmatter"]
    errors = [f"field '{k}' is not in the Agent Skills spec" for k in fm if k not in ALLOWED]

    name = str(fm.get("name", ""))
    if not NAME.match(name) or len(name) > 64:
        errors.append(f"name '{name}' must be 1-64 lowercase letters, digits and single hyphens")
    if name != path.parent.name:
        errors.append(f"name '{name}' does not match folder '{path.parent.name}'")

    desc = str(fm.get("description", "")).strip()
    if not desc or len(desc) > 1024:
        errors.append(f"description must be 1-1024 characters (is {len(desc)})")
    if not str(fm.get("license", "")).strip():
        errors.append("license is required")
    if len(str(fm.get("compatibility", ""))) > 500:
        errors.append("compatibility must be at most 500 characters")
    meta = fm.get("metadata", {})
    if not isinstance(meta, dict) or not all(isinstance(v, str) for v in meta.values()):
        errors.append("metadata must map keys to strings (quote versions)")

    if len(body) > 500:
        errors.append(f"SKILL.md body is {len(body)} lines; keep it under 500 and move detail to references/")

    for md in [path, *sorted(path.parent.glob("references/*.md"))]:
        for target in LINK.findall(md.read_text()):
            if "://" in target or target.startswith("mailto:"):
                continue
            if not (md.parent / target).exists():
                errors.append(f"{md.relative_to(path.parent)}: link to missing file {target}")
    return errors


def main() -> None:
    skills = sorted(Path("skills").glob("*/SKILL.md"))
    if not skills:
        print("ERROR: no skills/*/SKILL.md found")
        sys.exit(1)
    failed = False
    for path in skills:
        errors = validate(path)
        for msg in errors:
            print(f"FAIL  {path}: {msg}")
        if not errors:
            print(f"OK    {path}")
        failed |= bool(errors)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
