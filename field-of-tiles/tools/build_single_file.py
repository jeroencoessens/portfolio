#!/usr/bin/env python3
"""Packs the whole game into one HTML file that opens with a double click, for a chat or an email.

    python3 tools/build_single_file.py        writes dist/field-of-tiles.html

Only three.js still comes from its CDN, so an internet connection is needed.
"""
import base64
import json
import mimetypes
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "field-of-tiles.html")
ENTRY = "js/main.js"
ENTRY_TAG = re.compile(rf'<script type="module" src="{ENTRY}"([^>]*)></script>')
IMPORT_MAP = re.compile(r'<script type="importmap">(.*?)</script>', re.S)
STYLE = re.compile(r'<link rel="stylesheet" href="([^"]+)">')
HOME_SCREEN = re.compile(r'<link rel="(?:apple-touch-icon|manifest)"[^>]*>\n')
IMPORT = re.compile(r"""(\bfrom\s+|\bimport\s+)(['"])(\.{1,2}/[^'"]+)\2""")
ASSET = re.compile(r"""(['"])(assets/[\w./-]+)\1""")
CSS_URL = re.compile(r"""url\(['"]?(?!data:)([^'")]+)['"]?\)""")


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


def data_url(path):
    kind = {".ttf": "font/ttf"}.get(os.path.splitext(path)[1]) or mimetypes.guess_type(path)[0]
    with open(os.path.join(ROOT, path), "rb") as f:
        return f"data:{kind};base64,{base64.b64encode(f.read()).decode()}"


def style(path):
    folder = os.path.dirname(path)
    css = CSS_URL.sub(lambda m: f"url({data_url(os.path.normpath(os.path.join(folder, m.group(1))))})", read(path))
    return f"<style>\n{css}</style>"


def collect(path, modules):
    """Follow the imports and give every module a name that works from inside the page."""
    if path in modules:
        return
    modules[path] = None  # marks it as visited, modules may import each other

    def rename(match):
        target = os.path.normpath(os.path.join(os.path.dirname(path), match.group(3))).replace(os.sep, "/")
        collect(target, modules)
        return f"{match.group(1)}'game/{target}'"

    source = IMPORT.sub(rename, read(path))
    modules[path] = ASSET.sub(lambda m: f"'{data_url(m.group(2))}'", source)


def main():
    modules = {}
    collect(ENTRY, modules)

    html = HOME_SCREEN.sub("", read("index.html"))  # one file cannot go on a home screen
    if len(ENTRY_TAG.findall(html)) != 1 or len(IMPORT_MAP.findall(html)) != 1:
        sys.exit(f"index.html should have one import map and load {ENTRY} once")
    imports = json.loads(IMPORT_MAP.search(html).group(1))
    for path, source in modules.items():
        code = base64.b64encode(source.encode("utf-8")).decode()
        imports["imports"][f"game/{path}"] = f"data:text/javascript;charset=utf-8;base64,{code}"
    html = IMPORT_MAP.sub(lambda m: f'<script type="importmap">{json.dumps(imports)}</script>', html)
    html = STYLE.sub(lambda m: style(m.group(1)), html)
    html = ENTRY_TAG.sub(lambda m: f"<script type=\"module\"{m.group(1)}>import 'game/{ENTRY}';</script>", html)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"{os.path.relpath(OUT, os.getcwd())}: {len(modules)} modules, {os.path.getsize(OUT) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
