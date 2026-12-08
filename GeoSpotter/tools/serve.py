#!/usr/bin/env python3
"""Local dev server for GeoSpotter: serves the portfolio root with caching off.

`python3 -m http.server` sends no cache headers, so browsers keep old copies of
the JavaScript modules for a while after you edit them (you test stale code).
This one adds `Cache-Control: no-store`.

    python3 GeoSpotter/tools/serve.py          # from the portfolio root, port 8000
    python3 GeoSpotter/tools/serve.py 8123     # another port

Then open http://localhost:8000/GeoSpotter/?sim=1&debug=1

It also accepts PUT for GeoSpotter/tools/golden/<name>.json (and nothing else), so
tools/golden.html can save the expected outputs of the core rules. It only listens on
127.0.0.1.
"""
import functools
import http.server
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]  # portfolio root (…/GeoSpotter/tools/serve.py)
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


GOLDEN = re.compile(r"^/GeoSpotter/tools/golden/([a-z][a-zA-Z0-9-]*)\.json$")


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_PUT(self):
        """Save a golden output from tools/golden.html: only tools/golden/<name>.json, only JSON."""
        match = GOLDEN.match(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        if not match or not 0 < length <= 4_000_000:
            return self.send_error(403, "Only tools/golden/<name>.json can be saved")
        body = self.rfile.read(length)
        try:
            json.loads(body)
        except ValueError:
            return self.send_error(400, "Not JSON")
        target = ROOT / "GeoSpotter" / "tools" / "golden" / f"{match.group(1)}.json"
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(body)
        self.send_response(204)
        self.end_headers()


handler = functools.partial(NoCacheHandler, directory=str(ROOT))
with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as httpd:
    print(f"Serving {ROOT} at http://localhost:{PORT}/GeoSpotter/?sim=1&debug=1 (no caching)")
    httpd.serve_forever()
