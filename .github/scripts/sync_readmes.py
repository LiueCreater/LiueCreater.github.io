#!/usr/bin/env python3
"""同步仓库详情页所需的 README 内容到 assets/data/readmes.json。

README 由 Actions 在服务端读取并写入本站，页面只从同源 GitHub Pages 加载，
避免浏览器直接访问 raw.githubusercontent.com 时遇到的 CORS / DNS / 网络问题。
仓库列表、分支与 README 路径从 assets/js/data.js 的 repos 数组读取。
"""

from __future__ import annotations

import hashlib
import html
import json
import posixpath
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_JS = ROOT / "assets" / "js" / "data.js"
TARGET = ROOT / "assets" / "data" / "readmes.json"
ASSETS_ROOT = ROOT / "assets" / "data" / "readme-assets"
BEIJING = timezone(timedelta(hours=8))
README_CANDIDATES = ["README.md", "readme.md", "README", "README.markdown", "readme.markdown"]
USER_AGENT = "LiueCreater.github.io-readme-sync"
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_IMAGES_PER_REPO = 60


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


def fetch_bytes(url: str, max_bytes: int, timeout: int = 30):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        length = response.headers.get("Content-Length")
        if length and length.isdigit() and int(length) > max_bytes:
            raise ValueError(f"文件过大：{length} bytes")
        data = response.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise ValueError(f"文件超过 {max_bytes} bytes 上限")
        return data


def strip_markdown_code(markdown: str) -> str:
    """去掉围栏代码块与行内代码，避免把示例里的图片路径当成真实资源。"""
    text = re.sub(r"```.*?```", "", markdown, flags=re.S)
    text = re.sub(r"~~~.*?~~~", "", text, flags=re.S)
    text = re.sub(r"`[^`\n]*`", "", text)
    return text


def extract_image_sources(markdown: str):
    """提取 Markdown / HTML 中引用的图片地址（保持出现顺序并去重）。"""
    text = strip_markdown_code(markdown)
    references = {}
    for match in re.finditer(r"^\s*\[([^\]]+)\]:\s*<?([^\s>]+)>?", text, flags=re.M):
        references[match.group(1).strip().lower()] = html.unescape(match.group(2).strip())

    sources = []

    def add(value: str):
        value = html.unescape(str(value or "").strip())
        if value.startswith("<") and value.endswith(">"):
            value = value[1:-1].strip()
        if not value or value.startswith(("data:", "blob:", "#")):
            return
        if value not in sources:
            sources.append(value)

    for match in re.finditer(r"!\[[^\]]*\]\(\s*(<[^>]+>|[^\s)]+)(?:\s+[\"'(][^)]*)?\)", text):
        add(match.group(1))
    for match in re.finditer(r"!\[[^\]]*\]\[([^\]]*)\]", text):
        key = (match.group(1) or "").strip().lower()
        if key in references:
            add(references[key])
    for match in re.finditer(r"<img\b[^>]*?\bsrc\s*=\s*[\"']([^\"']+)[\"']", text, flags=re.I):
        add(match.group(1))
    for match in re.finditer(r"<source\b[^>]*?\bsrcset\s*=\s*[\"']([^\"']+)[\"']", text, flags=re.I):
        for part in match.group(1).split(","):
            candidate = part.strip().split(" ")[0]
            if candidate:
                add(candidate)
    return sources


def safe_segment(segment: str) -> str:
    """把资源路径片段收敛为可安全写入站点的文件名，异常字符追加短哈希避免冲突。"""
    if re.fullmatch(r"[\w.()\-\[\] ]+", segment, flags=re.UNICODE) and segment not in (".", ".."):
        return segment
    cleaned = re.sub(r"[^\w.()\-\[\] ]+", "_", segment, flags=re.UNICODE).strip(" .") or "asset"
    digest = hashlib.sha1(segment.encode("utf-8")).hexdigest()[:8]
    stem, ext = posixpath.splitext(cleaned)
    return f"{stem}-{digest}{ext}"


def clean_relative_path(path: str):
    segments = []
    for segment in str(path).replace("\\", "/").split("/"):
        if segment in ("", "."):
            continue
        if segment == "..":
            if segments:
                segments.pop()
            else:
                return None
            continue
        segments.append(safe_segment(segment))
    return "/".join(segments) if segments else None


def local_asset_path(src: str, owner: str, repo: str, branch: str):
    """把 README 中的图片地址映射为站内 assets/data/readme-assets/<repo>/ 下的相对路径。"""
    raw = html.unescape(src).strip().strip("<>")
    if raw.startswith("//"):
        raw = "https:" + raw
    if re.match(r"^[a-z][a-z0-9+.-]*:", raw, flags=re.I):
        url = urllib.parse.urlsplit(raw)
        if url.scheme.lower() in ("http", "https") and (url.hostname or "").lower() == "raw.githubusercontent.com":
            prefix = f"{owner}/{repo}/{branch}/"
            path = url.path.lstrip("/")
            if path.startswith(prefix):
                return clean_relative_path(path[len(prefix) :])
        host = re.sub(r"[^A-Za-z0-9._-]+", "_", (url.hostname or "external")).lower()
        basename = posixpath.basename(urllib.parse.unquote(url.path)) or "image"
        stem, ext = posixpath.splitext(basename)
        digest = hashlib.sha1(raw.encode("utf-8")).hexdigest()[:10]
        return posixpath.join("_external", host, f"{safe_segment(stem)}-{digest}{safe_segment(ext)}")
    path = urllib.parse.unquote(urllib.parse.urlsplit(raw).path)
    if path.startswith("/"):
        return posixpath.join("_root", clean_relative_path(path.lstrip("/")) or "asset")
    return clean_relative_path(path)


def resolve_asset_url(src: str, raw_doc_base: str) -> str:
    raw = html.unescape(src).strip().strip("<>")
    if raw.startswith("//"):
        raw = "https:" + raw
    if not re.match(r"^https?://", raw, flags=re.I):
        raw = urllib.parse.urljoin(raw_doc_base, raw)
    parts = urllib.parse.urlsplit(raw)
    path = urllib.parse.quote(urllib.parse.unquote(parts.path), safe="/:@!$&'()*+,;=-._~")
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, path, parts.query, parts.fragment))


def image_key_variants(src: str):
    """页面侧可能拿到原始写法、解码后写法、去掉 ./ 或 ?query/#hash 的写法，统一生成映射键。"""
    raw = html.unescape(src).strip().strip("<>")
    variants = [raw]
    decoded = urllib.parse.unquote(raw)
    variants.append(decoded)
    for value in (raw, decoded):
        without_query = value.split("#", 1)[0].split("?", 1)[0]
        variants.append(without_query)
        for candidate in (value, without_query):
            if candidate.startswith("./"):
                variants.append(candidate[2:])
    seen = set()
    result = []
    for value in variants:
        if value and value not in seen:
            seen.add(value)
            result.append(value)
    return result


def write_if_changed(path: Path, data: bytes) -> bool:
    try:
        if path.exists() and path.read_bytes() == data:
            return False
    except OSError:
        pass
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return True


def sync_repo_images(repo: dict, markdown: str, filename: str, previous_entry=None):
    """下载 README 引用的图片到站点本地，返回 {原引用: 站内相对路径}，并清理已不再引用的旧资源。"""
    owner, repo_name, branch = repo["owner"], repo["repo"], repo["branch"]
    raw_prefix = f"https://raw.githubusercontent.com/{owner}/{repo_name}/{branch}/"
    readme_dir = posixpath.dirname(filename)
    raw_doc_base = raw_prefix + (
        "/".join(urllib.parse.quote(part) for part in readme_dir.split("/")) + "/" if readme_dir else ""
    )
    repo_dir_name = re.sub(r"[^\w.\-]+", "_", repo["name"]) or "repo"
    repo_dir = ASSETS_ROOT / repo_dir_name
    previous_images = {}
    if isinstance(previous_entry, dict) and isinstance(previous_entry.get("images"), dict):
        previous_images = previous_entry["images"]

    images = {}
    desired = set()
    changed = 0
    written = 0
    sources = extract_image_sources(markdown)
    for src in sources[:MAX_IMAGES_PER_REPO]:
        relative = local_asset_path(src, owner, repo_name, branch)
        if not relative:
            print(f"  [warn] {repo['name']} 跳过无法映射的图片：{src}")
            continue
        dest = (repo_dir / relative).resolve()
        try:
            dest.relative_to(repo_dir.resolve())
        except ValueError:
            print(f"  [warn] {repo['name']} 跳过越界路径：{src}")
            continue
        site_relative = dest.relative_to(ROOT.resolve()).as_posix()
        url = resolve_asset_url(src, raw_doc_base)
        data = None
        try:
            data = fetch_bytes(url, MAX_IMAGE_BYTES)
        except Exception as exc:  # noqa: BLE001
            fallback = previous_images.get(src)
            fallback_path = (ROOT / fallback).resolve() if isinstance(fallback, str) else None
            if fallback_path and fallback_path.exists():
                images[src] = fallback
                for key in image_key_variants(src):
                    images[key] = fallback
                desired.add(fallback_path)
                print(f"  [warn] {repo['name']} 图片下载失败，保留旧文件 {src}: {exc}")
                continue
            print(f"  [warn] {repo['name']} 图片下载失败，跳过 {src}: {exc}")
            continue
        if not data:
            print(f"  [warn] {repo['name']} 图片内容为空，跳过 {src}")
            continue
        if data[:32].lstrip().lower().startswith((b"<!doctype", b"<html")):
            print(f"  [warn] {repo['name']} 图片返回了 HTML 页面，跳过 {src}")
            continue
        if write_if_changed(dest, data):
            written += 1
        desired.add(dest)
        for key in image_key_variants(src):
            images[key] = site_relative
        changed += len(data)

    if repo_dir.exists():
        for path in sorted(repo_dir.rglob("*"), reverse=True):
            if path.is_file():
                if path.resolve() not in desired:
                    path.unlink()
            elif path.is_dir():
                try:
                    path.rmdir()
                except OSError:
                    pass
        try:
            repo_dir.rmdir()
        except OSError:
            pass

    if sources:
        print(
            f"  {repo['name']}: {len([s for s in sources if s in images])}/{len(sources)} 张 README 图片已本地化"
            f"（下载 {changed} bytes，写入 {written} 个文件）"
        )
    return images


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
        old_entry = previous.get(repo["name"])
        images = sync_repo_images(repo, entry.get("markdown", ""), entry.get("file", ""), old_entry)
        record = {
            "branch": repo["branch"],
            "file": entry['file'],
            "status": entry["status"],
            "fetchedAt": now,
            "markdown": entry["markdown"],
        }
        if images:
            record["images"] = images
        result[repo["name"]] = record
        print(f"{repo['name']}: {entry['status']} {entry['file']} ({len(entry['markdown'])} chars)")

    if ASSETS_ROOT.exists():
        active_dirs = {re.sub(r"[^\w.\-]+", "_", name) or "repo" for name in result}
        for path in ASSETS_ROOT.iterdir():
            if path.is_dir() and path.name not in active_dirs:
                for child in sorted(path.rglob("*"), reverse=True):
                    if child.is_file():
                        child.unlink()
                    else:
                        try:
                            child.rmdir()
                        except OSError:
                            pass
                try:
                    path.rmdir()
                except OSError:
                    pass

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
