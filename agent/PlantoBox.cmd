@echo off
rem PlantoBox - double-click to connect home cameras to the app
chcp 65001 >nul
title PlantoBox Camera
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\start.ps1" %*
pause
