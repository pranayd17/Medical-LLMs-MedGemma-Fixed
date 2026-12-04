@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22 LTS first. & pause & exit /b 1)
where ollama >nul 2>&1 || (echo Install Ollama for Windows first and reopen this script. & pause & exit /b 1)
if not exist .env copy .env.example .env >nul
set "MODEL=medgemma:4b"
for /f "tokens=1,* delims==" %%A in (.env) do if /i "%%A"=="OLLAMA_MODEL" set "MODEL=%%B"
echo Installing project dependencies...
call npm install
if errorlevel 1 (echo npm install failed. Check internet access and Node version. & pause & exit /b 1)
ollama show "%MODEL%" >nul 2>&1
if errorlevel 1 (
  echo Downloading %MODEL%...
  ollama pull "%MODEL%"
  if errorlevel 1 (echo Model download failed. Check free disk space and ensure Ollama is running. & pause & exit /b 1)
) else (
  echo Model %MODEL% is already installed.
)
echo Setup complete. Run start_windows.bat.
pause
