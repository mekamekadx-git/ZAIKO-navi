@echo off
cd /d "%~dp0"
echo サーバーを起動します...
python -m http.server 8080
pause
