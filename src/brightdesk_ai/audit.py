"""Read-only portfolio audit with explicit access-state reporting."""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CONFIG = ROOT / "config" / "portfolio.json"


def load_config(path: Path = DEFAULT_CONFIG) -> dict:
    with path.open(encoding="utf-8") as handle:
        config = json.load(handle)
    apps = config.get("applications")
    if not isinstance(apps, list) or len(apps) != 10:
        raise ValueError("Portfolio must contain exactly ten applications")
    names = [item.get("name") for item in apps]
    expected = ["Pages", "Sheets", "Decks", "Notes", "Database", "Forms", "Lists", "Planner", "To Do", "Workspace"]
    if names != expected:
        raise ValueError("Application list or order differs from the approved Brightdesk scope")
    if config.get("rules", {}).get("allow_extra_applications") is not False:
        raise ValueError("Additional applications must remain disabled")
    return config


def _github_repo(owner: str, repo: str, token: str, opener: Callable = urllib.request.urlopen) -> dict:
    request = urllib.request.Request(
        f"https://api.github.com/repos/{owner}/{repo}",
        headers={
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Authorization": f"Bearer {token}",
            "User-Agent": "Brightdesk-AI-Portfolio-Audit",
        },
    )
    try:
        with opener(request, timeout=20) as response:
            data = json.loads(response.read().decode("utf-8"))
        return {"status": "accessible", "private": data.get("private"), "default_branch": data.get("default_branch")}
    except urllib.error.HTTPError as exc:
        if exc.code in (401, 403, 404):
            return {"status": "inaccessible", "reason": f"GitHub returned HTTP {exc.code}; repository existence is not inferred"}
        return {"status": "error", "reason": f"GitHub returned HTTP {exc.code}"}
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        return {"status": "error", "reason": type(exc).__name__}


def run_audit(config_path: Path = DEFAULT_CONFIG, token: str | None = None, opener: Callable = urllib.request.urlopen) -> dict:
    config = load_config(config_path)
    token = token if token is not None else os.getenv("BRIGHTDESK_GITHUB_TOKEN")
    results = []
    for app in config["applications"]:
        repo = app.get("repository")
        if not repo:
            results.append({"application": app["name"], "status": "repository-not-created"})
        elif not token:
            results.append({"application": app["name"], "repository": repo, "status": "not-checked", "reason": "No cross-repository GitHub credential configured"})
        else:
            results.append({"application": app["name"], "repository": repo, **_github_repo(config["owner"], repo, token, opener)})

    suite = config.get("suite_repository")
    if suite and token:
        suite_result = _github_repo(config["owner"], suite, token, opener)
    else:
        suite_result = {"status": "not-checked", "reason": "No cross-repository GitHub credential configured"}

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "mode": "read-only",
        "private_ai_repository": config["private_ai_repository"],
        "application_count": len(results),
        "applications": results,
        "suite": {"repository": suite, **suite_result},
        "automation_status": "portfolio-audit-only; no code changes, merges, or releases are performed",
    }


def render_markdown(report: dict) -> str:
    lines = [
        "# Brightdesk AI portfolio audit",
        "",
        f"Generated: {report['generated_at']}",
        f"Mode: **{report['mode']}**",
        "",
        "| Application | Repository | Status |",
        "|---|---|---|",
    ]
    for item in report["applications"]:
        lines.append(f"| {item['application']} | {item.get('repository', '—')} | {item['status']} |")
    lines += [
        "",
        f"Suite repository: **{report['suite']['repository']} — {report['suite']['status']}**",
        "",
        f"Automation: {report['automation_status']}",
        "",
        "Inaccessible means the credential could not read the repository; it does not mean the repository is missing.",
    ]
    return "\n".join(lines) + "\n"


def main() -> int:
    import argparse
    parser = argparse.ArgumentParser(description="Run a read-only Brightdesk portfolio audit")
    parser.add_argument("--output", default="reports/latest-audit.md")
    args = parser.parse_args()
    report = run_audit()
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(render_markdown(report), encoding="utf-8")
    print(f"Audit written to {output}")
    print(f"Repository checks: {sum(x['status'] == 'accessible' for x in report['applications'])} accessible; {sum(x['status'] in ('not-checked', 'inaccessible') for x in report['applications'])} awaiting access")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
