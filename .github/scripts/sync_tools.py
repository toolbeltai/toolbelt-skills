#!/usr/bin/env python3
"""Keep .github/known-tools.txt in step with the tools the live Toolbelt MCP server exposes.

CI fails when the skill names a toolbelt_* tool that isn't in that list, so a renamed or removed tool
shows up as a red check instead of a skill that tells agents to call something that's gone. The skill
itself carries no tool table: each tool describes itself over MCP.

Needs TOOLBELT_SYNC_TOKEN (a read-only tb_ token for a service account on the hosted install, kept as a
repository secret). Without it the script says so and exits 0, so a missing secret never fails a run.

    sync_tools.py            # rewrite known-tools.txt when the server's tools changed
    sync_tools.py --check    # exit 1 when known-tools.txt is behind the server

Writes changed=true|false to $GITHUB_OUTPUT.
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

MCP_URL = os.environ.get("TOOLBELT_MCP_URL", "https://mcp.toolbelt.ai/mcp")
ROOT = Path(__file__).resolve().parents[2]
KNOWN_TOOLS = ROOT / ".github" / "known-tools.txt"
HEADER = """# Registered MCP tools, as the live server lists them (tools/list on mcp.toolbelt.ai).
# Written by .github/scripts/sync_tools.py; CI fails if the skill names a toolbelt_*
# tool that isn't here.
"""


def output(**kv):
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.writelines(f"{k}={v}\n" for k, v in kv.items())


def post(body, headers):
    req = urllib.request.Request(MCP_URL, data=json.dumps(body).encode(), method="POST", headers={
        # Cloudflare refuses Python's default user agent.
        "Content-Type": "application/json", "Accept": "application/json, text/event-stream",
        "User-Agent": "toolbelt-skill-sync/2", **headers})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode(), r.headers


def result(text):
    """A streamable-HTTP reply is plain JSON or SSE `data:` lines."""
    for chunk in [text] + [line[5:].strip() for line in text.splitlines() if line.startswith("data:")]:
        try:
            msg = json.loads(chunk)
        except ValueError:
            continue
        if "error" in msg:
            raise SystemExit(f"MCP error: {msg['error']}")
        if "result" in msg:
            return msg["result"]
    raise SystemExit(f"no MCP result in reply: {text[:300]}")


def live_tools(token):
    headers = {"Authorization": f"Bearer {token}"}
    text, h = post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
        "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "skill-sync", "version": "2"}}},
        headers)
    result(text)
    if h.get("mcp-session-id"):
        headers["Mcp-Session-Id"] = h["mcp-session-id"]
    post({"jsonrpc": "2.0", "method": "notifications/initialized"}, headers)
    return [t["name"] for t in result(post({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}, headers)[0])["tools"]]


def main():
    token = os.environ.get("TOOLBELT_SYNC_TOKEN", "").strip()
    if not token:
        print("TOOLBELT_SYNC_TOKEN is not set: skipping the tool sync")
        output(changed="false")
        return
    known = HEADER + "".join(f"{n}\n" for n in sorted(live_tools(token)))
    if known == KNOWN_TOOLS.read_text():
        print("known-tools.txt matches the live server")
        output(changed="false")
        return
    if "--check" in sys.argv:
        raise SystemExit("known-tools.txt is behind the live server; run sync_tools.py")
    KNOWN_TOOLS.write_text(known)
    print("known-tools.txt updated from the live server")
    output(changed="true")


if __name__ == "__main__":
    main()
