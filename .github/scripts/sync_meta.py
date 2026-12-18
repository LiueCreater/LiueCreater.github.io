#!/usr/bin/env python3
"""根据本站已同步的 plugins/ 与 bookslist/ 生成 assets/js/site-auto.js。

页面通过 data.js 中的 {{...}} 占位符读取这里的数据，因此 AnTools Harness
发行版、AnTools 插件、PersonalFiction 书架更新后，首页统计与仓库介绍会随
同步工作流自动变化，不需要再手动修改站点代码。
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PLUGINS_DIR = ROOT / "plugins"
BOOKS_DIR = ROOT / "bookslist"
TARGET = ROOT / "assets" / "js" / "site-auto.js"
BEIJING = timezone(timedelta(hours=8))


def load_json(path: Path, default):
    try:
        data = json.loads(path.read_text("utf-8"))
    except (OSError, ValueError):
        return default
    return data


def parse_time(value):
    if not isinstance(value, str) or not value.strip():
        return None
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=BEIJING)
    return parsed


def beijing_date(value):
    parsed = value if isinstance(value, datetime) else parse_time(value)
    if parsed is None:
        return ""
    return parsed.astimezone(BEIJING).strftime("%Y-%m-%d")


def max_time(values):
    parsed = [value for value in values if isinstance(value, datetime)]
    return max(parsed) if parsed else None


def join_names(values, fallback="暂无"):
    items = [str(value).strip() for value in values if str(value).strip()]
    return "、".join(items) if items else fallback


def plugin_stats():
    index = load_json(PLUGINS_DIR / "index.json", [])
    if not isinstance(index, list):
        index = []

    entries = []
    version_count = 0
    all_times = []

    for item in index:
        if not isinstance(item, dict):
            continue
        package = str(item.get("package") or "").strip()
        if not package:
            continue
        detail = load_json(PLUGINS_DIR / package / "plugin.json", {})
        if not isinstance(detail, dict):
            detail = {}
        versions = detail.get("versions") if isinstance(detail.get("versions"), list) else []
        versions_count = len(versions) or (1 if detail.get("version") else 0)
        version_count += versions_count

        times = [parse_time(detail.get("updatetime")), parse_time(detail.get("uploadtime"))]
        for version in versions:
            if isinstance(version, dict):
                times.append(parse_time(version.get("updatetime")))
        latest_time = max_time(times)
        if latest_time:
            all_times.append(latest_time)

        entries.append(
            {
                "name": str(detail.get("name") or item.get("name") or package).strip(),
                "version": str(detail.get("version") or "").strip(),
                "time": latest_time,
            }
        )

    latest_plugin = max(entries, key=lambda entry: entry["time"] or datetime.min.replace(tzinfo=timezone.utc)) if entries else None
    updated = max_time(all_times)
    latest_label = ""
    if latest_plugin:
        latest_label = latest_plugin["name"] + (" v" + latest_plugin["version"] if latest_plugin["version"] else "")

    return {
        "count": len(entries),
        "versions": version_count,
        "names": join_names(entry["name"] for entry in entries),
        "updatedAt": beijing_date(updated) or "—",
        "latestLabel": latest_label or "暂无",
    }


def release_stats():
    payload = load_json(PLUGINS_DIR / "releases.json", {})
    if not isinstance(payload, dict):
        payload = {}
    releases = payload.get("releases") if isinstance(payload.get("releases"), list) else []
    latest = payload.get("latest") if isinstance(payload.get("latest"), dict) else {}
    first = releases[0] if releases and isinstance(releases[0], dict) else {}

    latest_name = str(latest.get("name") or first.get("tag") or "").strip()
    latest_code = latest.get("code")
    if latest_code is None:
        latest_code = first.get("code")
    published = first.get("publishedAt") or payload.get("updatedAt")
    latest_date = beijing_date(published)

    return {
        "count": len(releases),
        "latest": latest_name or "暂无",
        "latestCode": latest_code if latest_code is not None else "—",
        "latestDate": latest_date or "—",
        "updatedAt": latest_date or "—",
    }


def book_stats():
    dirs_doc = load_json(BOOKS_DIR / "bookdirs.json", {})
    directories = dirs_doc.get("directories") if isinstance(dirs_doc, dict) else []
    if not isinstance(directories, list):
        directories = []
    directories = [str(name).strip() for name in directories if str(name).strip()]

    total = 0
    months = []
    formats = set()
    times = []

    for path in sorted(BOOKS_DIR.glob("List*.json")):
        doc = load_json(path, {})
        if not isinstance(doc, dict):
            continue
        match = re.search(r"List(\d{4})(\d{2})\.json$", path.name)
        month = str(doc.get("month") or (f"{match.group(1)}-{match.group(2)}" if match else "")).strip()
        if re.match(r"^\d{4}-\d{2}$", month):
            months.append(month)
        items = doc.get("items") if isinstance(doc.get("items"), list) else []
        for item in items:
            if not isinstance(item, dict):
                continue
            total += 1
            filename = str(item.get("filename") or item.get("location") or "")
            if "." in filename:
                formats.add(filename.rsplit(".", 1)[-1].lower())
            times.append(parse_time(item.get("updatetime")))
            times.append(parse_time(item.get("uploadtime")))

    latest_month = max(months) if months else ""
    earliest_month = min(months) if months else ""
    latest_label = ""
    if latest_month:
        year, month_num = latest_month.split("-")
        latest_label = f"{year} 年 {int(month_num)} 月"
    updated = max_time(times)

    return {
        "total": total,
        "directories": len(directories),
        "directoryNames": join_names(directories),
        "latestMonth": latest_month or "—",
        "latestMonthLabel": latest_label or "暂无",
        "earliestMonth": earliest_month or "",
        "updatedAt": beijing_date(updated) or "—",
        "formats": join_names(sorted(formats)),
    }


def build():
    return {
        "schema": 1,
        "plugins": plugin_stats(),
        "releases": release_stats(),
        "books": book_stats(),
    }


def main() -> int:
    payload = build()
    content = (
        "/* 此文件由 .github/scripts/sync_meta.py 根据本站 plugins/ 与 bookslist/ 自动生成，请勿手动修改。 */\n"
        "window.SITE_AUTO = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n"
    )
    old = TARGET.read_text("utf-8") if TARGET.exists() else ""
    if old != content:
        TARGET.parent.mkdir(parents=True, exist_ok=True)
        TARGET.write_text(content, encoding="utf-8")
        print("已更新 assets/js/site-auto.js")
    else:
        print("assets/js/site-auto.js 无变化")
    print(
        "插件 %s 个 / %s 个版本；书架 %s 本；最新发行版 %s"
        % (
            payload["plugins"]["count"],
            payload["plugins"]["versions"],
            payload["books"]["total"],
            payload["releases"]["latest"],
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())