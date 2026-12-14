@echo off
title Nomos Desktop Command Center
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -m nomos.cli.main desktop --port 8000
) else (
  python -m nomos.cli.main desktop --port 8000
)
if errorlevel 1 (
  echo.
  echo [ERROR] Nomos Desktop exited with an error. See details above.
  pause
)
