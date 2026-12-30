#!/usr/bin/env python3
"""Convert local file bytes to Markdown with Microsoft MarkItDown.

Reads the file from stdin. Never converts URIs (no SSRF). Plugins stay off.
"""

from __future__ import annotations

import argparse
import sys
from io import BytesIO


def _filename(raw: str) -> str:
    name = raw.replace("\\", "/").split("/")[-1].strip()
    if not name or name in {".", ".."} or ".." in name:
        raise ValueError("invalid filename")
    return name


def _convert(data: bytes, name: str) -> str:
    try:
        from markitdown import MarkItDown
    except ImportError as exc:
        raise SystemExit(
            "markitdown is not installed. Run: pip install -r mcp/python/requirements.txt"
        ) from exc

    md = MarkItDown(enable_plugins=False)
    ext = ""
    if "." in name:
        ext = "." + name.rsplit(".", 1)[-1].lower()
    stream = BytesIO(data)
    result = None
    try:
        from markitdown import StreamInfo

        result = md.convert_stream(stream, stream_info=StreamInfo(extension=ext, filename=name))
    except Exception:
        stream.seek(0)
        try:
            result = md.convert_stream(stream, file_extension=ext)
        except TypeError:
            stream.seek(0)
            result = md.convert_stream(stream)
    text = (getattr(result, "markdown", None) or str(result) or "").strip()
    return text


def main() -> int:
    parser = argparse.ArgumentParser(description="Ainiconva MarkItDown stdin converter")
    parser.add_argument("--name", required=True, help="Original filename with extension")
    args = parser.parse_args()
    try:
        name = _filename(args.name)
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    data = sys.stdin.buffer.read()
    if not data:
        print("empty input", file=sys.stderr)
        return 2
    try:
        text = _convert(data, name)
    except SystemExit:
        raise
    except Exception as exc:
        print(f"markitdown failed: {exc}", file=sys.stderr)
        return 1
    sys.stdout.write(text)
    if text and not text.endswith("\n"):
        sys.stdout.write("\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
