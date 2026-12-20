"""Start the local Parent English preview on Windows."""
import os
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8080
URL = f"http://{HOST}:{PORT}/"


class AppHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".webp": "image/webp", ".woff2": "font/woff2",
                      ".js": "application/javascript", ".mp3": "audio/mpeg"}

    def send_head(self):
        route = unquote(urlsplit(self.path).path)
        path = Path(self.translate_path(route)).resolve()
        if (not path.is_relative_to(ROOT) or
                any(part.startswith(".") for part in path.relative_to(ROOT).parts) or
                (route != "/" and path.suffix not in
                 {".webp", ".woff2", ".js", ".json", ".css", ".html", ".png", ".mp3"})):
            self.send_error(404)
            return None
        return super().send_head()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    os.chdir(ROOT)
    try:
        server = ThreadingHTTPServer((HOST, PORT), AppHandler)
    except OSError:
        sys.exit("Cong 8080 dang ban. Hay dong cua so may chu cu roi mo lai.")
    with server:
        print(f"Parent English  {URL}\nGiu cua so nay khi hoc. Nhan Ctrl+C de dung.", flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
