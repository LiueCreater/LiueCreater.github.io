#!/usr/bin/env python3
"""同步仓库详情页所需的 README 内容到 assets/data/readmes.json。

README 由 Actions 在服务端读取并写入本站，页面只从同源 GitHub Pages 加载，
避免浏览器直接访问 raw.githubusercontent.com 时遇到的 CORS / DNS / 网络问题。
仓库列表、分支与 README 路径从 assets/js/data.js 的 repos 数组读取。
"""

from __future__ import annotations

import json
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_JS = ROOT / "assets" / "js" / "data.js"
TARGET = ROOT / "assets" / "data" / "readmes.json"
BEIJING = timezone(timedelta(hours=8))
README_CANDIDATES = ["README.md", "readme.md", "README", "README.markdown", "readme.markdown"]
USER_AGENT = "LiueCreater.github.io-readme-sync"


def extract_js_literal(text: str, start: int):
    """从 start 位置的 [ 或 { 开始，按括号匹配提取完整 JS 字面量（忽略字符串与注释）。"""
    open_ch = text[start]
    close_ch = "]" if open_ch == "[" else "}"
    depth = 0
    quote = ""
    escaped = False
    line_comment = False
    block_comment = False
    i = start
    while i < len(text):
        ch = text[i]
        nxt = text[i + 1] if i + 1 < len(text) else ""
        if line_comment:
            if ch == "\n":
                line_comment = False
            i += 1
            continue
        if block_comment:
            if ch == "*" and nxt == "/":
                block_comment = False
                i += 2
                continue
            i += 1
            continue
        if quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                quote = ""
            i += 1
            continue
        if ch in ('"', "'", "`"):
            quote = ch
        elif ch == "/" and nxt == "/":
            line_comment = True
            i += 2
            continue
        elif ch == "/" and nxt == "*":
            block_comment = True
            i += 2
            continue
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return text[start : i + 1]
        i += 1
    return ""


def split_top_level_objects(array_literal: str):
    """把 repos 数组字面量拆成顶层对象字符串。"""
    inner = array_literal.strip()
    if inner.startswith("["):
        inner = inner[1:]
    if inner.endswith("]"):
        inner = inner[:-1]
    objects = []
    i = 0
    while i < len(inner):
        ch = inner[i]
        if ch != "{":
            i += 1
            continue
        literal = extract_js_literal(inner, i)
        if not literal:
            break
        objects.append(literal)
        i += len(literal)
    return objects


def js_string(obj: str, key: str):
    match = re.search(r'(?<![\w-])' + re.escape(key) + r'\s*:\s*(["\'`])((?:\\.|(?!\1).)*)\1', obj, re.S)
    if not match:
        return None
    raw = match.group(2)
    try:
        return json.loads('"' + raw.replace('"', '\\"') + '"')
    except ValueError:
        return raw


def js_string_array(obj: str, key: str):
    match = re.search(r'(?<![\w-])' + re.escape(key) + r'\s*:\s*\[', obj)
    if not match:
        return None
    start = obj.find("[", match.start())
    literal = extract_js_literal(obj, start)
    values = re.findall(r'(["\'])((?:\\.|(?!\1).)*)\1', literal)
    return [value[1] for value in values]


def js_false(obj: str, key: str):
    return re.search(r'(?<![\w-])' + re.escape(key) + r'\s*:\s*false\b', obj) is not None


def parse_repos(data_text: str):
    marker = re.search(r'(?<![\w-])repos\s*:\s*\[', data_text)
    if not marker:
        raise RuntimeError("assets/js/data.js 中未找到 repos 数组")
    start = data_text.find("[", marker.start())
    repos_literal = extract_js_literal(data_text, start)
    site_match = re.search(r'(?<![\w-])site\s*:\s*\{', data_text)
    site_literal = ""
    if site_match:
        site_start = data_text.find("{", site_match.start())
        site_literal = extract_js_literal(data_text, site_start)
    site = {
        "owner": js_string(site_literal, "owner") or "LiueCreater",
        "branch": js_string(site_literal, "branch") or "main",
    }

    repos = []
    for obj in split_top_level_objects(repos_literal):
        name = js_string(obj, "name")
        if not name:
            continue
        repo_url = js_string(obj, "repoUrl") or ""
        owner = site["owner"]
        repo_name = name
        url_match = re.match(r"https?://github\.com/([^/]+)/([^/#?]+)", repo_url)
        if url_match:
            owner = url_match.group(1)
            repo_name = re.sub(r"\.git$", "", url_match.group(2))
        readmes = None
        if js_false(obj, "readme"):
            readmes = []
        else:
            single = js_string(obj, "readme")
            multi = js_string_array(obj, "readme")
            if multi:
                readmes = [value for value in multi if value]
            elif single:
                readmes = [single]
        repos.append(
            {
                "name": name,
                "owner": owner,
                "repo": repo_name,
                "branch": js_string(obj, "branch") or site["branch"],
                "readmes": README_CANDIDATES if readmes is None else readmes,
            }
        )
    return repos


def fetch_text(url: str, timeout: int = 20):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        raw = response.read()
        return raw.decode("utf-8", errors="replace")


def fetch_readme(repo: dict, token: str = ""):
    candidates = repo["readmes"]
    if not candidates:
        return {"status": "disabled", "markdown": "", "file": ""}
    errors = []
    for filename in candidates:
        url = "https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}".format(
            owner=repo["owner"],
            repo=repo["repo"],
            branch=repo["branch"],
            path="/".join(urllib.parse.quote(part) for part in filename.split("/")),
        )
        try:
            markdown = fetch_text(url)
            return {"status": "ok", "markdown": markdown, "file": filename}
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                continue
            errors.append(f"{filename}: HTTP {exc.code}")
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{filename}: {exc}")
    if errors:
        return {"status": "error", "error": "; ".join(errors), "markdown": "", "file": ""}
    return {"status": "missing", "markdown": "", "file": ""}


def main() -> int:
    data_text = DATA_JS.read_text("utf-8")
    repos = parse_repos(data_text)
    previous = {}
    if TARGET.exists():
        try:
            old_doc = json.loads(TARGET.read_text("utf-8"))
            if isinstance(old_doc.get("repos"), dict):
                previous = old_doc["repos"]
        except (OSError, ValueError, AttributeError):
            previous = {}

    now = datetime.now(BEIJING).isoformat(timespec="seconds")
    result = {}
    failures = 0
    for repo in repos:
        entry = fetch_readme(repo)
        if entry["status"] == "error":
            failures += 1
            old = previous.get(repo["name"])
            if isinstance(old, dict) and old.get("markdown"):
                print(f"[warn] {repo['name']} 读取失败，保留上次内容：{entry.get('error')}")
                result[repo["name"]] = old
                continue
            print(f"[warn] {repo['name']} 读取失败：{entry.get('error')}")
            continue
        result[repo["name"]] = {
            "branch": repo["branch"],
            "file": entry['file'],
            "status": entry["status"],
            "fetchedAt": now,
            "markdown": entry["markdown"],
        }
        print(f"{repo['name']}: {entry['status']} {entry['file']} ({len(entry['markdown'])} chars)")

    payload = {
        "schema": 1,
        "timezone": "Asia/Shanghai",
        "updatedAt": now,
        "repos": result,
    }
    content = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    old = TARGET.read_text("utf-8") if TARGET.exists() else ""
    if old != content:
        TARGET.parent.mkdir(parents=True, exist_ok=True)
        TARGET.write_text(content, encoding="utf-8")
        print("已更新 assets/data/readmes.json")
    else:
        print("assets/data/readmes.json 无变化")
    return 1 if failures and not result else 0


if __name__ == "__main__":
    raise SystemExit(main())
