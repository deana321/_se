"""Serve the local FoodCurl site and its MyCurl data sources on loopback."""

import base64
import http.client
import json
import re
import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

import mycurl

ROOT = Path(__file__).resolve().parent
ADDRESS = ("127.0.0.1", 8791)
HOST = f"{ADDRESS[0]}:{ADDRESS[1]}"
ORIGIN = f"http://{HOST}"
FILES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css",
         ".webmanifest": "application/manifest+json", ".png": "image/png",
         ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml"}
TOKEN = re.compile(r"[A-Za-z0-9!#$%&'*+.^_`|~-]+")


def run_request(data):
    # 只代理本站提供的資料來源與回音測試，任意自訂網站由瀏覽器直接請求。
    url = data["url"]
    target = urlsplit(url)
    method = data["method"].upper()
    allowed = (
        (target.scheme == "https" and target.netloc in {"datasets-server.huggingface.co", "data.moa.gov.tw", "www.themealdb.com"}
         and method == "GET")
        or (target.scheme == "https" and target.netloc in {"httpbin.org", "postman-echo.com"})
        or (f"{target.scheme}://{target.netloc}" == ORIGIN and target.path == "/echo")
    )
    if not allowed or not TOKEN.fullmatch(method) or method in {"CONNECT", "TRACE", "TRACK"}:
        raise ValueError("此網址或方法不適用於本機查詢。")
    headers = data.get("headers", {})
    for key, value in headers.items():
        if (not TOKEN.fullmatch(key) or "\n" in value or "\r" in value or
                key.lower() in {"host", "content-length", "transfer-encoding", "connection", "upgrade", "accept-encoding"}):
            raise ValueError("請檢查標頭，不需自行設定連線、主機或傳輸長度。")
    timeout = min(30, max(1, int(data.get("timeout", 15))))
    status, fields, content = mycurl.request(url, method, headers, data.get("body"), timeout, 4 * 1024 * 1024)
    return {"status": status, "headers": fields, "base64": base64.b64encode(content).decode("ascii")}


class FoodCurlServer(ThreadingHTTPServer):
    # 瀏覽器會同時下載多份字型、腳本與食譜圖，Windows 預設只排隊 5 條連線。
    request_queue_size = 64


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, content, mime="application/json"):
        if not isinstance(content, bytes):
            content = json.dumps(content, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(content)

    def dispatch(self):
        if self.headers.get("Host") != HOST:
            return self.send_error(403)
        path = urlsplit(self.path).path
        if path == "/":
            path = "/index.html"
        if self.command == "GET" and re.fullmatch(r"/(assets/)?[\w.-]+", path):
            file = ROOT / path[1:]
            if file.suffix in FILES and file.is_file():
                return self.reply(200, file.read_bytes(), FILES[file.suffix])
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 <= size <= 256 * 1024:
                return self.reply(413, {"error": "請求內容超過 256 KB。"})
            if path == "/echo":
                return self.reply(200, {"method": self.command, "path": self.path,
                                        "headers": dict(self.headers), "body": self.rfile.read(size).decode()})
            if path != "/api/request" or self.command != "POST":
                return self.send_error(404)
            if self.headers.get("Origin") != ORIGIN or self.headers.get_content_type() != "application/json":
                return self.send_error(403)
            response = run_request(json.loads(self.rfile.read(size)))
        except TimeoutError:
            return self.reply(504, {"error": "連線逾時，請稍後重試。"})
        except (KeyError, TypeError, AttributeError, ValueError) as error:
            return self.reply(400, {"error": str(error)})
        except (OSError, http.client.HTTPException) as error:
            return self.reply(502, {"error": f"連線失敗：{error}"})
        self.reply(200, response)

    do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = dispatch


def main():
    try:
        server = FoodCurlServer(ADDRESS, Handler)
    except OSError:
        if "--open" in sys.argv and b"<title>FoodCurl" in mycurl.request(ORIGIN, timeout=2)[2]:
            webbrowser.open(ORIGIN)
            return
        raise
    with server:
        print(f"FoodCurl: {ORIGIN}  (Ctrl+C to stop)", flush=True)
        if "--open" in sys.argv:
            webbrowser.open(ORIGIN)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
