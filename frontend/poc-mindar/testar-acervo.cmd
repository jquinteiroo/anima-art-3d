@echo off
cd /d "%~dp0"
echo Anima Art 3D - acervo experimental
echo Abra http://localhost:8765/acervo.html
echo Pressione Ctrl+C para encerrar.
py -m http.server 8765 --bind 127.0.0.1
