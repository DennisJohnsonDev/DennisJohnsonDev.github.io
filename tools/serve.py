"""Local preview server for the portfolio.

    python3 tools/serve.py          ->  http://localhost:5173

Serves the site without caching (so edits show on refresh) and lets tools/covers.html
save freshly drawn covers into assets/covers/ and js/covers-manifest.js. Nothing else
can be written, and it only listens on this computer.
"""
import functools
import http.server
import os
import re
import sys
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOWED = re.compile(r"^(assets/covers/[a-z0-9-]+\.webp|js/covers-manifest\.js)$")


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass

    def do_POST(self):
        url = urlparse(self.path)
        target = (parse_qs(url.query).get("file") or [""])[0]
        if url.path != "/__save" or not ALLOWED.match(target):
            self.send_response(403)
            self.end_headers()
            return
        size = int(self.headers.get("Content-Length", 0))
        data = self.rfile.read(min(size, 8_000_000))
        path = os.path.join(ROOT, target)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    print(f"Serving {ROOT} at http://localhost:{port}")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=ROOT)).serve_forever()
