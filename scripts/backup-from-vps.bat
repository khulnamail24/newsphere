@echo off
title NEWSphere 1-Click VPS Backup
echo Starting NEWSphere VPS Backup...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0backup-from-vps.ps1"
echo.
pause
