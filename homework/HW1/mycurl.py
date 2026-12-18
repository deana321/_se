"""Small HTTP/HTTPS client shared by the command line and FoodCurl."""

import argparse
import http.client
import ssl
import sys
from urllib.parse import urlsplit


def request(url, method="GET", headers=None, body=None, timeout=15, limit=None):
    target = urlsplit(url)
    if target.scheme not in ("http", "https") or not target.hostname or target.username is not None:
        raise ValueError("請輸入完整的 HTTP 或 HTTPS 網址。")
    path = target.path or "/"
    if target.query:
        path += "?" + target.query
    if target.scheme == "https":
        context = ssl.create_default_context()
        # 農業部的憑證鏈缺少舊版非必要欄位 SKI，沿用 Python 3.12 的驗證規則。
        # 仍驗證受信任的簽發者、主機名稱與有效期限。
        if target.hostname == "data.moa.gov.tw":
            context.verify_flags &= ~ssl.VERIFY_X509_STRICT
        connection = http.client.HTTPSConnection(target.hostname, target.port, timeout=timeout, context=context)
    else:
        connection = http.client.HTTPConnection(target.hostname, target.port, timeout=timeout)
    try:
        if isinstance(body, str):
            body = body.encode("utf-8")
        connection.request(method.upper(), path, body, headers or {})
        response = connection.getresponse()
        content = response.read(limit + 1) if limit else response.read()
        if limit and len(content) > limit:
            raise ValueError("回應超過網頁的 4 MB 上限，請縮小查詢範圍。")
        return response.status, response.getheaders(), content
    finally:
        connection.close()


def main():
    parser = argparse.ArgumentParser(description="FoodCurl HTTP / HTTPS 用戶端")
    parser.add_argument("url")
    parser.add_argument("-X", "--request", dest="method")
    parser.add_argument("-H", "--header", action="append", default=[])
    parser.add_argument("-d", "--data")
    parser.add_argument("-o", "--output")
    parser.add_argument("-i", "--include", action="store_true")
    parser.add_argument("--max-time", type=float, default=15)
    args = parser.parse_args()
    try:
        headers = {}
        for line in args.header:
            key, value = line.split(":", 1)
            headers[key.strip()] = value.strip()
        method = args.method or ("POST" if args.data is not None else "GET")
        status, fields, content = request(args.url, method, headers, args.data, args.max_time)
        if args.include:
            print(f"HTTP {status}")
            for name, value in fields:
                print(f"{name}: {value}")
            print(flush=True)
        if args.output:
            with open(args.output, "wb") as output:
                output.write(content)
        else:
            sys.stdout.buffer.write(content)
    except (ValueError, OSError, http.client.HTTPException) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
