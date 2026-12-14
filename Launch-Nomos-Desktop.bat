@echo off
title Nomos Desktop Command Center
cd /d "%~dp0"
if exist ".venv\Scripts\nomos.exe" (
  ".venv\Scripts\nomos.exe" desktop --port 8000
) else (
  nomos desktop --port 8000
)
