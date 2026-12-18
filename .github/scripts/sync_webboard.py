#!/usr/bin/env python3
"""Sync WebBoard giscus config and recent messages into static site data.

Runs from the site repository GitHub Actions workflow. It only calls the public
giscus API endpoints (server-side, so no browser CORS restriction).
"""

from __future__ import annotations

import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

REPO = "LiueCreater/Discussions"
SITE_KEY = "LiueCreater.github.io"
TERM = f"{SITE_KEY}/messages"
FALLBACK_REPO_ID = "R_kgDOWYOsWw"
DATA_DIR = Path("assets/data")
GISCUS_JSON = DATA_DIR / "giscus.json"
WEBBOARD_JSON = DATA_DIR / "webboard.json"
GISCUS_BASE = "https://giscus.app/api/discussions"


class TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)

    def text(self) -> str:
        return "".join(self.parts)


def html_to_text(value: str, limit: int = 260) -> str:
    parser = TextExtractor()
    try:
        parser.feed(value or "")
        parser.close()
    except Exception:
        pass
    text = re.sub(r"\s+", " ", "".join(parser.parts)).strip()
    if len(text) > limit:
        text = text[: limit - 1].rstrip() + "…"
    return text


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def read_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def write_if_changed(path: Path, data) -> bool:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    old = path.read_text(encoding="utf-8") if path.exists() else None
    if old == text:
        return False
    path.write_text(text, encoding="utf-8")
    return True


def fetch_json(url: str) -> tuple[int, dict]:
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "LiueCreater.github.io-webboard-sync",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = resp.read().decode("utf-8", "replace")
            try:
                data = json.loads(body)
            except Exception:
                data = {"error": body[:500]}
            return resp.status, data if isinstance(data, dict) else {"data": data}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")
        try:
            data = json.loads(body)
        except Exception:
            data = {"error": body[:500]}
        return exc.code, data if isinstance(data, dict) else {"error": str(data)[:500]}
    except Exception as exc:  # network error / timeout
        return 0, {"error": str(exc)}


def fetch_categories(previous: dict) -> dict:
    status, data = fetch_json(f"{GISCUS_BASE}/categories?repo={urllib.parse.quote(REPO)}")
    if status == 200:
        categories = []
        for item in data.get("categories") or []:
            if not isinstance(item, dict) or not item.get("id") or not item.get("name"):
                continue
            categories.append(
                {
                    "id": item.get("id"),
                    "name": item.get("name"),
                    "emoji": item.get("emoji") or "",
                }
            )
        if categories:
            return {
                "ready": True,
                "repositoryId": data.get("repositoryId") or previous.get("repositoryId") or FALLBACK_REPO_ID,
                "categories": categories,
                "status": "ready",
                "error": None,
                "syncedAt": now_iso(),
            }

    error = data.get("error") or f"HTTP {status}"
    return {
        "ready": False,
        "repositoryId": previous.get("repositoryId") or FALLBACK_REPO_ID,
        "categories": [],
        "status": "not_configured" if status in (403, 404) else "error",
        "error": error,
        "syncedAt": now_iso(),
    }


def fetch_messages(previous: dict) -> dict:
    query = urllib.parse.urlencode({"repo": REPO, "term": TERM, "first": 50})
    status, data = fetch_json(f"{GISCUS_BASE}?{query}")
    if status == 200 and isinstance(data.get("discussion"), dict):
        discussion = data["discussion"]
        raw_comments = discussion.get("comments") or []
        messages = []
        for comment in raw_comments:
            if not isinstance(comment, dict):
                continue
            if comment.get("deletedAt") or comment.get("isMinimized"):
                continue
            author = comment.get("author") or {}
            body = html_to_text(comment.get("bodyHTML") or "")
            if not body:
                continue
            messages.append(
                {
                    "id": comment.get("id") or comment.get("url") or "",
                    "author": {
                        "login": author.get("login") or "ghost",
                        "avatarUrl": author.get("avatarUrl") or "",
                        "url": author.get("url") or "",
                    },
                    "createdAt": comment.get("createdAt") or "",
                    "url": comment.get("url") or discussion.get("url") or "",
                    "bodyText": body,
                    "replyCount": comment.get("replyCount") or 0,
                }
            )
        messages.sort(key=lambda item: item.get("createdAt") or "", reverse=True)
        messages = messages[:8]
        return {
            "source": REPO,
            "site": SITE_KEY,
            "term": TERM,
            "status": "ready",
            "totalCount": int(discussion.get("totalCommentCount") or len(raw_comments)),
            "discussionUrl": discussion.get("url") or f"https://github.com/{REPO}/discussions",
            "syncedAt": now_iso(),
            "messages": messages,
            "error": None,
        }

    if status == 404:
        return {
            "source": REPO,
            "site": SITE_KEY,
            "term": TERM,
            "status": "empty",
            "totalCount": 0,
            "discussionUrl": f"https://github.com/{REPO}/discussions",
            "syncedAt": now_iso(),
            "messages": [],
            "error": None,
        }

    # Keep previous messages on transient errors; the homepage remains readable.
    preserved = previous.get("messages") if isinstance(previous.get("messages"), list) else []
    return {
        "source": REPO,
        "site": SITE_KEY,
        "term": TERM,
        "status": "stale" if preserved else "not_configured" if status in (403, 404) else "error",
        "totalCount": int(previous.get("totalCount") or len(preserved)),
        "discussionUrl": previous.get("discussionUrl") or f"https://github.com/{REPO}/discussions",
        "syncedAt": previous.get("syncedAt") or now_iso(),
        "messages": preserved,
        "error": data.get("error") or f"HTTP {status}",
    }


def main() -> int:
    previous_giscus = read_json(GISCUS_JSON, {})
    previous_webboard = read_json(WEBBOARD_JSON, {})

    giscus = fetch_categories(previous_giscus if isinstance(previous_giscus, dict) else {})
    if giscus["ready"]:
        webboard = fetch_messages(previous_webboard if isinstance(previous_webboard, dict) else {})
    else:
        webboard = {
            "source": REPO,
            "site": SITE_KEY,
            "term": TERM,
            "status": giscus["status"],
            "totalCount": 0,
            "discussionUrl": f"https://github.com/{REPO}/discussions",
            "syncedAt": giscus["syncedAt"],
            "messages": [],
            "error": giscus.get("error"),
        }

    changed_giscus = write_if_changed(GISCUS_JSON, giscus)
    changed_webboard = write_if_changed(WEBBOARD_JSON, webboard)
    print(f"giscus ready={giscus['ready']} status={giscus['status']}")
    print(f"webboard status={webboard['status']} messages={len(webboard['messages'])}")
    print(f"changed giscus={changed_giscus} webboard={changed_webboard}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
