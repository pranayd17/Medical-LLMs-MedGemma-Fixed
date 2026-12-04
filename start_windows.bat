@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules (echo Run setup_windows.bat first. & pause & exit /b 1)
echo Open http://localhost:3000 in your browser (or the PORT configured in .env).
echo Keep this window open while using the application.
call npm run dev
pause
