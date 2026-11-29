#!/usr/bin/env python3
"""Local dev server for GeoSpotter: serves the portfolio root with caching off.

`python3 -m http.server` sends no cache headers, so browsers keep old copies of
the JavaScript modules for a while after you edit them (you test stale code).
This one adds `Cache-Control: no-store`.

    python3 GeoSpotter/tools/serve.py          # from the portfolio root, port 8000
    python3 GeoSpotter/tools/serve.py 8123     # another port

Then open http://localhost:8000/GeoSpotter/?sim=1&debug=1
"""
import functools
import http.server
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]  # portfolio root (…/GeoSpotter/tools/serve.py)
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


handler = functools.partial(NoCacheHandler, directory=str(ROOT))
with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as httpd:
    print(f"Serving {ROOT} at http://localhost:{PORT}/GeoSpotter/?sim=1&debug=1 (no caching)")
    httpd.serve_forever()
