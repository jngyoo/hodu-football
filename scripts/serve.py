"""Serve dist/ for local play without browser caching.

`python3 -m http.server` sends no cache headers, so a browser may keep an old
index.html and mix it with new scripts. Usage: python3 scripts/serve.py [port]
"""
import functools
import http.server
import pathlib
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    dist = pathlib.Path(__file__).resolve().parent.parent / "dist"
    http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(dist))).serve_forever()
