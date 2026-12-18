#!/usr/bin/env python3
"""从 AnTools-Plugins 仓库同步插件索引到本站 plugins/。

不跨仓库写权限：AnTools-Plugins 是公开仓库，这里直接读 raw，写自己仓库即可。
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE_OWNER = "LiueCreater"
SOURCE_REPO = "AnTools-Plugins"
SOURCE_BRANCH = "main"
RAW = f"https://raw.githubusercontent.com/{SOURCE_OWNER}/{SOURCE_REPO}/{SOURCE_BRANCH}"
TARGET = ROOT / "plugins"

PKG_RE = re.compile(r"^[a-z][a-z0-9_]*(\.[a-z0-9_-]+)+$")
MAX_INDEX_BYTES = 512 * 1024
MAX_PLUGIN_BYTES = 256 * 1024


def fetch_json(url: str, limit: int, retries: int = 3):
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
            return json.loads(raw.decode("utf-8"))
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return None
            last_error = error
        except (urllib.error.URLError, TimeoutError, ValueError, json.JSONDecodeError) as error:
            last_error = error
        if attempt < retries:
            time.sleep(2 * attempt)
    raise RuntimeError(f"拉取 {url} 失败：{last_error}")


def write_json(path: Path, data) -> bool:
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if path.exists() and path.read_text("utf-8") == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


def main() -> int:
    index = fetch_json(f"{RAW}/index.json", MAX_INDEX_BYTES)
    if index is None:
        print(f"::warning::{SOURCE_REPO} 还没有 index.json，保留现有插件数据")
        return 0
    if not isinstance(index, list):
        print("::error::index.json 不是数组", file=sys.stderr)
        return 1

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
    keep = {"index.json"}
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

    for path in changed:
        print(f"  - {path}")
    print(f"插件 {len(ready)} 个，变更 {len(changed)} 项")
    return 0


if __name__ == "__main__":
    sys.exit(main())