#!/usr/bin/env python3
"""Packs the whole game into one HTML file that opens with a double click.

    python3 tools/build_single_file.py        writes dist/field-of-tiles.html

Handy for sending the game in a chat or an email. Every module, the font and the
Earth map are stored inside the page and linked through its import map. Only
three.js still comes from its CDN, so an internet connection is needed.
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


def replace_once(text, old, new):
    if text.count(old) != 1:
        sys.exit(f"index.html should contain this exactly once: {old}")
    return text.replace(old, new)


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

    html = read("index.html")
    found = re.search(r'<script type="importmap">(.*?)</script>', html, re.S)
    if not found:
        sys.exit("index.html has no import map")
    imports = json.loads(found.group(1))
    for path, source in modules.items():
        code = base64.b64encode(source.encode("utf-8")).decode()
        imports["imports"][f"game/{path}"] = f"data:text/javascript;charset=utf-8;base64,{code}"

    css = CSS_URL.sub(lambda m: f"url({data_url(os.path.normpath(os.path.join('css', m.group(1))))})", read("css/style.css"))
    html = html.replace(found.group(0), f'<script type="importmap">{json.dumps(imports)}</script>')
    html = re.sub(r'<link rel="(?:apple-touch-icon|manifest)"[^>]*>\n', "", html)  # one file cannot go on a home screen
    html = replace_once(html, '<link rel="stylesheet" href="css/style.css">', f"<style>\n{css}</style>")
    html, found = re.subn(rf'<script type="module" src="{ENTRY}"([^>]*)></script>', lambda m: f"<script type=\"module\"{m.group(1)}>import 'game/{ENTRY}';</script>", html)
    if found != 1:
        sys.exit(f"index.html should load {ENTRY} exactly once")

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"{os.path.relpath(OUT, os.getcwd())}: {len(modules)} modules, {os.path.getsize(OUT) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
