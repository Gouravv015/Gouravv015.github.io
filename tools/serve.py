"""Serve the site for the Cloudflare tunnel - only files that would be published.

  python tools/serve.py [port]      (default 8787; then: cloudflared tunnel --url http://localhost:8787)

Only paths git would publish are served (tracked + new files not in .gitignore), so .git/,
.claude/ and the private assets/akhil.jpg never go out. No caching, so edits show on refresh.
"""
import http.server
import os
import subprocess
import sys
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8787


_cache, _lock = (0.0, set()), threading.Lock()


def published():
    # git ls-files per request made every file wait on a subprocess; a 2s cache still picks up new/removed files
    global _cache
    with _lock:
        if time.monotonic() - _cache[0] > 2:
            out = subprocess.run(["git", "ls-files", "-c", "-o", "--exclude-standard"], cwd=ROOT,
                                 capture_output=True, text=True, check=True).stdout
            _cache = (time.monotonic(), {"/" + p for p in out.splitlines()})
        return _cache[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def send_head(self):
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        if path.endswith("/"):
            path += "index.html"
        if path not in published():  # checked per request, so new/removed files are picked up
            self.send_error(404)
            return None
        self.path = path
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def list_directory(self, path):  # never list folders
        self.send_error(404)


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # the default 5 refused the burst of ~30 parallel requests a page load makes (tunnel 502s)


Server(("127.0.0.1", PORT), Handler).serve_forever()
