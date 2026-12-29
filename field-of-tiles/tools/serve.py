#!/usr/bin/env python3
"""Local web server for the game. Never caches, so a refresh always shows your latest edit.

    python3 tools/serve.py          http://localhost:8080
    python3 tools/serve.py 9000     another port
    python3 tools/serve.py --lan    also reachable from your phone on the same wifi
"""
import functools
import http.server
import os
import socket
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1])[:1] in "45":  # only report problems
            super().log_message(fmt, *args)


def wifi_address():
    """The address of this computer on the local network. Nothing is sent."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            return None


def main():
    ports = [a for a in sys.argv[1:] if a.isdigit()]
    port = int(ports[0]) if ports else 8080
    host = "0.0.0.0" if "--lan" in sys.argv else "127.0.0.1"
    server = http.server.ThreadingHTTPServer((host, port), functools.partial(Handler, directory=ROOT))
    print(f"Field of Tiles is running at http://localhost:{port}  (Ctrl+C to stop)", flush=True)
    if host == "0.0.0.0" and wifi_address():
        print(f"On your phone, on the same wifi: http://{wifi_address()}:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
