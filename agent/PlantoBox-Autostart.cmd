@echo off
rem PlantoBox - start automatically when Windows starts
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\autostart.ps1"
pause
