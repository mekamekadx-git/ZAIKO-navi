#!/usr/bin/env python3
import http.server
import socketserver
import os

PORT = 8080
os.chdir(os.path.dirname(os.path.abspath(__file__)))

Handler = http.server.SimpleHTTPRequestHandler
httpd = socketserver.TCPServer(("", PORT), Handler)

print(f"サーバーを起動しました: http://localhost:{PORT}")
print("鹿児島DXダッシュボードをプレビューできます")
print("停止するには Ctrl+C を押してください")

try:
    httpd.serve_forever()
except KeyboardInterrupt:
    print("\nサーバーを停止しました")
    httpd.shutdown()
