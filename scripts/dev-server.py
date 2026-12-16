"""Local dev static server with no-cache headers for ES module development."""
import http.server
import json
from pathlib import Path
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765


class DevHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    # Reuse browser connections across the module graph and image requests.
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        if self.path.split("?", 1)[0] != "/src/assets/environment/courtyard/overrides.json":
            return super().do_GET()

        folder = Path(self.directory) / "src/assets/environment/courtyard"
        files = [path.relative_to(folder).as_posix() for path in folder.glob("*/*.png")]
        body = json.dumps(files).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    with http.server.ThreadingHTTPServer(("", PORT), DevHTTPRequestHandler) as httpd:
        print(f"Serving at http://localhost:{PORT}", flush=True)
        print("JS modules are served with no-cache headers.", flush=True)
        httpd.serve_forever()
