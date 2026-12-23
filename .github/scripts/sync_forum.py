#!/usr/bin/env python3
"""Sync the LiueCreater/Discussions Forum category into static site JSON.

Runs inside the site repository GitHub Actions workflow with the workflow's
GITHUB_TOKEN (read access to the public Discussions repository is sufficient).
The generated files are committed back to the site repository so the static
forum pages never call GitHub from the browser.
"""

from __future__ import annotations

import html
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

OWNER = "LiueCreater"
REPO = "Discussions"
SITE_KEY = "LiueCreater.github.io"
CATEGORY_NAME = "Forum"
CATEGORY_ID = "DIC_kwDOWYOsW84DOOKv"
NEW_THREAD_URL = "https://github.com/LiueCreater/Discussions/discussions/new?category=forum"
DISCUSSIONS_URL = f"https://github.com/{OWNER}/{REPO}/discussions"
REPO_URL = f"https://github.com/{OWNER}/{REPO}"

DATA_DIR = Path("assets/data")
INDEX_JSON = DATA_DIR / "forum-index.json"
THREAD_DIR = DATA_DIR / "forum"
GITHUB_GRAPHQL_API = "https://api.github.com/graphql"

PAGE_SIZE = 50
MAX_THREADS = 300
EXCERPT_LENGTH = 190

DISCUSSIONS_QUERY = """
query($owner: String!, $name: String!, $categoryId: ID!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    discussions(
      first: %d
      after: $cursor
      categoryId: $categoryId
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        number
        title
        url
        body
        createdAt
        updatedAt
        locked
        author {
          login
          avatarUrl
          url
        }
        category {
          id
          name
        }
        reactionGroups {
          content
          users {
            totalCount
          }
        }
        comments {
          totalCount
        }
      }
    }
  }
}
""" % PAGE_SIZE

REACTION_ORDER = [
    "THUMBS_UP",
    "HEART",
    "LAUGH",
    "HOORAY",
    "ROCKET",
    "EYES",
    "CONFUSED",
    "THUMBS_DOWN",
]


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


def graphql(query: str, variables: dict, token: str) -> dict:
    payload = json.dumps({"query": query, "variables": variables}).encode("utf-8")
    req = urllib.request.Request(
        GITHUB_GRAPHQL_API,
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "LiueCreater.github.io-forum-sync",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=40) as resp:
            body = resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")
        raise RuntimeError(f"GitHub GraphQL HTTP {exc.code}: {detail[:500]}") from exc
    except Exception as exc:
        raise RuntimeError(f"GitHub GraphQL request failed: {exc}") from exc

    try:
        data = json.loads(body)
    except Exception as exc:
        raise RuntimeError(f"GitHub GraphQL returned invalid JSON: {body[:300]}") from exc
    if isinstance(data, dict) and data.get("errors"):
        messages = "; ".join(str(item.get("message") or item) for item in data["errors"])
        raise RuntimeError(f"GitHub GraphQL error: {messages}")
    if not isinstance(data, dict) or not isinstance(data.get("data"), dict):
        raise RuntimeError(f"GitHub GraphQL returned unexpected data: {body[:300]}")
    return data["data"]


def fetch_all_discussions(token: str) -> tuple[list[dict], int]:
    repository = None
    nodes: list[dict] = []
    cursor = None
    repo_total = 0
    seen_numbers: set[int] = set()

    while True:
        data = graphql(
            DISCUSSIONS_QUERY,
            {"owner": OWNER, "name": REPO, "categoryId": CATEGORY_ID, "cursor": cursor},
            token,
        )
        repository = data.get("repository")
        if not isinstance(repository, dict):
            raise RuntimeError("GitHub GraphQL returned no repository (check token access)")
        discussions = repository.get("discussions") or {}
        if not isinstance(discussions, dict):
            raise RuntimeError("GitHub GraphQL returned no discussions connection")
        repo_total = int(discussions.get("totalCount") or 0)
        for node in discussions.get("nodes") or []:
            if not isinstance(node, dict):
                continue
            number = int(node.get("number") or 0)
            if number <= 0 or number in seen_numbers:
                continue
            category = node.get("category") or {}
            if category.get("id") != CATEGORY_ID and str(category.get("name") or "").lower() != CATEGORY_NAME.lower():
                continue
            seen_numbers.add(number)
            nodes.append(node)
            if len(nodes) >= MAX_THREADS:
                break

        page_info = discussions.get("pageInfo") or {}
        if len(nodes) >= MAX_THREADS or not page_info.get("hasNextPage"):
            break
        next_cursor = page_info.get("endCursor")
        if not next_cursor or next_cursor == cursor:
            break
        cursor = next_cursor

    return nodes, repo_total


def strip_markdown(value: str) -> str:
    text = value or ""
    text = re.sub(r"```[^\n]*\n?.*?```", " ", text, flags=re.S)
    text = re.sub(r"~~~[^\n]*\n?.*?~~~", " ", text, flags=re.S)
    text = re.sub(r"`([^`]*)`", r"\1", text)
    text = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"(?m)^\s*\|?[\s:|-]+\|[\s:|-]*\|?\s*$", " ", text)
    text = text.replace("|", " ")
    text = re.sub(r"(?m)^\s{0,3}(?:#{1,6}|>+|[-*+]|\d+[.)])\s+", "", text)
    text = re.sub(r"(?m)^\s*[-*_]{3,}\s*$", " ", text)
    text = re.sub(r"[*_~]{1,3}", "", text)
    text = html.unescape(text)
    text = re.sub(r"[ \t\r\f\v]+", " ", text)
    text = re.sub(r"\n+", " ", text)
    text = re.sub(r" {2,}", " ", text).strip()
    if len(text) > EXCERPT_LENGTH:
        text = text[: EXCERPT_LENGTH - 1].rstrip() + "…"
    return text


def normalize_author(author) -> dict:
    if not isinstance(author, dict):
        return {"login": "ghost", "avatarUrl": "", "url": ""}
    return {
        "login": str(author.get("login") or "ghost"),
        "avatarUrl": str(author.get("avatarUrl") or ""),
        "url": str(author.get("url") or ""),
    }


def normalize_reactions(groups) -> tuple[list[dict], int]:
    counts: dict[str, int] = {}
    for group in groups or []:
        if not isinstance(group, dict):
            continue
        content = str(group.get("content") or "")
        users = group.get("users") or {}
        count = int(users.get("totalCount") or 0)
        if content and count > 0:
            counts[content] = counts.get(content, 0) + count
    order = {name: idx for idx, name in enumerate(REACTION_ORDER)}
    items = [
        {"content": content, "count": count}
        for content, count in sorted(
            counts.items(), key=lambda pair: (-pair[1], order.get(pair[0], 99), pair[0])
        )
    ]
    return items, sum(counts.values())


def normalize_discussion(node: dict, synced_at: str) -> tuple[dict, dict]:
    number = int(node.get("number") or 0)
    title = str(node.get("title") or f"讨论 #{number}").strip()
    url = str(node.get("url") or f"https://github.com/{OWNER}/{REPO}/discussions/{number}")
    body = str(node.get("body") or "")
    author = normalize_author(node.get("author"))
    reactions, reaction_total = normalize_reactions(node.get("reactionGroups"))
    comments = node.get("comments") or {}
    comment_count = int(comments.get("totalCount") or 0) if isinstance(comments, dict) else 0
    created_at = str(node.get("createdAt") or "")
    updated_at = str(node.get("updatedAt") or created_at)
    excerpt = strip_markdown(body) or "作者没有填写正文，欢迎进入帖子查看或参与讨论。"

    summary = {
        "number": number,
        "title": title,
        "url": url,
        "author": author,
        "createdAt": created_at,
        "updatedAt": updated_at,
        "excerpt": excerpt,
        "reactions": reactions,
        "reactionTotal": reaction_total,
        "commentCount": comment_count,
        "locked": bool(node.get("locked")),
    }
    detail = {
        "schema": 1,
        "source": f"{OWNER}/{REPO}",
        "category": {"name": CATEGORY_NAME, "id": CATEGORY_ID},
        "number": number,
        "title": title,
        "url": url,
        "author": author,
        "createdAt": created_at,
        "updatedAt": updated_at,
        "body": body,
        "excerpt": excerpt,
        "reactions": reactions,
        "reactionTotal": reaction_total,
        "commentCount": comment_count,
        "locked": bool(node.get("locked")),
        "syncedAt": synced_at,
    }
    return summary, detail


def cleanup_thread_files(keep_numbers: set[int]) -> list[str]:
    removed: list[str] = []
    if not THREAD_DIR.exists():
        return removed
    for path in sorted(THREAD_DIR.glob("*.json")):
        if not path.stem.isdigit() or int(path.stem) not in keep_numbers:
            path.unlink()
            removed.append(path.name)
    return removed


def main() -> int:
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
    synced_at = now_iso()
    previous = read_json(INDEX_JSON, {})
    if not isinstance(previous, dict):
        previous = {}

    try:
        if not token:
            raise RuntimeError("GH_TOKEN / GITHUB_TOKEN is not available in this environment")
        nodes, repo_total = fetch_all_discussions(token)
    except Exception as exc:
        print(f"::warning::Forum sync failed: {exc}", file=sys.stderr)
        if INDEX_JSON.exists():
            print("Keeping previous forum data unchanged.", file=sys.stderr)
            return 0
        fallback = {
            "schema": 1,
            "source": f"{OWNER}/{REPO}",
            "site": SITE_KEY,
            "category": {"name": CATEGORY_NAME, "id": CATEGORY_ID},
            "newThreadUrl": NEW_THREAD_URL,
            "discussionsUrl": DISCUSSIONS_URL,
            "repoUrl": REPO_URL,
            "status": "error",
            "error": str(exc),
            "syncedAt": synced_at,
            "totalCount": 0,
            "threads": [],
        }
        write_if_changed(INDEX_JSON, fallback)
        THREAD_DIR.mkdir(parents=True, exist_ok=True)
        (THREAD_DIR / ".gitkeep").touch()
        return 0

    summaries: list[dict] = []
    details: list[dict] = []
    for node in nodes:
        summary, detail = normalize_discussion(node, synced_at)
        summaries.append(summary)
        details.append(detail)

    summaries.sort(key=lambda item: item.get("updatedAt") or "", reverse=True)
    details.sort(key=lambda item: item.get("updatedAt") or "", reverse=True)
    keep_numbers = {int(item["number"]) for item in summaries}

    index = {
        "schema": 1,
        "source": f"{OWNER}/{REPO}",
        "site": SITE_KEY,
        "category": {"name": CATEGORY_NAME, "id": CATEGORY_ID},
        "newThreadUrl": NEW_THREAD_URL,
        "discussionsUrl": DISCUSSIONS_URL,
        "repoUrl": REPO_URL,
        "status": "ready",
        "error": None,
        "syncedAt": synced_at,
        "repoTotalCount": repo_total,
        "totalCount": len(summaries),
        "threads": summaries,
    }
    changed_index = write_if_changed(INDEX_JSON, index)
    THREAD_DIR.mkdir(parents=True, exist_ok=True)
    (THREAD_DIR / ".gitkeep").touch()
    changed_threads = 0
    for detail in details:
        if write_if_changed(THREAD_DIR / f"{int(detail['number'])}.json", detail):
            changed_threads += 1
    removed = cleanup_thread_files(keep_numbers)

    print(
        f"Forum sync ready: threads={len(summaries)} repoTotal={repo_total} "
        f"changedIndex={changed_index} changedThreads={changed_threads} removed={len(removed)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
