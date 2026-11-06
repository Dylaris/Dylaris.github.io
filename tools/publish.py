#!/usr/bin/env python3
"""Publish a Markdown post or Toolbox entry from a JSON description."""

import argparse
import hashlib
import json
import re
import shutil
import subprocess
from datetime import date
from html import escape
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TEMPLATES = Path(__file__).resolve().parent / "templates"
SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class PublishError(Exception):
    pass


def required(data, key):
    value = data.get(key)
    if value is None or value == "":
        raise PublishError(f"Missing required field: {key}")
    return value


def string_list(data, key):
    value = data.get(key, [])
    if value is None:
        return []
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise PublishError(f"{key} must be a list of strings")
    return [item.strip() for item in value if item.strip()]


def optional_text(data, key):
    value = data.get(key)
    return "" if value is None else str(value).strip()


def source_path(config_dir, value, field):
    path = Path(value)
    if not path.is_absolute():
        path = config_dir / path
    path = path.resolve()
    if not path.is_file():
        raise PublishError(f"{field} does not exist: {path}")
    return path


def optional_date(data, key):
    value = data.get(key)
    if value is None or str(value).strip() == "":
        return None
    value = str(value)
    try:
        date.fromisoformat(value)
    except ValueError as error:
        raise PublishError(f"{key} must use YYYY-MM-DD: {value}") from error
    return value


def render_template(name, values):
    text = (TEMPLATES / name).read_text(encoding="utf-8")
    for key, value in values.items():
        text = text.replace(f"{{{{{key}}}}}", escape(str(value), quote=True))
    return text


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def read_manifest(path):
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


def upsert(records, entry, overwrite):
    index = next(
        (position for position, item in enumerate(records) if item["slug"] == entry["slug"]),
        None,
    )
    if index is not None and not overwrite:
        raise PublishError(
            f"{entry['slug']} already exists. Use --overwrite to replace its metadata."
        )

    if index is None:
        records.append(entry)
    else:
        records[index] = entry
    return records


def validate_slug(data):
    slug = required(data, "slug")
    if not SLUG_PATTERN.fullmatch(slug):
        raise PublishError(
            "slug must use lowercase letters, numbers, and single hyphens"
        )
    return slug


def file_hash(path):
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def human_size(size):
    if size < 1024:
        return f"{size} B"
    if size < 1024 * 1024:
        return f"{size / 1024:.1f} KB"
    if size < 1024 * 1024 * 1024:
        return f"{size / (1024 * 1024):.2f} MB"
    return f"{size / (1024 * 1024 * 1024):.2f} GB"


def infer_format(path):
    name = path.name.lower()
    if name.endswith(".tar.gz"):
        return "TAR.GZ"
    formats = {
        ".zip": "ZIP",
        ".7z": "7Z",
        ".py": "PY",
        ".sh": "SH",
        ".exe": "EXE",
        ".tar": "TAR",
        ".tgz": "TGZ",
    }
    return formats.get(path.suffix.lower(), path.suffix.lstrip(".").upper() or "FILE")


def publish_post(data, config_dir, root, overwrite):
    slug = validate_slug(data)
    title = required(data, "title")
    description = optional_text(data, "description")
    content_file = source_path(config_dir, required(data, "content_file"), "content_file")
    category = optional_text(data, "category").lower()
    tags = string_list(data, "tags")
    post_date = optional_date(data, "date")
    updated = optional_date(data, "updated")
    reading_time = data.get("readingTime")
    draft = bool(data.get("draft", False))

    target = root / "posts" / slug
    if target.exists() and not overwrite:
        raise PublishError(f"Post directory already exists: {target}")

    html = render_template(
        "post.html",
        {
            "SLUG": slug,
            "TITLE": title,
            "DESCRIPTION": description,
        },
    )
    entry = {
        "slug": slug,
        "title": title,
        "draft": draft,
    }
    if description:
        entry["description"] = description
    if tags:
        entry["tags"] = tags
    if category:
        entry["category"] = category
    if post_date:
        entry["date"] = post_date
    if updated:
        entry["updated"] = updated
    if reading_time not in (None, ""):
        entry["readingTime"] = int(reading_time)

    manifest = root / "posts" / "index.json"
    records = read_manifest(manifest)
    upsert(records, entry, overwrite)
    records.sort(key=lambda item: str(item.get("date", "")), reverse=True)

    target.mkdir(parents=True, exist_ok=True)
    shutil.copy2(content_file, target / "content.md")
    (target / "index.html").write_text(html, encoding="utf-8")
    write_json(manifest, records)

    return entry, target, manifest


def publish_tool(data, config_dir, root, overwrite):
    slug = validate_slug(data)
    name = required(data, "name")
    description = optional_text(data, "description")
    category = optional_text(data, "category").lower()
    tags = string_list(data, "tags")
    added = optional_date(data, "added")
    updated = optional_date(data, "updated")
    raw_downloads = data.get("downloads")
    if not isinstance(raw_downloads, list) or not raw_downloads:
        raise PublishError("downloads must contain at least one file")

    target = root / "toolbox" / slug
    if target.exists() and not overwrite:
        raise PublishError(f"Tool directory already exists: {target}")

    files_dir = target / "files"
    prepared_files = []
    downloads = []
    for download in raw_downloads:
        source = source_path(config_dir, required(download, "source"), "downloads.source")
        requested_name = Path(
            optional_text(download, "file") or source.name
        ).name
        destination_name = requested_name.lstrip(".")
        if not destination_name:
            raise PublishError(f"Invalid download filename: {requested_name}")
        prepared_files.append((source, files_dir / destination_name))
        download_entry = {
            "file": f"files/{destination_name}",
            "size": human_size(source.stat().st_size),
            "sha256": file_hash(source),
        }
        if "label" in download:
            label = optional_text(download, "label")
            if label:
                download_entry["label"] = label
        else:
            download_entry["label"] = source.name
        if "format" in download:
            format_name = optional_text(download, "format")
            if format_name:
                download_entry["format"] = format_name.upper()
        else:
            download_entry["format"] = infer_format(source)
        optional_download_fields = ("version", "platform", "architecture", "notes")
        for key in optional_download_fields:
            value = optional_text(download, key)
            if value:
                download_entry[key] = value
        filename = optional_text(download, "filename")
        if filename:
            download_entry["filename"] = filename
        elif source.name.startswith("."):
            download_entry["filename"] = source.name
        downloads.append(download_entry)

    html = render_template(
        "tool.html",
        {
            "SLUG": slug,
            "NAME": name,
            "DESCRIPTION": description,
        },
    )
    entry = {
        "slug": slug,
        "name": name,
        "downloads": downloads,
    }
    if description:
        entry["description"] = description
    if tags:
        entry["tags"] = tags
    if category:
        entry["category"] = category
    for key in ("license", "copyright", "website"):
        value = optional_text(data, key)
        if value:
            entry[key] = value
    if added:
        entry["added"] = added
    if updated:
        entry["updated"] = updated

    manifest = root / "toolbox" / "index.json"
    records = read_manifest(manifest)
    upsert(records, entry, overwrite)
    records.sort(
        key=lambda item: str(item.get("updated") or item.get("added") or ""),
        reverse=True,
    )

    files_dir.mkdir(parents=True, exist_ok=True)
    for source, destination in prepared_files:
        shutil.copy2(source, destination)
    (target / "index.html").write_text(html, encoding="utf-8")
    write_json(manifest, records)

    return entry, target, manifest


def deploy(root, paths, entry_type, slug):
    relative_paths = [str(path.relative_to(root)) for path in paths]
    subprocess.run(["git", "add", "--", *relative_paths], cwd=root, check=True)
    staged = subprocess.run(
        ["git", "diff", "--cached", "--quiet"],
        cwd=root,
    )
    if staged.returncode == 0:
        print("No staged changes. Nothing was committed.")
        return

    subprocess.run(
        [
            "git",
            "commit",
            "--only",
            "-m",
            f"publish {entry_type}: {slug}",
            "--",
            *relative_paths,
        ],
        cwd=root,
        check=True,
    )
    subprocess.run(["git", "push"], cwd=root, check=True)


def main():
    parser = argparse.ArgumentParser(
        description="Publish a Markdown post or Toolbox entry from JSON."
    )
    parser.add_argument("config", type=Path, help="Path to the JSON description file")
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="Replace an existing post or tool with the same slug",
    )
    parser.add_argument(
        "--deploy",
        action="store_true",
        help="Commit the generated paths and push them to the current Git remote",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate the input without writing files",
    )
    parser.add_argument(
        "--root",
        type=Path,
        default=ROOT,
        help=argparse.SUPPRESS,
    )
    args = parser.parse_args()

    if args.deploy and args.dry_run:
        parser.error("--deploy cannot be combined with --dry-run")

    config_path = args.config.resolve()
    if not config_path.is_file():
        parser.error(f"Config file does not exist: {config_path}")

    data = json.loads(config_path.read_text(encoding="utf-8"))
    entry_type = required(data, "type")
    root = args.root.resolve()

    if args.dry_run:
        if entry_type == "post":
            validate_slug(data)
            source_path(config_path.parent, required(data, "content_file"), "content_file")
        elif entry_type == "tool":
            validate_slug(data)
            for download in data.get("downloads", []):
                source_path(config_path.parent, required(download, "source"), "downloads.source")
        else:
            raise PublishError("type must be post or tool")
        print(f"Validated {entry_type}: {data['slug']}")
        return

    if entry_type == "post":
        entry, target, manifest = publish_post(
            data, config_path.parent, root, args.overwrite
        )
    elif entry_type == "tool":
        entry, target, manifest = publish_tool(
            data, config_path.parent, root, args.overwrite
        )
    else:
        raise PublishError("type must be post or tool")

    print(f"Published {entry_type}: {entry['slug']}")
    print(f"Page: {target / 'index.html'}")
    print(f"Manifest: {manifest}")

    if args.deploy:
        deploy(root, [target, manifest], entry_type, entry["slug"])


if __name__ == "__main__":
    try:
        main()
    except (PublishError, json.JSONDecodeError) as error:
        raise SystemExit(f"error: {error}")
