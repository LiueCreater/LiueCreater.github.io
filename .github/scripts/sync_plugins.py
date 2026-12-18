#!/usr/bin/env python3
"""从 AnTools-Plugins 同步插件索引，并从 AnTools-Harness 同步最新发行版到本站 plugins/。

不跨仓库写权限：两个源仓库都是公开仓库，这里直接读 raw / Atom，
写自己仓库即可。数据落到本站后，页面运行时只读本站自己的 JSON。
"""

from __future__ import annotations

import html
import json
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE_OWNER = "LiueCreater"
SOURCE_REPO = "AnTools-Plugins"
SOURCE_BRANCH = "main"
RAW = f"https://raw.githubusercontent.com/{SOURCE_OWNER}/{SOURCE_REPO}/{SOURCE_BRANCH}"

HARNESS_OWNER = "LiueCreater"
HARNESS_REPO = "AnTools-Harness"
HARNESS_BRANCH = "main"
HARNESS_RAW = f"https://raw.githubusercontent.com/{HARNESS_OWNER}/{HARNESS_REPO}/{HARNESS_BRANCH}"
HARNESS_RELEASES_ATOM = f"https://github.com/{HARNESS_OWNER}/{HARNESS_REPO}/releases.atom"
RELEASE_LIMIT = 3

TARGET = ROOT / "plugins"

PKG_RE = re.compile(r"^[a-z][a-z0-9_]*(\.[a-z0-9_-]+)+$")
MAX_INDEX_BYTES = 512 * 1024
MAX_PLUGIN_BYTES = 256 * 1024
MAX_RELEASE_FEED_BYTES = 2 * 1024 * 1024


def fetch_bytes(url: str, limit: int, retries: int = 3) -> bytes | None:
    last_error = None
    for attempt in range(1, retries + 1):
        request = urllib.request.Request(
            url,
            headers={
                "User-Agent": "LiueCreater.github.io-sync-plugins",
                "Cache-Control": "no-cache",
                "Pragma": "no-cache",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                raw = response.read(limit + 1)
            if len(raw) > limit:
                raise ValueError(f"{url} 超过 {limit} 字节上限")
            return raw
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return None
            last_error = error
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            last_error = error
        if attempt < retries:
            time.sleep(2 * attempt)
    raise RuntimeError(f"拉取 {url} 失败：{last_error}")


def fetch_text(url: str, limit: int) -> str | None:
    raw = fetch_bytes(url, limit)
    if raw is None:
        return None
    return raw.decode("utf-8", "replace")


def fetch_json(url: str, limit: int):
    text = fetch_text(url, limit)
    if text is None:
        return None
    return json.loads(text)


def write_json(path: Path, data) -> bool:
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if path.exists() and path.read_text("utf-8") == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


# ---------- 插件索引同步 ----------

def sync_plugins() -> list[str]:
    index = fetch_json(f"{RAW}/index.json", MAX_INDEX_BYTES)
    if index is None:
        print(f"::warning::{SOURCE_REPO} 还没有 index.json，保留现有插件数据")
        return []
    if not isinstance(index, list):
        raise ValueError("index.json 不是数组")

    entries = []
    seen = set()
    for item in index:
        if not isinstance(item, dict):
            print(f"::warning::index.json 里有非对象条目，已跳过：{item!r}")
            continue
        package = str(item.get("package") or "").strip()
        if not PKG_RE.match(package) or len(package) > 60:
            print(f"::warning::包名不合规，已跳过：{package!r}")
            continue
        if package in seen:
            continue
        seen.add(package)
        entries.append(
            {
                "name": str(item.get("name") or ""),
                "author": str(item.get("author") or ""),
                "package": package,
            }
        )

    changed: list[str] = []
    keep = set()
    ready: list[dict] = []

    for entry in entries:
        package = entry["package"]
        detail = fetch_json(f"{RAW}/{package}/plugin.json", MAX_PLUGIN_BYTES)
        if not isinstance(detail, dict):
            print(f"::warning::{package} 缺少 plugin.json，已跳过")
            continue
        if detail.get("package") != package:
            print(f"::warning::{package}/plugin.json 的 package 字段不一致，已跳过")
            continue
        ready.append(entry)
        keep.add(package)
        if write_json(TARGET / package / "plugin.json", detail):
            changed.append(f"plugins/{package}/plugin.json")
        print(f"读取 {package} {detail.get('version', '?')}（{len(detail.get('versions') or [])} 个版本）")

    if write_json(TARGET / "index.json", ready):
        changed.append("plugins/index.json")

    if TARGET.exists():
        for child in sorted(TARGET.iterdir()):
            if child.is_dir() and child.name not in keep:
                for leftover in sorted(child.rglob("*"), reverse=True):
                    if leftover.is_file():
                        leftover.unlink()
                    elif leftover.is_dir():
                        leftover.rmdir()
                child.rmdir()
                changed.append(f"删除 plugins/{child.name}/")

    print(f"插件 {len(ready)} 个")
    return changed


# ---------- Harness 发行版同步 ----------

def strip_html(value: str) -> list[str]:
    """把 Release 正文 HTML 拆成可读的纯文本行。"""
    value = re.sub(r"(?is)<(script|style)\b.*?</\1>", "", value)
    value = re.sub(r"(?i)<br\s*/?>", "\n", value)
    value = re.sub(r"(?i)</(p|div|h[1-6]|li|tr|pre|blockquote)>", "\n", value)
    value = re.sub(r"(?i)<li[^>]*>", "· ", value)
    value = re.sub(r"(?s)<[^>]+>", "", value)
    value = html.unescape(value).replace("\xa0", " ")
    lines = []
    for raw in value.splitlines():
        line = re.sub(r"[ \t]+", " ", raw).strip()
        if line:
            lines.append(line)
    return lines


def summarize_release_lines(lines: list[str], limit: int = 200) -> str:
    skip = re.compile(
        r"^(交付说明|AnTools Harness v|版本名?[：:]|日期[：:]|SDK[：:]|文档[：:]|"
        r"APK[：:]|源码[：:]|签名[：:]|minSdk|sha256|根因|问题报告里的判断)",
        re.IGNORECASE,
    )
    picked: list[str] = []
    for line in lines:
        if skip.match(line) or len(line) < 8:
            continue
        # 跳过纯小标题（没有句读且很短），以及章节序号标题
        if len(line) <= 12 and not re.search(r"[：:，,。；;]", line):
            continue
        if re.match(r"^[一二三四五六七八九十]+、", line) and len(line) <= 18:
            continue
        if picked and not picked[-1].endswith(("：", ":")):
            break
        picked.append(line)
        if len(picked) >= 2:
            break
    if not picked:
        return ""
    text = " ".join(picked)
    text = re.sub(r"^[一二三四五六七八九十]+、\s*", "", text)
    if len(text) > limit:
        text = text[: limit - 1].rstrip() + "…"
    return text

def parse_atom(feed: str) -> dict[str, dict]:
    ns = {"a": "http://www.w3.org/2005/Atom"}
    root = ET.fromstring(feed)
    entries: dict[str, dict] = {}
    for entry in root.findall("a:entry", ns):
        link = entry.find("a:link", ns)
        url = link.get("href") if link is not None else ""
        tag = url.rstrip("/").rsplit("/", 1)[-1] if url else ""
        content = entry.findtext("a:content", namespaces=ns) or ""
        entries[tag] = {
            "title": (entry.findtext("a:title", namespaces=ns) or "").strip(),
            "publishedAt": (entry.findtext("a:updated", namespaces=ns) or "").strip(),
            "url": url,
            "lines": strip_html(content),
        }
    return entries


def parse_tsv(text: str) -> dict[str, dict]:
    rows: dict[str, dict] = {}
    for line in text.splitlines():
        if not line.strip() or "\t" not in line:
            continue
        cols = [c.strip() for c in line.split("\t")]
        if cols[0].lower() in {"tag", "name", "version"}:
            continue
        tag = cols[0]
        rows[tag] = {
            "apkName": cols[1] if len(cols) > 1 else "",
            "apkUrl": cols[2] if len(cols) > 2 else "",
            "sourceName": cols[3] if len(cols) > 3 else "",
            "sourceUrl": cols[4] if len(cols) > 4 else "",
            "docUrl": cols[5] if len(cols) > 5 else "",
        }
    return rows


def sync_releases() -> list[str]:
    versions = fetch_json(f"{HARNESS_RAW}/versions.json", MAX_INDEX_BYTES)
    if not isinstance(versions, dict) or not isinstance(versions.get("releases"), list):
        print(f"::warning::{HARNESS_REPO} 缺少可用的 versions.json，保留现有发行版数据")
        return []

    rows: dict[str, dict] = {}
    tsv_text = fetch_text(f"{HARNESS_RAW}/versions.tsv", MAX_INDEX_BYTES)
    if tsv_text:
        rows = parse_tsv(tsv_text)

    atom_entries: dict[str, dict] = {}
    feed = fetch_text(HARNESS_RELEASES_ATOM, MAX_RELEASE_FEED_BYTES)
    if feed:
        try:
            atom_entries = parse_atom(feed)
        except ET.ParseError as error:
            print(f"::warning::解析 releases.atom 失败：{error}")

    raw_releases = [r for r in versions["releases"] if isinstance(r, dict) and r.get("name")]
    raw_releases.sort(key=lambda r: int(r.get("order") or 0), reverse=True)
    latest_three = raw_releases[:RELEASE_LIMIT]

    releases = []
    for item in latest_three:
        tag = str(item["name"])
        entry = atom_entries.get(tag, {})
        row = rows.get(tag, {})
        lines = entry.get("lines") or []
        releases.append(
            {
                "tag": tag,
                "name": str(item.get("name") or ""),
                "code": item.get("code"),
                "title": entry.get("title") or f"AnTools Harness {tag}",
                "publishedAt": entry.get("publishedAt") or "",
                "releaseUrl": entry.get("url")
                or f"https://github.com/{HARNESS_OWNER}/{HARNESS_REPO}/releases/tag/{tag}",
                "apkName": row.get("apkName") or item.get("apk") or "",
                "apkUrl": row.get("apkUrl") or item.get("apkUrl") or "",
                "sourceName": row.get("sourceName") or "",
                "sourceUrl": row.get("sourceUrl") or "",
                "docUrl": row.get("docUrl") or "",
                "summary": summarize_release_lines(lines),
            }
        )

    payload = {
        "schema": 1,
        "source": f"{HARNESS_OWNER}/{HARNESS_REPO}",
        "updatedAt": releases[0]["publishedAt"] if releases else "",
        "latest": versions.get("latest") or ({"name": releases[0]["tag"], "code": releases[0]["code"]} if releases else None),
        "releases": releases,
    }
    changed: list[str] = []
    if write_json(TARGET / "releases.json", payload):
        changed.append("plugins/releases.json")
    print(f"Harness 最新发行版 {len(releases)} 个（{', '.join(r['tag'] for r in releases)}）")
    return changed


def main() -> int:
    changed: list[str] = []
    try:
        changed.extend(sync_plugins())
    except (ValueError, json.JSONDecodeError, RuntimeError) as error:
        print(f"::error::同步插件失败：{error}", file=sys.stderr)
        return 1
    try:
        changed.extend(sync_releases())
    except (ValueError, json.JSONDecodeError, RuntimeError) as error:
        print(f"::warning::同步 Harness 发行版失败：{error}")

    for path in changed:
        print(f"  - {path}")
    print(f"变更 {len(changed)} 项")
    return 0


if __name__ == "__main__":
    sys.exit(main())
