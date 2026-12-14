@echo off
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5005 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }"
echo Greek TTS helper stopped.
timeout /t 2 >nul
