#!/usr/bin/env python3
"""Local dev server for GeoSpotter: serves the portfolio root with caching off.

`python3 -m http.server` sends no cache headers, so browsers keep old copies of
the JavaScript modules for a while after you edit them (you test stale code).
This one adds `Cache-Control: no-store`.

    python3 GeoSpotter/tools/serve.py          # from the portfolio root, port 8000
    python3 GeoSpotter/tools/serve.py 8123     # another port

Then open http://localhost:8000/GeoSpotter/?sim=1&debug=1

It also accepts PUT for two things, and nothing else: GeoSpotter/tools/golden/<name>.json, so
tools/golden.html can save the expected outputs of the core rules, and
GeoSpotter/tools/species-library.html, the library of species as one file (tools/species.js:
an agent can't use the download button; move it out of the repository again). It only listens
on 127.0.0.1.
"""
import functools
import http.server
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]  # portfolio root (…/GeoSpotter/tools/serve.py)
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


SAVED = re.compile(r"^/GeoSpotter/tools/(golden/[a-z][a-zA-Z0-9-]*\.json|species-library\.html)$")
MOST_BYTES = {"json": 4_000_000, "html": 30_000_000}


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_PUT(self):
        """Save a golden output (only JSON) or the library of species."""
        match = SAVED.match(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        kind = self.path.rsplit(".", 1)[-1]
        if not match or not 0 < length <= MOST_BYTES[kind]:
            return self.send_error(403, "Only a golden output or the library of species can be saved")
        body = self.rfile.read(length)
        if kind == "json":
            try:
                json.loads(body)
            except ValueError:
                return self.send_error(400, "Not JSON")
        target = ROOT / "GeoSpotter" / "tools" / match.group(1)
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(body)
        self.send_response(204)
        self.end_headers()


handler = functools.partial(NoCacheHandler, directory=str(ROOT))
with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as httpd:
    print(f"Serving {ROOT} at http://localhost:{PORT}/GeoSpotter/?sim=1&debug=1 (no caching)")
    httpd.serve_forever()
