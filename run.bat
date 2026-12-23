@echo off
title 鹿児島DXダッシュボード - サーバー起動
cd /d "%~dp0"
echo.
echo ========================================
echo   鹿児島DXダッシュボード サーバー起動
echo ========================================
echo.
echo サーバーを起動します...
echo ブラウザで http://localhost:9000 を開いてください
echo.
python -m http.server 9000
echo.
echo サーバーを停止しました
pause
